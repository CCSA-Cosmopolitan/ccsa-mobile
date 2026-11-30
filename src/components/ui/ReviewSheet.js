import React from 'react';
import { Modal, ScrollView, View, Text } from 'react-native';
import { SafeAreaView } from './SafeArea';
import { Button, Heading, Notice, styles } from './kit';
import brand from '../../theme/brand';
/** @param {any} props */
export default function ReviewSheet({ visible, title, rows, onConfirm, onCancel, busy = false }) {
  return <Modal visible={visible} animationType="slide" onRequestClose={onCancel}><SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: brand.colors.offWhite }}><ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}><Heading title={title} subtitle="Check the captured details before saving." /><Notice title="Your existing validation still applies" message="Saving uses the same FIMS submission and supported offline queue. A saved record does not imply identity approval or certificate issuance." /><View style={styles.card}>{rows.map(([label, value], index) => <View key={index}><Text style={styles.body}>{label}</Text><Text style={styles.rowTitle}>{value === 0 ? '0' : String(value || 'Not recorded')}</Text></View>)}</View></ScrollView><View style={{ padding: 20, gap: 10 }}><Button title="Confirm and save" icon="checkmark-outline" onPress={onConfirm} busy={busy} /><Button title="Back to editing" variant="secondary" onPress={onCancel} disabled={busy} /></View></SafeAreaView></Modal>;
}
