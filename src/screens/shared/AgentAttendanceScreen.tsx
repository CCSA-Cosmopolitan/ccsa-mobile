import brand from '../../theme/brand';
import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  Alert, ActivityIndicator, StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../store/AuthContext';
import { auth } from '../../services/firebase';
import API_CONFIG from '../../config/api';

const PRIMARY = brand.colors.primary;
const BG = brand.colors.infoSoft;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(ts: string | Date | null, includeDate = false): string {
  if (!ts) return '—';
  const d = ts instanceof Date ? ts : new Date(ts);
  if (isNaN(d.getTime())) return '—';
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (!includeDate) return time;
  return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} · ${time}`;
}

function formatDuration(minutes: number): string {
  if (!minutes || minutes <= 0) return '0 min';
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({
  icon, iconColor, label, value,
}: {
  icon: any; iconColor: string; label: string; value: string;
}) {
  return (
    <View style={{
      flex: 1, backgroundColor: brand.colors.white, borderRadius: 12,
      padding: 12, alignItems: 'center',
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05, shadowRadius: 3, elevation: 1,
    }}>
      <Ionicons name={icon} size={22} color={iconColor} style={{ marginBottom: 4 }} />
      <Text style={{ fontSize: 16, fontWeight: '700', color: brand.colors.text }}>{value}</Text>
      <Text style={{ fontSize: 13, color: brand.colors.gray, marginTop: 2, textAlign: 'center' }}>{label}</Text>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

type AttendanceEntry = {
  type: 'check_in' | 'check_out';
  timestamp: string;
  location: { latitude: number; longitude: number; accuracy?: number } | null;
  agentId: string;
  date: string;
  duration?: number;
};

export default function AgentAttendanceScreen({ navigation }: { navigation: any }) {
  const { user } = useAuth() as any;

  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState<Date | null>(null);
  const [history, setHistory] = useState<AttendanceEntry[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadState();
    loadHistory();
  }, []);

  const loadState = async () => {
    try {
      const checkedIn = await AsyncStorage.getItem('isCheckedIn');
      const checkInTimeStr = await AsyncStorage.getItem('checkInTime');
      if (checkedIn === 'true' && checkInTimeStr) {
        setIsCheckedIn(true);
        setCheckInTime(new Date(checkInTimeStr));
      }
    } catch (e) {
      console.error('loadState:', e);
    }
  };

  const loadHistory = async () => {
    try {
      const raw = await AsyncStorage.getItem('attendanceHistory');
      if (raw) setHistory(JSON.parse(raw));
    } catch (e) {
      console.error('loadHistory:', e);
    }
  };

  const getLocation = async (): Promise<AttendanceEntry['location'] | null> => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Location permission is required for field attendance verification.');
      return null;
    }
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      return {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        accuracy: loc.coords.accuracy ?? undefined,
      };
    } catch {
      try {
        const lastLoc = await Location.getLastKnownPositionAsync();
        if (lastLoc) {
          return {
            latitude: lastLoc.coords.latitude,
            longitude: lastLoc.coords.longitude,
            accuracy: lastLoc.coords.accuracy ?? undefined,
          };
        }
      } catch (lastErr) {
        console.warn('Fallback location failed:', lastErr);
      }
      Alert.alert('Location Error', 'Unable to retrieve location coordinates. Please ensure GPS/Location is enabled.');
      return null;
    }
  };

  const syncToServer = async (entry: AttendanceEntry) => {
    try {
      const token = await (auth as any)?.currentUser?.getIdToken();
      if (!token) return;
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/mobile/attendance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(entry),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        console.warn('Attendance sync response error:', res.status, errJson);
      }
    } catch (e) {
      console.error('syncToServer (non-fatal):', e);
    }
  };

  const handleCheckIn = async () => {
    setLoading(true);
    try {
      const location = await getLocation();
      if (!location) { setLoading(false); return; }
      const agentId = user?.fimsUserId || user?.id || user?.uid || (auth as any)?.currentUser?.uid || '';
      if (!agentId) {
        Alert.alert('Authentication Error', 'Not authenticated. Please log in again.');
        setLoading(false);
        return;
      }
      const entry: AttendanceEntry = {
        type: 'check_in',
        timestamp: new Date().toISOString(),
        location,
        agentId,
        date: new Date().toDateString(),
      };
      await AsyncStorage.setItem('isCheckedIn', 'true');
      await AsyncStorage.setItem('checkInTime', entry.timestamp);
      const updated = [...history, entry];
      await AsyncStorage.setItem('attendanceHistory', JSON.stringify(updated));
      await syncToServer(entry);
      setIsCheckedIn(true);
      setCheckInTime(new Date());
      setHistory(updated);
      Alert.alert('Checked In', `You checked in at ${formatTime(entry.timestamp)}.`);
    } catch (e: any) {
      console.error('Check in error:', e);
      Alert.alert('Error', e?.message || 'Failed to check in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setLoading(true);
    try {
      const location = await getLocation();
      if (!location) { setLoading(false); return; }
      const agentId = user?.fimsUserId || user?.id || user?.uid || (auth as any)?.currentUser?.uid || '';
      const duration = checkInTime
        ? Math.floor((Date.now() - checkInTime.getTime()) / 60000)
        : 0;
      const entry: AttendanceEntry = {
        type: 'check_out',
        timestamp: new Date().toISOString(),
        location,
        agentId,
        date: new Date().toDateString(),
        duration,
      };
      await AsyncStorage.removeItem('isCheckedIn');
      await AsyncStorage.removeItem('checkInTime');
      const updated = [...history, entry];
      await AsyncStorage.setItem('attendanceHistory', JSON.stringify(updated));
      await syncToServer(entry);
      setIsCheckedIn(false);
      setCheckInTime(null);
      setHistory(updated);
      Alert.alert('Checked Out', `Duration: ${formatDuration(duration)}`);
    } catch (e: any) {
      console.error('Check out error:', e);
      Alert.alert('Error', e?.message || 'Failed to check out. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Computed stats
  const today = new Date().toDateString();
  const todayEntries = history.filter((e) => new Date(e.timestamp).toDateString() === today);
  const checkIns = todayEntries.filter((e) => e.type === 'check_in').length;
  const checkOuts = todayEntries.filter((e) => e.type === 'check_out').length;
  const totalMins = todayEntries
    .filter((e) => e.type === 'check_out')
    .reduce((sum, e) => sum + (e.duration || 0), 0);

  const workingMins = isCheckedIn && checkInTime
    ? Math.floor((Date.now() - checkInTime.getTime()) / 60000)
    : null;

  const recentEntries = [...history].reverse().slice(0, 8);

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <StatusBar barStyle="dark-content" backgroundColor={brand.colors.white} />

      {/* ── Header ── */}
      <View style={{
        backgroundColor: PRIMARY,
        paddingTop: 16, paddingBottom: 20, paddingHorizontal: 20,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
          <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Back" onPress={() => navigation.goBack()} style={{ marginRight: 12, padding: 4 }}>
            <Ionicons name="arrow-back" size={22} color={brand.colors.white} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={{
              color: brand.colors.primaryLight, fontSize: 13, fontWeight: '700',
              letterSpacing: 1, textTransform: 'uppercase',
            }}>
              FIELD ATTENDANCE
            </Text>
            <Text style={{ color: brand.colors.white, fontSize: 20, fontWeight: '700', marginTop: 1 }}>
              Attendance
            </Text>
          </View>
          <Text style={{ color: brand.colors.primaryLight, fontSize: 13 }}>
            {new Date().toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Status card ── */}
        <View style={{
          backgroundColor: brand.colors.white, borderRadius: 16, padding: 20,
          alignItems: 'center', marginBottom: 16,
          shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
        }}>
          <View style={{
            width: 72, height: 72, borderRadius: 36,
            backgroundColor: isCheckedIn ? brand.colors.successSoft : brand.colors.infoSoft,
            alignItems: 'center', justifyContent: 'center', marginBottom: 12,
          }}>
            <Ionicons
              name={isCheckedIn ? 'checkmark-circle' : 'time-outline'}
              size={38}
              color={isCheckedIn ? brand.colors.success : brand.colors.gray}
            />
          </View>

          <Text style={{ fontSize: 18, fontWeight: '700', color: brand.colors.text }}>
            {isCheckedIn ? 'Checked In' : 'Not Checked In'}
          </Text>

          {isCheckedIn && checkInTime ? (
            <View style={{ alignItems: 'center', marginTop: 6, marginBottom: 4 }}>
              <Text style={{ color: brand.colors.darkGray, fontSize: 13 }}>
                Since {formatTime(checkInTime)}
              </Text>
              {workingMins !== null && (
                <View style={{
                  backgroundColor: brand.colors.successSoft, borderRadius: 10,
                  paddingHorizontal: 12, paddingVertical: 4, marginTop: 6,
                }}>
                  <Text style={{ color: brand.colors.success, fontWeight: '600', fontSize: 13 }}>
                    Working: {formatDuration(workingMins)}
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <Text style={{ color: brand.colors.gray, fontSize: 13, marginTop: 4 }}>
              Tap below to check in for today
            </Text>
          )}

          <TouchableOpacity accessibilityRole="button" hitSlop={12}
            onPress={isCheckedIn ? handleCheckOut : handleCheckIn}
            disabled={loading}
            activeOpacity={0.85}
            style={{
              marginTop: 18, width: '100%',
              backgroundColor: isCheckedIn ? brand.colors.error : PRIMARY,
              borderRadius: 14, paddingVertical: 14,
              flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? (
              <ActivityIndicator color={brand.colors.white} size="small" />
            ) : (
              <Ionicons
                name={isCheckedIn ? 'log-out-outline' : 'log-in-outline'}
                size={20}
                color={brand.colors.white}
                style={{ marginRight: 8 }}
              />
            )}
            <Text style={{ color: brand.colors.white, fontWeight: '700', fontSize: 15, marginLeft: loading ? 8 : 0 }}>
              {loading ? 'Processing…' : isCheckedIn ? 'Check Out' : 'Check In'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Today's stats ── */}
        <Text style={{
          fontSize: 13, fontWeight: '700', color: brand.colors.gray,
          letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10,
        }}>
          TODAY'S SUMMARY
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 20 }}>
          <StatCard icon="log-in-outline"  iconColor={brand.colors.success} label="Check-ins"  value={String(checkIns)} />
          <StatCard icon="log-out-outline" iconColor={brand.colors.error} label="Check-outs" value={String(checkOuts)} />
          <StatCard icon="time-outline"    iconColor={brand.colors.primary} label="Total Time" value={formatDuration(totalMins)} />
        </View>

        {/* ── Recent activity ── */}
        <Text style={{
          fontSize: 13, fontWeight: '700', color: brand.colors.gray,
          letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10,
        }}>
          RECENT ACTIVITY
        </Text>

        {recentEntries.length === 0 ? (
          <View style={{
            backgroundColor: brand.colors.white, borderRadius: 12, padding: 32,
            alignItems: 'center',
            shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
          }}>
            <Ionicons name="time-outline" size={44} color={brand.colors.lightGray} />
            <Text style={{ color: brand.colors.gray, marginTop: 12, fontSize: 14 }}>
              No attendance records yet
            </Text>
            <Text style={{ color: brand.colors.lightGray, fontSize: 13, marginTop: 4 }}>
              Check in to start tracking
            </Text>
          </View>
        ) : (
          recentEntries.map((item, idx) => {
            const isIn = item.type === 'check_in';
            const lat = item.location?.latitude;
            const lng = item.location?.longitude;
            const hasCoords = typeof lat === 'number' && typeof lng === 'number';
            return (
              <View
                key={`${item.timestamp}-${idx}`}
                style={{
                  backgroundColor: brand.colors.white, borderRadius: 12, padding: 14,
                  flexDirection: 'row', alignItems: 'flex-start',
                  marginBottom: 8,
                  shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
                  shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
                  borderLeftWidth: 3,
                  borderLeftColor: isIn ? brand.colors.success : brand.colors.error,
                }}
              >
                <View style={{
                  width: 36, height: 36, borderRadius: 9,
                  backgroundColor: isIn ? brand.colors.successSoft : brand.colors.errorSoft,
                  alignItems: 'center', justifyContent: 'center', marginRight: 12,
                }}>
                  <Ionicons
                    name={isIn ? 'log-in-outline' : 'log-out-outline'}
                    size={18}
                    color={isIn ? brand.colors.success : brand.colors.error}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: brand.colors.text }}>
                      {isIn ? 'Checked In' : 'Checked Out'}
                    </Text>
                    <View style={{
                      backgroundColor: isIn ? brand.colors.successSoft : brand.colors.errorSoft,
                      borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2,
                    }}>
                      <Text style={{
                        fontSize: 13, fontWeight: '700',
                        color: isIn ? brand.colors.success : brand.colors.error,
                      }}>
                        {isIn ? 'IN' : 'OUT'}
                      </Text>
                    </View>
                  </View>

                  <Text style={{ fontSize: 13, color: brand.colors.darkGray, marginTop: 2 }}>
                    {formatTime(item.timestamp, true)}
                  </Text>

                  {hasCoords && (
                    <Text style={{ fontSize: 13, color: brand.colors.gray, marginTop: 2 }}>
                      📍 {lat!.toFixed(5)}, {lng!.toFixed(5)}
                    </Text>
                  )}

                  {!isIn && item.duration && item.duration > 0 && (
                    <Text style={{ fontSize: 13, color: brand.colors.darkGray, marginTop: 2 }}>
                      Duration: {formatDuration(item.duration)}
                    </Text>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}
