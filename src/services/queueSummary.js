import AsyncStorage from '@react-native-async-storage/async-storage';
export function summarizeQueue(records) {
  if (!Array.isArray(records)) throw new Error('Queue is not available');
  return records.reduce((counts, record) => {
    if (record.status === 'synced') counts.synced++;
    else if (record.status === 'failed') counts.failed++;
    else if (record.status === 'syncing') counts.syncing++;
    else counts.pending++;
    return counts;
  }, { pending: 0, failed: 0, syncing: 0, synced: 0 });
}
// Read-only: do not migrate, recover, delete or upload records while rendering status.
export async function readQueueSummary(uid) {
  if (!uid) return null;
  const groups = [['farmers', 'Farmers'], ['farms', 'Farms'], ['households', 'Households'], ['operations', 'Other operations']];
  return Promise.all(groups.map(async ([key, title]) => {
    try { const value = await AsyncStorage.getItem(`@offline_${key}_${uid}`); return { key, title, ...summarizeQueue(value ? JSON.parse(value) : []), available: true }; }
    catch { return { key, title, available: false }; }
  }));
}
