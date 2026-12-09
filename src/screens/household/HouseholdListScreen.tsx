import brand from '../../theme/brand';
import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, ActivityIndicator, RefreshControl, StyleSheet, Alert, StatusBar, Image } from 'react-native';
import { SafeAreaView } from '../../components/ui/SafeArea';
import { Ionicons } from '@expo/vector-icons';
import { householdService, HouseholdRecord } from '../../services/householdService';
import { formatPollingUnit } from '../../utils/textUtils';
import { Notice } from '../../components/ui/kit';

export default function HouseholdListScreen({ navigation }: { navigation: any }) {
  const [households, setHouseholds] = useState<HouseholdRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalRecords, setTotalRecords] = useState(0);
  const [todayCount, setTodayCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [search, setSearch] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadInitialHouseholds();
    });
    return unsubscribe;
  }, [navigation]);

  // Reload when search changes
  useEffect(() => {
    const timer = setTimeout(() => {
      loadInitialHouseholds();
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const loadInitialHouseholds = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const res = await householdService.getPaginatedHouseholds({
        page: 1,
        limit: 20,
        search,
        forceRefresh: true,
      });

      setHouseholds(res.households);
      setTotalRecords(res.total);
      setTodayCount(res.todayCount);
      setPendingCount(res.pendingCount);
      setHasMore(res.hasMore);
      setPage(1);
    } catch (e) {
      setLoadError('Could not refresh households. Existing records remain available. Check your connection and retry.');
      console.error('Error loading initial households:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore || loading || refreshing) return;

    try {
      setLoadingMore(true);
      const nextPage = page + 1;
      const res = await householdService.getPaginatedHouseholds({
        page: nextPage,
        limit: 20,
        search,
      });

      if (res.households.length > 0) {
        setHouseholds((prev) => {
          const existingKeys = new Set(prev.map((h) => h.offlineId || h.id || h.houseNumber));
          const newUnique = res.households.filter(
            (h) => !existingKeys.has(h.offlineId || h.id || h.houseNumber)
          );
          return [...prev, ...newUnique];
        });
        setPage(nextPage);
        setHasMore(res.hasMore);
        setTotalRecords(res.total);
      } else {
        setHasMore(false);
      }
    } catch (e) {
      setLoadError('Could not load the next page. Retry to refresh the registry.');
      console.error('Error loading more households:', e);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleManualSync = async () => {
    try {
      setSyncing(true);
      const result = await householdService.syncHouseholds();
      Alert.alert(
        'Sync Complete',
        `Synced: ${result.synced} records${result.failed > 0 ? ` | Failed: ${result.failed}` : ''}`
      );
      loadInitialHouseholds();
    } catch (e: any) {
      Alert.alert('Sync Error', e.message || 'Could not sync records');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={brand.colors.white} />

      {/* ── Top App Bar ── */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Household Registry</Text>
            <Text style={styles.subtitle}>Field Operations & Dwelling Records</Text>
          </View>
          <View style={styles.headerActions}><TouchableOpacity accessibilityRole="button" accessibilityLabel="My corrections" onPress={()=>navigation.navigate('EnrollmentReviews')} style={{padding:8}}><Ionicons name="create-outline" size={22} color={brand.colors.primary}/></TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" hitSlop={12}
              onPress={handleManualSync}
              disabled={syncing}
              style={[styles.syncBtn, syncing && { opacity: 0.6 }]}
            >
              {syncing ? (
                <ActivityIndicator size="small" color={brand.colors.primary} />
              ) : (
                <>
                  <Ionicons name="cloud-upload-outline" size={16} color={brand.colors.primary} style={{ marginRight: 4 }} />
                  <Text style={styles.syncBtnText}>Sync</Text>
                </>
              )}
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" hitSlop={12}
              style={styles.addButton}
              onPress={() => navigation.navigate('HouseholdCapture')}
            >
              <Ionicons name="add" size={18} color={brand.colors.white} />
              <Text style={styles.addButtonText}>Enroll</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Mini Performance Header ── */}
        <View style={styles.perfHeader}>
          <View style={styles.perfCard}>
            <View style={styles.perfIconBox}>
              <Ionicons name="home" size={16} color={brand.colors.primary} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.perfValue} numberOfLines={1}>{totalRecords}</Text>
              <Text style={styles.perfLabel} numberOfLines={1}>Enrolled</Text>
            </View>
          </View>

          <View style={styles.perfCard}>
            <View style={[styles.perfIconBox, { backgroundColor: brand.colors.successSoft }]}>
              <Ionicons name="today" size={16} color={brand.colors.success} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.perfValue, { color: brand.colors.success }]} numberOfLines={1}>{todayCount}</Text>
              <Text style={styles.perfLabel} numberOfLines={1}>Today</Text>
            </View>
          </View>

          <TouchableOpacity accessibilityRole="button" hitSlop={12}
            style={[styles.perfCard, pendingCount > 0 && { borderColor: '#fde68a', backgroundColor: brand.colors.warningSoft }]}
            onPress={pendingCount > 0 ? handleManualSync : undefined}
            activeOpacity={pendingCount > 0 ? 0.7 : 1}
          >
            <View style={[styles.perfIconBox, pendingCount > 0 ? { backgroundColor: brand.colors.warningSoft } : { backgroundColor: brand.colors.successSoft }]}>
              <Ionicons
                name={pendingCount > 0 ? 'time-outline' : 'checkmark-circle'}
                size={16}
                color={pendingCount > 0 ? brand.colors.warning : brand.colors.success}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.perfValue, pendingCount > 0 ? { color: brand.colors.warning } : { color: brand.colors.success }]} numberOfLines={1}>
                {pendingCount}
              </Text>
              <Text style={styles.perfLabel} numberOfLines={1}>{pendingCount > 0 ? 'Offline' : 'Synced'}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {loadError ? <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}><Notice tone="error" title="Households could not be refreshed" message={loadError} action={loadInitialHouseholds} /></View> : null}
      {/* ── Search Bar ── */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={20} color={brand.colors.gray} style={styles.searchIcon} />
          <TextInput
            placeholder="Search house code, leader name, NIN or ward…"
            placeholderTextColor={brand.colors.gray}
            value={search}
            onChangeText={setSearch}
            style={styles.searchInput}
          />
          {search.length > 0 && (
            <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Clear search" onPress={() => setSearch('')} style={{ padding: 4 }}>
              <Ionicons name="close-circle" size={18} color={brand.colors.gray} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── List Content with Instagram-style Endless Scroll ── */}
      {loading && households.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={brand.colors.primary} />
          <Text style={{ marginTop: 12, color: brand.colors.darkGray, fontSize: 14 }}>
            Loading household registry...
          </Text>
        </View>
      ) : (
        <FlatList
          data={households}
          keyExtractor={(item) => item.offlineId || item.id || item.houseNumber}
          contentContainerStyle={styles.listContent}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews={true}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadInitialHouseholds();
              }}
            />
          }
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={brand.colors.primary} />
                <Text style={styles.footerLoaderText}>Loading more households...</Text>
              </View>
            ) : !hasMore && households.length > 0 ? (
              <View style={styles.footerEnd}>
                <Text style={styles.footerEndText}>✓ All {totalRecords} households loaded</Text>
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="home-outline" size={64} color={brand.colors.lightGray} />
              <Text style={styles.emptyTitle}>No Households Found</Text>
              <Text style={styles.emptySub}>
                {search
                  ? 'No households match your search query.'
                  : 'Start capturing households with NIN verification & GPS.'}
              </Text>
              {!search && (
                <TouchableOpacity accessibilityRole="button" hitSlop={12}
                  style={styles.emptyButton}
                  onPress={() => navigation.navigate('HouseholdCapture')}
                >
                  <Ionicons name="add" size={18} color={brand.colors.white} style={{ marginRight: 6 }} />
                  <Text style={styles.emptyButtonText}>Capture Household</Text>
                </TouchableOpacity>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity accessibilityRole="button" hitSlop={12}
              style={styles.card}
              onPress={() => navigation.navigate('HouseholdDetails', { household: item })}
              activeOpacity={0.7}
            >
              <View style={styles.cardHeader}>
                {item.headPhotoUrl ? (
                  <Image source={{ uri: item.headPhotoUrl }} style={styles.avatarImg} />
                ) : (
                  <View style={styles.avatarBox}>
                    <Text style={styles.avatarText}>
                      {(item.headFirstName?.[0] || 'H') + (item.headLastName?.[0] || 'H')}
                    </Text>
                  </View>
                )}

                <View style={{ flex: 1 }}>
                  <Text style={styles.houseNumber}>{item.houseNumber}</Text>
                  <Text style={styles.leaderName}>
                    {item.headFirstName} {item.headLastName}
                  </Text>
                  <Text style={styles.contactDetails}>
                    {item.headPhone || 'No phone'} • NIN: {item.headNin || 'N/A'}
                  </Text>
                </View>

                <View
                  style={[
                    styles.syncBadge,
                    item.status === 'synced' ? styles.syncedBadge : styles.pendingBadge,
                  ]}
                >
                  <Ionicons
                    name={item.status === 'synced' ? 'checkmark-circle' : 'time-outline'}
                    size={11}
                    color={item.status === 'synced' ? brand.colors.success : brand.colors.warning}
                  />
                  <Text
                    style={[
                      styles.syncText,
                      item.status === 'synced' ? styles.syncedText : styles.pendingText,
                    ]}
                  >
                    {item.status === 'synced' ? 'SYNCED' : 'OFFLINE'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={brand.colors.gray} style={{ marginLeft: 6 }} />
              </View>

              <View style={styles.cardDivider} />

              <View style={styles.cardDetails}>
                <View style={styles.detailRow}>
                  <Ionicons name="location-outline" size={14} color={brand.colors.darkGray} />
                  <Text style={styles.detailText}>
                    {[item.ward, item.lga, item.state].filter(Boolean).join(', ')} • PU: {formatPollingUnit(item.pollingUnit)}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Ionicons name="people-outline" size={14} color={brand.colors.darkGray} />
                  <Text style={styles.detailText}>
                    {item.totalHouseholdMembers} Residents ({item.wivesCount} Spouses, {item.childrenCount} Children)
                  </Text>
                </View>

                {item.hasPUE && (
                  <View style={[styles.detailRow, { marginTop: 4 }]}>
                    <Ionicons name="flash" size={14} color={brand.colors.warning} />
                    <Text style={[styles.detailText, { color: brand.colors.warning, fontWeight: '600' }]}>
                      PUE Business: {item.pueType || 'Active'}
                    </Text>
                  </View>
                )}
              </View>

              {/* Telco pills */}
              {((item.telcoProviders && item.telcoProviders.length > 0) || item.networkType) && (
                <View style={styles.telcoRow}>
                  {(item.telcoProviders || []).map((t) => (
                    <View key={t} style={styles.telcoPill}>
                      <Text style={styles.telcoPillText}>{t}</Text>
                    </View>
                  ))}
                  {item.networkType && (
                    <View style={[styles.telcoPill, { backgroundColor: brand.colors.infoSoft }]}>
                      <Text style={[styles.telcoPillText, { color: brand.colors.darkGray }]}>{item.networkType}</Text>
                    </View>
                  )}
                </View>
              )}
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: brand.colors.offWhite,
  },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: brand.colors.lightGray,
    backgroundColor: brand.colors.offWhite,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: brand.colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: brand.colors.darkGray,
    marginTop: 4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: brand.colors.infoSoft,
    borderWidth: 1,
    borderColor: '#bae6fd',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  syncBtnText: {
    color: brand.colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: brand.colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  addButtonText: {
    color: brand.colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  perfHeader: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  perfCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: brand.colors.white,
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 10,
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  perfIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: brand.colors.infoSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  perfValue: {
    fontSize: 15,
    fontWeight: '800',
    color: brand.colors.text,
    lineHeight: 18,
  },
  perfLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: brand.colors.darkGray,
    marginTop: 1,
  },
  footerLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 8,
  },
  footerLoaderText: {
    fontSize: 13,
    color: brand.colors.darkGray,
    fontWeight: '500',
  },
  footerEnd: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  footerEndText: {
    fontSize: 13,
    color: brand.colors.gray,
    fontWeight: '500',
  },
  searchContainer: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    backgroundColor: brand.colors.white,
    borderBottomWidth: 1,
    borderBottomColor: brand.colors.lightGray,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: brand.colors.offWhite,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 15,
    color: brand.colors.text,
  },
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: brand.colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: brand.colors.infoSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarImg: {
    width: 44,
    height: 44,
    borderRadius: 10,
    marginRight: 12,
    borderWidth: 1.5,
    borderColor: brand.colors.primary,
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: brand.colors.primary,
  },
  houseNumber: {
    fontSize: 15,
    fontWeight: '800',
    color: brand.colors.primary,
  },
  leaderName: {
    fontSize: 15,
    fontWeight: '700',
    color: brand.colors.text,
    marginTop: 1,
  },
  contactDetails: {
    fontSize: 13,
    color: brand.colors.darkGray,
    marginTop: 2,
  },
  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
    marginLeft: 8,
  },
  syncedBadge: {
    backgroundColor: brand.colors.successSoft,
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  pendingBadge: {
    backgroundColor: brand.colors.warningSoft,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  syncText: {
    fontSize: 13,
    fontWeight: '800',
  },
  syncedText: {
    color: brand.colors.success,
  },
  pendingText: {
    color: brand.colors.warning,
  },
  cardDivider: {
    height: 1,
    backgroundColor: brand.colors.infoSoft,
    marginVertical: 12,
  },
  cardDetails: {
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 13,
    color: brand.colors.darkGray,
  },
  telcoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: brand.colors.infoSoft,
  },
  telcoPill: {
    backgroundColor: brand.colors.lightGray,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  telcoPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: brand.colors.text,
    marginTop: 16,
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 14,
    color: brand.colors.darkGray,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: brand.colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },
  emptyButtonText: {
    color: brand.colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
});
