import React from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../store/AuthContext';
import { Screen, Heading, Card, MenuRow, Button } from '../components/ui/kit';
import { modulesForRole } from '../navigation/workspace-model';
export default function WorkspaceMoreScreen({ navigation }) {
  const { user, signOut } = useAuth();
  const modules = modulesForRole(user?.role);
  return <Screen><Heading title="More" subtitle="Your account, modules and field tools." /><Card><MenuRow title="My profile" icon="person-outline" onPress={() => navigation.navigate('Profile')} /><MenuRow title="Attendance" icon="time-outline" onPress={() => navigation.navigate('Attendance')} /><MenuRow title="Device sync status" icon="cloud-upload-outline" onPress={() => navigation.navigate('SyncCentre')} /><MenuRow title="Zora agronomist" detail="Ask a question, speak or share a plant photo." icon="sparkles-outline" onPress={() => navigation.navigate('ZoraAI')} last /></Card>
    {modules.length ? <Card>{modules.map((item, index) => <MenuRow key={item.id} title={item.title} icon={item.icon} onPress={() => navigation.navigate(item.route, { screen: item.id === 'households' ? 'HouseholdTabs' : item.record, ...(item.id === 'households' ? { params: { screen: item.record } } : {}) })} last={index === modules.length - 1} />)}</Card> : null}
    <Button title="Sign out" variant="destructive" icon="log-out-outline" onPress={() => Alert.alert('Sign out?', 'Upload pending work before switching devices.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: () => void signOut().catch(() => Alert.alert('Could not sign out', 'Please try again.')) }])} /></Screen>;
}
