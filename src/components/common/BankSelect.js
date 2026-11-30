import brand from '../../theme/brand';
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { nigerianBanks } from '../../data/nigerianBanks';

export default function BankSelect({ selectedValue, onValueChange, placeholder, error }) {
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Convert banks to the format with name and value
  const banks = nigerianBanks.map(bank => ({
    name: bank.name,
    value: bank.name, // Use bank name as value for backward compatibility
    code: bank.code
  }));

  const filteredBanks = banks.filter(bank =>
    bank.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelect = (bank) => {
    onValueChange(bank.value);
    setModalVisible(false);
    setSearchQuery('');
  };

  const getSelectedBankName = () => {
    const bank = banks.find(b => b.value === selectedValue);
    return bank ? bank.name : placeholder || 'Select Bank';
  };

  const renderBankItem = ({ item }) => (
    <TouchableOpacity accessibilityRole="button" hitSlop={12}
      style={styles.bankItem}
      onPress={() => handleSelect(item)}
    >
      <Text style={styles.bankItemText}>{item.name}</Text>
      {selectedValue === item.value && (
        <Ionicons name="checkmark" size={20} color={brand.colors.primary} />
      )}
    </TouchableOpacity>
  );

  return (
    <View>
      <TouchableOpacity accessibilityRole="button" hitSlop={12}
        style={[styles.selectButton, error && styles.selectButtonError]}
        onPress={() => setModalVisible(true)}
      >
        <Ionicons name="card-outline" size={20} color={brand.colors.gray} style={styles.selectIcon} />
        <Text style={[styles.selectText, !selectedValue && styles.placeholderText]}>
          {getSelectedBankName()}
        </Text>
        <Ionicons name="chevron-down" size={20} color={brand.colors.gray} />
      </TouchableOpacity>

      <Modal
        animationType="slide"
        presentationStyle="pageSheet"
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Close"
              onPress={() => setModalVisible(false)}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={24} color={brand.colors.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Select Bank</Text>
            <View style={styles.headerSpacer} />
          </View>

          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color={brand.colors.gray} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search banks..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Clear search"
                onPress={() => setSearchQuery('')}
                style={styles.clearButton}
              >
                <Ionicons name="close-circle" size={20} color={brand.colors.gray} />
              </TouchableOpacity>
            )}
          </View>

          <FlatList
            data={filteredBanks}
            keyExtractor={(item) => item.code}
            renderItem={renderBankItem}
            style={styles.banksList}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={() => (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No banks found</Text>
              </View>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
    borderRadius: 12,
    backgroundColor: brand.colors.white,
    minHeight: 56,
  },
  selectButtonError: {
    borderColor: brand.colors.error,
  },
  selectIcon: {
    marginRight: 10,
  },
  selectText: {
    flex: 1,
    fontSize: 16,
    color: brand.colors.text,
  },
  placeholderText: {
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
    backgroundColor: brand.colors.offWhite,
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
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
    borderRadius: 12,
    backgroundColor: brand.colors.offWhite,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: brand.colors.text,
  },
  clearButton: {
    padding: 2,
  },
  banksList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  bankItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  bankItemText: {
    fontSize: 16,
    color: brand.colors.text,
    flex: 1,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: brand.colors.gray,
    textAlign: 'center',
  },
});
