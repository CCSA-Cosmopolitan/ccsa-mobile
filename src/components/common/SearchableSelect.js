import brand from '../../theme/brand';
import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

function normalizeOptions(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((o) => o !== null && o !== undefined)
    .map((o) =>
      typeof o === 'string' || typeof o === 'number'
        ? { label: String(o), value: o }
        : { label: String(o.label ?? o.name ?? o.value ?? ''), value: o.value ?? o.name ?? o.label ?? '' }
    );
}

export default function SearchableSelect({
  options = [],
  selectedValue,
  onValueChange,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search...',
  error = false,
  disabled = false,
  emptyMessage = 'No options available',
  loading = false,
  style = null,
}) {
  const [isVisible, setIsVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const normalizedOptions = useMemo(() => normalizeOptions(options), [options]);

  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return normalizedOptions;
    const q = searchQuery.toLowerCase();
    return normalizedOptions.filter((option) =>
      String(option.label || '').toLowerCase().includes(q)
    );
  }, [searchQuery, normalizedOptions]);

  useEffect(() => {
    if (!isVisible) setSearchQuery('');
  }, [isVisible]);

  const handleSelect = (option) => {
    if (onValueChange) onValueChange(option.value);
    setIsVisible(false);
    setSearchQuery('');
  };

  const getSelectedLabel = () => {
    if (loading) return 'Loading...';
    if (selectedValue === null || selectedValue === undefined || selectedValue === '') {
      return placeholder;
    }
    const selected = normalizedOptions.find(
      (option) => String(option.value).toLowerCase() === String(selectedValue).toLowerCase()
    );
    return selected ? selected.label : String(selectedValue);
  };

  const hasValue = selectedValue !== null && selectedValue !== undefined && selectedValue !== '';

  const renderOption = ({ item }) => {
    const isSelected =
      hasValue && String(item.value).toLowerCase() === String(selectedValue).toLowerCase();
    return (
      <TouchableOpacity
        accessibilityRole="button"
        style={[styles.option, isSelected && styles.selectedOption]}
        onPress={() => handleSelect(item)}
      >
        <Text style={[styles.optionText, isSelected && styles.selectedOptionText]}>
          {item.label}
        </Text>
        {isSelected && <Ionicons name="checkmark" size={20} color={brand.colors.primary} />}
      </TouchableOpacity>
    );
  };

  return (
    <View>
      <TouchableOpacity
        accessibilityRole="button"
        hitSlop={8}
        style={[
          styles.selectButton,
          style,
          error && styles.selectButtonError,
          (disabled || loading) && styles.selectButtonDisabled,
        ]}
        onPress={() => !disabled && !loading && setIsVisible(true)}
        disabled={disabled || loading}
      >
        <Text
          numberOfLines={1}
          style={[
            styles.selectButtonText,
            !hasValue && styles.placeholderText,
            (disabled || loading) && styles.disabledText,
          ]}
        >
          {getSelectedLabel()}
        </Text>
        <Ionicons
          name={disabled ? 'lock-closed' : loading ? 'sync' : 'chevron-down'}
          size={20}
          color={disabled || loading ? brand.colors.lightGray : brand.colors.darkGray}
        />
      </TouchableOpacity>

      <Modal
        visible={isVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.backdropDismiss}
            activeOpacity={1}
            onPress={() => setIsVisible(false)}
          />
          <View accessibilityViewIsModal style={styles.modalContent}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                {placeholder}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                hitSlop={12}
                accessibilityLabel="Close"
                style={styles.closeButton}
                onPress={() => setIsVisible(false)}
              >
                <Ionicons name="close" size={24} color={brand.colors.darkGray} />
              </TouchableOpacity>
            </View>

            {/* Search */}
            {normalizedOptions.length > 5 && (
              <View style={styles.searchContainer}>
                <Ionicons name="search" size={18} color="#64748b" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder={searchPlaceholder}
                  placeholderTextColor="#64748b"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    hitSlop={12}
                    accessibilityLabel="Clear search"
                    style={styles.clearSearchButton}
                    onPress={() => setSearchQuery('')}
                  >
                    <Ionicons name="close-circle" size={18} color="#64748b" />
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Options List */}
            <View style={styles.optionsContainer}>
              {filteredOptions.length > 0 ? (
                <FlatList
                  data={filteredOptions}
                  keyExtractor={(item, idx) => `${String(item.value)}-${idx}`}
                  renderItem={renderOption}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={true}
                  style={styles.optionsList}
                  contentContainerStyle={{ paddingBottom: 16 }}
                  removeClippedSubviews={false}
                />
              ) : (
                <View style={styles.emptyContainer}>
                  <Ionicons name="search" size={40} color={brand.colors.lightGray} />
                  <Text style={styles.emptyText}>{emptyMessage}</Text>
                  {searchQuery ? (
                    <Text style={styles.emptySubText}>
                      No results found for "{searchQuery}"
                    </Text>
                  ) : null}
                </View>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: brand.colors.white,
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 48,
  },
  selectButtonError: {
    borderColor: brand.colors.error,
  },
  selectButtonDisabled: {
    backgroundColor: brand.colors.offWhite,
    borderColor: brand.colors.lightGray,
  },
  selectButtonText: {
    fontSize: 16,
    color: brand.colors.text,
    flex: 1,
    marginRight: 8,
  },
  placeholderText: {
    color: brand.colors.gray,
  },
  disabledText: {
    color: brand.colors.lightGray,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  backdropDismiss: {
    flex: 1,
  },
  modalContent: {
    backgroundColor: brand.colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: SCREEN_HEIGHT * 0.78,
    paddingBottom: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: brand.colors.text,
    flex: 1,
    marginRight: 12,
  },
  closeButton: {
    padding: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 11,
    color: brand.colors.text,
  },
  clearSearchButton: {
    padding: 4,
  },
  optionsContainer: {
    maxHeight: SCREEN_HEIGHT * 0.55,
    minHeight: 160,
  },
  optionsList: {
    paddingHorizontal: 16,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  selectedOption: {
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    paddingHorizontal: 12,
    borderBottomColor: 'transparent',
  },
  optionText: {
    fontSize: 16,
    color: brand.colors.text,
    flex: 1,
  },
  selectedOptionText: {
    color: brand.colors.primary,
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 36,
  },
  emptyText: {
    fontSize: 15,
    color: brand.colors.darkGray,
    marginTop: 10,
    textAlign: 'center',
  },
  emptySubText: {
    fontSize: 13,
    color: brand.colors.gray,
    marginTop: 4,
    textAlign: 'center',
  },
});
