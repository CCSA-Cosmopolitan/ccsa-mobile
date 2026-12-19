import DraftBanner from './ui/DraftBanner';
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import API_CONFIG from '../config/api';
import { auth } from '../services/firebase';
import { ninService } from '../services/ninService';
import brand from '../theme/brand';
import { useFormDraft } from '../hooks/useFormDraft';

const initial = {
  farmerId: '',
  nin: '',
  firstName: '',
  middleName: '',
  lastName: '',
  phone: '',
  whatsAppNumber: '',
  dateOfBirth: '',
  gender: '',
  maritalStatus: '',
  employmentStatus: 'Farmer',
  relationship: '',
  email: '',
  photoUrl: '',
  bankName: '',
  accountNumber: '',
  accountName: '',
  bvn: '',
};

const RELATIONSHIPS = ['Head', 'Spouse', 'Child', 'Other member'] as const;
const MARITAL_STATUSES = ['Single', 'Married', 'Divorced', 'Widowed'] as const;
const EMPLOYMENT_STATUSES = ['Farmer', 'Self-Employed', 'Employed', 'Student', 'Unemployed'] as const;

function normalizeNinDob(raw?: string | null): string {
  if (!raw) return '';
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dm = s.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (dm) return `${dm[3]}-${dm[2]}-${dm[1]}`;
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return '';
}

function normalizeNinGender(raw?: string | null): string {
  const g = String(raw || '').trim().toLowerCase();
  if (g === 'm' || g === 'male') return 'Male';
  if (g === 'f' || g === 'female') return 'Female';
  return '';
}

