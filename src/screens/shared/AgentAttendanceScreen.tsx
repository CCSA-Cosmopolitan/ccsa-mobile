import React from 'react';
import { View, Text, TouchableOpacity, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AttendanceScreen from '../AttendanceScreen';
import brand from '../../theme/brand';

export default function AgentAttendanceScreen({ navigation }: { navigation?: any }) {
  const canGoBack = typeof navigation?.canGoBack === 'function' && navigation.canGoBack();
  return (
    <View style={{ flex: 1, backgroundColor: brand.colors.offWhite }}>
      <StatusBar barStyle="light-content" backgroundColor={brand.colors.primary} />
      {canGoBack && (
        <View
          style={{
            backgroundColor: brand.colors.primary,
            paddingTop: 12,
            paddingBottom: 12,
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={12}
            onPress={() => navigation.goBack()}
            style={{ padding: 4 }}
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>
          <Text style={{ color: '#ffffff', fontSize: 18, fontWeight: '700' }}>Field Attendance</Text>
        </View>
      )}
      <AttendanceScreen />
    </View>
  );
}
