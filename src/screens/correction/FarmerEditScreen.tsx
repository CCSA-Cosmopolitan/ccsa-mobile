import brand from '../../theme/brand';
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useCorrectionStore } from '../../store/correctionStore';
import StateSelect from '../../components/common/StateSelect';
import LGASelect from '../../components/common/LGASelect';
import WardSelect from '../../components/common/WardSelect';
import PollingUnitSelect from '../../components/common/PollingUnitSelect';
import EnhancedCustomSelect from '../../components/common/EnhancedCustomSelect';

const GENDER_OPTIONS = [
  { label: 'Male', value: 'MALE' },
  { label: 'Female', value: 'FEMALE' },
];
const MARITAL_OPTIONS = [
  { label: 'Single', value: 'SINGLE' },
  { label: 'Married', value: 'MARRIED' },
  { label: 'Divorced', value: 'DIVORCED' },
  { label: 'Widowed', value: 'WIDOWED' },
];
const EMPLOYMENT_OPTIONS = [
  { label: 'Farmer', value: 'FARMER' },
  { label: 'Self-Employed', value: 'SELF_EMPLOYED' },
  { label: 'Employed', value: 'EMPLOYED' },
  { label: 'Unemployed', value: 'UNEMPLOYED' },
  { label: 'Student', value: 'STUDENT' },
  { label: 'Retired', value: 'RETIRED' },
];

function normGender(g?: string | null) {
  const s = (g || '').trim().toUpperCase();
  if (s === 'M' || s === 'MALE') return 'MALE';
  if (s === 'F' || s === 'FEMALE') return 'FEMALE';
  return g || '';
}
import type { EditableFields } from '../../types/correction';

const PRIMARY = brand.colors.primary;

// ─── Field input ──────────────────────────────────────────────────────────────

function EditField({
  label,
  value,
  onChange,
  keyboardType = 'default',
  autoCapitalize = 'words',
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  keyboardType?: React.ComponentProps<typeof TextInput>['keyboardType'];
  autoCapitalize?: React.ComponentProps<typeof TextInput>['autoCapitalize'];
  placeholder?: string;
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ fontSize: 13, color: brand.colors.darkGray, fontWeight: '500', marginBottom: 5 }}>
        {label}
      </Text>
      <TextInput
        style={{
          backgroundColor: brand.colors.white,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: brand.colors.lightGray,
          paddingHorizontal: 14,
          paddingVertical: 11,
          fontSize: 14,
          color: brand.colors.text,
        }}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder ?? label}
        placeholderTextColor={brand.colors.gray}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
      />
    </View>
  );
}

// ─── Section wrapper ──────────────────────────────────────────────────────────

