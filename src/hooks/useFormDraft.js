import { useEffect, useRef, useState } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { auth } from '../services/firebase';
import { useAuth } from '../store/AuthContext';
import { draftKey, formDrafts } from '../services/formDrafts';

// Draft persistence never participates in, retries or blocks a server submission.
export function useFormDraft(name, data, restore) {
  const { user } = useAuth();
  const focused = useIsFocused();
  const key = draftKey(auth?.currentUser?.uid || user?.firebaseUid || user?.uid, name);
  const serialized = JSON.stringify(data);
  const initial = useRef(serialized);
  const latest = useRef({ key, serialized, eligible: false });
  const restoreRef = useRef(restore);
  restoreRef.current = restore;
  const paused = useRef(null);
  const sequence = useRef(Promise.resolve());
  const [offered, setOffered] = useState(null);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('');
  const [savedAt, setSavedAt] = useState(null);
  const persist = (targetKey, value) => {
    sequence.current = sequence.current.catch(() => {}).then(() => formDrafts.save(targetKey, JSON.parse(value)));
    return sequence.current;
  };
  latest.current = { key, serialized, eligible: ready && focused && !!key && !offered && serialized !== initial.current && serialized !== paused.current };
  useEffect(() => {
    let active = true;
    setReady(false); setOffered(null); setStatus(''); setSavedAt(null);
    initial.current = serialized;
    paused.current = null;
    formDrafts.read(key).then(draft => { if (active) { setOffered(draft); setReady(true); } }).catch(() => { if (active) { setStatus('Draft storage unavailable. You can continue and submit normally.'); setReady(true); } });
    return () => {
      active = false;
      const value = latest.current;
      if (value.key === key && value.eligible) void persist(key, value.serialized).catch(() => {});
    };
  }, [key]);
  useEffect(() => {
    if (!focused) return;
    return () => {
      const value = latest.current;
      if (value.key === key && key && ready && !offered && value.serialized !== initial.current && value.serialized !== paused.current) void persist(key, value.serialized).catch(() => {});
    };
  }, [key, focused, ready, offered]);
  useEffect(() => {
    if (!latest.current.eligible) return;
    let active = true;
    setStatus('Saving draft on this device…');
    const timer = setTimeout(() => { void persist(key, serialized).then(draft => { if (active) { setSavedAt(draft.savedAt); setStatus('Draft saved on this device'); } }).catch(() => { if (active) setStatus('Could not save draft. Keep this form open or submit normally.'); }); }, 800);
    return () => { active = false; clearTimeout(timer); };
  }, [key, serialized, ready, offered, focused]);
  const clear = () => {
    paused.current = latest.current.serialized;
    latest.current.eligible = false;
    setOffered(null); setSavedAt(null); setStatus('');
    sequence.current = sequence.current.catch(() => {}).then(() => formDrafts.clear(key));
    return sequence.current.catch(() => { setStatus('Saved record submitted. Could not remove its device draft.'); });
  };
  return { offered, status, savedAt, clear, resume: () => { if (offered) { restoreRef.current(offered.data); setSavedAt(offered.savedAt); setOffered(null); setStatus('Draft restored. Recheck identity and phone verification before submitting.'); } }, discard: () => { void clear(); } };
}
