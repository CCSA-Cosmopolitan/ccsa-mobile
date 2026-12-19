import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  FlatList,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API_CONFIG from '../config/api';
import brand from '../theme/brand';

const fields = ['state', 'lga', 'ward', 'pollingUnit'] as const;
const keys = ['states', 'lgas', 'wards', 'pollingUnits'] as const;
const labels = ['State', 'Local Government (LGA)', 'Ward', 'Polling Unit'] as const;

type FieldKey = (typeof fields)[number];

export default function ReviewLocationPicker({
  value,
  onChange,
}: {
  value: Record<string, string>;
  onChange: (v: Record<string, string>) => void;
}) {
  const [options, setOptions] = useState<Record<string, { id: string; name: string }[]>>({
    states: [],
    lgas: [],
    wards: [],
    pollingUnits: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeField, setActiveField] = useState<FieldKey | null>(null);
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      state: value.state || '',
      lga: value.lga || '',
      ward: value.ward || '',
    }).toString();
    const cache = 'fims-location-options:' + params;

    const load = async () => {
      setError('');
      setLoading(true);
      try {
        const r = await fetch(API_CONFIG.BASE_URL + '/api/locations/hierarchy?' + params, {
          signal: controller.signal,
        });
        if (!r.ok) throw Error();
        const data = await r.json();
        if (!controller.signal.aborted) {
          setOptions({
            states: Array.isArray(data?.states) ? data.states : [],
            lgas: Array.isArray(data?.lgas) ? data.lgas : [],
            wards: Array.isArray(data?.wards) ? data.wards : [],
            pollingUnits: Array.isArray(data?.pollingUnits) ? data.pollingUnits : [],
          });
          await AsyncStorage.setItem(cache, JSON.stringify(data));
        }
      } catch (e: any) {
        if (e.name === 'AbortError') return;
        const saved = await AsyncStorage.getItem(cache);
        if (!controller.signal.aborted) {
          if (saved) setOptions(JSON.parse(saved));
          setError(saved ? 'Using saved offline location lists.' : 'Connect to load location lists.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void load();
    return () => controller.abort();
  }, [value.state, value.lga, value.ward]);

  const activeIdx = activeField ? fields.indexOf(activeField) : -1;
  const activeList = activeIdx >= 0 ? options[keys[activeIdx]] || [] : [];
  const filteredList = activeList.filter(
    (o) => !searchText.trim() || o.name.toLowerCase().includes(searchText.trim().toLowerCase())
  );

  const handleSelect = (name: string) => {
    if (!activeField || activeIdx < 0) return;
    if (name !== value[activeField]) {
      const location: Record<string, string> = { ...value, [activeField]: name };
      fields.slice(activeIdx + 1).forEach((k) => {
        location[k] = '';
      });
      onChange(location);
    }
    setActiveField(null);
    setSearchText('');
  };

  return (
    <View style={{ gap: 12 }}>
      {fields.map((field, i) => {
        const enabled = i === 0 || !!value[fields[i - 1]];
        const selectedVal = value[field] || '';
        return (
          <View key={field}>
            <Text style={styles.label}>{labels[i]}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              disabled={!enabled}
              onPress={() => {
                setSearchText('');
                setActiveField(field);
              }}
              style={[styles.selector, !enabled && styles.selectorDisabled]}
            >
              <Ionicons
                name="location-outline"
                size={18}
                color={enabled ? brand.colors.primary : '#94a3b8'}
              />
              <Text
                numberOfLines={1}
                style={[styles.selectorText, !selectedVal && styles.placeholderText]}
              >
                {selectedVal || (enabled ? `Select ${labels[i]}` : `Select ${labels[i - 1]} first`)}
              </Text>
              <Ionicons name="chevron-down" size={18} color={enabled ? '#475569' : '#cbd5e1'} />
            </TouchableOpacity>
          </View>
        );
      })}

      {loading && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <ActivityIndicator size="small" color={brand.colors.primary} />
          <Text style={{ fontSize: 12, color: '#64748b' }}>Loading locations...</Text>
        </View>
      )}
      {error ? <Text style={{ fontSize: 12, color: '#64748b' }}>{error}</Text> : null}

      <Modal
        visible={!!activeField}
        animationType="slide"
        transparent
        onRequestClose={() => setActiveField(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {activeIdx >= 0 ? `Select ${labels[activeIdx]}` : 'Select Location'}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setActiveField(null)}
                hitSlop={12}
              >
                <Ionicons name="close" size={24} color="#334155" />
              </TouchableOpacity>
            </View>

            <View style={styles.searchBox}>
              <Ionicons name="search" size={18} color="#64748b" />
              <TextInput
                style={styles.searchInput}
                placeholder="Type to filter..."
                placeholderTextColor="#94a3b8"
                value={searchText}
                onChangeText={setSearchText}
                autoFocus
              />
              {searchText ? (
                <TouchableOpacity onPress={() => setSearchText('')}>
                  <Ionicons name="close-circle" size={18} color="#94a3b8" />
                </TouchableOpacity>
              ) : null}
            </View>

            <FlatList
              data={filteredList}
              keyExtractor={(item) => String(item.id || item.name)}
              keyboardShouldPersistTaps="handled"
              style={{ maxHeight: 380 }}
              ListEmptyComponent={
                <View style={{ padding: 24, alignItems: 'center' }}>
                  <Text style={{ color: '#64748b', fontSize: 14 }}>
                    No matching locations found.
                  </Text>
                </View>
              }
              renderItem={({ item }) => {
                const isSelected = activeField && value[activeField] === item.name;
                return (
                  <TouchableOpacity
                    onPress={() => handleSelect(item.name)}
                    style={[styles.optionRow, isSelected && styles.optionRowSelected]}
                  >
                    <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                      {item.name}
                    </Text>
                    {isSelected && (
                      <Ionicons name="checkmark" size={18} color={brand.colors.primary} />
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: brand.colors.text,
    marginBottom: 6,
  },
  selector: {
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectorDisabled: {
    backgroundColor: '#f1f5f9',
    borderColor: '#e2e8f0',
  },
  selectorText: {
    flex: 1,
    fontSize: 15,
    color: brand.colors.text,
  },
  placeholderText: {
    color: '#94a3b8',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
    paddingBottom: 28,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#0f172a',
    paddingVertical: 2,
  },
  optionRow: {
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionRowSelected: {
    backgroundColor: '#f0f7ff',
    borderRadius: 8,
  },
  optionText: {
    fontSize: 15,
    color: '#0f172a',
  },
  optionTextSelected: {
    color: brand.colors.primary,
    fontWeight: '700',
  },
});
