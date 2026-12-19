import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Alert,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { auth } from '../../services/firebase';
import API_CONFIG from '../../config/api';
import brand from '../../theme/brand';

export interface SoilScanResult {
  soilType: string;
  soilPH: string;
  soilFertility: string;
  confidence?: string;
  colorProfile?: string | null;
  textureProfile?: string | null;
  notes?: string;
}

const SOIL_LABELS: Record<string, string> = {
  CLAY: 'Clay',
  SANDY: 'Sandy',
  LOAMY: 'Loamy',
  SILTY: 'Silty',
  PEATY: 'Peaty',
  ROCKY: 'Rocky',
};

const FERTILITY_LABELS: Record<string, string> = {
  VERY_HIGH: 'Very High',
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
  VERY_LOW: 'Very Low',
};

export default function SoilScannerCard({
  onResult,
}: {
  onResult: (result: SoilScanResult) => void;
}) {
  const [scanning, setScanning] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<SoilScanResult | null>(null);

  const runScan = async (source: 'camera' | 'library') => {
    try {
      const perm =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (perm.status !== 'granted') {
        Alert.alert(
          'Permission Required',
          source === 'camera'
            ? 'Allow camera access to scan soil.'
            : 'Allow photo library access to select a soil photo.'
        );
        return;
      }

      const picker =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              allowsEditing: false,
              quality: 0.45,
              base64: true,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              allowsEditing: false,
              quality: 0.45,
              base64: true,
            });

      if (picker.canceled || !picker.assets?.[0]) return;
      const asset = picker.assets[0];
      if (!asset.base64) {
        Alert.alert('Scan Error', 'Could not read image data. Please try again.');
        return;
      }

      setPreviewUri(asset.uri);
      setScanning(true);

      const user = auth?.currentUser;
      const token = user ? await user.getIdToken() : null;
      if (!token) {
        throw new Error('Sign in to use the AI soil scanner.');
      }

      const res = await fetch(`${API_CONFIG.BASE_URL}/api/mobile/ai/analyze-soil`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          imageBase64: asset.base64,
          mimeType: asset.mimeType || 'image/jpeg',
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.data) {
        throw new Error(json?.error || 'Could not analyze soil photo. Try again in better light.');
      }

      const result: SoilScanResult = json.data;
      setLastResult(result);
      onResult(result);
    } catch (e: any) {
      Alert.alert('Soil Scan Failed', e?.message || 'Unable to analyze soil photo right now.');
    } finally {
      setScanning(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.iconBox}>
          <Ionicons name="scan-outline" size={20} color={brand.colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>AI Camera Soil Scanner</Text>
          <Text style={styles.subtitle}>
            Point your camera at bare farm soil to predict soil type, pH, and fertility automatically.
          </Text>
        </View>
      </View>

      <View style={styles.btnRow}>
        <TouchableOpacity
          accessibilityRole="button"
          disabled={scanning}
          onPress={() => runScan('camera')}
          style={[styles.primaryBtn, scanning && { opacity: 0.65 }]}
        >
          {scanning ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Ionicons name="camera-outline" size={18} color="#ffffff" />
          )}
          <Text style={styles.primaryBtnText}>
            {scanning ? 'Analyzing soil...' : 'Scan Soil with Camera'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          disabled={scanning}
          onPress={() => runScan('library')}
          style={[styles.secondaryBtn, scanning && { opacity: 0.65 }]}
        >
          <Ionicons name="images-outline" size={18} color={brand.colors.primary} />
        </TouchableOpacity>
      </View>

      {lastResult && (
        <View style={styles.resultBox}>
          <View style={styles.resultTop}>
            {previewUri ? <Image source={{ uri: previewUri }} style={styles.thumb} /> : null}
            <View style={{ flex: 1 }}>
              <View style={styles.badgeRow}>
                <Text style={styles.resultHeading}>AI Soil Estimate Applied</Text>
                {lastResult.confidence ? (
                  <View style={styles.confBadge}>
                    <Text style={styles.confText}>{lastResult.confidence} conf.</Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.metricsRow}>
                <View style={styles.metricPill}>
                  <Text style={styles.metricLabel}>Type</Text>
                  <Text style={styles.metricValue}>
                    {SOIL_LABELS[lastResult.soilType] || lastResult.soilType}
                  </Text>
                </View>
                <View style={styles.metricPill}>
                  <Text style={styles.metricLabel}>pH</Text>
                  <Text style={styles.metricValue}>{lastResult.soilPH}</Text>
                </View>
                <View style={styles.metricPill}>
                  <Text style={styles.metricLabel}>Fertility</Text>
                  <Text style={styles.metricValue}>
                    {FERTILITY_LABELS[lastResult.soilFertility] || lastResult.soilFertility}
                  </Text>
                </View>
              </View>
            </View>
          </View>
          {lastResult.notes ? <Text style={styles.notes}>{lastResult.notes}</Text> : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#f0f7ff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 12,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: brand.colors.primary,
  },
  subtitle: {
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
    lineHeight: 17,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: brand.colors.primary,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  secondaryBtn: {
    width: 44,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultBox: {
    marginTop: 12,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  resultTop: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  resultHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f766e',
  },
  confBadge: {
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  confText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#047857',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  metricPill: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    paddingVertical: 5,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  metricLabel: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  metricValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 1,
  },
  notes: {
    fontSize: 12,
    color: '#475569',
    marginTop: 8,
    lineHeight: 17,
  },
});
