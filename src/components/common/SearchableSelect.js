import brand from '../../theme/brand';
import React, { useState, useEffect } from 'react';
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
  const [filteredOptions, setFilteredOptions] = useState(options);

  useEffect(() => {
    setFilteredOptions(options);
  }, [options]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredOptions(options);
    } else {
      const filtered = options.filter(option =>
        String(option.label || '').toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredOptions(filtered);
    }
  }, [searchQuery, options]);

  const handleSelect = (option) => {
    onValueChange(option.value);
    setIsVisible(false);
    setSearchQuery('');
  };

  const getSelectedLabel = () => {
    if (loading) return 'Loading...';
    const selected = options.find(option => String(option.value) === String(selectedValue));
    return selected ? selected.label : placeholder;
  };

  const renderOption = ({ item }) => (
    <TouchableOpacity accessibilityRole="button" hitSlop={12}
      style={[
        styles.option,
        String(item.value) === String(selectedValue) && styles.selectedOption
      ]}
      onPress={() => handleSelect(item)}
    >
      <Text style={[
        styles.optionText,
        String(item.value) === String(selectedValue) && styles.selectedOptionText
      ]}>
        {item.label}
      </Text>
      {String(item.value) === String(selectedValue) && (
        <Ionicons name="checkmark" size={20} color={brand.colors.primary} />
      )}
    </TouchableOpacity>
  );

  return (
    <View>
      <TouchableOpacity accessibilityRole="button" hitSlop={12}
        style={[
          styles.selectButton,
          style,
          error && styles.selectButtonError,
          (disabled || loading) && styles.selectButtonDisabled
        ]}
        onPress={() => !disabled && !loading && setIsVisible(true)}
        disabled={disabled || loading}
      >
        <Text style={[
          styles.selectButtonText,
          !selectedValue && styles.placeholderText,
          (disabled || loading) && styles.disabledText
        ]}>
          {getSelectedLabel()}
        </Text>
        <Ionicons
          name={disabled ? "lock-closed" : loading ? "sync" : "chevron-down"}
          size={20}
          color={(disabled || loading) ? brand.colors.lightGray : brand.colors.darkGray}
        />
      </TouchableOpacity>

      <Modal
        visible={isVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View accessibilityViewIsModal style={styles.modalContent}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{placeholder}</Text>
              <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Close"
                style={styles.closeButton}
                onPress={() => setIsVisible(false)}
              >
                <Ionicons name="close" size={24} color={brand.colors.darkGray} />
              </TouchableOpacity>
            </View>

            {/* Search */}
            {options.length > 5 && (
              <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color={brand.colors.gray} style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder={searchPlaceholder}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoFocus
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Clear search"
                    style={styles.clearSearchButton}
                    onPress={() => setSearchQuery('')}
                  >
                    <Ionicons name="close-circle" size={20} color={brand.colors.gray} />
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Options List */}
            <View style={styles.optionsContainer}>
              {filteredOptions.length > 0 ? (
                <FlatList
                  data={filteredOptions}
                  keyExtractor={(item) => item.value || item.label}
                  renderItem={renderOption}
                  showsVerticalScrollIndicator={false}
                  style={styles.optionsList}
                  maxToRenderPerBatch={20}
                  windowSize={10}
                  initialNumToRender={15}
                  removeClippedSubviews={true}
                />
              ) : (
                <View style={styles.emptyContainer}>
                  <Ionicons name="search" size={48} color={brand.colors.lightGray} />
                  <Text style={styles.emptyText}>{emptyMessage}</Text>
                  {searchQuery && (
                    <Text style={styles.emptySubText}>
                      No results found for "{searchQuery}"
                    </Text>
                  )}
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
  modalContent: {
    backgroundColor: brand.colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: brand.colors.lightGray,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: brand.colors.text,
  },
  closeButton: {
    padding: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    backgroundColor: brand.colors.offWhite,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 12,
    color: brand.colors.text,
  },
  clearSearchButton: {
    padding: 4,
  },
  optionsContainer: {
    flex: 1,
  },
  optionsList: {
    paddingHorizontal: 16,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  selectedOption: {
    backgroundColor: brand.colors.infoSoft,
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
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: brand.colors.darkGray,
    marginTop: 12,
    textAlign: 'center',
  },
  emptySubText: {
    fontSize: 14,
    color: brand.colors.gray,
    marginTop: 4,
    textAlign: 'center',
  },
});
