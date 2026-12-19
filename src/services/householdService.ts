import { capturePhone } from '../utils/phoneValidation';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import API_CONFIG from '../config/api';
import { auth } from './firebase';

const getHouseholdsKey = () => {
  const uid = auth?.currentUser?.uid;
  return uid ? `@offline_households_${uid}` : '@offline_households_guest';
};

// In-memory cache: avoids re-fetching remote data if screen is re-opened within 30s
let _memCache: HouseholdRecord[] | null = null;
let _memCacheTime = 0;
const MEM_CACHE_TTL = 30_000; // 30 seconds

export function clearHouseholdsMemCache() {
  _memCache = null;
  _memCacheTime = 0;
}

export interface HouseholdRecord {
  id?: string;
  offlineId: string;
  houseNumber: string;
  state: string;
  lga: string;
  ward: string;
  pollingUnit: string;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  houseFrontPhotoUrl?: string | null;
  houseType?: string | null;

  headFirstName: string;
  headMiddleName?: string | null;
  headLastName: string;
  headPhone: string;
  headPhoneVerified?: boolean;
  headGender: string;
  headDateOfBirth?: string | null;
  headMaritalStatus?: string | null;
  headNin?: string | null;
  headPhotoUrl?: string | null;
  headNinVerified?: boolean;
  headEmploymentStatus?: string | null;
  headOccupation?: string | null;
  headEducationLevel?: string | null;
  headEmail?: string | null;
  headStateOfOrigin?: string | null;
  headLgaOfOrigin?: string | null;
  headResidenceAddress?: string | null;
  gpsAddress?: string | null;
  locationCapturedAt?: string | null;

  farmingMembersCount?: number | null;
  wivesCount: number;
  childrenCount: number;
  otherDependentsCount: number;
  totalHouseholdMembers: number;
  dependentsNotes?: string | null;

  hasLivestock?: boolean;
  cattleCount?: number;
  horsesCount?: number;
  sheepCount?: number;
  goatsCount?: number;
  poultryCount?: number;
  donkeysCount?: number;
  otherAnimalsCount?: number;
  livestockNotes?: string | null;
  totalAnimalsCount?: number;

  telcoProviders: string[];
  networkType?: string | null;
  commercialCustomersCount: number;

  hasPUE: boolean;
  pueType?: string | null;
  pueEquipment: string[];
  pueDailyHours?: number | null;
  primaryEnergySource?: string | null;
  waterSource?: string | null;
  meterNumber?: string | null;
  meterModel?: string | null;
  meterManufacturer?: string | null;
  meterName?: string | null;

  interventionStatus: string;
  interventionType?: string | null;
  interventionNotes?: string | null;

  status: 'pending' | 'syncing' | 'synced' | 'failed';
  timestamp: string;
  lastSyncAttempt?: string;
  syncError?: string | null;
}

