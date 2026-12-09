import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useAuth } from '../store/AuthContext';
import { Screen, Card, Button, MenuRow, styles as ui } from '../components/ui/kit';
import { defaultModule, modulesForRole, ROLE_LABELS } from '../navigation/workspace-model';
import brand from '../theme/brand';
import CorrectionInboxCard from '../components/CorrectionInboxCard';

const formatFirstName = (raw?: string | null) => {
  const name = (raw || '').trim();
  if (!name) return 'Agent';
  return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
};

export default function HomeScreen({ navigation }: { navigation: any }) {
  const { user } = useAuth() as any;
  const role = user?.role;
  const module = defaultModule(role);
  const modules = modulesForRole(role);
  const firstName = formatFirstName(user?.firstName || user?.displayName?.split(' ')[0]);
  const roleLabel = (ROLE_LABELS as Record<string, string>)[role] || 'Field workspace';

  const openModule = (item: any, capture = false) =>
    navigation.navigate(item.route, {
      screen: item.id === 'households' ? 'HouseholdTabs' : capture ? item.capture : item.record,
      ...(item.id === 'households'
        ? { params: { screen: capture ? item.capture : item.record } }
        : {}),
    });

  return (
    <Screen contentStyle={s.content}>
      {/* Relaxed Greeting */}
      <View style={s.headerBlock}>
        <Text style={s.greeting}>Hello, {firstName}</Text>
        <Text style={s.subtitle}>Capture records, review enrollments, and stay in sync.</Text>
      </View>

      <CorrectionInboxCard navigation={navigation}/>
      {/* Main Enrollment Card — light, airy, relaxed */}
      <Card style={s.mainCard}>
        <View style={s.roleBadge}>
          <Text style={s.roleBadgeText}>{roleLabel}</Text>
        </View>

        <View style={s.moduleCopy}>
          <Text style={s.moduleTitle}>{module?.title || 'No field module assigned'}</Text>
          <Text style={s.moduleDesc}>
            {module?.description || 'Contact your administrator to confirm your assignment.'}
          </Text>
        </View>

        <View style={s.buttonGroup}>
          {module ? (
            <Button
              title={
                module.capture
                  ? `Capture ${
                      module.id === 'farmers'
                        ? 'farmer'
                        : module.id === 'households'
                        ? 'household'
                        : 'agri-business'
                    }`
                  : 'Open assigned work'
              }
              icon={module.capture ? 'add' : 'arrow-forward'}
              onPress={() => openModule(module, !!module.capture)}
            />
          ) : null}

          {module?.capture ? (
            <Button
              title="Browse records"
              variant="secondary"
              icon="search-outline"
              onPress={() => navigation.navigate('Records')}
            />
          ) : null}
        </View>
      </Card>

      {/* Keep track of your work */}
      <View style={s.sectionBlock}>
        <Text accessibilityRole="header" style={s.sectionTitle}>
          Keep track of your work
        </Text>
        <Card style={s.menuCard}>
          <MenuRow
            title="Device sync status"
            detail="Check queued or pending offline uploads."
            icon="cloud-upload-outline"
            onPress={() => navigation.navigate('SyncCentre')}
          />
          <MenuRow
            title="Field performance"
            detail="View enrollment charts and daily totals."
            icon="bar-chart-outline"
            onPress={() => navigation.navigate('Activity')}
            last
          />
        </Card>
      </View>

      {/* Additional modules if agent has more than one */}
      {modules.length > 1 ? (
        <View style={s.sectionBlock}>
          <Text accessibilityRole="header" style={s.sectionTitle}>
            Your modules
          </Text>
          <Card style={s.menuCard}>
            {modules.map((item: any, index: number) => (
              <MenuRow
                key={item.id}
                title={item.title}
                detail={item.description}
                icon={item.icon}
                onPress={() => openModule(item)}
                last={index === modules.length - 1}
              />
            ))}
          </Card>
        </View>
      ) : null}

      {/* Subtle Institutional Footer */}
      <View style={s.footer}>
        <Text style={s.footerLine}>Centre for Climate-Smart Agriculture</Text>
        <Text style={s.footerSub}>Cosmopolitan University Abuja</Text>
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 36,
    gap: 20,
  },
  headerBlock: {
    gap: 5,
  },
  greeting: {
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '700',
    color: brand.colors.text,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14.5,
    lineHeight: 21,
    color: brand.colors.darkGray,
  },
  mainCard: {
    padding: 20,
    borderRadius: 16,
    gap: 14,
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: brand.colors.primaryExtraLight,
  },
  roleBadgeText: {
    color: brand.colors.primary,
    fontSize: 12.5,
    fontWeight: '600',
  },
  moduleCopy: {
    gap: 4,
  },
  moduleTitle: {
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '700',
    color: brand.colors.text,
    letterSpacing: -0.2,
  },
  moduleDesc: {
    fontSize: 14,
    lineHeight: 20,
    color: brand.colors.darkGray,
  },
  buttonGroup: {
    gap: 10,
    marginTop: 4,
  },
  sectionBlock: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16.5,
    lineHeight: 22,
    fontWeight: '700',
    color: brand.colors.text,
    letterSpacing: -0.2,
  },
  menuCard: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 16,
    gap: 0,
  },
  footer: {
    paddingTop: 6,
    gap: 2,
  },
  footerLine: {
    fontSize: 13,
    color: brand.colors.darkGray,
    fontWeight: '500',
  },
  footerSub: {
    fontSize: 12.5,
    color: brand.colors.gray,
  },
});
