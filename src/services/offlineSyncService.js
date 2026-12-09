import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { farmService } from './farmService';
import { farmerService } from './farmerService';
import { auth } from './firebase';
import {householdService} from './householdService';

const getFarmersKey = () => {
  const uid = auth?.currentUser?.uid;
  return uid ? `@offline_farmers_${uid}` : '@offline_farmers';
};
const getFarmsKey = () => {
  const uid = auth?.currentUser?.uid;
  return uid ? `@offline_farms_${uid}` : '@offline_farms';
};
const getOperationsKey = () => {
  const uid = auth?.currentUser?.uid;
  return uid ? `@offline_operations_${uid}` : '@offline_operations';
};
const getSyncStatusKey = () => {
  const uid = auth?.currentUser?.uid;
  return uid ? `@sync_status_${uid}` : '@sync_status';
};
const getLastSyncKey = () => {
  const uid = auth?.currentUser?.uid;
  return uid ? `@last_sync_${uid}` : '@last_sync';
};

let isSyncingFarmsInProgress = false;

export const offlineSyncService = {
  /**
   * Save farm data to offline queue
   */
  async saveFarmOffline(farmerId, farmData, farmer, household = null) {
    try {
      const queueUid=auth.currentUser?.uid;if(!queueUid)throw new Error('Sign in before saving this capture.');
      const queueKey=`@offline_farms_${queueUid}`;
      const offlineId = `offline_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const offlineFarm = {
        id: offlineId,
        farmerId,
        household,
        ownerUid:queueUid,
        farmData:{...farmData,offlineId},
        farmer, // Store farmer info for display
        timestamp: new Date().toISOString(),
        status: 'pending', // pending, syncing, synced, failed
        retryCount: 0,
        lastError: null,
      };

      // Get existing offline farms
      const existingFarms = await this.getOfflineFarms();
      
      // Add new farm to queue
      const updatedFarms = [...existingFarms, offlineFarm];
      
      // Save to user-partitioned AsyncStorage
      if(auth.currentUser?.uid!==queueUid)throw new Error('Account changed. Sign in again before saving.');
      await AsyncStorage.setItem(queueKey, JSON.stringify(updatedFarms));
      
      console.log('Farm saved offline:', offlineId);
      return offlineFarm;
    } catch (error) {
      console.error('Error saving farm offline:', error);
      throw new Error('Failed to save farm offline');
    }
  },

  /**
   * Get all offline farms
   */
  async updatePendingFarm(id,farmData){
    const uid=auth.currentUser?.uid;if(!uid)throw new Error('Sign in to edit saved captures.');const key=`@offline_farms_${uid}`;
    const items=JSON.parse(await AsyncStorage.getItem(key)||'[]'),old=items.find(f=>f.id===id);
    if(!old||old.ownerUid&&old.ownerUid!==uid||old.status==='syncing')throw new Error('Saved capture is unavailable or syncing.');
    const saved={...old,farmData:{...farmData,offlineId:old.farmData.offlineId||id},status:'pending',lastError:null};
    if(auth.currentUser?.uid!==uid)throw new Error('Account changed. Sign in again.');await AsyncStorage.setItem(key,JSON.stringify(items.map(f=>f.id===id?saved:f)));return saved;
  },
  async getOfflineFarms() {
    try {
      const key = getFarmsKey();
      let farmsJson = await AsyncStorage.getItem(key);

      // Migrate legacy un-partitioned farms if present
      if (!farmsJson && key !== '@offline_farms') {
        const legacyJson = await AsyncStorage.getItem('@offline_farms');
        if (legacyJson) {
          farmsJson = legacyJson;
          await AsyncStorage.setItem(key, legacyJson);
          await AsyncStorage.removeItem('@offline_farms');
        }
      }

      const farms = farmsJson ? JSON.parse(farmsJson) : [];

      // Auto-recover any stranded 'syncing' farms older than 2 minutes back to 'pending'
      const now = Date.now();
      let mutated = false;
      const recovered = farms.map(farm => {
        if (farm.status === 'syncing') {
          const attemptTime = farm.lastAttempt ? new Date(farm.lastAttempt).getTime() : 0;
          if (now - attemptTime > 2 * 60 * 1000) {
            mutated = true;
            return { ...farm, status: 'pending', lastError: 'Previous sync timed out; queued for retry' };
          }
        }
        return farm;
      });

      if (mutated) {
        await AsyncStorage.setItem(key, JSON.stringify(recovered));
      }

      return recovered;
    } catch (error) {
      console.error('Error getting offline farms:', error);
      return [];
    }
  },

  /**
   * Get count of pending offline farms
   */
  async getPendingCount() {
    try {
      const farms = await this.getOfflineFarms();
      return farms.filter(f => f.status === 'pending' || f.status === 'failed').length;
    } catch (error) {
      console.error('Error getting pending count:', error);
      return 0;
    }
  },

  /**
   * Update farm status
   */
  async updateFarmStatus(offlineId, status, error = null) {
    try {
      const key = getFarmsKey();
      const farms = await this.getOfflineFarms();
      const updatedFarms = farms.map(farm => {
        if (farm.id === offlineId) {
          return {
            ...farm,
            status,
            lastError: error,
            retryCount: status === 'failed' ? farm.retryCount + 1 : farm.retryCount,
            lastAttempt: new Date().toISOString(),
          };
        }
        return farm;
      });
      
      await AsyncStorage.setItem(key, JSON.stringify(updatedFarms));
    } catch (error) {
      console.error('Error updating farm status:', error);
    }
  },

  /**
   * Remove synced farms from offline queue
   */
  async removeOfflineFarm(offlineId) {
    try {
      const key = getFarmsKey();
      const farms = await this.getOfflineFarms();
      const updatedFarms = farms.filter(farm => farm.id !== offlineId);
      await AsyncStorage.setItem(key, JSON.stringify(updatedFarms));
    } catch (error) {
      console.error('Error removing offline farm:', error);
    }
  },

  /**
   * Clear all synced farms
   */
  async clearSyncedFarms() {
    try {
      const key = getFarmsKey();
      const farms = await this.getOfflineFarms();
      const pendingFarms = farms.filter(f => f.status !== 'synced');
      await AsyncStorage.setItem(key, JSON.stringify(pendingFarms));
    } catch (error) {
      console.error('Error clearing synced farms:', error);
    }
  },

  /**
   * Check network connectivity
   */
  async isConnected() {
    try {
      const netInfo = await NetInfo.fetch();
      return netInfo.isConnected && netInfo.isInternetReachable;
    } catch (error) {
      console.error('Error checking network:', error);
      return false;
    }
  },

  /**
   * Sync a single farm
   */
  async syncSingleFarm(offlineFarm) {
    try {
      // Update status to syncing
      await this.updateFarmStatus(offlineFarm.id, 'syncing');
      
      // Attempt to create farm via API
      const uid=auth.currentUser?.uid;
      if(!uid||offlineFarm.ownerUid&&offlineFarm.ownerUid!==uid)throw new Error('Sign in with the account that saved this capture.');
      let householdId=offlineFarm.household?.id;
      if(offlineFarm.household&&!householdId){
        await householdService.syncHouseholds();
        const records=await householdService.getOfflineHouseholds();
        householdId=records.find(h=>h.offlineId===offlineFarm.household.offlineId)?.id;
        if(!householdId)throw new Error('Sync the parent household first. This farm remains saved.');
      }
      await farmService.createFarm(offlineFarm.farmerId,{...offlineFarm.farmData,offlineId:offlineFarm.farmData.offlineId||offlineFarm.id,...(householdId?{householdId}:{})});
      if(auth.currentUser?.uid!==uid)throw new Error('Account changed during sync. Retry with the original account.');
      
      // Update status to synced
      await this.updateFarmStatus(offlineFarm.id, 'synced');
      
      // Remove from offline queue after successful sync
      await this.removeOfflineFarm(offlineFarm.id);
      
      return { success: true, farmId: offlineFarm.id };
    } catch (error) {
      console.error(`Error syncing farm ${offlineFarm.id}:`, error);
      
      // Update status to failed with error message
      await this.updateFarmStatus(offlineFarm.id, 'failed', error.message);
      
      return { success: false, farmId: offlineFarm.id, error: error.message };
    }
  },

  /**
   * Sync all pending offline farms
   */
  async syncAllFarms() {
    if (isSyncingFarmsInProgress) {
      console.log('Farm sync already in progress - skipping concurrent run');
      return {
        success: false,
        message: 'Sync already in progress',
        synced: 0,
        failed: 0,
        pending: await this.getPendingCount(),
      };
    }

    isSyncingFarmsInProgress = true;
    try {
      // Check network connectivity
      const connected = await this.isConnected();
      if (!connected) {
        console.log('No network connection - skipping sync');
        return {
          success: false,
          message: 'No network connection',
          synced: 0,
          failed: 0,
          pending: await this.getPendingCount(),
        };
      }

      // Get all pending farms (including any auto-recovered from 'syncing')
      const farms = await this.getOfflineFarms();
      const pendingFarms = farms.filter(f => 
        (f.status === 'pending' || f.status === 'failed') && 
        f.retryCount < 5 // Max 5 retry attempts
      );

      if (pendingFarms.length === 0) {
        console.log('No pending farms to sync');
        return {
          success: true,
          message: 'No farms to sync',
          synced: 0,
          failed: 0,
          pending: 0,
        };
      }

      console.log(`Syncing ${pendingFarms.length} farms...`);
      
      // Sync farms sequentially to avoid overwhelming the server
      const results = [];
      for (const farm of pendingFarms) {
        const result = await this.syncSingleFarm(farm);
        results.push(result);
        
        // Add small delay between requests
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      const syncedCount = results.filter(r => r.success).length;
      const failedCount = results.filter(r => !r.success).length;
      const remainingPending = await this.getPendingCount();

      // Update user-partitioned last sync timestamp
      await AsyncStorage.setItem(getLastSyncKey(), new Date().toISOString());

      console.log(`Sync complete: ${syncedCount} synced, ${failedCount} failed, ${remainingPending} pending`);

      return {
        success: syncedCount > 0,
        message: `${syncedCount} farms synced successfully`,
        synced: syncedCount,
        failed: failedCount,
        pending: remainingPending,
        results,
      };
    } catch (error) {
      console.error('Error syncing farms:', error);
      return {
        success: false,
        message: error.message,
        synced: 0,
        failed: 0,
        pending: await this.getPendingCount(),
      };
    } finally {
      isSyncingFarmsInProgress = false;
    }
  },

  /**
   * Get last sync timestamp
   */
  async getLastSyncTime() {
    try {
      const lastSync = await AsyncStorage.getItem(getLastSyncKey());
      return lastSync ? new Date(lastSync) : null;
    } catch (error) {
      console.error('Error getting last sync time:', error);
      return null;
    }
  },

  /**
   * Get sync status summary
   */
  async getSyncStatus() {
    try {
      const farms = await this.getOfflineFarms();
      const lastSync = await this.getLastSyncTime();
      const connected = await this.isConnected();

      const pending = farms.filter(f => f.status === 'pending').length;
      const syncing = farms.filter(f => f.status === 'syncing').length;
      const failed = farms.filter(f => f.status === 'failed').length;
      const synced = farms.filter(f => f.status === 'synced').length;

      return {
        connected,
        lastSync,
        total: farms.length,
        pending,
        syncing,
        failed,
        synced,
        farms,
      };
    } catch (error) {
      console.error('Error getting sync status:', error);
      return {
        connected: false,
        lastSync: null,
        total: 0,
        pending: 0,
        syncing: 0,
        failed: 0,
        synced: 0,
        farms: [],
      };
    }
  },

  /**
   * Setup network listener for automatic sync
   */
  setupNetworkListener(onSync) {
    let isFirstConnection = true;
    
    const unsubscribe = NetInfo.addEventListener(async state => {
      console.log('Network state changed:', state.isConnected, state.isInternetReachable);
      
      // Skip first connection event (app startup)
      if (isFirstConnection) {
        isFirstConnection = false;
        return;
      }

      // If network becomes available, attempt sync
      if (state.isConnected && state.isInternetReachable) {
        console.log('Network available - attempting auto-sync');
        const [pendingFarms, pendingFarmers] = await Promise.all([
          this.getPendingCount(),
          this.getPendingFarmersCount(),
        ]);
        
        let farmResult = null;
        let farmerResult = null;

        if (pendingFarmers > 0) {
          console.log(`Found ${pendingFarmers} pending farmers - starting sync`);
          farmerResult = await this.syncAllFarmers();
        }

        if (pendingFarms > 0) {
          console.log(`Found ${pendingFarms} pending farms - starting sync`);
          farmResult = await this.syncAllFarms();
        }
        
        if (onSync && (farmResult || farmerResult)) {
          onSync({ farms: farmResult, farmers: farmerResult });
        }
      }
    });

    return unsubscribe;
  },

  /**
   * Manual retry for a single failed farm
   */
  async retryFailedFarm(offlineId) {
    try {
      const farms = await this.getOfflineFarms();
      const farm = farms.find(f => f.id === offlineId);
      
      if (!farm) {
        throw new Error('Farm not found');
      }

      if (farm.status !== 'failed') {
        throw new Error('Farm is not in failed state');
      }

      const connected = await this.isConnected();
      if (!connected) {
        throw new Error('No network connection');
      }

      return await this.syncSingleFarm(farm);
    } catch (error) {
      console.error('Error retrying farm:', error);
      throw error;
    }
  },

  /**
   * Clear all offline data (use with caution)
   */
  async clearAllOfflineData() {
    try {
      await AsyncStorage.removeItem(getFarmersKey());
      await AsyncStorage.removeItem(getFarmsKey());
      await AsyncStorage.removeItem(getOperationsKey());
      await AsyncStorage.removeItem(getSyncStatusKey());
      await AsyncStorage.removeItem(getLastSyncKey());
      // Also clean up any legacy global keys
      await AsyncStorage.removeItem('@offline_farmers');
      await AsyncStorage.removeItem('@offline_farms');
      await AsyncStorage.removeItem('@offline_operations');
      await AsyncStorage.removeItem('@sync_status');
      await AsyncStorage.removeItem('@last_sync');
      console.log('All offline data cleared');
    } catch (error) {
      console.error('Error clearing offline data:', error);
      throw error;
    }
  },

  /**
   * Save farmer data to offline queue
   */
  async saveFarmerOffline(farmerData) {
    try {
      const offlineId = `offline_farmer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const offlineFarmer = {
        id: offlineId,
        offlineId,
        ...farmerData,
        // Flat convenience fields for UI lists
        firstName: farmerData.personalInfo?.firstName || '',
        lastName: farmerData.personalInfo?.lastName || '',
        phone: farmerData.contactInfo?.phoneNumber || '',
        state: farmerData.contactInfo?.state || '',
        lga: farmerData.contactInfo?.localGovernment || '',
        status: 'pending',
        isOffline: true,
        timestamp: new Date().toISOString(),
        retryCount: 0,
        lastError: null,
      };

      const existingFarmers = await this.getOfflineFarmers();
      const updatedFarmers = [offlineFarmer, ...existingFarmers.filter(f => f.offlineId !== offlineId)];
      await AsyncStorage.setItem(getFarmersKey(), JSON.stringify(updatedFarmers));
      
      console.log('Farmer saved offline:', offlineId);
      return offlineFarmer;
    } catch (error) {
      console.error('Error saving farmer offline:', error);
      throw new Error('Failed to save farmer offline');
    }
  },

  /**
   * Get all offline farmers
   */
  async getOfflineFarmers() {
    try {
      const key = getFarmersKey();
      let farmersJson = await AsyncStorage.getItem(key);

      if (!farmersJson && key !== '@offline_farmers') {
        const legacyJson = await AsyncStorage.getItem('@offline_farmers');
        if (legacyJson) {
          farmersJson = legacyJson;
          await AsyncStorage.setItem(key, legacyJson);
          await AsyncStorage.removeItem('@offline_farmers');
        }
      }

      return farmersJson ? JSON.parse(farmersJson) : [];
    } catch (error) {
      console.error('Error getting offline farmers:', error);
      return [];
    }
  },

  /**
   * Get count of pending offline farmers
   */
  async getPendingFarmersCount() {
    try {
      const farmers = await this.getOfflineFarmers();
      return farmers.filter(f => f.status === 'pending' || f.status === 'failed').length;
    } catch (error) {
      console.error('Error getting pending farmers count:', error);
      return 0;
    }
  },

  /**
   * Remove synced farmer from offline queue
   */
  async removeOfflineFarmer(offlineId) {
    try {
      const key = getFarmersKey();
      const farmers = await this.getOfflineFarmers();
      const updated = farmers.filter(f => f.id !== offlineId && f.offlineId !== offlineId);
      await AsyncStorage.setItem(key, JSON.stringify(updated));
    } catch (error) {
      console.error('Error removing offline farmer:', error);
    }
  },

  /**
   * Sync a single farmer
   */
  async syncSingleFarmer(offlineFarmer) {
    try {
      const farmerData = offlineFarmer.farmerData || offlineFarmer;
      const createdFarmer = await farmerService.createFarmer(farmerData);
      await this.removeOfflineFarmer(offlineFarmer.id || offlineFarmer.offlineId);
      return { success: true, farmerId: createdFarmer.id };
    } catch (error) {
      console.error(`Error syncing farmer ${offlineFarmer.id}:`, error);
      // If error is 409 (already exists), remove from queue since it was already registered
      if (error?.status === 409 || error?.message?.includes('already exists')) {
        await this.removeOfflineFarmer(offlineFarmer.id || offlineFarmer.offlineId);
        return { success: true, farmerId: offlineFarmer.id, note: 'Already registered on server' };
      }
      return { success: false, farmerId: offlineFarmer.id, error: error.message };
    }
  },

  /**
   * Sync all pending offline farmers
   */
  async syncAllFarmers() {
    try {
      const connected = await this.isConnected();
      if (!connected) return { synced: 0, failed: 0 };

      const farmers = await this.getOfflineFarmers();
      const pending = farmers.filter(f => (f.status === 'pending' || f.status === 'failed') && (f.retryCount || 0) < 5);
      if (pending.length === 0) return { synced: 0, failed: 0 };

      let synced = 0;
      let failed = 0;

      for (const f of pending) {
        const res = await this.syncSingleFarmer(f);
        if (res.success) {
          synced++;
        } else {
          failed++;
        }
      }

      return { synced, failed };
    } catch (error) {
      console.error('Error syncing all farmers:', error);
      return { synced: 0, failed: 0 };
    }
  },

  /**
   * Save a generic offline operation (updates, deletes, etc.)
   */
  async saveOfflineOperation(type, entityType, data) {
    try {
      const key = getOperationsKey();
      const operations = await this.getOfflineOperations();
      
      const operation = {
        id: `op_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type, // 'create', 'update', 'delete'
        entityType, // 'farmer', 'farm'
        data,
        timestamp: new Date().toISOString(),
        status: 'pending',
        retryCount: 0,
        lastError: null,
      };

      operations.push(operation);
      await AsyncStorage.setItem(key, JSON.stringify(operations));
      
      console.log('Offline operation saved:', operation.id);
      return operation;
    } catch (error) {
      console.error('Error saving offline operation:', error);
      throw error;
    }
  },

  /**
   * Get all offline operations
   */
  async getOfflineOperations() {
    try {
      const key = getOperationsKey();
      let json = await AsyncStorage.getItem(key);
      if (!json && key !== '@offline_operations') {
        const legacy = await AsyncStorage.getItem('@offline_operations');
        if (legacy) {
          json = legacy;
          await AsyncStorage.setItem(key, legacy);
          await AsyncStorage.removeItem('@offline_operations');
        }
      }
      return json ? JSON.parse(json) : [];
    } catch (error) {
      console.error('Error getting offline operations:', error);
      return [];
    }
  },

  /**
   * Get total pending count (farms + operations)
   */
  async getTotalPendingCount() {
    const farms = await this.getOfflineFarms();
    const operations = await this.getOfflineOperations();
    
    const pendingFarms = farms.filter(f => f.status === 'pending').length;
    const pendingOps = operations.filter(op => op.status === 'pending').length;
    
    return pendingFarms + pendingOps;
  },

  /**
   * Sync all pending items (farms + operations)
   */
  async syncAll() {
    console.log('🔄 Starting comprehensive sync...');
    
    const results = {
      farms: await this.syncAllFarms(),
      operations: await this.syncAllOperations(),
    };
    
    console.log('✅ Comprehensive sync completed:', results);
    return results;
  },

  /**
   * Sync all pending operations
   */
  async syncAllOperations() {
    try {
      const operations = await this.getOfflineOperations();
      const pending = operations.filter(op => op.status === 'pending');
      
      if (pending.length === 0) {
        console.log('No pending operations to sync');
        return { synced: 0, failed: 0 };
      }

      console.log(`Syncing ${pending.length} pending operations...`);
      
      let synced = 0;
      let failed = 0;

      for (const operation of pending) {
        try {
          await this.syncSingleOperation(operation);
          synced++;
        } catch (error) {
          console.error(`Failed to sync operation ${operation.id}:`, error);
          failed++;
        }
      }

      return { synced, failed };
    } catch (error) {
      console.error('Error syncing operations:', error);
      return { synced: 0, failed: 0 };
    }
  },

  /**
   * Sync a single operation
   */
  async syncSingleOperation(operation) {
    try {
      console.log('Syncing operation:', operation);
      
      // Explicit error for unsupported operations instead of faking success
      throw new Error(`Unsupported offline operation handler for ${operation.entityType}:${operation.type}`);
    } catch (error) {
      console.error('Error syncing operation:', error);
      
      // Mark as failed
      const operations = await this.getOfflineOperations();
      const updated = operations.map(op =>
        op.id === operation.id
          ? { 
              ...op, 
              status: 'failed', 
              retryCount: (op.retryCount || 0) + 1, 
              lastError: error.message,
            }
          : op
      );
      
      await AsyncStorage.setItem(getOperationsKey(), JSON.stringify(updated));
      throw error;
    }
  },
};

