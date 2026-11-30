import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, StatusBar, ActivityIndicator, RefreshControl, TextInput } from 'react-native';
import { SafeAreaView } from '../components/ui/SafeArea';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import brand from '../theme/brand';
import API_CONFIG from '../config/api';
import { auth } from '../services/firebase';
import { Notice } from '../components/ui/kit';

export default function AgriBusinessScreen({ navigation }) {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadError, setLoadError] = useState('');

  const fetchLeads = async () => {
    try {
      setLoadError('');
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.AGRIBUSINESS_MOBILE}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setLeads(data.stakeholders || []);
      } else throw new Error(response.status === 401 ? 'Your session needs to be renewed. Please sign in again.' : response.status === 403 ? 'This account cannot access agri-business records.' : 'The server could not load agri-business records. Please retry.');
    } catch (error) {
      setLoadError(error.message || 'Could not reach FIMS. Check your connection and retry.');
      console.error('Failed to fetch leads:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchLeads();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchLeads();
  };

  const filtered = leads.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (item.businessName && item.businessName.toLowerCase().includes(q)) ||
      (item.contactName && item.contactName.toLowerCase().includes(q)) ||
      (item.email && item.email.toLowerCase().includes(q)) ||
      (item.businessType && item.businessType.toLowerCase().includes(q)) ||
      (item.state && item.state.toLowerCase().includes(q))
    );
  });

  const renderLead = ({ item }) => (
    <View style={styles.leadCard}>
      <View style={styles.leadHeader}>
        <View style={styles.avatarBox}>
          <Text style={styles.avatarText}>
            {(item.businessName || 'AB').substring(0, 2).toUpperCase()}
          </Text>
        </View>
        <View style={styles.leadInfo}>
          <Text style={styles.businessName}>{item.businessName}</Text>
          <Text style={styles.leadCategory}>
            {item.businessType || 'Commercial Enterprise'}
          </Text>
          <Text style={styles.contactInfo}>
            {item.contactName} • {item.phone || item.email || 'No phone'}
          </Text>
        </View>
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>
            {(item.status || 'ACTIVE').replace('_', ' ')}
          </Text>
        </View>
      </View>

      <View style={styles.cardDivider} />

      <View style={styles.cardFooter}>
        <View style={styles.locationInfo}>
          <Ionicons name="location-outline" size={14} color={brand.colors.darkGray} />
          <Text style={styles.locationText}>
            {[item.ward, item.lga, item.state].filter(Boolean).join(', ') || 'Nigeria'}
          </Text>
        </View>

        {item.interests && item.interests.length > 0 && (
          <View style={styles.chips}>
            {item.interests.slice(0, 2).map((interest) => (
              <View key={interest} style={styles.chip}>
                <Text style={styles.chipText}>{interest}</Text>
              </View>
            ))}
            {item.interests.length > 2 && (
              <View style={styles.chip}>
                <Text style={styles.chipText}>+{item.interests.length - 2}</Text>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor={brand.colors.white} />

      {/* Header matching FarmersListScreen */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Agri-Business Directory</Text>
          <TouchableOpacity accessibilityRole="button" hitSlop={12}
            style={styles.addButton}
            onPress={() => navigation.navigate('AgriBusinessLeadForm')}
          >
            <Ionicons name="add" size={18} color={brand.colors.white} />
            <Text style={styles.addButtonText}>Enroll</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.subtitle}>
          {leads.length} commercial enterprise{leads.length !== 1 ? 's' : ''} enrolled
        </Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={20} color={brand.colors.gray} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search enterprise name, contact, type..."
            placeholderTextColor={brand.colors.gray}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Clear search" onPress={() => setSearchQuery('')} style={{ padding: 4 }}>
              <Ionicons name="close-circle" size={18} color={brand.colors.gray} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loadError ? <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}><Notice tone="error" title="Records could not be refreshed" message={loadError} action={fetchLeads} /></View> : null}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={brand.colors.primary} />
          <Text style={{ marginTop: 12, color: brand.colors.darkGray, fontSize: 14 }}>
            Loading agri-business partners...
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item, index) => item.id || `lead-${index}`}
          renderItem={renderLead}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={loadError ? null :
            <View style={styles.emptyState}>
              <Ionicons name="business-outline" size={64} color={brand.colors.lightGray} />
              <Text style={styles.emptyTitle}>No Enterprises Found</Text>
              <Text style={styles.emptyDesc}>
                {searchQuery
                  ? 'No partners match your search criteria.'
                  : 'Start by enrolling your first commercial agri-business partner.'}
              </Text>
              {!searchQuery && (
                <TouchableOpacity accessibilityRole="button" hitSlop={12}
                  style={styles.emptyButton}
                  onPress={() => navigation.navigate('AgriBusinessLeadForm')}
                >
                  <Ionicons name="add" size={18} color={brand.colors.white} style={{ marginRight: 6 }} />
                  <Text style={styles.emptyButtonText}>Enroll Agri-Business</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: brand.colors.offWhite },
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
  leadCard: {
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
  leadHeader: {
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
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: brand.colors.primary,
  },
  leadInfo: {
    flex: 1,
  },
  businessName: {
    fontSize: 16,
    fontWeight: '700',
    color: brand.colors.text,
    marginBottom: 2,
  },
  leadCategory: {
    fontSize: 13,
    color: brand.colors.primary,
    fontWeight: '600',
    marginBottom: 4,
  },
  contactInfo: {
    fontSize: 13,
    color: brand.colors.darkGray,
  },
  statusBadge: {
    backgroundColor: brand.colors.successSoft,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginLeft: 8,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '800',
    color: brand.colors.success,
    textTransform: 'uppercase',
  },
  cardDivider: {
    height: 1,
    backgroundColor: brand.colors.infoSoft,
    marginVertical: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontSize: 13,
    color: brand.colors.darkGray,
  },
  chips: {
    flexDirection: 'row',
    gap: 6,
  },
  chip: {
    backgroundColor: brand.colors.infoSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  chipText: {
    fontSize: 13,
    color: brand.colors.darkGray,
    fontWeight: '500',
  },
  emptyState: {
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
  emptyDesc: {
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
