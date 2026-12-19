import brand from '../../theme/brand';
import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  ActivityIndicator, StatusBar, Modal, TextInput, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCorrectionStore } from '../../store/correctionStore';
import { reviewRequest } from '../../services/enrollmentReviewService';

const FARM_SEND_BACK_FIELDS = [
  { key: 'primaryCrop', label: 'Primary Crop' },
  { key: 'farmPolygon', label: 'Farm Boundary' },
  { key: 'farmLatitude', label: 'GPS Coordinates' },
  { key: 'farmState', label: 'State' },
  { key: 'farmLocalGovernment', label: 'LGA' },
  { key: 'farmWard', label: 'Ward' },
  { key: 'farmPollingUnit', label: 'Polling Unit' },
  { key: 'soilType', label: 'Soil Type' },
  { key: 'soilPH', label: 'Soil pH' },
  { key: 'soilFertility', label: 'Soil Fertility' },
  { key: 'farmOwnership', label: 'Ownership' },
];

const PRIMARY = brand.colors.primary;
const BG = brand.colors.infoSoft;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{
        fontSize: 13, fontWeight: '700', color: brand.colors.gray, letterSpacing: 1,
        textTransform: 'uppercase', marginBottom: 8, marginLeft: 4,
      }}>
        {title}
      </Text>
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

function Field({ label, value, last = false }: { label: string; value: string | number | null | undefined; last?: boolean }) {
  const display = value !== null && value !== undefined && value !== '' ? String(value) : '—';
  return (
    <View style={{
      paddingHorizontal: 16, paddingVertical: 13,
      borderBottomWidth: last ? 0 : 1, borderBottomColor: brand.colors.infoSoft,
    }}>
      <Text style={{ fontSize: 13, color: brand.colors.gray, marginBottom: 2 }}>{label}</Text>
      <Text style={{
        fontSize: 14, color: display === '—' ? brand.colors.lightGray : brand.colors.text,
        fontWeight: display === '—' ? '400' : '500',
      }}>
        {display}
      </Text>
    </View>
  );
}

