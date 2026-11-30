import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { offlineCacheService } from '../services/offlineCacheService';
import brand from '../theme/brand';

// Takes layout space, so an offline notice never covers a header, form or submit control.
export default function NetworkStatusBanner() {
  const [online, setOnline] = useState(true);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    let active = true;
    const unsubscribe = offlineCacheService.onNetworkChange(value => { if (active) setOnline(value); });
    void (async () => { try { await offlineCacheService.initialize(); const value = await offlineCacheService.checkOnline(); if (active) setOnline(value); } catch { /* Connectivity is independent of server submission. */ } })();
    return () => { active = false; unsubscribe?.(); };
  }, []);
  if (online) return null;
  return <View accessibilityLiveRegion="polite" style={[styles.banner, { paddingTop: Math.max(12, insets.top) }]}><Ionicons name="cloud-offline-outline" color={brand.colors.warning} size={20} /><View style={{ flex: 1 }}><Text style={styles.title}>You're offline</Text><Text style={styles.message}>Supported captures can be saved on this device. Review uploads in Device sync status when connected.</Text></View></View>;
}
const styles = StyleSheet.create({ banner: { paddingHorizontal: 16, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: brand.colors.warningSoft }, title: { color: brand.colors.warning, fontSize: 14, fontWeight: '600' }, message: { color: brand.colors.warning, fontSize: 13, lineHeight: 19, marginTop: 3 } });
