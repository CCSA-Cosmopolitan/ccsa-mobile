import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { auth } from '../services/firebase';
import API_CONFIG from '../config/api';
import brand from '../theme/brand';
const labels = { check_in: 'Check in', lunch_start: 'Start lunch', lunch_end: 'End lunch', check_out: 'Check out' };
export default function AttendanceScreen() {
    const [data, setData] = useState(null), [fence, setFence] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), [pending, setPending] = useState(null);
    const key = () => `@fims_attendance_pending_${auth.currentUser?.uid || 'signed-out'}`;
    const request = async (method = 'GET', body) => { const user = auth.currentUser; if (!user)
        throw Error('Sign in to record attendance.'); const c = new AbortController(), timer = setTimeout(() => c.abort(), 25000); try {
        const r = await fetch(API_CONFIG.BASE_URL + '/api/mobile/attendance', { method, headers: { Authorization: `Bearer ${await user.getIdToken()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), signal: c.signal }), v = await r.json();
        if (auth.currentUser?.uid !== user.uid)
            throw Error('Account changed. Reopen attendance.');
        if (!r.ok)
            throw Error(v.error || 'Attendance could not be confirmed.');
        return v;
    }
    catch (e) {
        if (e.name === 'AbortError')
            throw Error('Attendance confirmation timed out. Retry the saved request; it will not create a duplicate.');
        throw e;
    }
    finally {
        clearTimeout(timer);
    } };
    const load = async () => { setError(''); try {
        const d = await request();
        setData(d);
        setFence(f => d.fences.some(x => x.id === f) ? f : d.last && d.last.type !== 'check_out' ? d.last.geofenceId : d.fences[0]?.id || '');
        const stored = await AsyncStorage.getItem(key());
        setPending(stored ? JSON.parse(stored) : null);
    }
    catch (e) {
        setError(e.message || 'Could not load attendance. A connection is required.');
    } };
    useFocusEffect(useCallback(() => { void load(); }, []));
    const send = async (body) => { await request('POST', body); await AsyncStorage.removeItem(key()); setPending(null); await load(); Alert.alert('Attendance confirmed', labels[body.type] + ' recorded by FIMS.'); };
    const punch = async (type) => { setBusy(true); setError(''); try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (permission.status !== 'granted')
            throw Error('Allow location access to confirm attendance inside your assigned geofence.');
        const user = auth.currentUser;
        if (!user)
            throw Error('Sign in again.');
        const gps = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        if (auth.currentUser?.uid !== user.uid)
            throw Error('Account changed. Reopen attendance.');
        if (gps.coords.accuracy == null)
            throw Error('GPS accuracy is unavailable. Move outdoors and retry.');
        const body = { type, requestId: `att-${Date.now()}-${Math.random().toString(36).slice(2)}`, geofenceId: fence, location: { latitude: gps.coords.latitude, longitude: gps.coords.longitude, accuracy: gps.coords.accuracy, timestamp: new Date(gps.timestamp).toISOString(), mocked: !!gps.mocked } };
        await AsyncStorage.setItem(key(), JSON.stringify(body));
        setPending(body);
        await send(body);
    }
    catch (e) {
        setError(e.message || 'Attendance was not confirmed.');
    }
    finally {
        setBusy(false);
    } };
    const button = (label, fn, disabled = false) => <TouchableOpacity accessibilityRole="button" disabled={disabled || busy} onPress={fn} style={{ padding: 15, borderRadius: 9, backgroundColor: disabled || busy ? brand.colors.gray : brand.colors.primary, marginTop: 10 }}><Text style={{ color: brand.colors.white, fontWeight: '600', textAlign: 'center' }}>{label}</Text></TouchableOpacity>;
    return <ScrollView contentContainerStyle={{ padding: 20, gap: 16, backgroundColor: brand.colors.background || '#f5f8f7', flexGrow: 1 }}><Text style={{ fontSize: 26, fontWeight: '700', color: brand.colors.text }}>Field attendance</Text><Text style={{ color: brand.colors.darkGray }}>Check in at your assigned site. Record lunch start and end, then check out. FIMS verifies your GPS location and records server time in Africa/Lagos. An internet connection is required.</Text>{error ? <Text accessibilityRole="alert" style={{ color: brand.colors.error }}>{error}</Text> : null}{busy && <ActivityIndicator color={brand.colors.primary}/>}<View style={{ padding: 16, borderRadius: 12, backgroundColor: 'white' }}><Text style={{ fontSize: 18, fontWeight: '600', color: brand.colors.text }}>{data?.last ? labels[data.last.type] + ' confirmed' : 'No confirmed attendance yet'}</Text>{data?.last && <Text style={{ marginTop: 8, color: brand.colors.darkGray }}>{new Date(data.last.timestamp).toLocaleString('en-GB', { timeZone: 'Africa/Lagos' })} (Lagos)</Text>}{button('Refresh status', load)}</View>{pending ? <View style={{ padding: 16, backgroundColor: 'white', borderRadius: 12 }}><Text style={{ color: brand.colors.text }}>A saved {labels[pending.type]?.toLowerCase()} request needs confirmation. Retry first to check whether the server received it.</Text>{button('Retry saved request', async () => { setBusy(true); try {
        await send(pending);
    }
    catch (e) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } })}{button('Discard unconfirmed request', () => Alert.alert('Discard saved request?', 'This clears only the request on this device. Refresh status before capturing another action.', [{ text: 'Cancel' }, { text: 'Discard', onPress: async () => { await AsyncStorage.removeItem(key()); setPending(null); await load(); } }]))}</View> : <View style={{ padding: 16, backgroundColor: 'white', borderRadius: 12 }}><Text style={{ fontWeight: '600', color: brand.colors.text }}>Assigned geofences</Text>{data?.fences?.map(f => <TouchableOpacity key={f.id} accessibilityRole="radio" accessibilityState={{ checked: fence === f.id }} onPress={() => setFence(f.id)} style={{ padding: 12, borderRadius: 8, borderWidth: 1, borderColor: fence === f.id ? brand.colors.primary : brand.colors.lightGray, marginTop: 8 }}><Text style={{ color: brand.colors.text }}>{fence === f.id ? '● ' : '○ '}{f.name}</Text><Text style={{ color: brand.colors.darkGray, fontSize: 12 }}>Radius {f.radiusMeters} m · GPS error ≤ {f.maxAccuracyMeters} m</Text></TouchableOpacity>)}{data && !data.fences.length && <Text style={{ marginTop: 12, color: brand.colors.darkGray }}>No geofence configured for your current posting. Contact your coordinator.</Text>}{data?.actions?.map(type => <React.Fragment key={type}>{button(labels[type], () => punch(type), !fence)}</React.Fragment>)}</View>}<Text style={{ fontSize: 18, fontWeight: '600', color: brand.colors.text }}>Recent confirmed shifts</Text>{data?.sessions?.slice(-20).reverse().map(s => <View key={s.checkIn} style={{ padding: 16, borderRadius: 10, backgroundColor: 'white' }}><Text style={{ fontWeight: '600', color: brand.colors.text }}>{s.date} · {s.status}</Text><Text style={{ marginTop: 6, color: brand.colors.darkGray }}>Work: {s.workMinutes == null ? 'Pending check-out' : s.workMinutes + ' min'} · Lunch: {s.lunchMinutes} min</Text></View>)}<Text style={{ fontSize: 12, color: brand.colors.darkGray }}>Your location is captured only when you submit an attendance action. Device-only history from older app versions is not treated as server-confirmed attendance.</Text></ScrollView>;
}
