import brand from '../../theme/brand';
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  StyleSheet,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * @param {{
 *   options?: Array<{ label: string; value: any }>;
 *   selectedValue?: any;
 *   onValueChange?: (value: any) => void;
 *   placeholder?: string;
 *   style?: any;
 *   error?: boolean;
 *   disabled?: boolean;
 *   icon?: any;
 *   searchable?: boolean;
 *   title?: string;
 * }} props
 */
const EnhancedCustomSelect = ({ 
  options = [], 
  selectedValue, 
  onValueChange, 
  placeholder = 'Select an option',
  style,
  error = false,
  disabled = false,
  icon = 'options-outline',
  searchable = true,
  title = 'Select Option'
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Ensure options is always an array
  const safeOptions = Array.isArray(options) ? options : [];

  // Filter options based on search query
  const filteredOptions = searchable 
    ? safeOptions.filter(option => 
        option.label && option.label.toLowerCase().includes(searchQuery.toLowerCase())
      ).filter((option, index, self) => 
        index === self.findIndex(o => o.value === option.value)
      )
    : safeOptions;

  const handleSelect = (option) => {
    if (onValueChange) {
      onValueChange(option.value);
    }
    setModalVisible(false);
    setSearchQuery('');
  };

  const getSelectedOptionLabel = () => {
    if (selectedValue === null || selectedValue === undefined) return placeholder;
    const selectedOption = safeOptions.find(option => 
      String(option.value) === String(selectedValue)
    );
    return selectedOption ? selectedOption.label : placeholder;
  };

  const renderOptionItem = ({ item }) => {
    const isSelected = String(item.value) === String(selectedValue);
    return (
      <TouchableOpacity accessibilityRole="button" hitSlop={12}
        style={[
          styles.optionItem,
          isSelected && styles.selectedOption
        ]}
        onPress={() => handleSelect(item)}
      >
        <Text style={[
          styles.optionText,
          isSelected && styles.selectedOptionText
        ]}>
          {item.label || 'Unnamed Option'}
        </Text>
        {isSelected && (
          <Ionicons name="checkmark" size={20} color={brand.colors.primary} />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, style]}>
      <TouchableOpacity accessibilityRole="button" hitSlop={12}
        style={[
          styles.selectButton,
          error && styles.selectButtonError,
          disabled && styles.selectButtonDisabled
        ]}
        onPress={() => !disabled && setModalVisible(true)}
        disabled={disabled}
      >
        <Ionicons 
          name={icon} 
          size={20} 
          color={disabled ? brand.colors.gray : brand.colors.gray}
          style={styles.selectIcon} 
        />
        <Text style={[
          styles.selectText,
          !selectedValue && styles.placeholderText,
          disabled && styles.disabledText
        ]}>
          {getSelectedOptionLabel()}
        </Text>
        <Ionicons 
          name="chevron-down" 
          size={20} 
          color={disabled ? brand.colors.gray : brand.colors.gray}
        />
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Close"
              style={styles.closeButton}
              onPress={() => setModalVisible(false)}
            >
              <Ionicons name="close" size={24} color={brand.colors.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{title}</Text>
            <View style={styles.headerSpacer} />
          </View>

          {searchable && (
            <View style={styles.searchContainer}>
              <Ionicons name="search" size={20} color={brand.colors.gray} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder={`Search ${title.toLowerCase()}...`}
                placeholderTextColor="#64748b"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>
          )}

          <FlatList
            data={filteredOptions}
            renderItem={renderOptionItem}
            keyExtractor={(item, index) => item.value ? String(item.value) : `option-${index}`}
            style={styles.optionsList}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={true}
            ListEmptyComponent={
              <View style={styles.emptyList}>
                <Text style={styles.emptyText}>
                  {searchQuery ? 'No matches found' : 'No options available'}
                </Text>
              </View>
            }
          />
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
    borderRadius: 12,
    backgroundColor: brand.colors.offWhite,
    paddingVertical: 16,
    paddingHorizontal: 16,
    minHeight: 56,
  },
  selectButtonError: {
    borderColor: brand.colors.error,
  },
  selectButtonDisabled: {
    backgroundColor: brand.colors.offWhite,
    borderColor: brand.colors.lightGray,
  },
  selectIcon: {
    marginRight: 12,
  },
  selectText: {
    flex: 1,
    fontSize: 16,
    color: brand.colors.text,
  },
  placeholderText: {
    color: brand.colors.gray,
  },
  disabledText: {
    color: brand.colors.gray,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: brand.colors.white,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: brand.colors.lightGray,
    backgroundColor: brand.colors.white,
  },
  closeButton: {
    padding: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: brand.colors.text,
  },
  headerSpacer: {
    width: 32,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 20,
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: brand.colors.text,
  },
  optionsList: {
    flex: 1,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  selectedOption: {
    backgroundColor: brand.colors.infoSoft,
  },
  optionText: {
    fontSize: 16,
    color: brand.colors.text,
    flex: 1,
  },
  selectedOptionText: {
    color: brand.colors.primary,
    fontWeight: '500',
  },
  emptyList: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: brand.colors.gray,
    fontStyle: 'italic',
  },
});

export default EnhancedCustomSelect;
