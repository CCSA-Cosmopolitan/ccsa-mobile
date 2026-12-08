import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../store/AuthContext';
import { agentService } from '../services/agentService';
import { ROLE_LABELS } from '../navigation/workspace-model';
import API_CONFIG from '../config/api';
import brand from '../theme/brand';

const ProfileScreen = ({ navigation }) => {
  const { user, signOut } = useAuth();
  const [agentProfile, setAgentProfile] = useState(null);

  useEffect(() => {
    let mounted = true;
    agentService
      .getProfile()
      .then((profile) => {
        if (mounted && profile) setAgentProfile(profile);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const photoUrl = agentProfile?.photoUrl || user?.photoUrl || null;
  const hasPhoto = typeof photoUrl === 'string' && /^(https?:|data:image\/)/i.test(photoUrl);
  const fullName =
    [agentProfile?.firstName || user?.firstName, agentProfile?.lastName || user?.lastName]
      .filter(Boolean)
      .join(' ') ||
    user?.displayName ||
    'Field Enumerator';
  const roleLabel = ROLE_LABELS[user?.role] || 'Enrolment Agent';
  const initials =
    fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase() || 'A';

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
          } catch (error) {
            console.error('❌ Sign out error:', error);
            Alert.alert('Error', 'Failed to sign out. Please try again.');
          }
        },
      },
    ]);
  };

  const handlePrivacyPolicy = () => {
    const baseUrl = API_CONFIG.BASE_URL || 'https://fims.cosmopolitan.edu.ng';
    Linking.openURL(`${baseUrl}/privacy`).catch(() => {
      Alert.alert('Error', 'Could not open Privacy Policy link.');
    });
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'To request permanent deletion of your agent account and associated data, you will be redirected to our account deletion portal.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: () => {
            const baseUrl = API_CONFIG.BASE_URL || 'https://fims.cosmopolitan.edu.ng';
            Linking.openURL(`${baseUrl}/delete-account`).catch(() => {
              Alert.alert('Error', 'Could not open account deletion portal.');
            });
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Profile Header Card */}
      <View style={styles.headerCard}>
        <View style={styles.profileRow}>
          {hasPhoto ? (
            <Image source={{ uri: photoUrl }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          )}
          <View style={styles.userInfo}>
            <Text style={styles.userName} numberOfLines={1}>
              {fullName}
            </Text>
            <Text style={styles.userEmail} numberOfLines={1}>
              {user?.email}
            </Text>
            <View style={styles.rolePill}>
              <Text style={styles.rolePillText}>{roleLabel}</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={styles.editButton}
          onPress={() => navigation.navigate('EditProfile')}
          activeOpacity={0.8}
        >
          <Ionicons name="create-outline" size={18} color={brand.colors.primary} />
          <Text style={styles.editButtonText}>Edit Profile</Text>
        </TouchableOpacity>
      </View>

      {/* Account Settings */}
      <Text style={styles.sectionLabel}>ACCOUNT & SECURITY</Text>
      <View style={styles.menuCard}>
        <MenuOption
          icon="key-outline"
          title="Change Password"
          subtitle="Update your account password"
          onPress={() => navigation.navigate('ChangePassword')}
        />
        <MenuOption
          icon="help-circle-outline"
          title="Support"
          subtitle="Contact CCSA technical support"
          onPress={() =>
            Alert.alert('Support', 'For support, please contact: abdulrahman.dauda@cosmopolitan.edu.ng')
          }
        />
        <MenuOption
          icon="information-circle-outline"
          title="About CCSA FIMS"
          subtitle="Version 1.0.0"
          onPress={() => Alert.alert('About', 'CCSA FIMS v1.0.0\nField Information Management System')}
        />
        <MenuOption
          icon="shield-checkmark-outline"
          title="Privacy Policy"
          subtitle="View our data and privacy policy"
          onPress={handlePrivacyPolicy}
        />
        <MenuOption
          icon="trash-outline"
          title="Delete Account"
          subtitle="Request permanent account deletion"
          onPress={handleDeleteAccount}
          danger
          last
        />
      </View>

      {/* Sign Out */}
      <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut} activeOpacity={0.8}>
        <Ionicons name="log-out-outline" size={20} color={brand.colors.error} />
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const MenuOption = ({ icon, title, subtitle, onPress, danger = false, last = false }) => (
  <TouchableOpacity
    style={[styles.menuOption, !last && styles.menuOptionBorder]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <View style={[styles.menuIcon, danger && { backgroundColor: brand.colors.errorSoft }]}>
      <Ionicons name={icon} size={20} color={danger ? brand.colors.error : brand.colors.primary} />
    </View>
    <View style={styles.menuContent}>
      <Text style={[styles.menuTitle, danger && { color: brand.colors.error }]}>{title}</Text>
      <Text style={styles.menuSubtitle}>{subtitle}</Text>
    </View>
    <Ionicons name="chevron-forward" size={18} color={brand.colors.gray} />
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: brand.colors.offWhite },
  content: { padding: 18, paddingBottom: 36, gap: 14 },
  headerCard: {
    backgroundColor: brand.colors.white,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  profileRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: brand.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarImage: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: brand.colors.primaryLight,
    backgroundColor: brand.colors.primaryExtraLight,
    marginRight: 16,
  },
  avatarText: { fontSize: 26, fontWeight: '700', color: brand.colors.white },
  userInfo: { flex: 1 },
  userName: { fontSize: 20, fontWeight: '700', color: brand.colors.text },
  userEmail: { fontSize: 13.5, color: brand.colors.darkGray, marginTop: 2 },
  rolePill: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: brand.colors.primaryExtraLight,
  },
  rolePillText: { fontSize: 11.5, fontWeight: '600', color: brand.colors.primary },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: brand.colors.primaryLight,
    backgroundColor: brand.colors.primaryExtraLight,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  editButtonText: { color: brand.colors.primary, fontSize: 14, fontWeight: '600' },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: brand.colors.darkGray,
    marginLeft: 4,
    marginTop: 4,
  },
  menuCard: {
    backgroundColor: brand.colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
    overflow: 'hidden',
  },
  menuOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  menuOptionBorder: { borderBottomWidth: 1, borderBottomColor: brand.colors.surface },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: brand.colors.primaryExtraLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuContent: { flex: 1 },
  menuTitle: { fontSize: 15, fontWeight: '600', color: brand.colors.text },
  menuSubtitle: { fontSize: 12.5, color: brand.colors.darkGray, marginTop: 1 },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: brand.colors.errorSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 13,
    borderRadius: 12,
    gap: 8,
    marginTop: 4,
  },
  signOutText: { fontSize: 15, fontWeight: '600', color: brand.colors.error },
});

export default ProfileScreen;
