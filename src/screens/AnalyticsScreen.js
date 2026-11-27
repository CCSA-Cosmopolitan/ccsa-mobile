import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  RefreshControl,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFarmerStore } from '../store/farmerStore';
import { householdService } from '../services/householdService';
import API_CONFIG from '../config/api';
import { auth } from '../services/firebase';

const { width } = Dimensions.get('window');

const AnalyticsScreen = ({ navigation }) => {
  const { farmers } = useFarmerStore();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [analytics, setAnalytics] = useState({
    agentName: '',
    agentRole: '',
    totalEnrollments: 0,
    totalFarmers: 0,
    totalHouseholds: 0,
    todayTotal: 0,
    todayFarmers: 0,
    todayHouseholds: 0,
    thisWeekTotal: 0,
    thisMonthTotal: 0,
    pendingSyncCount: 0,
    genderDistribution: {},
    recentActivity: [],
  });

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      let token = await auth?.currentUser?.getIdToken();
      if (!token && process.env.NODE_ENV === 'development') {
        token = 'TEST_TOKEN_123';
      }

      // 1. Also fetch offline households to compute pending local count
      const localHouseholds = await householdService.getOfflineHouseholds();
      const offlinePending = localHouseholds.filter((h) => h.status !== 'synced').length;

      // 2. Fetch server-aggregated performance analytics
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/mobile/analytics`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (res.ok) {
        const data = await res.json();
        setAnalytics({
          agentName: data.agent?.name || 'Field Agent',
          agentRole: data.agent?.role || 'Agent',
          totalEnrollments: data.overview?.totalEnrollments || 0,
          totalFarmers: data.overview?.totalFarmers || 0,
          totalHouseholds: data.overview?.totalHouseholds || 0,
          todayTotal: data.overview?.todayTotal || 0,
          todayFarmers: data.overview?.todayFarmers || 0,
          todayHouseholds: data.overview?.todayHouseholds || 0,
          thisWeekTotal: data.overview?.thisWeekTotal || 0,
          thisMonthTotal: data.overview?.thisMonthTotal || 0,
          pendingSyncCount: offlinePending,
          genderDistribution: data.genderDistribution || {},
          recentActivity: data.recentActivity || [],
        });
      } else {
        // Fallback calculation from local data
        computeLocalAnalytics(localHouseholds, offlinePending);
      }
    } catch (e) {
      console.warn('Could not fetch remote analytics, using local data:', e);
      const localHouseholds = await householdService.getOfflineHouseholds();
      computeLocalAnalytics(localHouseholds, localHouseholds.filter((h) => h.status !== 'synced').length);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const computeLocalAnalytics = (localHouseholds, pendingCount) => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfToday.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(startOfToday.getTime() - 30 * 24 * 60 * 60 * 1000);

    const todayH = localHouseholds.filter((h) => h.timestamp && new Date(h.timestamp) >= startOfToday).length;
    const todayF = farmers.filter((f) => f.createdAt && new Date(f.createdAt) >= startOfToday).length;

    const weekH = localHouseholds.filter((h) => h.timestamp && new Date(h.timestamp) >= startOfWeek).length;
    const weekF = farmers.filter((f) => f.createdAt && new Date(f.createdAt) >= startOfWeek).length;

    const monthH = localHouseholds.filter((h) => h.timestamp && new Date(h.timestamp) >= startOfMonth).length;
    const monthF = farmers.filter((f) => f.createdAt && new Date(f.createdAt) >= startOfMonth).length;

    setAnalytics({
      agentName: auth?.currentUser?.displayName || auth?.currentUser?.email || 'Agent',
      agentRole: 'Field Agent',
      totalEnrollments: localHouseholds.length + farmers.length,
      totalFarmers: farmers.length,
      totalHouseholds: localHouseholds.length,
      todayTotal: todayH + todayF,
      todayFarmers: todayF,
      todayHouseholds: todayH,
      thisWeekTotal: weekH + weekF,
      thisMonthTotal: monthH + monthF,
      pendingSyncCount: pendingCount,
      genderDistribution: {},
      recentActivity: [],
    });
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadAnalytics();
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#013358" />
        <Text style={styles.loadingText}>Loading agent performance...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeContainer}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
      <ScrollView
        style={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* ── Agent Header ── */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarBox}>
            <Ionicons name="shield-checkmark" size={24} color="#ffffff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.agentName}>{analytics.agentName}</Text>
            <Text style={styles.agentBadge}>
              {analytics.agentRole.toUpperCase()} • CCSA ENROLLMENT
            </Text>
          </View>
        </View>

        {/* ── Key Metrics Banner ── */}
        <View style={styles.heroBanner}>
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.heroLabel}>TOTAL ENROLLMENTS</Text>
              <Text style={styles.heroValue}>{analytics.totalEnrollments}</Text>
            </View>
            <View style={styles.heroSyncBadge}>
              <Ionicons
                name={analytics.pendingSyncCount > 0 ? 'time-outline' : 'checkmark-circle'}
                size={16}
                color={analytics.pendingSyncCount > 0 ? '#d97706' : '#10b981'}
              />
              <Text
                style={[
                  styles.heroSyncText,
                  { color: analytics.pendingSyncCount > 0 ? '#d97706' : '#10b981' },
                ]}
              >
                {analytics.pendingSyncCount > 0
                  ? `${analytics.pendingSyncCount} Offline`
                  : 'All Synced'}
              </Text>
            </View>
          </View>

          <View style={styles.heroDivider} />

          <View style={styles.heroSubGrid}>
            <View style={styles.heroSubItem}>
              <Text style={styles.heroSubValue}>{analytics.totalHouseholds}</Text>
              <Text style={styles.heroSubLabel}>Households</Text>
            </View>
            <View style={styles.heroSubDivider} />
            <View style={styles.heroSubItem}>
              <Text style={styles.heroSubValue}>{analytics.totalFarmers}</Text>
              <Text style={styles.heroSubLabel}>Farmers</Text>
            </View>
            <View style={styles.heroSubDivider} />
            <View style={styles.heroSubItem}>
              <Text style={[styles.heroSubValue, { color: '#059669' }]}>
                {analytics.todayTotal}
              </Text>
              <Text style={styles.heroSubLabel}>Today</Text>
            </View>
          </View>
        </View>

        {/* ── Performance Cadence Grid ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Performance Cadence</Text>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryCard}>
              <View style={[styles.iconBox, { backgroundColor: '#ecfdf5' }]}>
                <Ionicons name="today" size={20} color="#059669" />
              </View>
              <Text style={styles.cardValue}>{analytics.todayTotal}</Text>
              <Text style={styles.cardTitle}>Today's Capture</Text>
              <Text style={styles.cardSub}>
                {analytics.todayHouseholds} households • {analytics.todayFarmers} farmers
              </Text>
            </View>

            <View style={styles.summaryCard}>
              <View style={[styles.iconBox, { backgroundColor: '#eff6ff' }]}>
                <Ionicons name="calendar" size={20} color="#2563eb" />
              </View>
              <Text style={styles.cardValue}>{analytics.thisWeekTotal}</Text>
              <Text style={styles.cardTitle}>Last 7 Days</Text>
              <Text style={styles.cardSub}>Rolling weekly output</Text>
            </View>

            <View style={styles.summaryCard}>
              <View style={[styles.iconBox, { backgroundColor: '#fdf4ff' }]}>
                <Ionicons name="trending-up" size={20} color="#c026d3" />
              </View>
              <Text style={styles.cardValue}>{analytics.thisMonthTotal}</Text>
              <Text style={styles.cardTitle}>Last 30 Days</Text>
              <Text style={styles.cardSub}>Monthly quota progress</Text>
            </View>

            <View style={styles.summaryCard}>
              <View style={[styles.iconBox, { backgroundColor: '#fef3c7' }]}>
                <Ionicons name="cloud-done" size={20} color="#d97706" />
              </View>
              <Text style={styles.cardValue}>
                {Math.max(0, analytics.totalEnrollments - analytics.pendingSyncCount)}
              </Text>
              <Text style={styles.cardTitle}>Cloud Synced</Text>
              <Text style={styles.cardSub}>Verified in Registry</Text>
            </View>
          </View>
        </View>

        {/* ── Recent Activity Feed ── */}
        {analytics.recentActivity && analytics.recentActivity.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Enrollments</Text>
            <View style={styles.activityCard}>
              {analytics.recentActivity.map((item, idx) => (
                <View
                  key={item.id || idx}
                  style={[
                    styles.activityRow,
                    idx === analytics.recentActivity.length - 1 && { borderBottomWidth: 0 },
                  ]}
                >
                  <View
                    style={[
                      styles.activityIconBox,
                      item.type === 'household'
                        ? { backgroundColor: '#e0f2fe' }
                        : { backgroundColor: '#dcfce7' },
                    ]}
                  >
                    <Ionicons
                      name={item.type === 'household' ? 'home' : 'person'}
                      size={16}
                      color={item.type === 'household' ? '#0284c7' : '#16a34a'}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.activityTitle}>{item.title}</Text>
                    <Text style={styles.activitySub}>
                      {item.subtitle} • {item.location}
                    </Text>
                  </View>
                  <Text style={styles.activityTime}>
                    {new Date(item.timestamp).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  loadingText: {
    marginTop: 14,
    fontSize: 15,
    color: '#64748b',
    fontWeight: '500',
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    gap: 12,
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#013358',
    alignItems: 'center',
    justifyContent: 'center',
  },
  agentName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  agentBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  heroBanner: {
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 20,
    backgroundColor: '#013358',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#013358',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 0.8,
  },
  heroValue: {
    fontSize: 36,
    fontWeight: '900',
    color: '#ffffff',
    marginTop: 4,
  },
  heroSyncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 5,
  },
  heroSyncText: {
    fontSize: 12,
    fontWeight: '700',
  },
  heroDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    marginVertical: 16,
  },
  heroSubGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroSubItem: {
    flex: 1,
    alignItems: 'center',
  },
  heroSubValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
  },
  heroSubLabel: {
    fontSize: 11,
    color: '#cbd5e1',
    marginTop: 2,
  },
  heroSubDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  section: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 12,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryCard: {
    backgroundColor: '#ffffff',
    width: (width - 52) / 2,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOpacity: 0.02,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  cardValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginTop: 4,
  },
  cardSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  activityCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 12,
  },
  activityIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  activitySub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 1,
  },
  activityTime: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
  },
});

export default AnalyticsScreen;
