import DraftBanner from './ui/DraftBanner';
import React, { useCallback, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import API_CONFIG from '../config/api';
import { auth } from '../services/firebase';
import brand from '../theme/brand';
import { useFormDraft } from '../hooks/useFormDraft';
const initial = { firstName: '', lastName: '', nin: '', phone: '', dateOfBirth: '', gender: '', relationship: '', email: '', farmerId: '' };
export default function HouseholdFarmers({ household, navigation }: {
    household: any;
    navigation: any;
}) {
    const [data, setData] = useState<any>(null), [form, setForm] = useState(initial), [count, setCount] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), [show, setShow] = useState(false);
    const draft = useFormDraft('household-farmers-' + (household.id || household.offlineId), form, (v: any) => setForm({ ...initial, ...v }));
    const call = async (body?: any) => { const user = auth.currentUser; if (!user)
        throw Error('Sign in again.'); const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 25000); try {
        const r = await fetch(`${API_CONFIG.BASE_URL}/api/mobile/households/${encodeURIComponent(household.id)}/farmers`, { headers: { Authorization: `Bearer ${await user.getIdToken()}`, 'Content-Type': 'application/json' }, ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}), signal: controller.signal }), d = await r.json();
        if (auth.currentUser?.uid !== user.uid)
            throw Error('Account changed. Reopen this household.');
        if (!r.ok)
            throw Error(d.error || 'Could not save household farmer.');
        return d;
    }
    finally {
        clearTimeout(timer);
    } };
    const load = async () => { if (!household.id)
        return; try {
        const d = await call();
        setData(d);
        setCount(d.reportedCount == null ? '' : String(d.reportedCount));
        setError('');
    }
    catch (e: any) {
        setError(e.message || 'Connect to FIMS to load household farmers.');
    } };
    useFocusEffect(useCallback(() => { void load(); }, [household.id]));
    const run = async (fn: () => Promise<void>) => { setBusy(true); setError(''); try {
        await fn();
    }
    catch (e: any) {
        setError(e.message || 'Save failed. Your draft remains available.');
    }
    finally {
        setBusy(false);
    } };
    const button = (text: string, onPress: () => void, disabled = false) => <TouchableOpacity accessibilityRole="button" disabled={busy || disabled} style={{ padding: 13, backgroundColor: busy || disabled ? brand.colors.gray : brand.colors.primary, borderRadius: 8 }} onPress={onPress}><Text style={{ color: 'white', fontWeight: '600' }}>{text}</Text></TouchableOpacity>;
    return <View style={{ margin: 16, padding: 16, gap: 12, backgroundColor: 'white', borderRadius: 12 }}><Text style={{ fontWeight: '700', fontSize: 18, color: brand.colors.text }}>Farmers in this household</Text><DraftBanner draft={draft}/><Text style={{ color: brand.colors.darkGray }}>Count all members who farm, including the household head when applicable. Register each person once, then capture their farms from their member record.</Text>{!household.id ? <Text style={{ color: brand.colors.darkGray }}>Sync this household before linking farmer records. Your household farmer count is saved with the capture.</Text> : <><Text style={{ fontSize: 13, color: brand.colors.darkGray }}>{data?.members.length || 0} registered / {data?.reportedCount ?? 'Count not recorded'} reported farmers</Text><Text style={{ color: brand.colors.text }}>Number of household members who are farmers</Text><TextInput accessibilityLabel="Number of farming members" keyboardType="number-pad" value={count} onChangeText={v => setCount(v.replace(/\D/g, ''))} style={{ borderWidth: 1, borderColor: brand.colors.lightGray, borderRadius: 8, padding: 12, color: brand.colors.text }}/>{button('Save farmer count', () => void run(async () => { await call({ action: 'count', count: Number(count) }); await load(); }), count === '')}{data?.members.map((m: any) => <View key={m.id} style={{ paddingVertical: 12, borderTopWidth: 1, borderTopColor: brand.colors.lightGray, gap: 8 }}><Text style={{ fontWeight: '600', color: brand.colors.text }}>{m.farmer?.firstName} {m.farmer?.lastName} · {m.relationship}</Text><Text selectable style={{ fontSize: 12, color: brand.colors.darkGray }}>Farmer ID: {m.farmerId} · {m.farmer?._count?.farms || 0} farm(s)</Text>{button('Capture farm for this member', () => navigation.navigate('AddFarm', { farmerId: m.farmerId, farmer: m.farmer, household }))}</View>)}{button(show ? 'Close farmer form' : 'Register / link a farmer', () => setShow(v => !v), data?.reportedCount == null || data.members.length >= data.reportedCount)}{show && <View style={{ gap: 12 }}><Text style={{ color: brand.colors.darkGray, fontSize: 13 }}>Use an existing farmer ID when this person is already registered by you. Otherwise enter the required details below; their residence location comes from this household.</Text>{[['farmerId', 'Existing farmer ID (optional)'], ...(!form.farmerId ? [['firstName', 'First name *'], ['lastName', 'Last name *'], ['nin', 'NIN (11 digits) *'], ['phone', 'Phone *'], ['dateOfBirth', 'Date of birth (YYYY-MM-DD) *'], ['email', 'Email (optional)']] : [])].map(([key, label]) => <View key={key} style={{ gap: 4 }}><Text style={{ color: brand.colors.text }}>{label}</Text><TextInput accessibilityLabel={label} style={{ borderWidth: 1, borderColor: brand.colors.lightGray, borderRadius: 8, padding: 12, color: brand.colors.text }} value={form[key as keyof typeof form]} onChangeText={v => setForm(f => ({ ...f, [key]: v }))} keyboardType={['nin', 'phone'].includes(key) ? 'number-pad' : 'default'} autoCapitalize={key === 'email' ? 'none' : 'sentences'}/></View>)}{!form.farmerId && <View style={{ flexDirection: 'row', gap: 10 }}>{['Male', 'Female'].map(g => <TouchableOpacity key={g} onPress={() => setForm(f => ({ ...f, gender: g }))} style={{ padding: 10, borderRadius: 8, borderWidth: 1, borderColor: form.gender === g ? brand.colors.primary : brand.colors.lightGray }}><Text style={{ color: brand.colors.text }}>{g}</Text></TouchableOpacity>)}</View>}<Text style={{ color: brand.colors.text }}>Relationship to household head *</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{['Head', 'Spouse', 'Child', 'Other member'].map(r => <TouchableOpacity key={r} onPress={() => setForm(f => ({ ...f, relationship: r }))} style={{ padding: 10, borderWidth: 1, borderColor: form.relationship === r ? brand.colors.primary : brand.colors.lightGray, borderRadius: 8 }}><Text style={{ color: brand.colors.text }}>{r}</Text></TouchableOpacity>)}</View>{button('Save household farmer', () => void run(async () => { const payload = form.farmerId ? { farmerId: form.farmerId.trim(), relationship: form.relationship } : { ...form, farmerId: undefined, email: form.email.trim() || undefined }; await call({ ...payload, requestId: `member-${Date.now()}-${Math.random().toString(36).slice(2)}` }); void draft.clear(); setForm(initial); setShow(false); await load(); Alert.alert('Farmer linked', 'You can now capture this member’s farms.'); }))}</View>}</>}{error ? <Text accessibilityRole="alert" style={{ color: brand.colors.error }}>{error}</Text> : null}</View>;
}
