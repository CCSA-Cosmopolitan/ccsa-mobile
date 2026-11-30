import React from 'react';
import { Text, View } from 'react-native';
import { useAuth } from '../store/AuthContext';
import { Screen, Heading, Card, Button, MenuRow, styles } from '../components/ui/kit';
import { defaultModule, modulesForRole, ROLE_LABELS } from '../navigation/workspace-model';
import brand from '../theme/brand';
export default function HomeScreen({ navigation }: { navigation: any }) {
  const { user } = useAuth() as any;
  const role = user?.role;
  const module = defaultModule(role);
  const modules = modulesForRole(role);
  const name = user?.firstName || user?.displayName?.split(' ')[0] || 'welcome';
  const openModule = (item: any, capture = false) => navigation.navigate(item.route, { screen: item.id === 'households' ? 'HouseholdTabs' : (capture ? item.capture : item.record), ...(item.id === 'households' ? { params: { screen: capture ? item.capture : item.record } } : {}) });
  return <Screen>
    <Heading title={`Hello, ${name}`} subtitle="Your field workspace. Capture, review and keep work moving." />
    <Card><Text style={{ color: brand.colors.primary, fontSize: 13, fontWeight: '600' }}>{(ROLE_LABELS as Record<string, string>)[role] || 'Field workspace'}</Text><Text style={styles.section}>{module?.title || 'No field module assigned'}</Text><Text style={styles.body}>{module?.description || 'Contact your administrator to confirm your assignment.'}</Text>
      {module ? <Button title={module.capture ? `Capture ${module.id === 'farmers' ? 'farmer' : module.id === 'households' ? 'household' : 'agri-business'}` : 'Open assigned work'} icon={module.capture ? 'add' : 'arrow-forward'} onPress={() => openModule(module, !!module.capture)} /> : null}
      {module?.capture ? <Button title="Browse records" variant="secondary" icon="search-outline" onPress={() => navigation.navigate('Records')} /> : null}
    </Card>
    <Text accessibilityRole="header" style={styles.section}>Keep track of your work</Text><Card><MenuRow title="Device sync status" detail="Review queued and failed uploads by record type." icon="cloud-upload-outline" onPress={() => navigation.navigate('SyncCentre')} /><MenuRow title="Field performance" detail="View results with their data source and reporting scope." icon="bar-chart-outline" onPress={() => navigation.navigate('Activity')} last /></Card>
    {modules.length > 1 ? <><Text accessibilityRole="header" style={styles.section}>Your modules</Text><Card>{modules.map((item: any, index: number) => <MenuRow key={item.id} title={item.title} detail={item.description} icon={item.icon} onPress={() => openModule(item)} last={index === modules.length - 1} />)}</Card></> : null}
    <View><Text style={styles.body}>Centre for Climate-Smart Agriculture</Text><Text style={styles.body}>Cosmopolitan University Abuja</Text></View>
  </Screen>;
}
