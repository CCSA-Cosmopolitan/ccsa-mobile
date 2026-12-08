import React, { useCallback, useRef, useState } from 'react';
import { Text, View, RefreshControl, ActivityIndicator, StyleSheet, Pressable } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Rect, Text as SvgText } from 'react-native-svg';
import { useFarmerStore } from '../store/farmerStore';
import { useAuth } from '../store/AuthContext';
import { householdService } from '../services/householdService';
import { readQueueSummary } from '../services/queueSummary';
import { localPerformance, recordedDate } from '../utils/recordDisplay';
import API_CONFIG from '../config/api';
import { auth } from '../services/firebase';
import brand from '../theme/brand';
import { Screen, Card, Button, Notice, styles as ui } from '../components/ui/kit';

function DonutMixChart({ farmers = 0, households = 0 }) {
  const total = farmers + households;
  const radius = 38;
  const strokeWidth = 11;
  const size = (radius + strokeWidth) * 2;
  const circumference = 2 * Math.PI * radius;
  const farmerRatio = total > 0 ? farmers / total : 0;
  const householdRatio = total > 0 ? households / total : 0;
  const farmerDash = circumference * farmerRatio;
  const householdDash = circumference * householdRatio;

  return (
    <View style={s.donutRow}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={brand.colors.surface}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {total > 0 && farmers > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={brand.colors.primary}
            strokeWidth={strokeWidth}
            strokeDasharray={`${farmerDash} ${circumference}`}
            strokeLinecap="round"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
            fill="none"
          />
        ) : null}
        {total > 0 && households > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={brand.colors.success}
            strokeWidth={strokeWidth}
            strokeDasharray={`${householdDash} ${circumference}`}
            strokeDashoffset={-farmerDash}
            strokeLinecap="round"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
            fill="none"
          />
        ) : null}
        <SvgText
          x={size / 2}
          y={size / 2 + 5}
          textAnchor="middle"
          fontSize="16"
          fontWeight="700"
          fill={brand.colors.text}
        >
          {total.toLocaleString()}
        </SvgText>
      </Svg>

      <View style={s.legendCol}>
        <View style={s.legendItem}>
          <View style={[s.legendDot, { backgroundColor: brand.colors.primary }]} />
          <View style={{ flex: 1 }}>
            <Text style={s.legendLabel}>Farmers</Text>
            <Text style={s.legendValue}>
              {farmers.toLocaleString()} ({total > 0 ? Math.round(farmerRatio * 100) : 0}%)
            </Text>
          </View>
        </View>
        <View style={s.legendItem}>
          <View style={[s.legendDot, { backgroundColor: brand.colors.success }]} />
          <View style={{ flex: 1 }}>
            <Text style={s.legendLabel}>Households</Text>
            <Text style={s.legendValue}>
              {households.toLocaleString()} ({total > 0 ? Math.round(householdRatio * 100) : 0}%)
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function CadenceBarChart({ today = 0, week = 0, month = 0 }) {
  const items = [
    { label: 'Today', value: today, color: brand.colors.success },
    { label: '7 Days', value: week, color: brand.colors.info },
    { label: '30 Days', value: month, color: brand.colors.primary },
  ];
  const maxVal = Math.max(1, today, week, month);
  const chartHeight = 110;
  const barWidth = 44;

  return (
    <View style={s.barChartWrap}>
      {items.map((item) => {
        const barH = Math.max(8, Math.round((item.value / maxVal) * (chartHeight - 28)));
        return (
          <View key={item.label} style={s.barCol}>
            <Text style={s.barVal}>{item.value.toLocaleString()}</Text>
            <Svg width={barWidth} height={chartHeight - 20}>
              <Rect
                x={0}
                y={0}
                width={barWidth}
                height={chartHeight - 20}
                rx={8}
                fill={brand.colors.surface}
              />
              <Rect
                x={0}
                y={chartHeight - 20 - barH}
                width={barWidth}
                height={barH}
                rx={8}
                fill={item.color}
              />
            </Svg>
            <Text style={s.barLabel}>{item.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

export default function AnalyticsScreen({ navigation }) {
  const { user } = useAuth();
  const farmers = useFarmerStore((state) => state.farmers);
  const farmersRef = useRef(farmers);
  farmersRef.current = farmers;
  const [data, setData] = useState(null);
  const [source, setSource] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [queues, setQueues] = useState(null);

  const load = useCallback(
    async (isActive = () => true) => {
      setLoading(true);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      try {
        const queueStatus = await readQueueSummary(auth?.currentUser?.uid);
        if (isActive()) setQueues(queueStatus);
        const token = await auth?.currentUser?.getIdToken();
        if (!token) throw new Error('Sign in to load your FIMS performance.');
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/mobile/analytics`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(
            response.status === 401
              ? 'Your session has expired. Please sign in again.'
              : response.status === 403
              ? 'Server performance is unavailable for this account role.'
              : 'FIMS performance could not be refreshed.'
          );
        }
        const result = await response.json();
        if (!result.overview || typeof result.overview.totalEnrollments !== 'number') {
          throw new Error('The server returned an unexpected performance response.');
        }
        if (isActive()) {
          setData({ ...result.overview, recentActivity: result.recentActivity || [] });
          setSource('server');
          setUpdatedAt(new Date());
          setError('');
        }
      } catch (failure) {
        if (!isActive()) return;
        setError(
          failure.name === 'AbortError'
            ? 'FIMS is taking longer than expected. Pull down to retry.'
            : failure.message || 'Could not reach FIMS.'
        );
        try {
          const households = await householdService.getOfflineHouseholds();
          if (isActive()) {
            setData(localPerformance(farmersRef.current || [], households));
            setSource('device');
            setUpdatedAt(new Date());
          }
        } catch {
          if (isActive()) {
            setData(null);
            setSource('');
          }
        }
      } finally {
        clearTimeout(timeout);
        if (isActive()) setLoading(false);
      }
    },
    [user?.id, user?.uid]
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void load(() => active);
      return () => {
        active = false;
      };
    }, [load])
  );

  const queueAvailable = queues?.every((group) => group.available);
  const pending = queueAvailable
    ? queues.reduce((sum, group) => sum + group.pending + group.failed + group.syncing, 0)
    : 0;

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={() => void load()}
          tintColor={brand.colors.primary}
        />
      }
    >
      <View style={s.pageHeader}>
        <Text style={ui.title}>Field Performance</Text>
        <Text style={s.syncStamp}>
          {source === 'server' ? 'Live FIMS data' : 'Device data'}
          {updatedAt ? ` • ${updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
        </Text>
      </View>

      {error ? (
        <Notice
          tone="warning"
          title="Showing offline figures"
          message={error}
          action={() => void load()}
        />
      ) : null}

      {loading && !data ? (
        <ActivityIndicator
          accessibilityLabel="Loading performance"
          size="large"
          color={brand.colors.primary}
          style={{ marginVertical: 32 }}
        />
      ) : null}

      {data ? (
        <>
          {/* Hero Summary Banner */}
          <View style={s.hero}>
            <View style={s.heroTopRow}>
              <View>
                <Text style={s.heroLabel}>TOTAL REGISTRATIONS</Text>
                <Text style={s.heroBigNum}>{(data.totalEnrollments || 0).toLocaleString()}</Text>
              </View>
              <View style={s.heroPill}>
                <Ionicons
                  name={pending > 0 ? 'time-outline' : 'checkmark-circle'}
                  size={14}
                  color={pending > 0 ? '#FBBF24' : '#34D399'}
                />
                <Text style={[s.heroPillText, { color: pending > 0 ? '#FDE68A' : '#A7F3D0' }]}>
                  {pending > 0 ? `${pending} Queued` : 'All Synced'}
                </Text>
              </View>
            </View>
            <View style={s.heroDivider} />
            <View style={s.heroStatsRow}>
              <View style={s.heroStat}>
                <Text style={s.heroStatVal}>{(data.totalFarmers || 0).toLocaleString()}</Text>
                <Text style={s.heroStatLbl}>Farmers</Text>
              </View>
              <View style={s.heroStatDiv} />
              <View style={s.heroStat}>
                <Text style={s.heroStatVal}>{(data.totalHouseholds || 0).toLocaleString()}</Text>
                <Text style={s.heroStatLbl}>Households</Text>
              </View>
              <View style={s.heroStatDiv} />
              <View style={s.heroStat}>
                <Text style={[s.heroStatVal, { color: '#34D399' }]}>
                  {(data.todayTotal || 0).toLocaleString()}
                </Text>
                <Text style={s.heroStatLbl}>Today</Text>
              </View>
            </View>
          </View>

          {/* Chart 1: Enrollment Breakdown */}
          <Card>
            <Text style={ui.section}>Enrollment Breakdown</Text>
            <DonutMixChart farmers={data.totalFarmers || 0} households={data.totalHouseholds || 0} />
          </Card>

          {/* Chart 2: Activity Cadence */}
          <Card>
            <Text style={ui.section}>Activity Cadence</Text>
            <CadenceBarChart
              today={data.todayTotal || 0}
              week={data.thisWeekTotal || 0}
              month={data.thisMonthTotal || 0}
            />
          </Card>
        </>
      ) : !loading ? (
        <Notice
          tone="error"
          title="Performance unavailable"
          message="Check your connection and pull down to retry."
          action={() => void load()}
        />
      ) : null}

      {/* Device Upload Queue */}
      <Pressable
        onPress={() => navigation.navigate('SyncCentre')}
        style={({ pressed }) => [s.queueCard, pressed && { opacity: 0.85 }]}
      >
        <View
          style={[
            s.queueIcon,
            { backgroundColor: pending > 0 ? brand.colors.warningSoft : brand.colors.successSoft },
          ]}
        >
          <Ionicons
            name={pending > 0 ? 'cloud-upload-outline' : 'cloud-done-outline'}
            size={20}
            color={pending > 0 ? brand.colors.warning : brand.colors.success}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.queueTitle}>Device Upload Queue</Text>
          <Text style={s.queueSub}>
            {pending > 0 ? `${pending} item(s) waiting to sync` : 'All captures synced to server'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={brand.colors.gray} />
      </Pressable>

      {/* Recent Activity */}
      {data?.recentActivity?.length ? (
        <Card>
          <Text style={ui.section}>Recent Activity</Text>
          {data.recentActivity.map((item, index) => (
            <View
              key={item.id || index}
              style={[s.activityRow, index === 0 && { borderTopWidth: 0, paddingTop: 4 }]}
            >
              <View
                style={[
                  s.actIcon,
                  {
                    backgroundColor:
                      item.type === 'household'
                        ? brand.colors.primaryExtraLight
                        : brand.colors.successSoft,
                  },
                ]}
              >
                <Ionicons
                  name={item.type === 'household' ? 'home-outline' : 'person-outline'}
                  size={16}
                  color={item.type === 'household' ? brand.colors.primary : brand.colors.success}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.actTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={s.actSub} numberOfLines={1}>
                  {[item.subtitle, item.location].filter(Boolean).join(' • ')}
                </Text>
              </View>
              <Text style={s.actDate}>{recordedDate(item.timestamp)}</Text>
            </View>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  pageHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  syncStamp: { fontSize: 12, color: brand.colors.darkGray, fontWeight: '500' },
  hero: {
    backgroundColor: brand.colors.primary,
    borderRadius: 16,
    padding: 18,
    shadowColor: brand.colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 4,
  },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, color: '#94A3B8' },
  heroBigNum: { fontSize: 34, fontWeight: '800', color: '#FFFFFF', marginTop: 2 },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  heroPillText: { fontSize: 12, fontWeight: '700' },
  heroDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.15)', marginVertical: 14 },
  heroStatsRow: { flexDirection: 'row', alignItems: 'center' },
  heroStat: { flex: 1, alignItems: 'center' },
  heroStatVal: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  heroStatLbl: { fontSize: 11.5, color: '#CBD5E1', marginTop: 2 },
  heroStatDiv: { width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.15)' },
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingVertical: 4 },
  legendCol: { flex: 1, gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { fontSize: 12.5, color: brand.colors.darkGray, fontWeight: '500' },
  legendValue: { fontSize: 15, color: brand.colors.text, fontWeight: '700', marginTop: 1 },
  barChartWrap: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    paddingTop: 8,
    paddingBottom: 4,
  },
  barCol: { alignItems: 'center', gap: 6 },
  barVal: { fontSize: 13, fontWeight: '700', color: brand.colors.text },
  barLabel: { fontSize: 12, fontWeight: '600', color: brand.colors.darkGray },
  queueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: brand.colors.white,
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
  },
  queueIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueTitle: { fontSize: 15, fontWeight: '600', color: brand.colors.text },
  queueSub: { fontSize: 12.5, color: brand.colors.darkGray, marginTop: 1 },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: brand.colors.surface,
  },
  actIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actTitle: { fontSize: 14, fontWeight: '600', color: brand.colors.text },
  actSub: { fontSize: 12, color: brand.colors.darkGray, marginTop: 1 },
  actDate: { fontSize: 11, color: brand.colors.gray, fontWeight: '600' },
});
