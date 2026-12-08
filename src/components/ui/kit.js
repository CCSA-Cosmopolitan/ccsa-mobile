import React from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from './SafeArea';
import { Ionicons } from '@expo/vector-icons';
import brand from '../../theme/brand';

/** @param {any} props */
export function Screen({ children, scroll = true, style, contentStyle, ...props }) {
  const content = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.content, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      {...props}
    >
      {children}
    </ScrollView>
  ) : (
    children
  );
  return <SafeAreaView style={[styles.screen, style]}>{content}</SafeAreaView>;
}

/** @param {any} props */
export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  busy = false,
  disabled = false,
  style,
  ...props
}) {
  const primary = variant === 'primary';
  const destructive = variant === 'destructive';
  const color = primary ? brand.colors.white : destructive ? brand.colors.error : brand.colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.primary : destructive ? styles.destructive : styles.secondary,
        (pressed || disabled || busy) && { opacity: 0.72 },
        style,
      ]}
      {...props}
    >
      {busy ? (
        <ActivityIndicator color={color} size="small" />
      ) : icon ? (
        <Ionicons name={icon} color={color} size={18} />
      ) : null}
      <Text style={[styles.buttonText, { color }]}>{title}</Text>
    </Pressable>
  );
}

/** @param {any} props */
export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** @param {any} props */
export function Heading({ title, subtitle }) {
  return (
    <View style={{ marginBottom: 4 }}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

/** @param {any} props */
export function Notice({ title, message, tone = 'info', action, actionLabel = 'Retry' }) {
  const colors =
    tone === 'error'
      ? [brand.colors.error, brand.colors.errorSoft, '#FECACA']
      : tone === 'warning'
      ? [brand.colors.warning, brand.colors.warningSoft, '#FDE68A']
      : [brand.colors.primary, brand.colors.primaryExtraLight, brand.colors.primaryLight];

  return (
    <View
      accessibilityRole={tone === 'error' ? 'alert' : undefined}
      style={[styles.notice, { backgroundColor: colors[1], borderColor: colors[2] }]}
    >
      <Text style={[styles.noticeTitle, { color: colors[0] }]}>{title}</Text>
      {message ? <Text style={[styles.body, { color: colors[0] }]}>{message}</Text> : null}
      {action ? (
        <Button
          title={actionLabel}
          onPress={action}
          variant="secondary"
          style={{ alignSelf: 'flex-start', marginTop: 8, minHeight: 38, paddingVertical: 8 }}
        />
      ) : null}
    </View>
  );
}

/** @param {any} props */
export function MenuRow({ title, detail, icon = 'chevron-forward', onPress, last = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${title}. ${detail}` : title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        !last && styles.rowBorder,
        pressed && { backgroundColor: brand.colors.offWhite },
      ]}
    >
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={20} color={brand.colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        {detail ? <Text style={styles.rowDetail}>{detail}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" color={brand.colors.gray} size={18} />
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: brand.colors.offWhite },
  content: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 32, gap: 14, flexGrow: 1 },
  title: {
    color: brand.colors.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  subtitle: { color: brand.colors.darkGray, fontSize: 14, lineHeight: 20, marginTop: 4 },
  body: { color: brand.colors.darkGray, fontSize: 13.5, lineHeight: 20 },
  section: {
    color: brand.colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  card: {
    padding: 16,
    backgroundColor: brand.colors.white,
    borderColor: brand.colors.lightGray,
    borderWidth: 1,
    borderRadius: 14,
    gap: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  button: {
    minHeight: 46,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
  },
  primary: { backgroundColor: brand.colors.primary, borderColor: brand.colors.primary },
  secondary: { backgroundColor: brand.colors.white, borderColor: brand.colors.lightGray },
  destructive: { backgroundColor: brand.colors.errorSoft, borderColor: '#FECACA' },
  buttonText: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  notice: { padding: 14, borderRadius: 12, borderWidth: 1, gap: 4 },
  noticeTitle: { fontSize: 14, lineHeight: 20, fontWeight: '700' },
  row: { minHeight: 56, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: brand.colors.surface },
  rowIcon: {
    width: 36,
    height: 36,
    backgroundColor: brand.colors.primaryExtraLight,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: brand.colors.text },
  rowDetail: { fontSize: 12.5, lineHeight: 18, color: brand.colors.darkGray, marginTop: 2 },
});