export default function HouseholdFarmers({
  household,
  navigation,
}: {
  household: any;
  navigation: any;
}) {
  const [data, setData] = useState<any>(null);
  const [form, setForm] = useState(initial);
  const [count, setCount] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [ninLoading, setNinLoading] = useState(false);
  const [ninVerified, setNinVerified] = useState(false);
  const [linkMode, setLinkMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchDone, setSearchDone] = useState(false);
  const [selectedFarmer, setSelectedFarmer] = useState<any>(null);

  const searchExistingFarmers = async () => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      Alert.alert('Search Farmer', 'Enter at least 2 characters of the farmer name or phone number.');
      return;
    }
    setSearching(true);
    setError('');
    try {
      const user = auth.currentUser;
      if (!user) throw Error('Sign in again.');
      const token = await user.getIdToken();
      const params = new URLSearchParams({ search: q, mine: '1', limit: '12' }).toString();
      const r = await fetch(`${API_CONFIG.BASE_URL}/api/mobile/farmers?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(d.error || 'Could not search farmers.');
      setSearchResults(Array.isArray(d.farmers) ? d.farmers : []);
      setSearchDone(true);
    } catch (e: any) {
      setError(e?.message || 'Farmer search failed.');
    } finally {
      setSearching(false);
    }
  };

  const draft = useFormDraft(
    'household-farmers-' + (household.id || household.offlineId),
    form,
    (v: any) => setForm({ ...initial, ...v })
  );

  const call = async (body?: any) => {
    const user = auth.currentUser;
    if (!user) throw Error('Sign in again.');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const r = await fetch(
        `${API_CONFIG.BASE_URL}/api/mobile/households/${encodeURIComponent(household.id)}/farmers`,
        {
          headers: {
            Authorization: `Bearer ${await user.getIdToken()}`,
            'Content-Type': 'application/json',
          },
          ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
          signal: controller.signal,
        }
      );
      const d = await r.json();
      if (auth.currentUser?.uid !== user.uid) throw Error('Account changed. Reopen this household.');
      if (!r.ok) throw Error(d.error || 'Could not save household farmer.');
      return d;
    } finally {
      clearTimeout(timer);
    }
  };

  const load = async () => {
    if (!household.id) return;
    try {
      const d = await call();
      setData(d);
      setCount(d.reportedCount == null ? '' : String(d.reportedCount));
      setError('');
    } catch (e: any) {
      setError(e.message || 'Connect to FIMS to load household farmers.');
    }
  };

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [household.id])
  );

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e: any) {
      setError(e.message || 'Save failed. Your draft remains available.');
    } finally {
      setBusy(false);
    }
  };

  const resetWizard = () => {
    setForm(initial);
    setStep(1);
    setNinVerified(false);
    setLinkMode(false);
    setSearchQuery('');
    setSearchResults([]);
    setSearchDone(false);
    setSelectedFarmer(null);
    setError('');
  };

  const handleVerifyNin = async () => {
    const cleaned = form.nin.replace(/\D/g, '');
    if (cleaned.length !== 11) {
      Alert.alert('Invalid NIN', 'Please enter an exact 11-digit National Identification Number.');
      return;
    }
    setNinLoading(true);
    setError('');
    try {
      const res: any = await ninService.lookupNIN(cleaned);
      const info = res?.data || res;
      if (!info || (!info.firstName && !info.firstname && !info.first_name)) {
        throw new Error(res?.message || res?.error || 'NIN record could not be verified.');
      }
      const photoRaw = info.photo || info.photoUrl || '';
      const photoUrl = photoRaw
        ? photoRaw.startsWith('data:') || photoRaw.startsWith('http')
          ? photoRaw
          : `data:image/jpeg;base64,${photoRaw}`
        : '';

      setForm((prev) => ({
        ...prev,
        nin: cleaned,
        firstName: info.firstName || info.firstname || info.first_name || prev.firstName,
        middleName: info.middleName || info.middlename || info.middle_name || prev.middleName,
        lastName: info.lastName || info.lastname || info.surname || info.last_name || prev.lastName,
        dateOfBirth: normalizeNinDob(info.dateOfBirth || info.birthdate || info.dob) || prev.dateOfBirth,
        gender: normalizeNinGender(info.gender) || prev.gender,
        phone: (info.phone || info.telephoneno || prev.phone || '').replace(/\D/g, '').slice(0, 11),
        photoUrl: photoUrl || prev.photoUrl,
      }));
      setNinVerified(true);
      setStep(2);
    } catch (e: any) {
      Alert.alert(
        'NIN Verification Failed',
        e?.message || 'Unable to verify NIN right now. Check the 11 digits and network connection.'
      );
    } finally {
      setNinLoading(false);
    }
  };

  const handleNextFromStep2 = () => {
    if (!form.firstName.trim() || !form.lastName.trim()) {
      Alert.alert('Missing Name', 'First name and last name are required.');
      return;
    }
    if (!/^\d{11}$/.test(form.nin.trim())) {
      Alert.alert('Invalid NIN', 'An 11-digit NIN is required.');
      return;
    }
    if (!/^0\d{10}$/.test(form.phone.replace(/\D/g, ''))) {
      Alert.alert('Invalid Phone', 'Enter a valid 11-digit Nigerian mobile number (e.g. 08012345678).');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.dateOfBirth.trim())) {
      Alert.alert('Invalid Date of Birth', 'Enter date of birth in YYYY-MM-DD format.');
      return;
    }
    if (!form.gender) {
      Alert.alert('Missing Gender', 'Select Male or Female.');
      return;
    }
    if (!form.relationship) {
      Alert.alert('Missing Relationship', 'Select relationship to the household head.');
      return;
    }
    setStep(3);
  };

  const handleSaveFarmer = () => {
    void run(async () => {
      if (!form.relationship) {
        throw Error('Select relationship to the household head.');
      }
      const payload = linkMode && form.farmerId.trim()
        ? { farmerId: form.farmerId.trim(), relationship: form.relationship }
        : {
            relationship: form.relationship,
            nin: form.nin.trim(),
            firstName: form.firstName.trim(),
            middleName: form.middleName.trim() || undefined,
            lastName: form.lastName.trim(),
            phone: form.phone.replace(/\D/g, ''),
            whatsAppNumber: form.whatsAppNumber.replace(/\D/g, '') || undefined,
            dateOfBirth: form.dateOfBirth.trim(),
            gender: form.gender,
            maritalStatus: form.maritalStatus || undefined,
            employmentStatus: form.employmentStatus || 'Farmer',
            email: form.email.trim() || undefined,
            photoUrl: form.photoUrl || undefined,
            bankName: form.bankName.trim() || undefined,
            accountNumber: form.accountNumber.trim() || undefined,
            accountName: form.accountName.trim() || undefined,
            bvn: form.bvn.trim() || undefined,
          };

      const saved = await call({
        ...payload,
        requestId: `member-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      });
      void draft.clear();
      const createdFarmerId = saved?.farmerId;
      const farmerSummary = {
        id: createdFarmerId,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        state: household.state,
        lga: household.lga,
        ward: household.ward,
        pollingUnit: household.pollingUnit,
      };
      resetWizard();
      setShow(false);
      await load();
      Alert.alert('Household Farmer Registered', 'Would you like to capture their farm boundary now?', [
        { text: 'Later', style: 'cancel' },
        {
          text: 'Capture Farm Now',
          onPress: () => {
            if (createdFarmerId) {
              navigation.navigate('AddFarm', { farmerId: createdFarmerId, farmer: farmerSummary, household });
            }
          },
        },
      ]);
    });
  };

  const button = (text: string, onPress: () => void, disabled = false, secondary = false) => (
    <TouchableOpacity
      accessibilityRole="button"
      disabled={busy || disabled}
      style={[
        styles.btn,
        secondary && styles.btnSecondary,
        (busy || disabled) && styles.btnDisabled,
      ]}
      onPress={onPress}
    >
      <Text style={[styles.btnText, secondary && { color: brand.colors.primary }]}>{text}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Farmers in this Household</Text>
      <DraftBanner draft={draft} />
      <Text style={styles.desc}>
        Count all household members who farm (including the household head). Each farmer is validated via NIN and registered with full details before capturing their farms.
      </Text>

      {!household.id ? (
        <Text style={styles.desc}>
          Sync this household first before registering household farmers. Your farming member count is saved with the household.
        </Text>
      ) : (
        <>
          <View style={styles.counterRow}>
            <Text style={styles.counterText}>
              {data?.members.length || 0} registered / {data?.reportedCount ?? '—'} reported farmers
            </Text>
          </View>

          <Text style={styles.label}>Number of household members who are farmers</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              accessibilityLabel="Number of farming members"
              keyboardType="number-pad"
              value={count}
              onChangeText={(v) => setCount(v.replace(/\D/g, ''))}
              style={[styles.input, { flex: 1 }]}
            />
            {button(
              'Save Count',
              () =>
                void run(async () => {
                  await call({ action: 'count', count: Number(count) });
                  await load();
                }),
              count === ''
            )}
          </View>

          {data?.members.map((m: any) => (
            <View key={m.id} style={styles.memberRow}>
              <Text style={styles.memberName}>
                {m.farmer?.firstName} {m.farmer?.lastName} · {m.relationship}
              </Text>
              <Text selectable style={styles.memberMeta}>
                Farmer ID: {m.farmerId} · {m.farmer?._count?.farms || 0} farm(s)
              </Text>
              {button('Capture Farm for This Member', () =>
                navigation.navigate('AddFarm', { farmerId: m.farmerId, farmer: m.farmer, household })
              )}
            </View>
          ))}

          {button(
            show ? 'Close Farmer Registration' : 'Register Household Farmer (NIN)',
            () => {
              if (show) {
                setShow(false);
              } else {
                resetWizard();
                setShow(true);
              }
            },
            data?.reportedCount == null || data.members.length >= data.reportedCount
          )}

          {show && (
            <View style={styles.wizardBox}>
              {/* Mode Toggle */}
              <View style={styles.modeRow}>
                <TouchableOpacity
                  onPress={() => {
                    setLinkMode(false);
                    setStep(1);
                  }}
                  style={[styles.modeTab, !linkMode && styles.modeTabActive]}
                >
                  <Text style={[styles.modeText, !linkMode && styles.modeTextActive]}>
                    New Farmer (NIN)
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setLinkMode(true)}
                  style={[styles.modeTab, linkMode && styles.modeTabActive]}
                >
                  <Text style={[styles.modeText, linkMode && styles.modeTextActive]}>
                    Link Existing Farmer
                  </Text>
                </TouchableOpacity>
              </View>

              {linkMode ? (
                <View style={{ gap: 10 }}>
                  <Text style={styles.label}>Find Farmer by Name or Phone Number *</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      placeholder="e.g. 0803... or Musa Bello"
                      placeholderTextColor="#94a3b8"
                      returnKeyType="search"
                      onSubmitEditing={() => void searchExistingFarmers()}
                    />
                    <TouchableOpacity
                      accessibilityRole="button"
                      disabled={searching}
                      onPress={() => void searchExistingFarmers()}
                      style={[styles.btn, { paddingHorizontal: 16 }, searching && styles.btnDisabled]}
                    >
                      {searching ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <Ionicons name="search" size={18} color="#ffffff" />
                      )}
                    </TouchableOpacity>
                  </View>

                  {selectedFarmer ? (
                    <View style={styles.verifiedCard}>
                      <Ionicons name="checkmark-circle" size={22} color="#047857" />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontWeight: '700', color: '#0f172a', fontSize: 14 }}>
                          {[selectedFarmer.firstName, selectedFarmer.middleName, selectedFarmer.lastName].filter(Boolean).join(' ')}
                        </Text>
                        <Text style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                          {selectedFarmer.phone || 'No phone'}{selectedFarmer.nin ? ` · NIN: ${selectedFarmer.nin}` : ''}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => {
                          setSelectedFarmer(null);
                          setForm((f) => ({ ...f, farmerId: '' }));
                        }}
                      >
                        <Text style={{ color: brand.colors.primary, fontWeight: '700', fontSize: 12 }}>Change</Text>
                      </TouchableOpacity>
                    </View>
                  ) : searchDone ? (
                    searchResults.length === 0 ? (
                      <Text style={{ fontSize: 13, color: '#64748b', paddingVertical: 6 }}>
                        No enrolled farmer found matching "{searchQuery}". Try another phone number or register via NIN.
                      </Text>
                    ) : (
                      <View style={{ gap: 8 }}>
                        {searchResults.map((f: any) => {
                          const fullName = [f.firstName, f.middleName, f.lastName].filter(Boolean).join(' ');
                          const loc = [f.lga, f.state].filter(Boolean).join(', ');
                          return (
                            <TouchableOpacity
                              key={f.id}
                              onPress={() => {
                                setSelectedFarmer(f);
                                setForm((prev) => ({
                                  ...prev,
                                  farmerId: f.id,
                                  firstName: f.firstName || '',
                                  lastName: f.lastName || '',
                                }));
                              }}
                              style={{
                                backgroundColor: '#ffffff',
                                borderRadius: 10,
                                borderWidth: 1,
                                borderColor: '#cbd5e1',
                                padding: 12,
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                              }}
                            >
                              <View style={{ flex: 1 }}>
                                <Text style={{ fontWeight: '700', fontSize: 14, color: '#0f172a' }}>{fullName}</Text>
                                <Text style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                                  {f.phone || 'No phone'}{f.nin ? ` · NIN: ${f.nin}` : ''}
                                </Text>
                                {loc ? <Text style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{loc}</Text> : null}
                              </View>
                              <Text style={{ color: brand.colors.primary, fontWeight: '700', fontSize: 13 }}>Select</Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    )
                  ) : (
                    <Text style={{ fontSize: 12, color: '#64748b' }}>
                      Search farmers you enrolled by their phone number, full name, or NIN.
                    </Text>
                  )}

                  <Text style={styles.label}>Relationship to Household Head *</Text>
                  <View style={styles.chipWrap}>
                    {RELATIONSHIPS.map((r) => (
                      <TouchableOpacity
                        key={r}
                        onPress={() => setForm((f) => ({ ...f, relationship: r }))}
                        style={[styles.chip, form.relationship === r && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, form.relationship === r && styles.chipTextActive]}>
                          {r}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {button('Link Farmer to Household', handleSaveFarmer, !form.farmerId.trim() || !form.relationship)}
                </View>
              ) : (
                <>
                  {/* Step indicator */}
                  <View style={styles.stepIndicator}>
                    {[1, 2, 3].map((sNum) => (
                      <View
                        key={sNum}
                        style={[
                          styles.stepPill,
                          step === sNum && styles.stepPillActive,
                          step > sNum && styles.stepPillDone,
                        ]}
                      >
                        <Text
                          style={[
                            styles.stepPillText,
                            (step === sNum || step > sNum) && { color: '#ffffff' },
                          ]}
                        >
                          {sNum}. {sNum === 1 ? 'NIN' : sNum === 2 ? 'Personal' : 'Bank'}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {/* STEP 1: NIN Validation */}
                  {step === 1 && (
                    <View style={{ gap: 10 }}>
                      <Text style={styles.label}>National Identification Number (11 digits) *</Text>
                      <TextInput
                        style={styles.input}
                        value={form.nin}
                        onChangeText={(v) => {
                          setNinVerified(false);
                          setForm((f) => ({ ...f, nin: v.replace(/\D/g, '').slice(0, 11) }));
                        }}
                        keyboardType="number-pad"
                        maxLength={11}
                        placeholder="Enter 11-digit NIN"
                        placeholderTextColor="#94a3b8"
                      />
                      <TouchableOpacity
                        disabled={ninLoading || form.nin.length !== 11}
                        onPress={handleVerifyNin}
                        style={[
                          styles.btn,
                          (ninLoading || form.nin.length !== 11) && styles.btnDisabled,
                          { flexDirection: 'row', gap: 8 },
                        ]}
                      >
                        {ninLoading ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <Ionicons name="shield-checkmark-outline" size={18} color="#ffffff" />
                        )}
                        <Text style={styles.btnText}>
                          {ninLoading ? 'Validating NIN with NIMC...' : 'Validate NIN & Continue'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* STEP 2: Personal, Contact & Relationship */}
                  {step === 2 && (
                    <View style={{ gap: 10 }}>
                      {ninVerified && (
                        <View style={styles.verifiedCard}>
                          {form.photoUrl ? (
                            <Image source={{ uri: form.photoUrl }} style={styles.ninPhoto} />
                          ) : null}
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontWeight: '700', color: '#047857', fontSize: 13 }}>
                              NIN Verified ({form.nin})
                            </Text>
                            <Text style={{ color: '#0f172a', fontWeight: '600', fontSize: 14 }}>
                              {[form.firstName, form.middleName, form.lastName].filter(Boolean).join(' ')}
                            </Text>
                          </View>
                        </View>
                      )}

                      <Text style={styles.label}>First Name *</Text>
                      <TextInput
                        style={styles.input}
                        value={form.firstName}
                        onChangeText={(v) => setForm((f) => ({ ...f, firstName: v }))}
                      />

                      <Text style={styles.label}>Middle Name</Text>
                      <TextInput
                        style={styles.input}
                        value={form.middleName}
                        onChangeText={(v) => setForm((f) => ({ ...f, middleName: v }))}
                      />

                      <Text style={styles.label}>Last Name *</Text>
                      <TextInput
                        style={styles.input}
                        value={form.lastName}
                        onChangeText={(v) => setForm((f) => ({ ...f, lastName: v }))}
                      />

                      <Text style={styles.label}>Phone Number (11 digits) *</Text>
                      <TextInput
                        style={styles.input}
                        keyboardType="phone-pad"
                        maxLength={11}
                        value={form.phone}
                        onChangeText={(v) => setForm((f) => ({ ...f, phone: v.replace(/\D/g, '').slice(0, 11) }))}
                        placeholder="08012345678"
                        placeholderTextColor="#94a3b8"
                      />

                      <Text style={styles.label}>WhatsApp Number (Optional)</Text>
                      <TextInput
                        style={styles.input}
                        keyboardType="phone-pad"
                        maxLength={11}
                        value={form.whatsAppNumber}
                        onChangeText={(v) =>
                          setForm((f) => ({ ...f, whatsAppNumber: v.replace(/\D/g, '').slice(0, 11) }))
                        }
                        placeholder="Optional"
                        placeholderTextColor="#94a3b8"
                      />

                      <Text style={styles.label}>Date of Birth (YYYY-MM-DD) *</Text>
                      <TextInput
                        style={styles.input}
                        value={form.dateOfBirth}
                        onChangeText={(v) => setForm((f) => ({ ...f, dateOfBirth: v }))}
                        placeholder="1990-05-14"
                        placeholderTextColor="#94a3b8"
                      />

                      <Text style={styles.label}>Gender *</Text>
                      <View style={styles.chipWrap}>
                        {(['Male', 'Female'] as const).map((g) => (
                          <TouchableOpacity
                            key={g}
                            onPress={() => setForm((f) => ({ ...f, gender: g }))}
                            style={[styles.chip, form.gender === g && styles.chipActive]}
                          >
                            <Text style={[styles.chipText, form.gender === g && styles.chipTextActive]}>{g}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      <Text style={styles.label}>Marital Status</Text>
                      <View style={styles.chipWrap}>
                        {MARITAL_STATUSES.map((m) => (
                          <TouchableOpacity
                            key={m}
                            onPress={() => setForm((f) => ({ ...f, maritalStatus: m }))}
                            style={[styles.chip, form.maritalStatus === m && styles.chipActive]}
                          >
                            <Text style={[styles.chipText, form.maritalStatus === m && styles.chipTextActive]}>{m}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      <Text style={styles.label}>Employment Status</Text>
                      <View style={styles.chipWrap}>
                        {EMPLOYMENT_STATUSES.map((emp) => (
                          <TouchableOpacity
                            key={emp}
                            onPress={() => setForm((f) => ({ ...f, employmentStatus: emp }))}
                            style={[styles.chip, form.employmentStatus === emp && styles.chipActive]}
                          >
                            <Text style={[styles.chipText, form.employmentStatus === emp && styles.chipTextActive]}>
                              {emp}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      <Text style={styles.label}>Relationship to Household Head *</Text>
                      <View style={styles.chipWrap}>
                        {RELATIONSHIPS.map((r) => (
                          <TouchableOpacity
                            key={r}
                            onPress={() => setForm((f) => ({ ...f, relationship: r }))}
                            style={[styles.chip, form.relationship === r && styles.chipActive]}
                          >
                            <Text style={[styles.chipText, form.relationship === r && styles.chipTextActive]}>{r}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      <Text style={styles.label}>Email (Optional)</Text>
                      <TextInput
                        style={styles.input}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        value={form.email}
                        onChangeText={(v) => setForm((f) => ({ ...f, email: v }))}
                        placeholder="Optional"
                        placeholderTextColor="#94a3b8"
                      />

                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                        <View style={{ flex: 1 }}>{button('Back', () => setStep(1), false, true)}</View>
                        <View style={{ flex: 2 }}>{button('Next: Bank Details', handleNextFromStep2)}</View>
                      </View>
                    </View>
                  )}

                  {/* STEP 3: Bank & Financial Details */}
                  {step === 3 && (
                    <View style={{ gap: 10 }}>
                      <Text style={styles.desc}>
                        Add bank details if the farmer has an account (optional). Residence location is inherited from this household.
                      </Text>

                      <Text style={styles.label}>Bank Name</Text>
                      <TextInput
                        style={styles.input}
                        value={form.bankName}
                        onChangeText={(v) => setForm((f) => ({ ...f, bankName: v }))}
                        placeholder="e.g. First Bank, Access Bank, OPay"
                        placeholderTextColor="#94a3b8"
                      />

                      <Text style={styles.label}>Account Number</Text>
                      <TextInput
                        style={styles.input}
                        keyboardType="number-pad"
                        maxLength={10}
                        value={form.accountNumber}
                        onChangeText={(v) =>
                          setForm((f) => ({ ...f, accountNumber: v.replace(/\D/g, '').slice(0, 10) }))
                        }
                        placeholder="10-digit NUBAN"
                        placeholderTextColor="#94a3b8"
                      />

                      <Text style={styles.label}>Account Name</Text>
                      <TextInput
                        style={styles.input}
                        value={form.accountName}
                        onChangeText={(v) => setForm((f) => ({ ...f, accountName: v }))}
                        placeholder="Account holder name"
                        placeholderTextColor="#94a3b8"
                      />

                      <Text style={styles.label}>BVN (11 digits)</Text>
                      <TextInput
                        style={styles.input}
                        keyboardType="number-pad"
                        maxLength={11}
                        value={form.bvn}
                        onChangeText={(v) => setForm((f) => ({ ...f, bvn: v.replace(/\D/g, '').slice(0, 11) }))}
                        placeholder="Optional 11-digit BVN"
                        placeholderTextColor="#94a3b8"
                      />

                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                        <View style={{ flex: 1 }}>{button('Back', () => setStep(2), false, true)}</View>
                        <View style={{ flex: 2 }}>
                          {button(busy ? 'Saving...' : 'Complete Registration', handleSaveFarmer)}
                        </View>
                      </View>
                    </View>
                  )}
                </>
              )}
            </View>
          )}
        </>
      )}

      {error ? (
        <Text accessibilityRole="alert" style={{ color: brand.colors.error, fontSize: 13 }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    margin: 16,
    padding: 16,
    gap: 12,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  heading: {
    fontWeight: '700',
    fontSize: 18,
    color: brand.colors.text,
  },
  desc: {
    color: '#475569',
    fontSize: 13,
    lineHeight: 19,
  },
  counterRow: {
    backgroundColor: '#f1f5f9',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  counterText: {
    fontSize: 13,
    fontWeight: '700',
    color: brand.colors.primary,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e293b',
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: '#0f172a',
    backgroundColor: '#ffffff',
  },
  btn: {
    paddingVertical: 13,
    paddingHorizontal: 14,
    backgroundColor: brand.colors.primary,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSecondary: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: brand.colors.primary,
  },
  btnDisabled: {
    backgroundColor: '#94a3b8',
    borderColor: '#94a3b8',
  },
  btnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  memberRow: {
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    gap: 6,
  },
  memberName: {
    fontWeight: '700',
    fontSize: 15,
    color: '#0f172a',
  },
  memberMeta: {
    fontSize: 12,
    color: '#64748b',
  },
  wizardBox: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 12,
  },
  modeRow: {
    flexDirection: 'row',
    backgroundColor: '#e2e8f0',
    borderRadius: 10,
    padding: 3,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  modeTabActive: {
    backgroundColor: '#ffffff',
  },
  modeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  modeTextActive: {
    color: brand.colors.primary,
    fontWeight: '700',
  },
  stepIndicator: {
    flexDirection: 'row',
    gap: 6,
  },
  stepPill: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
  },
  stepPillActive: {
    backgroundColor: brand.colors.primary,
  },
  stepPillDone: {
    backgroundColor: '#0f766e',
  },
  stepPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  verifiedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    borderRadius: 10,
    padding: 10,
  },
  ninPhoto: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#d1fae5',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
  },
  chipActive: {
    borderColor: brand.colors.primary,
    backgroundColor: '#e0f2fe',
  },
  chipText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  chipTextActive: {
    color: brand.colors.primary,
    fontWeight: '700',
  },
});
