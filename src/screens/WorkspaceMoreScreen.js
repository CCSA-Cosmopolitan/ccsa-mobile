import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../store/AuthContext';
import { agentService } from '../services/agentService';
import { Screen, Card, MenuRow, Button } from '../components/ui/kit';
import { modulesForRole, ROLE_LABELS } from '../navigation/workspace-model';
import brand from '../theme/brand';

export default function WorkspaceMoreScreen({ navigation }) {
  const { user, signOut } = useAuth();
  const [profilePhoto, setProfilePhoto] = useState(user?.photoUrl || null);
  const [profileName, setProfileName] = useState(
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.displayName || 'Field Agent'
  );

  useEffect(() => {
    let mounted = true;
    agentService
      .getProfile()
      .then((agent) => {
        if (!mounted || !agent) return;
        if (agent.photoUrl) setProfilePhoto(agent.photoUrl);
        const full = [agent.firstName, agent.lastName].filter(Boolean).join(' ');
        if (full) setProfileName(full);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const modules = modulesForRole(user?.role);
  const roleLabel = ROLE_LABELS[user?.role] || 'Field Enumerator';
  const initials = profileName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase() || 'A';
  const hasPhoto = typeof profilePhoto === 'string' && /^(https?:|data:image\/)/i.test(profilePhoto);

  return (
    <Screen>
      {/* Agent Profile Banner Card */}
      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate('Profile')}
        style={({ pressed }) => [s.profileCard, pressed && { opacity: 0.85 }]}
      >
        {hasPhoto ? (
          <Image source={{ uri: profilePhoto }} style={s.avatarImg} />
        ) : (
          <View style={s.avatarFallback}>
            <Text style={s.avatarInitials}>{initials}</Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={s.name} numberOfLines={1}>
            {profileName}
          </Text>
          <Text style={s.email} numberOfLines={1}>
            {user?.email || ''}
          </Text>
          <View style={s.roleBadge}>
            <Text style={s.roleBadgeText}>{roleLabel}</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={brand.colors.gray} />
      </Pressable>

      {/* Field Tools */}
      <Card style={{ paddingVertical: 6 }}>
        <MenuRow
          title="My Profile"
          detail="Account details, password & privacy"
          icon="person-outline"
          onPress={() => navigation.navigate('Profile')}
        />
        <MenuRow
          title="Attendance"
          detail="Daily field check-in & check-out"
          icon="time-outline"
          onPress={() => navigation.navigate('Attendance')}
        />
        <MenuRow
          title="Device Sync Status"
          detail="Review queued or failed offline uploads"
          icon="cloud-upload-outline"
          onPress={() => navigation.navigate('SyncCentre')}
        />
        <MenuRow
          title="Zora AI Agronomist"
          detail="Ask a question, speak or share a plant photo"
          icon="sparkles-outline"
          onPress={() => navigation.navigate('ZoraAI')}
          last
        />
      </Card>

      {/* Assigned Modules */}
      {modules.length ? (
        <Card style={{ paddingVertical: 6 }}>
          {modules.map((item, index) => (
            <MenuRow
              key={item.id}
              title={item.title}
              icon={item.icon}
              onPress={() =>
                navigation.navigate(item.route, {
                  screen: item.id === 'households' ? 'HouseholdTabs' : item.record,
                  ...(item.id === 'households' ? { params: { screen: item.record } } : {}),
                })
              }
              last={index === modules.length - 1}
            />
          ))}
        </Card>
      ) : null}

      <Button
        title="Sign Out"
        variant="destructive"
        icon="log-out-outline"
        onPress={() =>
          Alert.alert('Sign out?', 'Upload pending work before switching devices.', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Sign out',
              style: 'destructive',
              onPress: () =>
                void signOut().catch(() => Alert.alert('Could not sign out', 'Please try again.')),
            },
          ])
        }
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: brand.colors.white,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  avatarImg: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
    borderColor: brand.colors.primaryLight,
    backgroundColor: brand.colors.primaryExtraLight,
  },
  avatarFallback: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: brand.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: { fontSize: 20, fontWeight: '700', color: brand.colors.white },
  name: { fontSize: 17, fontWeight: '700', color: brand.colors.text },
  email: { fontSize: 13, color: brand.colors.darkGray, marginTop: 2 },
  roleBadge: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: brand.colors.primaryExtraLight,
  },
  roleBadgeText: { fontSize: 11, fontWeight: '600', color: brand.colors.primary },
});
