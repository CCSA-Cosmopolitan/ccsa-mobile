import brand from '../../theme/brand';
import React, { useState } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCorrectionStore } from '../../store/correctionStore';
import StateSelect from '../../components/common/StateSelect';
import LGASelect from '../../components/common/LGASelect';
import WardSelect from '../../components/common/WardSelect';
import PollingUnitSelect from '../../components/common/PollingUnitSelect';
import type { CorrectionFarmerSummary } from '../../types/correction';

const PRIMARY = brand.colors.primary;
const CARD_BG = brand.colors.white;

// ─── Status badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const colour =
    status === 'Verified'
      ? { bg: brand.colors.successSoft, text: '#166534' }
      : status === 'Rejected'
      ? { bg: brand.colors.errorSoft, text: '#991b1b' }
      : { bg: '#dbeafe', text: '#1e40af' };
  return (
    <View
      style={{
        backgroundColor: colour.bg,
        borderRadius: 12,
        paddingHorizontal: 8,
        paddingVertical: 2,
        alignSelf: 'flex-start',
      }}
    >
      <Text style={{ color: colour.text, fontSize: 13, fontWeight: '600' }}>
        {status}
      </Text>
    </View>
  );
}

// ─── Farmer row card ──────────────────────────────────────────────────────────

function FarmerCard({
  item,
  onPress,
}: {
  item: CorrectionFarmerSummary;
  onPress: () => void;
}) {
  const name = [item.firstName, item.middleName, item.lastName]
    .filter(Boolean)
    .join(' ');
  const location = [item.lga, item.state].filter(Boolean).join(', ');

  return (
    <TouchableOpacity accessibilityRole="button" hitSlop={12}
      onPress={onPress}
      activeOpacity={0.75}
      style={{
        backgroundColor: CARD_BG,
        borderRadius: 12,
        padding: 14,
        marginBottom: 10,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
      }}
    >
      {/* Avatar */}
      <View
        style={{
          width: 42,
          height: 42,
          borderRadius: 21,
          backgroundColor: '#dbeafe',
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 12,
        }}
      >
        <Text style={{ color: PRIMARY, fontWeight: '700', fontSize: 16 }}>
          {item.firstName?.[0] ?? '?'}
        </Text>
      </View>

      {/* Info */}
      <View style={{ flex: 1 }}>
        <Text
          style={{ fontWeight: '700', fontSize: 15, color: brand.colors.text, marginBottom: 2 }}
          numberOfLines={1}
        >
          {name}
        </Text>
        <Text style={{ fontSize: 13, color: brand.colors.darkGray, marginBottom: 4 }} numberOfLines={1}>
          NIN: {item.nin} · {item.phone}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <StatusBadge status={item.status} />
          {location ? (
            <Text style={{ fontSize: 13, color: brand.colors.gray }} numberOfLines={1}>
              {location}
            </Text>
          ) : null}
        </View>
      </View>

      <Ionicons name="chevron-forward" size={16} color={brand.colors.lightGray} style={{ marginLeft: 6 }} />
    </TouchableOpacity>
  );
}

// ─── Filter panel ─────────────────────────────────────────────────────────────

