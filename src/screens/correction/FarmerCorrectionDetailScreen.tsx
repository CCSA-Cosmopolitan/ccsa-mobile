import brand from '../../theme/brand';
import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  ActivityIndicator, StatusBar, Modal, TextInput, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCorrectionStore } from '../../store/correctionStore';
import { reviewRequest } from '../../services/enrollmentReviewService';

const SEND_BACK_FIELDS = [
  { key: 'firstName', label: 'First Name' },
  { key: 'lastName', label: 'Last Name' },
  { key: 'phone', label: 'Phone Number' },
  { key: 'gender', label: 'Gender' },
  { key: 'dateOfBirth', label: 'Date of Birth' },
  { key: 'state', label: 'State' },
  { key: 'lga', label: 'LGA' },
  { key: 'ward', label: 'Ward' },
  { key: 'pollingUnit', label: 'Polling Unit' },
  { key: 'latitude', label: 'GPS Coordinates' },
  { key: 'bankName', label: 'Bank Details' },
  { key: 'farmCapture', label: 'Farm Capture / Boundary' },
];

const PRIMARY = brand.colors.primary;

function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8, marginLeft: 4 }}>
        <Text style={{
          fontSize: 13, fontWeight: '700', color: brand.colors.gray, letterSpacing: 1,
          textTransform: 'uppercase', flex: 1,
        }}>
          {title}
        </Text>
        {action}
      </View>
      <View style={{
        backgroundColor: brand.colors.white, borderRadius: 12, overflow: 'hidden',
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
      }}>
        {children}
      </View>
    </View>
  );
}

