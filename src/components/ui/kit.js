import React from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from './SafeArea';
import { Ionicons } from '@expo/vector-icons';
import brand from '../../theme/brand';

/** @param {any} props */
export function Screen({ children, scroll = true, style, contentStyle, ...props }) {
  const content = scroll ? <ScrollView contentContainerStyle={[styles.content, contentStyle]} keyboardShouldPersistTaps="handled" {...props}>{children}</ScrollView> : children;
  return <SafeAreaView style={[styles.screen, style]}>{content}</SafeAreaView>;
}
/** @param {any} props */
export function Button({ title, onPress, variant = 'primary', icon, busy = false, disabled = false, style, ...props }) {
  const primary = variant === 'primary';
  const color = primary ? brand.colors.white : variant === 'destructive' ? brand.colors.error : brand.colors.primary;
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy} onPress={onPress} style={({ pressed }) => [styles.button, primary ? styles.primary : styles.secondary, (pressed || disabled || busy) && { opacity: 0.65 }, style]} {...props}>
    {busy ? <ActivityIndicator color={color} /> : icon ? <Ionicons name={icon} color={color} size={20} /> : null}<Text style={[styles.buttonText, { color }]}>{title}</Text>
  </Pressable>;
}
/** @param {any} props */
export function Card({ children, style }) { return <View style={[styles.card, style]}>{children}</View>; }
/** @param {any} props */
export function Heading({ title, subtitle }) { return <View style={{ marginBottom: 20 }}><Text accessibilityRole="header" style={styles.title}>{title}</Text>{subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}</View>; }
/** @param {any} props */
export function Notice({ title, message, tone = 'info', action, actionLabel = 'Retry' }) {
  const colors = tone === 'error' ? [brand.colors.error, brand.colors.errorSoft] : tone === 'warning' ? [brand.colors.warning, brand.colors.warningSoft] : [brand.colors.darkGray, brand.colors.infoSoft];
  return <View accessibilityRole={tone === 'error' ? 'alert' : undefined} style={[styles.notice, { backgroundColor: colors[1] }]}><Text style={[styles.noticeTitle, { color: colors[0] }]}>{title}</Text>{message ? <Text style={[styles.body, { color: colors[0] }]}>{message}</Text> : null}{action ? <Button title={actionLabel} onPress={action} variant="secondary" style={{ alignSelf: 'flex-start', marginTop: 8 }} /> : null}</View>;
}
/** @param {any} props */
export function MenuRow({ title, detail, icon = 'chevron-forward', onPress, last = false }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={detail ? `${title}. ${detail}` : title} onPress={onPress} style={({ pressed }) => [styles.row, !last && styles.rowBorder, pressed && { backgroundColor: brand.colors.infoSoft }]}>
    <View style={styles.rowIcon}><Ionicons name={icon} size={22} color={brand.colors.primary} /></View><View style={{ flex: 1 }}><Text style={styles.rowTitle}>{title}</Text>{detail ? <Text style={styles.rowDetail}>{detail}</Text> : null}</View><Ionicons name="chevron-forward" color={brand.colors.gray} size={18} />
  </Pressable>;
}
export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: brand.colors.offWhite }, content: { padding: 20, paddingBottom: 32, gap: 16, flexGrow: 1 },
  title: { color: brand.colors.text, fontSize: 26, lineHeight: 34, fontWeight: '700', letterSpacing: -0.5 }, subtitle: { color: brand.colors.darkGray, fontSize: 15, lineHeight: 23, marginTop: 6 },
  body: { color: brand.colors.darkGray, fontSize: 14, lineHeight: 22 }, section: { color: brand.colors.text, fontSize: 19, lineHeight: 27, fontWeight: '600', marginTop: 8 },
  card: { padding: 18, backgroundColor: brand.colors.white, borderColor: brand.colors.lightGray, borderWidth: 1, borderRadius: 12, gap: 12 },
  button: { minHeight: 48, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 9, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 9, borderWidth: 1 },
  primary: { backgroundColor: brand.colors.primary, borderColor: brand.colors.primary }, secondary: { backgroundColor: brand.colors.white, borderColor: brand.colors.inputBorder }, buttonText: { fontSize: 16, fontWeight: '600', flexShrink: 1 },
  notice: { padding: 16, borderRadius: 10, gap: 5 }, noticeTitle: { fontSize: 15, lineHeight: 22, fontWeight: '600' },
  row: { minHeight: 68, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }, rowBorder: { borderBottomWidth: 1, borderBottomColor: brand.colors.lightGray },
  rowIcon: { width: 40, height: 40, backgroundColor: brand.colors.primaryExtraLight, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, rowTitle: { fontSize: 16, lineHeight: 23, fontWeight: '600', color: brand.colors.text }, rowDetail: { fontSize: 13, lineHeight: 20, color: brand.colors.darkGray, marginTop: 3 },
});
