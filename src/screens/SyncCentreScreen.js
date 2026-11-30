import React, { useCallback, useState } from 'react';
import { Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { auth } from '../services/firebase';
import { readQueueSummary } from '../services/queueSummary';
import { Screen, Heading, Card, Button, Notice, styles } from '../components/ui/kit';
import SyncStatusModal from '../components/SyncStatusModal';
import { useAuth } from '../store/AuthContext';
export default function SyncCentreScreen({ navigation }) {
  const { user } = useAuth();
  const [groups, setGroups] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showFarms, setShowFarms] = useState(false);
  const refresh = useCallback(async () => { setRefreshing(true); try { setGroups(await readQueueSummary(auth?.currentUser?.uid)); } finally { setRefreshing(false); } }, [user?.uid, user?.id]);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  return <Screen><Heading title="Device sync status" subtitle="Upload queues for this account on this device. Registration approval and identity checks are separate." /><Button title="Refresh status" variant="secondary" icon="refresh-outline" busy={refreshing} onPress={refresh} />
    {!groups ? <Notice title={refreshing ? 'Reading device queues…' : 'Queue status unavailable'} message="Sign in to view the queues belonging to your account." /> : groups.map(group => <Card key={group.key}><Text style={styles.section}>{group.title}</Text>{group.available ? <Text style={styles.body}>{group.pending} queued · {group.syncing} uploading · {group.failed} need attention · {group.synced} marked synced</Text> : <Notice tone="error" title="Could not read this queue" action={refresh} />}</Card>)}
    <Notice title="Connection and sync are different" message="Being online does not confirm an upload. Use the existing module's upload controls to retry work, then refresh these counts. These cover farmer, farm, household and operation queues; they do not verify every server record." />
    {['agent', 'admin', 'manager'].includes(user?.role) ? <Button title="Open farm upload controls" variant="secondary" onPress={() => setShowFarms(true)} /> : null}
    {['household_agent', 'admin', 'manager'].includes(user?.role) ? <Button title="Open household upload controls" variant="secondary" onPress={() => navigation.navigate('HouseholdApp', { screen: 'HouseholdTabs', params: { screen: 'HouseholdList' } })} /> : null}
    <SyncStatusModal visible={showFarms} onClose={() => { setShowFarms(false); void refresh(); }} /></Screen>;
}