function FilterPanel() {
  const { filter, setFilter } = useCorrectionStore();
  const [showAdvanced, setShowAdvanced] = useState(false);

  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
      {/* Name / quick search */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: CARD_BG,
          borderRadius: 10,
          paddingHorizontal: 12,
          height: 44,
          marginBottom: 8,
          borderWidth: 1,
          borderColor: brand.colors.lightGray,
        }}
      >
        <Ionicons name="search-outline" size={18} color={brand.colors.gray} style={{ marginRight: 8 }} />
        <TextInput
          style={{ flex: 1, fontSize: 14, color: brand.colors.text }}
          placeholder="Search by name or phone…"
          placeholderTextColor={brand.colors.gray}
          value={filter.search}
          onChangeText={(v) => setFilter({ search: v })}
          returnKeyType="search"
        />
        {filter.search ? (
          <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Clear search" onPress={() => setFilter({ search: '' })}>
            <Ionicons name="close-circle" size={18} color={brand.colors.gray} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* NIN / BVN row */}
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
        {(['nin', 'bvn'] as const).map((field) => (
          <View
            key={field}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: CARD_BG,
              borderRadius: 10,
              paddingHorizontal: 10,
              height: 44,
              borderWidth: 1,
              borderColor: brand.colors.lightGray,
            }}
          >
            <TextInput
              style={{ flex: 1, fontSize: 13, color: brand.colors.text }}
              placeholder={field.toUpperCase()}
              placeholderTextColor={brand.colors.gray}
              value={filter[field]}
              onChangeText={(v) => setFilter({ [field]: v })}
              keyboardType="number-pad"
              autoCapitalize="none"
            />
            {filter[field] ? (
              <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Clear search" onPress={() => setFilter({ [field]: '' })}>
                <Ionicons name="close-circle" size={16} color={brand.colors.gray} />
              </TouchableOpacity>
            ) : null}
          </View>
        ))}
      </View>

      {/* Advanced toggle */}
      <TouchableOpacity accessibilityRole="button" hitSlop={12}
        onPress={() => setShowAdvanced((v) => !v)}
        style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}
        activeOpacity={0.7}
      >
        <Ionicons
          name={showAdvanced ? 'chevron-up' : 'chevron-down'}
          size={14}
          color="#4f46e5"
        />
        <Text style={{ fontSize: 13, color: '#4f46e5', fontWeight: '600', marginLeft: 4 }}>
          {showAdvanced ? 'Hide location filters' : 'Filter by location'}
        </Text>
      </TouchableOpacity>

      {showAdvanced && (
        <View style={{ gap: 8, marginBottom: 8 }}>
          <StateSelect
            selectedValue={filter.state}
            onValueChange={(v: string) => setFilter({ state: v, lga: '', ward: '', pollingUnit: '' })}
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
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function FarmerSearchScreen({ navigation }: { navigation: any }) {
  const { results, searching, searchError, pagination, hasSearched, search, loadNextPage, resetFilter } =
    useCorrectionStore();

  const handleSearch = () => search(1);

  const handleSelect = (item: CorrectionFarmerSummary) => {
    navigation.navigate('CorrectionDetail', { farmerId: item.id });
  };

  const isFiltersEmpty =
    !useCorrectionStore.getState().filter.search &&
    !useCorrectionStore.getState().filter.nin &&
    !useCorrectionStore.getState().filter.bvn &&
    !useCorrectionStore.getState().filter.state;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: brand.colors.infoSoft }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" backgroundColor={brand.colors.white} />

      {/* Header */}
      <View
        style={{
          backgroundColor: PRIMARY,
          paddingTop: 16,
          paddingBottom: 16,
          paddingHorizontal: 20,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Back" onPress={() => navigation.goBack()} style={{ marginRight: 12 }}>
            <Ionicons name="arrow-back" size={22} color={brand.colors.white} />
          </TouchableOpacity>
          <Text style={{ color: brand.colors.white, fontSize: 18, fontWeight: '700' }}>
            Data Correction
          </Text>
        </View>
        <TouchableOpacity accessibilityRole="button" hitSlop={12}
          onPress={() => navigation.navigate('AgentProfile')}
          style={{ padding: 4 }}
        >
          <Ionicons name="person-circle-outline" size={26} color={brand.colors.white} />
        </TouchableOpacity>
      </View>

      <FilterPanel />

      {/* Search / Reset row */}
      <View style={{ flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 12 }}>
        <TouchableOpacity accessibilityRole="button" hitSlop={12}
          onPress={handleSearch}
          disabled={searching}
          style={{
            flex: 1,
            backgroundColor: PRIMARY,
            borderRadius: 10,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
            opacity: searching ? 0.7 : 1,
          }}
        >
          {searching ? (
            <ActivityIndicator color={brand.colors.white} size="small" />
          ) : (
            <>
              <Ionicons name="search" size={16} color={brand.colors.white} style={{ marginRight: 6 }} />
              <Text style={{ color: brand.colors.white, fontWeight: '700', fontSize: 14 }}>Search</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity accessibilityRole="button" hitSlop={12}
          onPress={resetFilter}
          style={{
            width: 44,
            height: 44,
            backgroundColor: brand.colors.lightGray,
            borderRadius: 10,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="refresh" size={18} color={brand.colors.darkGray} />
        </TouchableOpacity>
      </View>

      {/* Results */}
      {searchError ? (
        <View style={{ alignItems: 'center', paddingTop: 40, paddingHorizontal: 32 }}>
          <Ionicons name="warning-outline" size={40} color="#f87171" />
          <Text style={{ color: brand.colors.error, fontSize: 14, marginTop: 10, textAlign: 'center' }}>
            {searchError}
          </Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
          renderItem={({ item }) => (
            <FarmerCard item={item} onPress={() => handleSelect(item)} />
          )}
          onEndReached={loadNextPage}
          onEndReachedThreshold={0.3}
          ListFooterComponent={
            pagination && pagination.page < pagination.pages && searching ? (
              <ActivityIndicator color={PRIMARY} style={{ padding: 16 }} />
            ) : null
          }
          ListEmptyComponent={
            hasSearched && !searching ? (
              <View style={{ alignItems: 'center', paddingTop: 60 }}>
                <Ionicons name="people-outline" size={48} color={brand.colors.lightGray} />
                <Text style={{ color: brand.colors.gray, fontSize: 14, marginTop: 12 }}>
                  No farmers found
                </Text>
              </View>
            ) : !hasSearched ? (
              <View style={{ alignItems: 'center', paddingTop: 60 }}>
                <Ionicons name="search-outline" size={48} color={brand.colors.lightGray} />
                <Text style={{ color: brand.colors.gray, fontSize: 14, marginTop: 12, textAlign: 'center' }}>
                  Set filters above and tap Search
                </Text>
              </View>
            ) : null
          }
        />
      )}

      {/* Result count */}
      {pagination && results.length > 0 && (
        <View style={{ paddingHorizontal: 20, paddingBottom: 8 }}>
          <Text style={{ fontSize: 13, color: brand.colors.gray }}>
            Showing {results.length} of {pagination.total} farmers
          </Text>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