export const householdService = {
  /**
   * Save a household record locally in offline queue
   */
  async saveHouseholdOffline(data: Partial<HouseholdRecord>): Promise<HouseholdRecord> {
    try {
      const phone=capturePhone(data.headPhone||'');
      if(!phone)throw new Error('Enter a complete 11-digit Nigerian mobile number before saving.');
      const offlineId = data.offlineId || `h_offline_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      const record: HouseholdRecord = {
        ...data,
        offlineId,
        houseNumber: data.houseNumber || `NG-TEMP-${Date.now().toString().slice(-6)}`,
        houseType: data.houseType || null,
        state: data.state || '',
        lga: data.lga || '',
        ward: data.ward || '',
        pollingUnit: data.pollingUnit || '',
        headFirstName: data.headFirstName || '',
        headLastName: data.headLastName || '',
        headPhone: phone,
        headPhoneVerified: Boolean(data.headPhoneVerified),
        headGender: data.headGender || 'MALE',
        headEmploymentStatus: data.headEmploymentStatus || null,
        headOccupation: data.headOccupation || null,
        wivesCount: Number(data.wivesCount) || 0,
        childrenCount: Number(data.childrenCount) || 0,
        otherDependentsCount: Number(data.otherDependentsCount) || 0,
        totalHouseholdMembers: Number(data.totalHouseholdMembers) || 1,
        hasLivestock: Boolean(data.hasLivestock),
        cattleCount: Number(data.cattleCount) || 0,
        horsesCount: Number(data.horsesCount) || 0,
        sheepCount: Number(data.sheepCount) || 0,
        goatsCount: Number(data.goatsCount) || 0,
        poultryCount: Number(data.poultryCount) || 0,
        donkeysCount: Number(data.donkeysCount) || 0,
        otherAnimalsCount: Number(data.otherAnimalsCount) || 0,
        livestockNotes: data.livestockNotes || null,
        totalAnimalsCount: Number(data.totalAnimalsCount) || (
          (Number(data.cattleCount) || 0) +
          (Number(data.horsesCount) || 0) +
          (Number(data.sheepCount) || 0) +
          (Number(data.goatsCount) || 0) +
          (Number(data.poultryCount) || 0) +
          (Number(data.donkeysCount) || 0) +
          (Number(data.otherAnimalsCount) || 0)
        ),
        telcoProviders: data.telcoProviders || [],
        commercialCustomersCount: Number(data.commercialCustomersCount) || 0,
        hasPUE: Boolean(data.hasPUE),
        pueEquipment: data.pueEquipment || [],
        primaryEnergySource: data.primaryEnergySource || null,
        waterSource: data.waterSource || null,
        interventionStatus: data.interventionStatus || 'Captured',
        status: 'pending',
        timestamp: new Date().toISOString(),
      };

      const existing = await this.getOfflineHouseholds();
      const updated = [record, ...existing.filter((h) => h.offlineId !== offlineId)];
      await AsyncStorage.setItem(getHouseholdsKey(), JSON.stringify(updated));
      _memCache = null;
      _memCache = null;

      // Attempt immediate background sync if connected
      this.syncHouseholds().catch(() => {});

      return record;
    } catch (err) {
      console.error('Error saving household offline:', err);
      throw err;
    }
  },

  /**
   * Get all offline households (with automatic orphan migration from guest/legacy storage)
   */
  async getOfflineHouseholds(): Promise<HouseholdRecord[]> {
    try {
      const key = getHouseholdsKey();
      const json = await AsyncStorage.getItem(key);
      let items: HouseholdRecord[] = json ? JSON.parse(json) : [];

      // If user is authenticated, check for any unmigrated records in legacy or guest storage
      const uid = auth?.currentUser?.uid;
      if (uid) {
        let migrated = false;
        for (const fallbackKey of ['@offline_households_guest', '@offline_households']) {
          if (fallbackKey !== key) {
            try {
              const orphanJson = await AsyncStorage.getItem(fallbackKey);
              if (orphanJson) {
                const orphanItems: HouseholdRecord[] = JSON.parse(orphanJson);
                if (Array.isArray(orphanItems) && orphanItems.length > 0) {
                  const existingKeys = new Set(items.map((h) => h.offlineId || h.id || h.houseNumber));
                  const newItems = orphanItems.filter(
                    (h) => !existingKeys.has(h.offlineId || h.id || h.houseNumber)
                  );
                  if (newItems.length > 0) {
                    items = [...items, ...newItems];
                    migrated = true;
                  }
                }
                // Clear orphan key after migrating
                await AsyncStorage.removeItem(fallbackKey);
              }
            } catch (orphanErr) {
              console.warn('Error migrating orphan households:', orphanErr);
            }
          }
        }
        if (migrated) {
          await AsyncStorage.setItem(key, JSON.stringify(items));
        }
      }

      return items;
    } catch {
      return [];
    }
  },

  /**
   * Sync pending households to FIMS server
   */
  async syncHouseholds(): Promise<{ synced: number; failed: number }> {
    const net = await NetInfo.fetch();
    if (!net.isConnected) {
      return { synced: 0, failed: 0 };
    }

    const items = await this.getOfflineHouseholds();
    const pending = items.filter((h) => h.status === 'pending' || h.status === 'failed');
    if (pending.length === 0) return { synced: 0, failed: 0 };

    let token = await auth?.currentUser?.getIdToken();
    if (!token && process.env.NODE_ENV === 'development') {
      token = 'TEST_TOKEN_123';
    }

    let synced = 0;
    let failed = 0;

    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/mobile/households`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(pending),
      });

      if (!res.ok) {
        throw new Error(`Sync failed with HTTP ${res.status}`);
      }

      const data = await res.json();
      const returnedHouseholds: any[] = data.households || [];
      const returnedByOfflineId = new Map(returnedHouseholds.map((h: any) => [h.offlineId, h]));
      const pendingIds=new Set(pending.map(h=>h.offlineId));
      const failures=new Map<string,string>((data.errors||[]).map((error:any)=>{
        const id=error.offlineId||pending[error.index]?.offlineId;
        const phoneErrors=error.details?.headPhone?._errors;
        return [id,Array.isArray(phoneErrors)&&phoneErrors.length?phoneErrors.join(' '):error.error||'Record was not accepted. Review its capture fields.'];
      }));

      // Re-read current items in case new records were added during the sync call
      const currentItems = await this.getOfflineHouseholds();

      const updated = currentItems.map((h) => {
        if(!pendingIds.has(h.offlineId))return h;
        const serverMatch = returnedByOfflineId.get(h.offlineId);
        if (serverMatch) {
          synced++;
          return {
            ...h,
            id: serverMatch.id || h.id,
            houseNumber: serverMatch.houseNumber || h.houseNumber,
            status: 'synced' as const,
            lastSyncAttempt: new Date().toISOString(),
            syncError: null,
          };
        }
        failed++;
        return {...h,status:'failed' as const,lastSyncAttempt:new Date().toISOString(),syncError:failures.get(h.offlineId)||'The server did not acknowledge this record. It remains on this device for retry.'};
      });

      await AsyncStorage.setItem(getHouseholdsKey(), JSON.stringify(updated));
      _memCache = null;
    } catch (err: any) {
      console.error('Household sync error:', err);
      failed = pending.length;
    }

    return { synced, failed };
  },

  /**
   * Fetch paginated households for endless scroll (like Instagram)
   * Super fast: fetches limit=20 per chunk, merges with local pending records on page 1.
   */
  async getPaginatedHouseholds({
    page = 1,
    limit = 20,
    search = '',
    forceRefresh = false,
  }: {
    page?: number;
    limit?: number;
    search?: string;
    forceRefresh?: boolean;
  }): Promise<{
    households: HouseholdRecord[];
    total: number;
    hasMore: boolean;
    page: number;
    pendingCount: number;
    todayCount: number;
  }> {
    // 1. Read local storage for offline records and stats
    const local = await this.getOfflineHouseholds();
    const pendingItems = local.filter((h) => h.status !== 'synced');
    const pendingCount = pendingItems.length;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const net = await NetInfo.fetch();
    const isOnline = Boolean(net.isConnected && net.isInternetReachable !== false);

    // If offline, paginate purely from local storage
    if (!isOnline) {
      let filteredLocal = local;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        filteredLocal = local.filter(
          (h) =>
            (h.houseNumber || '').toLowerCase().includes(q) ||
            (h.headFirstName || '').toLowerCase().includes(q) ||
            (h.headLastName || '').toLowerCase().includes(q) ||
            (h.headNin && h.headNin.toLowerCase().includes(q)) ||
            (h.ward || '').toLowerCase().includes(q)
        );
      }
      const skip = (page - 1) * limit;
      const sliced = filteredLocal.slice(skip, skip + limit);
      const todayCount = local.filter(
        (h) => h.timestamp && new Date(h.timestamp) >= startOfToday
      ).length;

      return {
        households: sliced,
        total: filteredLocal.length,
        hasMore: skip + limit < filteredLocal.length,
        page,
        pendingCount,
        todayCount,
      };
    }

    try {
      let token = await auth?.currentUser?.getIdToken();
      if (!token && process.env.NODE_ENV === 'development') {
        token = 'TEST_TOKEN_123';
      }

      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });
      if (search.trim()) params.append('search', search.trim());

      const res = await fetch(`${API_CONFIG.BASE_URL}/api/mobile/households?${params.toString()}`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (res.ok) {
        const data = await res.json();
        const remoteHouseholds: any[] = data.households || [];
        const pagination = data.pagination || { page: 1, limit: 20, total: remoteHouseholds.length, pages: 1 };

        let resultItems: HouseholdRecord[] = remoteHouseholds.map((r) => ({
          ...r,
          offlineId: r.offlineId || r.id,
          id: r.id,
          status: 'synced',
          timestamp: r.createdAt || r.syncedAt || new Date().toISOString(),
        }));

        // On Page 1, pin pending offline items at the top so the agent sees un-synced work!
        if (page === 1) {
          const remoteOfflineIds = new Set(resultItems.map((h) => h.offlineId || h.id || h.houseNumber));
          const unpostedPending = pendingItems.filter(
            (h) => !remoteOfflineIds.has(h.offlineId) && !remoteOfflineIds.has(h.houseNumber)
          );
          resultItems = [...unpostedPending, ...resultItems];
        }

        const todayCount = resultItems.filter(
          (h) => h.timestamp && new Date(h.timestamp) >= startOfToday
        ).length;

        return {
          households: resultItems,
          total: pagination.total + pendingCount,
          hasMore: pagination.page < pagination.pages,
          page,
          pendingCount,
          todayCount,
        };
      }
    } catch (e) {
      console.warn('Network error in getPaginatedHouseholds, falling back to local storage:', e);
    }

    // Fallback if remote request failed
    const skip = (page - 1) * limit;
    const sliced = local.slice(skip, skip + limit);
    const todayCount = local.filter(
      (h) => h.timestamp && new Date(h.timestamp) >= startOfToday
    ).length;

    return {
      households: sliced,
      total: local.length,
      hasMore: skip + limit < local.length,
      page,
      pendingCount,
      todayCount,
    };
  },

  /**
   * Fetch remote households + robustly merge with local offline storage
   * High performance: in-memory cache, parallel I/O, O(N) hash indexes
   */
  async getCombinedHouseholds(forceRefresh = false): Promise<HouseholdRecord[]> {
    // 1. Fast in-memory cache hit (instant sub-millisecond return)
    if (!forceRefresh && _memCache && Date.now() - _memCacheTime < MEM_CACHE_TTL) {
      return _memCache;
    }

    // 2. Read local offline records and network status in parallel
    const [local, net] = await Promise.all([
      this.getOfflineHouseholds(),
      NetInfo.fetch(),
    ]);

    if (!net.isConnected) {
      _memCache = local;
      _memCacheTime = Date.now();
      return local;
    }

    try {
      let token = await auth?.currentUser?.getIdToken();
      if (!token && process.env.NODE_ENV === 'development') {
        token = 'TEST_TOKEN_123';
      }

      // Fetch with limit=1000 so the agent sees all their captured records
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/mobile/households?limit=1000`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (res.ok) {
        const data = await res.json();
        const remoteList: any[] = data.households || [];

        // 3. Build O(1) lookup indexes for local records
        const byOfflineId = new Map<string, string>();
        const byId = new Map<string, string>();
        const byHouseNumber = new Map<string, string>();
        const recordMap = new Map<string, HouseholdRecord>();

        for (const loc of local) {
          const key = loc.offlineId || loc.id || loc.houseNumber;
          if (!key) continue;
          recordMap.set(key, loc);
          if (loc.offlineId) byOfflineId.set(loc.offlineId, key);
          if (loc.id) byId.set(loc.id, key);
          if (loc.houseNumber) byHouseNumber.set(loc.houseNumber, key);
        }

        // 4. Merge remote records in O(1) per record (O(N) total)
        for (const r of remoteList) {
          const remoteRecord: HouseholdRecord = {
            ...r,
            offlineId: r.offlineId || r.id,
            id: r.id,
            houseNumber: r.houseNumber,
            status: 'synced',
            timestamp: r.createdAt || new Date().toISOString(),
          };

          const matchedKey =
            (r.offlineId && byOfflineId.get(r.offlineId)) ||
            (r.id && byId.get(r.id)) ||
            (r.houseNumber && byHouseNumber.get(r.houseNumber)) ||
            null;

          if (matchedKey) {
            const existing = recordMap.get(matchedKey)!;
            recordMap.set(matchedKey, {
              ...existing,
              ...remoteRecord,
              status: 'synced',
            });
          } else {
            const newKey = remoteRecord.offlineId || remoteRecord.id || remoteRecord.houseNumber;
            if (newKey) {
              recordMap.set(newKey, remoteRecord);
              if (remoteRecord.offlineId) byOfflineId.set(remoteRecord.offlineId, newKey);
              if (remoteRecord.id) byId.set(remoteRecord.id, newKey);
              if (remoteRecord.houseNumber) byHouseNumber.set(remoteRecord.houseNumber, newKey);
            }
          }
        }

        const mergedList = Array.from(recordMap.values()).sort((a, b) => {
          const timeA = new Date(a.timestamp || 0).getTime();
          const timeB = new Date(b.timestamp || 0).getTime();
          return timeB - timeA;
        });

        // 5. Only rewrite AsyncStorage if data actually changed
        if (mergedList.length !== local.length || local.some((h) => h.status !== 'synced')) {
          await AsyncStorage.setItem(getHouseholdsKey(), JSON.stringify(mergedList));
        }

        _memCache = mergedList;
        _memCacheTime = Date.now();

        return mergedList;
      }
    } catch (e) {
      console.warn('Could not fetch remote households; using local cache', e);
    }

    _memCache = local;
    _memCacheTime = Date.now();
    return local;
  },

  /**
   * Search households across local and remote cache
   */
  async searchHouseholds(query: string): Promise<HouseholdRecord[]> {
    const list = await this.getCombinedHouseholds();
    if (!query.trim()) return list;
    const q = query.trim().toLowerCase();
    return list.filter((h) => {
      const matchNumber = (h.houseNumber || '').toLowerCase().includes(q);
      const matchFirst = (h.headFirstName || '').toLowerCase().includes(q);
      const matchLast = (h.headLastName || '').toLowerCase().includes(q);
      const matchFull = `${h.headFirstName || ''} ${h.headLastName || ''}`.toLowerCase().includes(q);
      const matchNin = (h.headNin || '').includes(q);
      const matchPhone = (h.headPhone || '').includes(q);
      const matchWard = (h.ward || '').toLowerCase().includes(q);
      const matchLga = (h.lga || '').toLowerCase().includes(q);
      const matchState = (h.state || '').toLowerCase().includes(q);
      return (
        matchNumber ||
        matchFirst ||
        matchLast ||
        matchFull ||
        matchNin ||
        matchPhone ||
        matchWard ||
        matchLga ||
        matchState
      );
    });
  },

  /**
   * Find a household by exact or partial house number
   */
  async getHouseholdByHouseNumber(houseNumber: string): Promise<HouseholdRecord | null> {
    const list = await this.getCombinedHouseholds();
    const clean = houseNumber.trim().toLowerCase();
    return list.find((h) => (h.houseNumber || '').toLowerCase() === clean) ||
      list.find((h) => (h.houseNumber || '').toLowerCase().includes(clean)) || null;
  },

  /**
   * Lazy-load the heavy photo fields for one synced household (excluded from list payloads)
   */
  async fetchHouseholdPhotos(
    id: string
  ): Promise<{ headPhotoUrl?: string | null; houseFrontPhotoUrl?: string | null } | null> {
    try {
      let token = await auth?.currentUser?.getIdToken();
      if (!token && process.env.NODE_ENV === 'development') token = 'TEST_TOKEN_123';
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/mobile/households/${id}`, {
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });
      if (!res.ok) return null;
      const { household } = await res.json();
      return {
        headPhotoUrl: household?.headPhotoUrl ?? null,
        houseFrontPhotoUrl: household?.houseFrontPhotoUrl ?? null,
      };
    } catch {
      return null;
    }
  },

  /**
   * Find a household by head NIN
   */
  async getHouseholdByNin(nin: string): Promise<HouseholdRecord | null> {
    const list = await this.getCombinedHouseholds();
    const clean = nin.trim();
    return list.find((h) => (h.headNin || '').trim() === clean) || null;
  },

  /**
   * Submit household: Online-first with automatic offline fallback.
   * If online, submits directly to the server and saves the confirmed synced record locally.
   * If offline or request fails due to network outage, saves to local offline queue with status 'pending'.
   */
  async submitHousehold(data: Partial<HouseholdRecord>): Promise<{
    success: boolean;
    household: HouseholdRecord;
    mode: 'online' | 'offline';
  }> {
    const offlineId = data.offlineId || `h_offline_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const preparedRecord: HouseholdRecord = {
      ...data,
      offlineId,
      houseNumber: data.houseNumber || `NG-TEMP-${Date.now().toString().slice(-6)}`,
      houseType: data.houseType || null,
      state: data.state || '',
      lga: data.lga || '',
      ward: data.ward || '',
      pollingUnit: data.pollingUnit || '',
      headFirstName: data.headFirstName || '',
      headLastName: data.headLastName || '',
      headPhone: data.headPhone || '',
      headPhoneVerified: Boolean(data.headPhoneVerified),
      headGender: data.headGender || 'MALE',
      headEmploymentStatus: data.headEmploymentStatus || null,
      headOccupation: data.headOccupation || null,
      wivesCount: Number(data.wivesCount) || 0,
      childrenCount: Number(data.childrenCount) || 0,
      otherDependentsCount: Number(data.otherDependentsCount) || 0,
      totalHouseholdMembers: Number(data.totalHouseholdMembers) || 1,
      hasLivestock: Boolean(data.hasLivestock),
      cattleCount: Number(data.cattleCount) || 0,
      horsesCount: Number(data.horsesCount) || 0,
      sheepCount: Number(data.sheepCount) || 0,
      goatsCount: Number(data.goatsCount) || 0,
      poultryCount: Number(data.poultryCount) || 0,
      donkeysCount: Number(data.donkeysCount) || 0,
      otherAnimalsCount: Number(data.otherAnimalsCount) || 0,
      livestockNotes: data.livestockNotes || null,
      totalAnimalsCount: Number(data.totalAnimalsCount) || (
        (Number(data.cattleCount) || 0) +
        (Number(data.horsesCount) || 0) +
        (Number(data.sheepCount) || 0) +
        (Number(data.goatsCount) || 0) +
        (Number(data.poultryCount) || 0) +
        (Number(data.donkeysCount) || 0) +
        (Number(data.otherAnimalsCount) || 0)
      ),
      telcoProviders: data.telcoProviders || [],
      commercialCustomersCount: Number(data.commercialCustomersCount) || 0,
      hasPUE: Boolean(data.hasPUE),
      pueEquipment: data.pueEquipment || [],
      primaryEnergySource: data.primaryEnergySource || null,
      waterSource: data.waterSource || null,
      interventionStatus: data.interventionStatus || 'Captured',
      status: 'pending',
      timestamp: new Date().toISOString(),
    };

    let isConnected = false;
    try {
      const net = await NetInfo.fetch();
      isConnected = Boolean(net.isConnected && net.isInternetReachable !== false);
    } catch {
      isConnected = false;
    }

    if (isConnected) {
      try {
        let token = await auth?.currentUser?.getIdToken();
        if (!token && process.env.NODE_ENV === 'development') {
          token = 'TEST_TOKEN_123';
        }

        const res = await fetch(`${API_CONFIG.BASE_URL}/api/mobile/households`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify([preparedRecord]),
        });

        const respData = await res.json().catch(() => ({}));

        if (res.status === 409 || res.status === 400 || res.status === 422) {
          const msg =
            respData?.error ||
            respData?.errors?.[0]?.error ||
            'A household with this NIN or phone number is already registered.';
          const err: any = new Error(msg);
          err.isValidationOrConflict = true;
          throw err;
        }

        if (res.ok) {
          const serverHousehold = respData.households?.[0];
          if (!serverHousehold && respData.errors?.length > 0) {
            const err: any = new Error(respData.errors[0].error || 'Validation failed');
            err.isValidationOrConflict = true;
            throw err;
          }
          const syncedRecord: HouseholdRecord = {
            ...preparedRecord,
            id: serverHousehold?.id || preparedRecord.id,
            houseNumber: serverHousehold?.houseNumber || preparedRecord.houseNumber,
            status: 'synced',
            lastSyncAttempt: new Date().toISOString(),
            syncError: null,
          };

          // Save directly into local storage as synced
          const existing = await this.getOfflineHouseholds();
          const updated = [
            syncedRecord,
            ...existing.filter(
              (h) => h.offlineId !== offlineId && h.houseNumber !== syncedRecord.houseNumber
            ),
          ];
          await AsyncStorage.setItem(getHouseholdsKey(), JSON.stringify(updated));
          _memCache = null;

          return { success: true, household: syncedRecord, mode: 'online' };
        }
      } catch (onlineErr: any) {
        if (onlineErr?.isValidationOrConflict) {
          throw onlineErr;
        }
        console.warn('Online direct submission failed, falling back to offline queue:', onlineErr);
      }
    }

    // Fallback: save to offline queue
    const offlineRecord = await this.saveHouseholdOffline(preparedRecord);
    return { success: true, household: offlineRecord, mode: 'offline' };
  },
};

