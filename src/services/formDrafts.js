import AsyncStorage from '@react-native-async-storage/async-storage';
const MAX_AGE = 7 * 86400000;
export function draftKey(uid, name) { return uid && name ? `@fims_draft_v1_${encodeURIComponent(uid)}_${encodeURIComponent(name)}` : null; }
export function createDraftStore(storage, now = () => Date.now()) {
  return {
    async read(key) {
      if (!key) return null;
      const value = await storage.getItem(key);
      if (!value) return null;
      const draft = JSON.parse(value);
      if (draft.version !== 1 || !Number.isFinite(draft.savedAt) || now() - draft.savedAt > MAX_AGE || draft.savedAt > now() + 60000 || !draft.data || typeof draft.data !== 'object') return null;
      return draft;
    },
    async save(key, data) {
      if (!key) return null;
      const draft = { version: 1, savedAt: now(), data };
      const value = JSON.stringify(draft);
      if (value.length > 512000) throw new Error('Draft is too large for device storage.');
      await storage.setItem(key, value);
      return draft;
    },
    async clear(key) { if (key) await storage.removeItem(key); },
  };
}
export const formDrafts = createDraftStore(AsyncStorage);