function SectionHeader({ title }: { title: string }) {
  return (
    <Text
      style={{
        fontSize: 13,
        fontWeight: '700',
        color: brand.colors.gray,
        letterSpacing: 1,
        textTransform: 'uppercase',
        marginTop: 20,
        marginBottom: 12,
      }}
    >
      {title}
    </Text>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function FarmerEditScreen({
  route,
  navigation,
}: {
  route: any;
  navigation: any;
}) {
  const { farmerId } = route.params as { farmerId: string };
  const { selectedFarmer, saving, saveError, updateFarmer } = useCorrectionStore();

  const f = selectedFarmer;

  // ── Local form state (pre-populated from store) ────────────────────────────
  const [form, setForm] = useState<EditableFields>({
    firstName:        f?.firstName        ?? '',
    middleName:       f?.middleName       ?? '',
    lastName:         f?.lastName         ?? '',
    dateOfBirth:      f?.dateOfBirth?.split('T')[0] ?? '',
    gender:           normGender(f?.gender),
    maritalStatus:    f?.maritalStatus    ?? '',
    employmentStatus: f?.employmentStatus ?? '',
    phone:            f?.phone            ?? '',
    email:            f?.email            ?? '',
    whatsAppNumber:   f?.whatsAppNumber   ?? '',
    address:          f?.address          ?? '',
    state:            f?.state            ?? '',
    lga:              f?.lga              ?? '',
    ward:             f?.ward             ?? '',
    pollingUnit:      f?.pollingUnit      ?? '',
    bankName:         f?.bankName         ?? '',
    accountNumber:    f?.accountNumber    ?? '',
    accountName:      f?.accountName      ?? '',
    bvn:              f?.bvn              ?? '',
    latitude:         f?.latitude         ?? null,
    longitude:        f?.longitude        ?? null,
  });

  const [gpsLoading, setGpsLoading] = useState(false);

  const captureGPS = async () => {
    setGpsLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Location permission is needed to capture GPS coordinates.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.BestForNavigation });
      setForm((p) => ({
        ...p,
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      }));
    } catch {
      Alert.alert('Error', 'Failed to get location. Please try again.');
    } finally {
      setGpsLoading(false);
    }
  };

  const set = (key: keyof EditableFields) => (value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  // ── Compute diff for confirmation summary ──────────────────────────────────
  const getChangedFields = (): Partial<EditableFields> => {
    const diff: Partial<EditableFields> = {};
    (Object.keys(form) as (keyof EditableFields)[]).forEach((key) => {
      const original = String((f as any)?.[key] ?? '');
      const current  = String(form[key] ?? '');
      if (current !== original) (diff as any)[key] = form[key];
    });
    return diff;
  };

  const handleSave = async () => {
    const changes = getChangedFields();
    if (Object.keys(changes).length === 0) {
      Alert.alert('No Changes', 'You have not changed any fields.');
      return;
    }

    const changedLabels = Object.keys(changes).join(', ');

    Alert.alert(
      'Confirm Correction',
      `You are about to update: ${changedLabels}.\n\nThis change will be logged with your name and timestamp.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Save Correction',
          style: 'default',
          onPress: async () => {
            try {
              await updateFarmer(farmerId, changes);
              Alert.alert('Saved', 'Farmer record has been updated successfully.', [
                {
                  text: 'OK',
                  onPress: () => navigation.navigate('CorrectionDetail', { farmerId }),
                },
              ]);
            } catch (e: unknown) {
              // saveError is also set in the store; the Alert below is immediate feedback
              const msg = e instanceof Error ? e.message : 'Update failed';
              Alert.alert('Error', msg);
            }
          },
        },
      ]
    );
  };

  if (!f) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: brand.colors.gray }}>No farmer loaded</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: brand.colors.infoSoft }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" backgroundColor={brand.colors.white} />

      {/* Clean White Header */}
      <View
        style={{
          backgroundColor: '#ffffff',
          paddingTop: 44,
          paddingBottom: 14,
          paddingHorizontal: 16,
          borderBottomWidth: 1,
          borderBottomColor: '#e2e8f0',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <TouchableOpacity
          accessibilityRole="button" hitSlop={12} accessibilityLabel="Back"
          onPress={() => navigation.goBack()}
          style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="arrow-back" size={20} color={PRIMARY} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={{ color: PRIMARY, fontSize: 17, fontWeight: '800' }}>
            Edit Farmer Record
          </Text>
          <Text style={{ color: '#64748b', fontSize: 12, fontWeight: '600', marginTop: 1 }} numberOfLines={1}>
            NIN: {f.nin}
          </Text>
        </View>
      </View>

      {/* Note: NIN is read-only */}
      <View
        style={{
          marginHorizontal: 16,
          marginTop: 12,
          backgroundColor: '#fef9c3',
          borderRadius: 10,
          padding: 10,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <Ionicons name="lock-closed-outline" size={14} color="#92400e" style={{ marginRight: 6 }} />
        <Text style={{ color: '#92400e', fontSize: 13 }}>
          NIN cannot be edited. All changes are logged.
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Personal ── */}
        <SectionHeader title="Personal Information" />
        <EditField label="First Name"    value={form.firstName    ?? ''} onChange={set('firstName')} />
        <EditField label="Middle Name"   value={form.middleName   ?? ''} onChange={set('middleName')} />
        <EditField label="Last Name"     value={form.lastName     ?? ''} onChange={set('lastName')} />
        <EditField
          label="Date of Birth (YYYY-MM-DD)"
          value={form.dateOfBirth ?? ''}
          onChange={set('dateOfBirth')}
          placeholder="e.g. 1990-01-15"
          autoCapitalize="none"
          keyboardType="numbers-and-punctuation"
        />
        <View style={{ marginBottom: 14 }}>
          <Text style={{ fontSize: 13, color: brand.colors.darkGray, fontWeight: '500', marginBottom: 5 }}>Gender</Text>
          <EnhancedCustomSelect
            options={GENDER_OPTIONS}
            selectedValue={form.gender ?? ''}
            onValueChange={set('gender')}
            placeholder="Select Gender"
            title="Select Gender"
            icon="person-outline"
          />
        </View>
        <View style={{ marginBottom: 14 }}>
          <Text style={{ fontSize: 13, color: brand.colors.darkGray, fontWeight: '500', marginBottom: 5 }}>Marital Status</Text>
          <EnhancedCustomSelect
            options={MARITAL_OPTIONS}
            selectedValue={form.maritalStatus ?? ''}
            onValueChange={set('maritalStatus')}
            placeholder="Select Marital Status"
            title="Select Marital Status"
            icon="heart-outline"
          />
        </View>
        <View style={{ marginBottom: 14 }}>
          <Text style={{ fontSize: 13, color: brand.colors.darkGray, fontWeight: '500', marginBottom: 5 }}>Employment Status</Text>
          <EnhancedCustomSelect
            options={EMPLOYMENT_OPTIONS}
            selectedValue={form.employmentStatus ?? ''}
            onValueChange={set('employmentStatus')}
            placeholder="Select Employment Status"
            title="Select Employment Status"
            icon="briefcase-outline"
          />
        </View>

        {/* ── Contact ── */}
        <SectionHeader title="Contact Information" />
        <EditField label="Phone"     value={form.phone          ?? ''} onChange={set('phone')}     keyboardType="phone-pad"  autoCapitalize="none" />
        <EditField label="WhatsApp"  value={form.whatsAppNumber ?? ''} onChange={set('whatsAppNumber')} keyboardType="phone-pad" autoCapitalize="none" />
        <EditField label="Email"     value={form.email          ?? ''} onChange={set('email')}     keyboardType="email-address" autoCapitalize="none" />
        <EditField label="Address"   value={form.address        ?? ''} onChange={set('address')} />

        {/* ── Location ── */}
        <SectionHeader title="Location" />
        <View style={{ marginBottom: 14 }}>
          <Text style={{ fontSize: 13, color: brand.colors.darkGray, fontWeight: '500', marginBottom: 5 }}>State</Text>
          <StateSelect
            selectedValue={form.state ?? ''}
            onValueChange={(v: string) => setForm((p) => ({ ...p, state: v, lga: '', ward: '', pollingUnit: '' }))}
            placeholder="Select State"
            error={null}
          />
        </View>
        <View style={{ marginBottom: 14 }}>
          <Text style={{ fontSize: 13, color: brand.colors.darkGray, fontWeight: '500', marginBottom: 5 }}>LGA</Text>
          <LGASelect
            selectedState={form.state ?? ''}
            selectedValue={form.lga ?? ''}
            onValueChange={(v: string) => setForm((p) => ({ ...p, lga: v, ward: '', pollingUnit: '' }))}
            placeholder="Select LGA"
            error={null}
          />
        </View>
        <View style={{ marginBottom: 14 }}>
          <Text style={{ fontSize: 13, color: brand.colors.darkGray, fontWeight: '500', marginBottom: 5 }}>Ward</Text>
          <WardSelect
            selectedState={form.state ?? ''}
            selectedLGA={form.lga ?? ''}
            selectedValue={form.ward ?? ''}
            onValueChange={(v: string) => setForm((p) => ({ ...p, ward: v, pollingUnit: '' }))}
            placeholder="Select Ward"
            error={null}
          />
        </View>
        <View style={{ marginBottom: 14 }}>
          <Text style={{ fontSize: 13, color: brand.colors.darkGray, fontWeight: '500', marginBottom: 5 }}>Polling Unit</Text>
          <PollingUnitSelect
            selectedState={form.state ?? ''}
            selectedLGA={form.lga ?? ''}
            selectedWard={form.ward ?? ''}
            selectedValue={form.pollingUnit ?? ''}
            onValueChange={(v: string) => setForm((p) => ({ ...p, pollingUnit: v }))}
            placeholder="Select Polling Unit"
            error={null}
          />
        </View>

        {/* ── GPS Coordinates ── */}
        <SectionHeader title="GPS Coordinates" />
        <View style={{
          backgroundColor: brand.colors.white, borderRadius: 12,
          padding: 14, marginBottom: 14,
          shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.05, shadowRadius: 3, elevation: 1,
        }}>
          <TouchableOpacity accessibilityRole="button" hitSlop={12}
            onPress={captureGPS}
            disabled={gpsLoading}
            activeOpacity={0.85}
            style={{
              backgroundColor: PRIMARY, borderRadius: 10,
              flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
              paddingVertical: 12, opacity: gpsLoading ? 0.7 : 1,
            }}
          >
            {gpsLoading
              ? <ActivityIndicator color={brand.colors.white} size="small" />
              : <Ionicons name="location-outline" size={18} color={brand.colors.white} style={{ marginRight: 8 }} />}
            <Text style={{ color: brand.colors.white, fontWeight: '700', fontSize: 14, marginLeft: gpsLoading ? 8 : 0 }}>
              {gpsLoading ? 'Getting Location…' : 'Capture GPS Coordinates'}
            </Text>
          </TouchableOpacity>

          {typeof form.latitude === 'number' && typeof form.longitude === 'number' ? (
            <View style={{
              backgroundColor: brand.colors.successSoft, borderRadius: 8,
              padding: 10, marginTop: 10,
              flexDirection: 'row', alignItems: 'center',
            }}>
              <Ionicons name="checkmark-circle" size={16} color={brand.colors.success} style={{ marginRight: 6 }} />
              <Text style={{ color: brand.colors.success, fontSize: 13, fontWeight: '500' }}>
                {`Lat: ${(form.latitude as number).toFixed(6)}   Lng: ${(form.longitude as number).toFixed(6)}`}
              </Text>
            </View>
          ) : (
            <Text style={{ color: brand.colors.gray, fontSize: 13, marginTop: 8, textAlign: 'center' }}>
              No GPS coordinates captured
            </Text>
          )}
        </View>

        {/* ── Financial ── */}
        <SectionHeader title="Financial Information" />
        <EditField label="Bank Name"      value={form.bankName      ?? ''} onChange={set('bankName')} />
        <EditField label="Account Number" value={form.accountNumber ?? ''} onChange={set('accountNumber')} keyboardType="number-pad" autoCapitalize="none" />
        <EditField label="Account Name"   value={form.accountName   ?? ''} onChange={set('accountName')} />
        <EditField label="BVN"            value={form.bvn           ?? ''} onChange={set('bvn')} keyboardType="number-pad" autoCapitalize="none" />

        {saveError ? (
          <View style={{ backgroundColor: brand.colors.errorSoft, borderRadius: 10, padding: 12, marginTop: 8 }}>
            <Text style={{ color: '#991b1b', fontSize: 13 }}>{saveError}</Text>
          </View>
        ) : null}
      </ScrollView>

      {/* Save bar */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: brand.colors.white,
          borderTopWidth: 1,
          borderTopColor: brand.colors.lightGray,
          padding: 16,
          paddingBottom: Platform.OS === 'ios' ? 32 : 16,
        }}
      >
        <TouchableOpacity accessibilityRole="button" hitSlop={12}
          onPress={handleSave}
          disabled={saving}
          style={{
            backgroundColor: PRIMARY,
            borderRadius: 12,
            height: 50,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
            opacity: saving ? 0.7 : 1,
          }}
        >
          {saving ? (
            <ActivityIndicator color={brand.colors.white} />
          ) : (
            <>
              <Ionicons name="checkmark-circle-outline" size={18} color={brand.colors.white} style={{ marginRight: 8 }} />
              <Text style={{ color: brand.colors.white, fontWeight: '700', fontSize: 15 }}>Save Correction</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
