import brand from '../../theme/brand';
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useCorrectionStore } from '../../store/correctionStore';
import StateSelect from '../../components/common/StateSelect';
import LGASelect from '../../components/common/LGASelect';
import WardSelect from '../../components/common/WardSelect';
import PollingUnitSelect from '../../components/common/PollingUnitSelect';
import type { CorrectionFarmerSummary } from '../../types/correction';

const PRIMARY = brand.colors.primary;

function StatusBadge({ status }: { status: string }) {
  const colour =
    status === 'Verified'
      ? { bg: '#ecfdf5', text: '#047857' }
      : status === 'Rejected'
      ? { bg: '#fef2f2', text: '#b91c1c' }
      : { bg: '#eff6ff', text: PRIMARY };
  return (
    <View style={[styles.badge, { backgroundColor: colour.bg }]}>
      <Text style={[styles.badgeText, { color: colour.text }]}>{status || 'Enrolled'}</Text>
    </View>
  );
}

function FarmerCard({
  item,
  onPress,
}: {
  item: CorrectionFarmerSummary;
  onPress: () => void;
}) {
  const name = [item.firstName, item.middleName, item.lastName].filter(Boolean).join(' ');
  const location = [item.ward, item.lga, item.state].filter(Boolean).join(', ');

  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={onPress}
      activeOpacity={0.75}
      style={styles.card}
    >
      <View style={styles.cardTop}>
        <Text style={styles.cardName} numberOfLines={1}>
          {name || 'Unnamed Farmer'}
        </Text>
        <StatusBadge status={item.status} />
      </View>

      <View style={styles.metaRow}>
        <Ionicons name="card-outline" size={14} color="#64748b" />
        <Text style={styles.metaText} numberOfLines={1}>
          NIN: {item.nin || '—'}
        </Text>
        <Text style={styles.dot}>·</Text>
        <Ionicons name="call-outline" size={14} color="#64748b" />
        <Text style={styles.metaText} numberOfLines={1}>
          {item.phone || '—'}
        </Text>
      </View>

      <View style={styles.cardBottom}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 }}>
          <Ionicons name="location-outline" size={14} color="#64748b" />
          <Text style={styles.locationText} numberOfLines={1}>
            {location || 'Location not set'}
          </Text>
        </View>
        <View style={styles.reviewAction}>
          <Text style={styles.reviewActionText}>Review</Text>
          <Ionicons name="chevron-forward" size={15} color={PRIMARY} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function FarmerSearchScreen({ navigation }: { navigation: any }) {
  const {
    results,
    searching,
    searchError,
    pagination,
    hasSearched,
    filter,
    setFilter,
    search,
    loadNextPage,
    resetFilter,
  } = useCorrectionStore();

  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (!hasSearched) {
      void search(1);
    }
  }, []);

  const handleSearch = () => void search(1);

  const activeFilterCount = [
    filter.nin,
    filter.bvn,
    filter.state,
    filter.lga,
    filter.ward,
    filter.pollingUnit,
  ].filter(Boolean).length;

  const canGoBack = typeof navigation?.canGoBack === 'function' && navigation.canGoBack();

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Clean White Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={canGoBack ? 'Back' : 'Menu'}
            hitSlop={12}
            onPress={() => {
              if (canGoBack) navigation.goBack();
              else if (typeof navigation?.openDrawer === 'function') navigation.openDrawer();
            }}
            style={styles.iconBtn}
          >
            <Ionicons name={canGoBack ? 'arrow-back' : 'menu'} size={22} color={PRIMARY} />
          </TouchableOpacity>
          <View>
            <Text style={styles.topTitle}>Data Correction</Text>
            <Text style={styles.topSubtitle}>Inspect, edit, or return records to agents</Text>
          </View>
        </View>

        <View style={styles.topBarRight}>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => navigation.navigate('EnrollmentReviews')}
            style={styles.inboxPill}
          >
            <Ionicons name="mail-unread-outline" size={15} color={PRIMARY} />
            <Text style={styles.inboxPillText}>Inbox</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            hitSlop={10}
            onPress={() => navigation.navigate('AgentProfile')}
            style={styles.iconBtn}
          >
            <Ionicons name="person-circle-outline" size={24} color={PRIMARY} />
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Search & Collapsible Filter Card */}
        <View style={styles.searchCard}>
          <View style={styles.searchRow}>
            <View style={styles.searchInputWrap}>
              <Ionicons name="search-outline" size={18} color="#64748b" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search farmer name or phone..."
                placeholderTextColor="#94a3b8"
                value={filter.search}
                onChangeText={(v) => setFilter({ search: v })}
                returnKeyType="search"
                onSubmitEditing={handleSearch}
              />
              {filter.search ? (
                <TouchableOpacity onPress={() => setFilter({ search: '' })} hitSlop={10}>
                  <Ionicons name="close-circle" size={18} color="#94a3b8" />
                </TouchableOpacity>
              ) : null}
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              onPress={handleSearch}
              disabled={searching}
              style={[styles.searchBtn, searching && { opacity: 0.7 }]}
            >
              {searching ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Text style={styles.searchBtnText}>Search</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.filterToggleRow}>
            <TouchableOpacity
              onPress={() => setShowFilters((v) => !v)}
              style={styles.filterToggleBtn}
            >
              <Ionicons name="options-outline" size={15} color={PRIMARY} />
              <Text style={styles.filterToggleText}>
                {showFilters ? 'Hide filters' : 'Location, NIN & BVN filters'}
                {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </Text>
              <Ionicons
                name={showFilters ? 'chevron-up' : 'chevron-down'}
                size={15}
                color={PRIMARY}
              />
            </TouchableOpacity>

            {(activeFilterCount > 0 || filter.search) && (
              <TouchableOpacity
                onPress={() => {
                  resetFilter();
                  setTimeout(() => void search(1), 50);
                }}
              >
                <Text style={styles.resetText}>Reset</Text>
              </TouchableOpacity>
            )}
          </View>

          {showFilters && (
            <View style={{ gap: 8, marginTop: 10 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {(['nin', 'bvn'] as const).map((field) => (
                  <View key={field} style={styles.smallInputWrap}>
                    <TextInput
                      style={styles.smallInput}
                      placeholder={field.toUpperCase()}
                      placeholderTextColor="#94a3b8"
                      value={filter[field]}
                      onChangeText={(v) => setFilter({ [field]: v })}
                      keyboardType="number-pad"
                      autoCapitalize="none"
                    />
                  </View>
                ))}
              </View>
              <StateSelect
                selectedValue={filter.state}
                onValueChange={(v: string) =>
                  setFilter({ state: v, lga: '', ward: '', pollingUnit: '' })
                }
                placeholder="Select State"
                error={null}
              />
              <LGASelect
                selectedState={filter.state}
                selectedValue={filter.lga}
                onValueChange={(v: string) => setFilter({ lga: v, ward: '', pollingUnit: '' })}
                placeholder="Select LGA"
                error={null}
              />
              <WardSelect
                selectedState={filter.state}
                selectedLGA={filter.lga}
                selectedValue={filter.ward}
                onValueChange={(v: string) => setFilter({ ward: v, pollingUnit: '' })}
                placeholder="Select Ward"
                error={null}
              />
              <PollingUnitSelect
                selectedState={filter.state}
                selectedLGA={filter.lga}
                selectedWard={filter.ward}
                selectedValue={filter.pollingUnit}
                onValueChange={(v: string) => setFilter({ pollingUnit: v })}
                placeholder="Select Polling Unit"
                error={null}
              />
            </View>
          )}
        </View>

        {/* Count Bar */}
        {pagination && results.length > 0 && (
          <View style={styles.countBar}>
            <Text style={styles.countText}>
              Showing {results.length} of {pagination.total.toLocaleString()} farmers
            </Text>
          </View>
        )}

        {/* Results */}
        {searchError ? (
          <View style={styles.emptyWrap}>
            <Ionicons name="alert-circle-outline" size={40} color="#dc2626" />
            <Text style={styles.errorText}>{searchError}</Text>
          </View>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
            renderItem={({ item }) => (
              <FarmerCard
                item={item}
                onPress={() => navigation.navigate('CorrectionDetail', { farmerId: item.id })}
              />
            )}
            onEndReached={loadNextPage}
            onEndReachedThreshold={0.3}
            ListFooterComponent={
              pagination && pagination.page < pagination.pages && searching ? (
                <ActivityIndicator color={PRIMARY} style={{ padding: 16 }} />
              ) : null
            }
            ListEmptyComponent={
              searching ? (
                <View style={styles.emptyWrap}>
                  <ActivityIndicator size="large" color={PRIMARY} />
                  <Text style={styles.emptyText}>Loading farmer records...</Text>
                </View>
              ) : (
                <View style={styles.emptyWrap}>
                  <Ionicons name="people-outline" size={42} color="#94a3b8" />
                  <Text style={styles.emptyText}>No matching farmers found</Text>
                </View>
              )
            }
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  topBar: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: PRIMARY,
  },
  topSubtitle: {
    fontSize: 12,
    color: '#64748b',
  },
  inboxPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  inboxPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: PRIMARY,
  },
  searchCard: {
    backgroundColor: '#ffffff',
    margin: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 44,
    gap: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0f172a',
  },
  searchBtn: {
    backgroundColor: PRIMARY,
    borderRadius: 10,
    paddingHorizontal: 16,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  filterToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  filterToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  filterToggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: PRIMARY,
  },
  resetText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#dc2626',
  },
  smallInputWrap: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 42,
    justifyContent: 'center',
  },
  smallInput: {
    fontSize: 13,
    color: '#0f172a',
  },
  countBar: {
    paddingHorizontal: 18,
    paddingBottom: 8,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 8,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  metaText: {
    fontSize: 13,
    color: '#475569',
  },
  dot: {
    color: '#94a3b8',
    marginHorizontal: 2,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  locationText: {
    fontSize: 12,
    color: '#64748b',
    flex: 1,
  },
  reviewAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  reviewActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: PRIMARY,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingTop: 56,
    paddingHorizontal: 24,
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
  errorText: {
    fontSize: 14,
    color: '#b91c1c',
    textAlign: 'center',
  },
});