function Field({ label, value, last = false }: { label: string; value: string | null | undefined; last?: boolean }) {
  return (
    <View style={{
      paddingHorizontal: 16, paddingVertical: 13,
      borderBottomWidth: last ? 0 : 1, borderBottomColor: brand.colors.infoSoft,
    }}>
      <Text style={{ fontSize: 13, color: brand.colors.gray, marginBottom: 2 }}>{label}</Text>
      <Text style={{
        fontSize: 14, color: value ? brand.colors.text : brand.colors.lightGray,
        fontWeight: value ? '500' : '400',
      }}>
        {value || '—'}
      </Text>
    </View>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colour =
    status === 'Verified'  ? { bg: brand.colors.successSoft, text: '#166534' } :
    status === 'Rejected'  ? { bg: brand.colors.errorSoft, text: '#991b1b' } :
                             { bg: '#dbeafe', text: '#1e40af' };
  return (
    <View style={{ backgroundColor: colour.bg, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 }}>
      <Text style={{ color: colour.text, fontSize: 13, fontWeight: '600' }}>{status}</Text>
    </View>
  );
}

export default function FarmerCorrectionDetailScreen({ route, navigation }: { route: any; navigation: any }) {
  const { farmerId } = route.params as { farmerId: string };
  const {
    selectedFarmer, loadingDetail, detailError, selectFarmer, clearSelected,
    farms, loadingFarms, loadFarms,
  } = useCorrectionStore();

  useEffect(() => {
    selectFarmer(farmerId);
    loadFarms(farmerId);
    return () => clearSelected();
  }, [farmerId]);

  const farmer = selectedFarmer;
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [sendReason, setSendReason] = useState('');
  const [sendFields, setSendFields] = useState<string[]>([]);
  const [sendingBack, setSendingBack] = useState(false);

  const toggleSendField = (k: string) =>
    setSendFields((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]));

  const handleSendBack = async () => {
    if (!farmer) return;
    if (sendReason.trim().length < 5) {
      Alert.alert('Instruction Required', 'Enter a clear correction note (at least 5 characters) for the enrolling agent.');
      return;
    }
    if (sendFields.length === 0) {
      Alert.alert('Select Fields', 'Choose at least one field the enrolling agent needs to fix.');
      return;
    }
    setSendingBack(true);
    try {
      const expandedFields = sendFields.includes('latitude')
        ? [...new Set([...sendFields, 'longitude'])]
        : sendFields;
      await reviewRequest({}, {
        entity: 'farmer',
        recordId: farmer.id,
        action: 'request',
        reason: sendReason.trim(),
        rejectedFields: expandedFields,
      });
      setSendModalOpen(false);
      setSendReason('');
      setSendFields([]);
      Alert.alert('Sent to Enrolling Agent', 'This record has been returned to the enrolling agent for correction.');
    } catch (e: any) {
      Alert.alert('Could Not Send', e?.message || 'Failed to send correction request.');
    } finally {
      setSendingBack(false);
    }
  };
  const name = farmer
    ? [farmer.firstName, farmer.middleName, farmer.lastName].filter(Boolean).join(' ')
    : '';

  if (loadingDetail) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: brand.colors.infoSoft }}>
        <ActivityIndicator size="large" color={PRIMARY} />
        <Text style={{ color: brand.colors.darkGray, marginTop: 12 }}>Loading farmer record…</Text>
      </View>
    );
  }

  if (detailError) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: brand.colors.infoSoft }}>
        <Ionicons name="warning-outline" size={48} color="#f87171" />
        <Text style={{ color: brand.colors.error, fontSize: 15, marginTop: 12, textAlign: 'center' }}>{detailError}</Text>
        <TouchableOpacity accessibilityRole="button" hitSlop={12}
          onPress={() => navigation.goBack()}
          style={{ marginTop: 20, paddingHorizontal: 24, paddingVertical: 10, backgroundColor: PRIMARY, borderRadius: 8 }}
        >
          <Text style={{ color: brand.colors.white, fontWeight: '600' }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!farmer) return null;

  return (
    <View style={{ flex: 1, backgroundColor: brand.colors.infoSoft }}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Clean White Header */}
      <View style={{
        backgroundColor: '#ffffff',
        paddingTop: 44, paddingBottom: 14, paddingHorizontal: 16,
        borderBottomWidth: 1, borderBottomColor: '#e2e8f0',
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <TouchableOpacity
            accessibilityRole="button" hitSlop={12} accessibilityLabel="Back"
            onPress={() => navigation.goBack()}
            style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="arrow-back" size={20} color={PRIMARY} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={{ color: PRIMARY, fontSize: 17, fontWeight: '800' }} numberOfLines={1}>
              {name}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 }}>
              <Text style={{ color: '#64748b', fontSize: 12, fontWeight: '600' }}>NIN: {farmer.nin}</Text>
              <StatusBadge status={farmer.status} />
            </View>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        <Section title="Personal Information">
          <Field label="First Name"        value={farmer.firstName} />
          <Field label="Middle Name"       value={farmer.middleName} />
          <Field label="Last Name"         value={farmer.lastName} />
          <Field label="Date of Birth"     value={farmer.dateOfBirth?.split('T')[0]} />
          <Field label="Gender"            value={farmer.gender} />
          <Field label="Marital Status"    value={farmer.maritalStatus} />
          <Field label="Employment Status" value={farmer.employmentStatus} last />
        </Section>

        <Section title="Contact Information">
          <Field label="Phone"    value={farmer.phone} />
          <Field label="WhatsApp" value={farmer.whatsAppNumber} />
          <Field label="Email"    value={farmer.email} />
          <Field label="Address"  value={farmer.address} last />
        </Section>

        <Section title="Location">
          <Field label="State"        value={farmer.state} />
          <Field label="LGA"          value={farmer.lga} />
          <Field label="Ward"         value={farmer.ward} />
          <Field label="Polling Unit" value={farmer.pollingUnit} last />
        </Section>

        <Section title="Financial Information">
          <Field label="Bank Name"      value={farmer.bankName} />
          <Field label="Account Number" value={farmer.accountNumber} />
          <Field label="Account Name"   value={farmer.accountName} />
          <Field label="BVN"            value={farmer.bvn} last />
        </Section>

        {/* Referees with Edit action */}
        <Section
          title={`Referees (${farmer.referees?.length ?? 0})`}
          action={
            <TouchableOpacity accessibilityRole="button" hitSlop={12}
              onPress={() => navigation.navigate('RefereeEdit', { farmerId: farmer.id })}
              style={{
                flexDirection: 'row', alignItems: 'center', backgroundColor: brand.colors.infoSoft,
                borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4,
              }}
            >
              <Ionicons name="create-outline" size={14} color={PRIMARY} style={{ marginRight: 4 }} />
              <Text style={{ fontSize: 13, color: PRIMARY, fontWeight: '600' }}>Edit</Text>
            </TouchableOpacity>
          }
        >
          {(farmer.referees?.length ?? 0) === 0 ? (
            <View style={{ padding: 16, alignItems: 'center' }}>
              <Text style={{ color: brand.colors.gray, fontSize: 13 }}>No referees on record</Text>
            </View>
          ) : (
            farmer.referees.map((ref: any, i: number) => (
              <Field
                key={ref.id}
                label={`${ref.firstName} ${ref.lastName} · ${ref.relationship}`}
                value={ref.phone}
                last={i === farmer.referees.length - 1}
              />
            ))
          )}
        </Section>

        {/* Farms */}
        <Section title={`Farms (${farms.length})`}>
          {loadingFarms ? (
            <View style={{ padding: 20, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={PRIMARY} />
            </View>
          ) : farms.length === 0 ? (
            <View style={{ padding: 16, alignItems: 'center' }}>
              <Text style={{ color: brand.colors.gray, fontSize: 13 }}>No farms registered</Text>
            </View>
          ) : (
            farms.map((farm: any, i: number) => (
              <TouchableOpacity accessibilityRole="button" hitSlop={12}
                key={farm.id}
                onPress={() => navigation.navigate('FarmCorrectionDetail', { farmId: farm.id, farmerId: farmer.id })}
                activeOpacity={0.75}
                style={{
                  paddingHorizontal: 16, paddingVertical: 14,
                  borderBottomWidth: i < farms.length - 1 ? 1 : 0,
                  borderBottomColor: brand.colors.infoSoft,
                  flexDirection: 'row', alignItems: 'center',
                }}
              >
                <View style={{
                  width: 36, height: 36, borderRadius: 10,
                  backgroundColor: brand.colors.successSoft, alignItems: 'center', justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <Ionicons name="leaf-outline" size={18} color="#065f46" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '600', color: brand.colors.text, fontSize: 14 }}>
                    {farm.primaryCrop ?? 'Unspecified Crop'}
                  </Text>
                  <Text style={{ fontSize: 13, color: brand.colors.darkGray, marginTop: 1 }}>
                    {farm.farmState ?? '—'}{farm.farmSize != null ? ` · ${farm.farmSize} ha` : ''}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={brand.colors.lightGray} />
              </TouchableOpacity>
            ))
          )}
        </Section>
      </ScrollView>

      {/* Bottom Action Bar: Send to Agent OR Edit Directly */}
      <View
        style={{
          position: 'absolute', bottom: 24, left: 16, right: 16,
          flexDirection: 'row', gap: 10,
        }}
      >
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setSendModalOpen(true)}
          style={{
            flex: 1, backgroundColor: '#ffffff', borderWidth: 1.5, borderColor: PRIMARY,
            borderRadius: 14, paddingVertical: 13, paddingHorizontal: 14,
            flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
            shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1, shadowRadius: 6, elevation: 4,
          }}
          activeOpacity={0.85}
        >
          <Ionicons name="send-outline" size={17} color={PRIMARY} />
          <Text style={{ color: PRIMARY, fontWeight: '700', fontSize: 14 }}>Send to Agent</Text>
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => navigation.navigate('CorrectionEdit', { farmerId: farmer.id })}
          style={{
            flex: 1, backgroundColor: PRIMARY,
            borderRadius: 14, paddingVertical: 13, paddingHorizontal: 14,
            flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
            shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.2, shadowRadius: 6, elevation: 5,
          }}
          activeOpacity={0.85}
        >
          <Ionicons name="create-outline" size={17} color={brand.colors.white} />
          <Text style={{ color: brand.colors.white, fontWeight: '700', fontSize: 14 }}>Edit Directly</Text>
        </TouchableOpacity>
      </View>

      {/* Send Back to Enrolling Agent Modal */}
      <Modal visible={sendModalOpen} transparent animationType="slide" onRequestClose={() => setSendModalOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#ffffff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '85%' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <Text style={{ fontSize: 17, fontWeight: '700', color: '#0f172a' }}>Send Correction to Agent</Text>
              <TouchableOpacity onPress={() => setSendModalOpen(false)} hitSlop={12}>
                <Ionicons name="close" size={24} color="#475569" />
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 13, color: '#475569', marginBottom: 12 }}>
              Select the fields that have issues and describe what the enrolling agent should fix.
            </Text>
            <ScrollView style={{ maxHeight: 340 }} keyboardShouldPersistTaps="handled">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                {SEND_BACK_FIELDS.map((item) => {
                  const active = sendFields.includes(item.key);
                  return (
                    <TouchableOpacity
                      key={item.key}
                      onPress={() => toggleSendField(item.key)}
                      style={{
                        paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999,
                        borderWidth: 1,
                        borderColor: active ? PRIMARY : '#cbd5e1',
                        backgroundColor: active ? '#e0f2fe' : '#f8fafc',
                      }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: active ? '700' : '500', color: active ? PRIMARY : '#334155' }}>
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={{ fontSize: 13, fontWeight: '600', color: '#0f172a', marginBottom: 6 }}>
                Correction Instructions *
              </Text>
              <TextInput
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                value={sendReason}
                onChangeText={setSendReason}
                placeholder="Explain clearly what needs to be corrected..."
                placeholderTextColor="#94a3b8"
                style={{
                  borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10,
                  padding: 12, minHeight: 96, fontSize: 14, color: '#0f172a',
                  marginBottom: 16,
                }}
              />
            </ScrollView>
            <TouchableOpacity
              disabled={sendingBack}
              onPress={handleSendBack}
              style={{
                backgroundColor: sendingBack ? '#94a3b8' : PRIMARY,
                borderRadius: 12, paddingVertical: 14, alignItems: 'center',
              }}
            >
              <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 15 }}>
                {sendingBack ? 'Sending...' : 'Send Correction Request'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
