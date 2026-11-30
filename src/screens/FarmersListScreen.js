import brand from '../theme/brand';
import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, TextInput, Alert, Image } from 'react-native';
import { SafeAreaView } from '../components/ui/SafeArea';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useFarmerStore } from '../store/farmerStore';
import LoadingScreen from './LoadingScreen';

export default function FarmersListScreen({ navigation }) {
  const { farmers, loading, fetchFarmers, loadMoreFarmers, pagination, totalCount } = useFarmerStore();
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredFarmers, setFilteredFarmers] = useState([]);
  const [loadingMore, setLoadingMore] = useState(false);

  // Use useFocusEffect to reload farmers when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      console.log('📱 FarmersListScreen focused, fetching farmers...');
      loadFarmers();
    }, [fetchFarmers]) // Add fetchFarmers as dependency
  );

  useEffect(() => {
    filterFarmers();
  }, [farmers, searchQuery]);

  useEffect(() => {
    console.log('Farmers updated:', farmers?.length || 0);
  }, [farmers]);

  const loadFarmers = async () => {
    // Prevent multiple simultaneous calls
    if (loading) {
      console.log('📱 FarmersListScreen: Already loading, skipping...');
      return;
    }
    
    try {
      console.log('📱 FarmersListScreen: Loading farmers...');
      await fetchFarmers(true); // Reset and fetch first page
      console.log('📱 FarmersListScreen: Farmers loaded, count:', farmers?.length || 0);
      console.log('📱 FarmersListScreen: Total count:', totalCount);
    } catch (error) {
      console.error('📱 FarmersListScreen: Error loading farmers:', error);
      Alert.alert('Error', `Failed to load farmers: ${error.message}`);
    }
  };

  const handleLoadMore = async () => {
    if (loadingMore || loading || !pagination?.hasMore) {
      return;
    }

    try {
      setLoadingMore(true);
      await loadMoreFarmers();
    } catch (error) {
      console.error('📱 Error loading more farmers:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFarmers();
    setRefreshing(false);
  };

  const filterFarmers = () => {
    console.log('📱 FarmersListScreen: Filtering farmers...');
    console.log('📱 Raw farmers from store:', farmers);
    console.log('📱 Raw farmers length:', farmers?.length || 0);
    console.log('📱 Search query:', searchQuery);
    
    if (!farmers || farmers.length === 0) {
      console.log('📱 No farmers to filter');
      setFilteredFarmers([]);
      return;
    }

    if (!searchQuery.trim()) {
      console.log('📱 No search query, showing all farmers');
      setFilteredFarmers(farmers);
      return;
    }

    const filtered = farmers.filter((farmer) => {
      const query = searchQuery.toLowerCase();
      const fullName = `${farmer.firstName || ''} ${farmer.lastName || ''}`.toLowerCase();
      const email = (farmer.email || '').toLowerCase();
      const phone = farmer.phone || '';
      const nin = farmer.nin || '';

      return (
        fullName.includes(query) ||
        email.includes(query) ||
        phone.includes(query) ||
        nin.includes(query)
      );
    });

    console.log('📱 Filtered farmers length:', filtered.length);
    setFilteredFarmers(filtered);
  };

  const renderFarmerCard = ({ item: farmer }) => (
    <TouchableOpacity accessibilityRole="button" hitSlop={12}
      style={styles.farmerCard}
      onPress={() => navigation.navigate('FarmerDetails', { farmerId: farmer.id, farmer })}
    >
      <View style={styles.cardHeader}>
        <View style={styles.avatarContainer}>
          {farmer.photoUrl ? (
            <Image
              source={{ uri: farmer.photoUrl }}
              style={styles.avatarImage}
              defaultSource={require('../../assets/icon.png')}
            />
          ) : (
            <Text style={styles.avatarText}>
              {farmer.firstName?.[0] || '?'}{farmer.lastName?.[0] || '?'}
            </Text>
          )}
        </View>
        <View style={styles.farmerInfo}>
          <Text style={styles.farmerName}>
            {farmer.firstName} {farmer.lastName}
          </Text>
          <Text style={styles.farmerDetails}>
            NIN: {farmer.nin}
          </Text>
          <Text style={styles.farmerDetails}>
            {farmer.phone}
          </Text>
          {farmer.email && (
            <Text style={styles.farmerDetails}>
              {farmer.email}
            </Text>
          )}
        </View>
        <View style={styles.cardActions}>
          <TouchableOpacity accessibilityRole="button" hitSlop={12}
            style={styles.addFarmButton}
            onPress={() => navigation.navigate('AddFarm', { 
              farmerId: farmer.id, 
              farmer: farmer 
            })}
          >
            <Ionicons name="add-circle" size={24} color={brand.colors.success} />
            <Text style={styles.addFarmText}>Add Farm</Text>
          </TouchableOpacity>
        </View>
      </View>
      
      <View style={styles.cardFooter}>
        <View style={styles.locationInfo}>
          <Ionicons name="location-outline" size={16} color={brand.colors.darkGray} />
          <Text style={styles.locationText}>
            {[farmer.ward, farmer.lga, farmer.state].filter(Boolean).join(', ') || 'Location not specified'}
          </Text>
        </View>
        <Text style={styles.registrationDate}>
          Registered: {farmer.createdAt || farmer.registrationDate ? new Date(farmer.createdAt || farmer.registrationDate).toLocaleDateString() : 'Date not recorded'}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="people-outline" size={80} color={brand.colors.lightGray} />
      <Text style={styles.emptyTitle}>No Farmers Found</Text>
      <Text style={styles.emptyDescription}>
        {searchQuery ? 'No farmers match your search criteria' : 'Start by adding your first farmer'}
      </Text>
      {!searchQuery && (
        <TouchableOpacity accessibilityRole="button" hitSlop={12}
          style={styles.addButton}
          onPress={() => navigation.navigate('AddFarmer')}
        >
          <Ionicons name="add" size={20} color={brand.colors.white} />
          <Text style={styles.addButtonText}>Add First Farmer</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  if (loading && (!farmers || farmers.length === 0)) {
    return <LoadingScreen message="Loading farmers..." />;
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayFarmersCount = (farmers || []).filter(
    (f) => (f.createdAt || f.registrationDate) && new Date(f.createdAt || f.registrationDate) >= startOfToday
  ).length;
  const pendingFarmersCount = (farmers || []).filter((f) => f.isOffline === true).length;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Registered Farmers</Text>
            <Text style={styles.subtitle}>
              {totalCount || farmers?.length || 0} farmer{(totalCount || farmers?.length || 0) !== 1 ? 's' : ''} registered
              {farmers?.length > 0 && farmers.length < (totalCount || 0) && ` • Showing ${farmers.length}`}
            </Text>
          </View>
          <TouchableOpacity accessibilityRole="button" hitSlop={12}
            style={styles.enrollButton}
            onPress={() => navigation.navigate('AddFarmer')}
          >
            <Ionicons name="add" size={18} color={brand.colors.white} />
            <Text style={styles.enrollButtonText}>Enroll</Text>
          </TouchableOpacity>
        </View>

        {/* Mini Performance Header */}
        <View style={styles.perfHeader}>
          <View style={styles.perfCard}>
            <View style={styles.perfIconBox}>
              <Ionicons name="people" size={16} color={brand.colors.primary} />
            </View>
            <View>
              <Text style={styles.perfValue}>{totalCount || farmers?.length || 0}</Text>
              <Text style={styles.perfLabel}>Total Enrolled</Text>
            </View>
          </View>

          <View style={styles.perfCard}>
            <View style={[styles.perfIconBox, { backgroundColor: brand.colors.successSoft }]}>
              <Ionicons name="today" size={16} color={brand.colors.success} />
            </View>
            <View>
              <Text style={[styles.perfValue, { color: brand.colors.success }]}>{todayFarmersCount}</Text>
              <Text style={styles.perfLabel}>Today</Text>
            </View>
          </View>

          <View style={[styles.perfCard, pendingFarmersCount > 0 && { borderColor: '#fde68a', backgroundColor: brand.colors.warningSoft }]}>
            <View style={[styles.perfIconBox, pendingFarmersCount > 0 ? { backgroundColor: brand.colors.warningSoft } : { backgroundColor: brand.colors.successSoft }]}>
              <Ionicons
                name={pendingFarmersCount > 0 ? 'time-outline' : 'checkmark-circle'}
                size={16}
                color={pendingFarmersCount > 0 ? brand.colors.warning : brand.colors.success}
              />
            </View>
            <View>
              <Text style={[styles.perfValue, pendingFarmersCount > 0 ? { color: brand.colors.warning } : { color: brand.colors.success }]}>
                {pendingFarmersCount}
              </Text>
              <Text style={styles.perfLabel}>Offline in this list</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={20} color={brand.colors.gray} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name, NIN, phone, or email"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Clear search"
              style={styles.clearButton}
              onPress={() => setSearchQuery('')}
            >
              <Ionicons name="close-circle" size={20} color={brand.colors.gray} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Farmers List */}
      <FlatList
        data={filteredFarmers}
        renderItem={renderFarmerCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={renderEmptyState}
        showsVerticalScrollIndicator={false}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={() => {
          if (loadingMore) {
            return (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ color: brand.colors.darkGray }}>Loading more...</Text>
              </View>
            );
          }
          if (pagination?.hasMore) {
            return (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ color: brand.colors.gray, fontSize: 13 }}>
                  Scroll down to load more
                </Text>
              </View>
            );
          }
          return null;
        }}
      />

      {/* Floating Add Button */}
      {farmers && farmers.length > 0 && (
        <TouchableOpacity accessibilityRole="button" hitSlop={12}
          style={styles.fab}
          onPress={() => navigation.navigate('AddFarmer')}
        >
          <Ionicons name="add" size={28} color={brand.colors.white} />
        </TouchableOpacity>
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
    paddingVertical: 20,
    backgroundColor: brand.colors.white,
    borderBottomWidth: 1,
    borderBottomColor: brand.colors.lightGray,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: brand.colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: brand.colors.darkGray,
    marginTop: 2,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  enrollButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: brand.colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  enrollButtonText: {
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
  searchContainer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: brand.colors.white,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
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
  clearButton: {
    padding: 4,
  },
  listContainer: {
    padding: 24,
    paddingBottom: 100,
  },
  farmerCard: {
    backgroundColor: brand.colors.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: brand.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    overflow: 'hidden',
  },
  avatarImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: brand.colors.white,
  },
  farmerInfo: {
    flex: 1,
  },
  farmerName: {
    fontSize: 18,
    fontWeight: '600',
    color: brand.colors.text,
    marginBottom: 4,
  },
  farmerDetails: {
    fontSize: 14,
    color: brand.colors.darkGray,
    marginBottom: 2,
  },
  cardActions: {
    alignItems: 'center',
    padding: 8,
  },
  addFarmButton: {
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f0fdf4',
    minWidth: 70,
  },
  addFarmText: {
    fontSize: 13,
    color: brand.colors.success,
    fontWeight: '600',
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    fontSize: 14,
    color: brand.colors.darkGray,
    marginLeft: 4,
  },
  registrationDate: {
    fontSize: 13,
    color: brand.colors.gray,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: brand.colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    color: brand.colors.darkGray,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 32,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: brand.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  addButtonText: {
    color: brand.colors.white,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: brand.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
});