export default function FarmCorrectionDetailScreen({ route, navigation }: { route: any; navigation: any }) {
  const { farmId, farmerId } = route.params;
  const { selectedFarm, loadingFarms, farmError, selectFarm, clearSelectedFarm } = useCorrectionStore();

  useEffect(() => {
    selectFarm(farmId);
    return () => clearSelectedFarm();
  }, [farmId]);

  if (loadingFarms) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: BG }}>
        <ActivityIndicator size="large" color={PRIMARY} />
        <Text style={{ color: brand.colors.darkGray, marginTop: 12 }}>Loading farm record…</Text>
      </View>
    );
  }

  if (farmError || !selectedFarm) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: BG }}>
        <Ionicons name="warning-outline" size={48} color="#f87171" />
        <Text style={{ color: brand.colors.error, fontSize: 15, marginTop: 12, textAlign: 'center' }}>
          {farmError ?? 'Farm not found'}
        </Text>
        <TouchableOpacity accessibilityRole="button" hitSlop={12} onPress={() => navigation.goBack()}
          style={{ marginTop: 20, paddingHorizontal: 24, paddingVertical: 10, backgroundColor: PRIMARY, borderRadius: 8 }}>
          <Text style={{ color: brand.colors.white, fontWeight: '600' }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const farm = selectedFarm;
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [sendReason, setSendReason] = useState('');
  const [sendFields, setSendFields] = useState<string[]>([]);
  const [sendingBack, setSendingBack] = useState(false);

  const toggleField = (k: string) =>
    setSendFields((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]));

  const handleSendBack = async () => {
    if (!farm) return;
    if (sendReason.trim().length < 5) {
      Alert.alert('Instruction Required', 'Enter a clear correction note (at least 5 characters).');
      return;
    }
    if (sendFields.length === 0) {
      Alert.alert('Select Fields', 'Choose at least one farm field that needs correction.');
      return;
    }
    setSendingBack(true);
    try {
      const expanded = sendFields.includes('farmLatitude')
        ? [...new Set([...sendFields, 'farmLongitude'])]
        : sendFields;
      await reviewRequest({}, {
        entity: 'farm',
        recordId: farm.id,
        action: 'request',
        reason: sendReason.trim(),
        rejectedFields: expanded,
      });
      setSendModalOpen(false);
      setSendReason('');
      setSendFields([]);
      Alert.alert('Sent to Enrolling Agent', 'This farm record has been returned to the enrolling agent for correction.');
    } catch (e: any) {
      Alert.alert('Could Not Send', e?.message || 'Failed to send farm correction request.');
    } finally {
      setSendingBack(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <StatusBar barStyle="dark-content" backgroundColor={brand.colors.white} />

      {/* Clean White Header */}
      <View style={{ backgroundColor: '#ffffff', paddingTop: 44, paddingBottom: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' }}>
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
              {farm.primaryCrop ?? 'Farm Record'}
            </Text>
            <Text style={{ color: '#64748b', fontSize: 12, fontWeight: '600', marginTop: 2 }} numberOfLines={1}>
              {farm.farmState ?? '—'}{farm.farmLocalGovernment ? ` · ${farm.farmLocalGovernment}` : ''}{farm.farmSize != null ? ` · ${farm.farmSize} ha` : ''}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        <Section title="Crop Information">
          <Field label="Primary Crop"       value={farm.primaryCrop} />
          <Field label="Secondary Crops"    value={farm.secondaryCrop?.join(', ')} />
          <Field label="Crop Variety"       value={farm.cropVariety} />
          <Field label="Produce Category"   value={farm.produceCategory} last />
        </Section>

        <Section title="Farm Location">
          <Field label="State"              value={farm.farmState} />
          <Field label="Local Government"   value={farm.farmLocalGovernment} />
          <Field label="Ward"               value={farm.farmWard} />
          <Field label="Polling Unit"       value={farm.farmPollingUnit} />
          <Field label="Landforms"          value={farm.landforms} />
          <Field label="Latitude"           value={farm.farmLatitude} />
          <Field label="Longitude"          value={farm.farmLongitude} last />
        </Section>

        <Section title="Farm Details">
          <Field label="Farm Size (ha)"     value={farm.farmSize} />
          <Field label="Farm Area"          value={farm.farmArea} />
          <Field label="Farm Elevation"     value={farm.farmElevation} />
          <Field label="Farm Ownership"     value={farm.farmOwnership} />
          <Field label="Farming Season"     value={farm.farmingSeason} />
          <Field label="Farming Experience" value={farm.farmingExperience != null ? `${farm.farmingExperience} years` : null} last />
        </Section>

        <Section title="Soil Information">
          <Field label="Soil Type"          value={farm.soilType} />
          <Field label="Soil pH"            value={farm.soilPH} />
          <Field label="Soil Fertility"     value={farm.soilFertility} last />
        </Section>

        <Section title="Yield Information">
          <Field label="Year"               value={farm.year} />
          <Field label="Yield Season"       value={farm.yieldSeason} />
          <Field label="Crop"               value={farm.crop} />
          <Field label="Quantity (kg)"      value={farm.quantity} last />
        </Section>
      </ScrollView>

      {/* Bottom Action Bar: Send to Agent OR Edit Directly */}
      <View style={{ position: 'absolute', bottom: 24, left: 16, right: 16, flexDirection: 'row', gap: 10 }}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setSendModalOpen(true)}
          style={{
            flex: 1, backgroundColor: '#ffffff', borderWidth: 1.5, borderColor: PRIMARY,
            borderRadius: 14, paddingVertical: 13, paddingHorizontal: 14,
            flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
            shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 6, elevation: 4,
          }}
          activeOpacity={0.85}
        >
          <Ionicons name="send-outline" size={17} color={PRIMARY} />
          <Text style={{ color: PRIMARY, fontWeight: '700', fontSize: 14 }}>Send to Agent</Text>
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => navigation.navigate('FarmEdit', { farmId: farm.id })}
          style={{
            flex: 1, backgroundColor: PRIMARY, borderRadius: 14, paddingVertical: 13, paddingHorizontal: 14,
            flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
            shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 5,
          }}
          activeOpacity={0.85}
        >
          <Ionicons name="create-outline" size={17} color={brand.colors.white} />
          <Text style={{ color: brand.colors.white, fontWeight: '700', fontSize: 14 }}>Edit Directly</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={sendModalOpen} transparent animationType="slide" onRequestClose={() => setSendModalOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#ffffff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '85%' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <Text style={{ fontSize: 17, fontWeight: '700', color: '#0f172a' }}>Send Farm Correction to Agent</Text>
              <TouchableOpacity onPress={() => setSendModalOpen(false)} hitSlop={12}>
                <Ionicons name="close" size={24} color="#475569" />
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 13, color: '#475569', marginBottom: 12 }}>
              Select the farm fields that need fixing and add instructions for the enrolling agent.
            </Text>
            <ScrollView style={{ maxHeight: 320 }} keyboardShouldPersistTaps="handled">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                {FARM_SEND_BACK_FIELDS.map((item) => {
                  const active = sendFields.includes(item.key);
                  return (
                    <TouchableOpacity
                      key={item.key}
                      onPress={() => toggleField(item.key)}
                      style={{
                        paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1,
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
              <Text style={{ fontSize: 13, fontWeight: '600', color: '#0f172a', marginBottom: 6 }}>Correction Instructions *</Text>
              <TextInput
                multiline numberOfLines={4} textAlignVertical="top"
                value={sendReason} onChangeText={setSendReason}
                placeholder="Explain what needs to be re-captured or corrected..."
                placeholderTextColor="#94a3b8"
                style={{ borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, padding: 12, minHeight: 96, fontSize: 14, color: '#0f172a', marginBottom: 16 }}
              />
            </ScrollView>
            <TouchableOpacity
              disabled={sendingBack} onPress={handleSendBack}
              style={{ backgroundColor: sendingBack ? '#94a3b8' : PRIMARY, borderRadius: 12, paddingVertical: 14, alignItems: 'center' }}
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
