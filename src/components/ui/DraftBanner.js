import React from 'react';
import { View, Text } from 'react-native';
import { Button, Notice, styles } from './kit';
/** @param {any} props */
export default function DraftBanner({ draft }) {
  if (!draft.offered && !draft.status) return null;
  return <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>{draft.offered ? <Notice title="An unfinished draft is available" message={`Saved on this device ${new Date(draft.offered.savedAt).toLocaleString()}. Drafts expire after seven days.`} /> : <Text accessibilityLiveRegion="polite" style={styles.body}>{draft.status}{draft.savedAt ? ` · ${new Date(draft.savedAt).toLocaleTimeString()}` : ''}</Text>}{draft.offered ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}><Button title="Resume draft" onPress={draft.resume} /><Button title="Discard saved draft" variant="secondary" onPress={draft.discard} /></View> : null}</View>;
}
