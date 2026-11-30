import React, { useCallback, useRef, useState } from 'react';
import { Text, View, RefreshControl, ActivityIndicator, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useFarmerStore } from '../store/farmerStore';
import { useAuth } from '../store/AuthContext';
import { householdService } from '../services/householdService';
import { readQueueSummary } from '../services/queueSummary';
import { localPerformance, recordedDate } from '../utils/recordDisplay';
import API_CONFIG from '../config/api';
import { auth } from '../services/firebase';
import brand from '../theme/brand';
import { Screen, Heading, Card, Button, Notice, styles as ui } from '../components/ui/kit';

export default function AnalyticsScreen({ navigation }) {
  const { user } = useAuth();
  const farmers = useFarmerStore(state => state.farmers);
  const farmersRef = useRef(farmers);
  farmersRef.current = farmers;
  const [data, setData] = useState(null);
  const [source, setSource] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [queues, setQueues] = useState(null);

  const load = useCallback(async (isActive = () => true) => {
    setLoading(true);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const queueStatus = await readQueueSummary(auth?.currentUser?.uid);
      if (isActive()) setQueues(queueStatus);
      const token = await auth?.currentUser?.getIdToken();
      if (!token) throw new Error('Sign in to load your FIMS performance.');
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/mobile/analytics`, { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal });
      if (!response.ok) throw new Error(response.status === 401 ? 'Your session has expired. Please sign in again.' : response.status === 403 ? 'Server performance is unavailable for this account role.' : 'FIMS performance could not be refreshed.');
      const result = await response.json();
      if (!result.overview || typeof result.overview.totalEnrollments !== 'number') throw new Error('The server returned an unexpected performance response.');
      if (isActive()) { setData({ ...result.overview, recentActivity: result.recentActivity || [] }); setSource('server'); setUpdatedAt(new Date()); setError(''); }
    } catch (failure) {
      if (!isActive()) return;
      setError(failure.name === 'AbortError' ? 'FIMS is taking longer than expected. Pull down to retry.' : failure.message || 'Could not reach FIMS.');
      try {
        const households = await householdService.getOfflineHouseholds();
        if (isActive()) { setData(localPerformance(farmersRef.current || [], households)); setSource('device'); setUpdatedAt(new Date()); }
      } catch { if (isActive()) { setData(null); setSource(''); } }
    } finally { clearTimeout(timeout); if (isActive()) setLoading(false); }
  }, [user?.id, user?.uid]);

  useFocusEffect(useCallback(() => { let active = true; void load(() => active); return () => { active = false; }; }, [load]));
  const queueAvailable = queues?.every(group => group.available);
  const pending = queueAvailable ? queues.reduce((sum, group) => sum + group.pending + group.failed + group.syncing, 0) : null;
  const globalScope = ['admin', 'manager'].includes(user?.role);
  const scope = source === 'server' ? globalScope ? 'Server totals across farmers and households' : 'Your server registrations: farmers and households' : 'Loaded farmers and households saved on this device';
  const metrics = data ? [['Total registrations', data.totalEnrollments], ['Today', data.todayTotal], ['Farmers', data.totalFarmers], ['Households', data.totalHouseholds], ['Last 7 days', data.thisWeekTotal], ['Last 30 days', data.thisMonthTotal]] : [];
  return <Screen refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load()} tintColor={brand.colors.primary} />}>
    <Heading title="Field performance" subtitle="See your progress and the work that still needs attention." />
    {error ? <Notice tone="warning" title="Server performance unavailable" message={`${error}${source === 'device' ? ' The figures below cover device data only.' : ''}`} action={() => void load()} /> : null}
    {loading && !data ? <ActivityIndicator accessibilityLabel="Loading performance" size="large" color={brand.colors.primary} /> : null}
    {data ? <>
      <Card><Text style={ui.noticeTitle}>{scope}</Text><Text style={ui.body}>Source: {source === 'server' ? 'FIMS server' : 'Device data · incomplete server coverage'}</Text><Text style={ui.body}>Updated {updatedAt?.toLocaleString()}</Text><Text style={ui.body}>Today uses the source's local day; the 7-day and 30-day figures are rolling periods. Registrations do not imply identity verification or programme approval.</Text></Card>
      <View style={styles.metrics}>{metrics.map(([title, value]) => <Card key={title} style={styles.metric}><Text style={ui.body}>{title}</Text><Text style={styles.value}>{typeof value === 'number' ? value.toLocaleString() : 'Unavailable'}</Text></Card>)}</View>
    </> : !loading ? <Notice tone="error" title="Performance data is not available" message="Check your connection, then retry. Missing data is not reported as zero." /> : null}
    <Card><Text style={ui.section}>Device upload queues</Text><Text style={styles.value}>{pending === null ? 'Unavailable' : pending.toLocaleString()}</Text><Text style={ui.body}>Queued, uploading and failed entries in farmer, farm, household and operation queues. These are upload entries, not unique server registrations.</Text><Button title="Review device queues" variant="secondary" onPress={() => navigation.navigate('SyncCentre')} /></Card>
    {data?.recentActivity?.length ? <Card><Text style={ui.section}>Recent registrations</Text>{data.recentActivity.map((item, index) => <View key={item.id || index} style={styles.activity}><Text style={ui.rowTitle}>{item.title}</Text><Text style={ui.body}>{[item.subtitle, item.location].filter(Boolean).join(' · ')}</Text><Text style={ui.body}>{recordedDate(item.timestamp)}</Text></View>)}</Card> : null}
  </Screen>;
}
const styles = StyleSheet.create({ metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, metric: { flexGrow: 1, flexBasis: 145, minWidth: 130 }, value: { fontSize: 28, lineHeight: 36, fontWeight: '700', color: brand.colors.text }, activity: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: brand.colors.lightGray } });
