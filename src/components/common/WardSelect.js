import brand from '../../theme/brand';
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { lazyLocationService } from '../../services/lazyLocationService';

export default function WardSelect({ selectedState, selectedLGA, selectedValue, onValueChange, placeholder, error }) {
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [wards, setWards] = useState([]);
  const [loading, setLoading] = useState(false);

  // Load wards when state or LGA changes
  useEffect(() => {
    const loadWards = async () => {
      if (selectedLGA) {
        setLoading(true);
        try {
          const wardData = await lazyLocationService.getWards(selectedLGA);
          console.log(`🏡 WardSelect: Loaded ${wardData.length} wards for LGA ${selectedLGA}`);
          setWards(wardData);
        } catch (error) {
          console.error('❌ WardSelect: Error loading wards:', error);
          setWards([]);
        } finally {
          setLoading(false);
        }
      } else {
        setWards([]);
      }
    };

    loadWards();
  }, [selectedLGA]);

  const filteredWards = wards.filter(ward =>
    ward.name.toLowerCase().includes(searchQuery.toLowerCase())
  ).filter((ward, index, self) => 
    index === self.findIndex(w => w.value === ward.value)
  );

  const handleSelect = (ward) => {
    onValueChange(ward.value);
    setModalVisible(false);
    setSearchQuery('');
  };

  const getSelectedWardName = () => {
    const ward = wards.find(w => w.value === selectedValue);
    return ward ? ward.name : placeholder || 'Select Ward';
  };

  const renderWardItem = ({ item }) => (
    <TouchableOpacity accessibilityRole="button" hitSlop={12}
      style={styles.wardItem}
      onPress={() => handleSelect(item)}
    >
      <Text style={styles.wardItemText}>{item.name}</Text>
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
        disabled={!selectedState || !selectedLGA || loading}
      >
        <Ionicons name="map-outline" size={20} color={brand.colors.gray} style={styles.selectIcon} />
        <Text style={[styles.selectText, !selectedValue && styles.placeholderText]}>
          {loading ? 'Loading wards...' : getSelectedWardName()}
        </Text>
        {loading ? (
          <ActivityIndicator size="small" color={brand.colors.gray} />
        ) : (
          <Ionicons name="chevron-down" size={20} color={brand.colors.gray} />
        )}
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
            <Text style={styles.modalTitle}>Select Ward</Text>
            <View style={styles.headerSpacer} />
          </View>

          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color={brand.colors.gray} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search wards..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
            />
          </View>

          {filteredWards.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {!selectedState || !selectedLGA ? 'Please select a state and LGA first' : 'No wards found'}
              </Text>
            </View>
          ) : (
            <FlatList
              data={filteredWards}
              renderItem={renderWardItem}
              keyExtractor={(item, index) => item.value || item.id || `ward-${index}`}
              style={styles.wardList}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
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
  wardList: {
    flex: 1,
  },
  wardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  wardItemText: {
    fontSize: 16,
    color: brand.colors.text,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    color: brand.colors.gray,
    textAlign: 'center',
  },
});
