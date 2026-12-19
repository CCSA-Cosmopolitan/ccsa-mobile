import { capturePhone } from '../../utils/phoneValidation';
import ReviewSheet from '../../components/ui/ReviewSheet';
import { useFormDraft } from '../../hooks/useFormDraft';
import DraftBanner from '../../components/ui/DraftBanner';
import brand from '../../theme/brand';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Image, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from '../../components/ui/SafeArea';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { generateHouseNumber } from '../../utils/houseNumberGenerator';
import { formatPollingUnit } from '../../utils/textUtils';
import { householdService } from '../../services/householdService';
import { ninService } from '../../services/ninService';
import { lazyLocationService } from '../../services/lazyLocationService';
import StateSelect from '../../components/common/StateSelect';
import LGASelect from '../../components/common/LGASelect';
import WardSelect from '../../components/common/WardSelect';
import PollingUnitSelect from '../../components/common/PollingUnitSelect';
import CustomSelect from '../../components/common/CustomSelect';
import PhoneVerificationModal from '../../components/common/PhoneVerificationModal';

const GENDER_OPTIONS = [
  { label: 'Male', value: 'MALE' },
  { label: 'Female', value: 'FEMALE' },
];

const MARITAL_STATUS_OPTIONS = [
  { label: 'Married', value: 'MARRIED' },
  { label: 'Single', value: 'SINGLE' },
  { label: 'Widowed', value: 'WIDOWED' },
  { label: 'Divorced', value: 'DIVORCED' },
];

const EMPLOYMENT_OPTIONS = [
  { label: 'Employed', value: 'EMPLOYED' },
  { label: 'Self-employed', value: 'SELF_EMPLOYED' },
  { label: 'Unemployed', value: 'UNEMPLOYED' },
  { label: 'Retired', value: 'RETIRED' },
  { label: 'Student', value: 'STUDENT' },
];

const EDUCATION_OPTIONS = [
  { label: 'No formal education', value: 'NONE' },
  { label: 'Primary', value: 'PRIMARY' },
  { label: 'Secondary', value: 'SECONDARY' },
  { label: 'Tertiary', value: 'TERTIARY' },
  { label: 'Postgraduate', value: 'POSTGRADUATE' },
];

const TELCO_OPTIONS = ['MTN', 'Airtel', 'Glo', '9mobile'];
const NETWORK_TYPES = ['2G', '3G', '4G', '5G'];
const PUE_TYPES = [
  { label: 'Milling / Grinding', value: 'Milling' },
  { label: 'Solar Water Pumping / Irrigation', value: 'Water Pumping' },
  { label: 'Cold Storage / Chilling Hub', value: 'Cold Storage' },
  { label: 'Grain / Produce Drying', value: 'Drying' },
  { label: 'Welding / Fabrication', value: 'Welding' },
  { label: 'Tailoring / Sewing Centre', value: 'Tailoring' },
  { label: 'Hair Dressing / Barbing Salon', value: 'Salon' },
  { label: 'Commercial Battery / Device Charging', value: 'Charging Station' },
  { label: 'Retail / General Commercial Hub', value: 'Retail' },
];

const ENERGY_SOURCES = [
  { label: 'Solar Mini-Grid', value: 'Solar Mini-Grid' },
  { label: 'Solar Home System (SHS)', value: 'Solar Home System' },
  { label: 'National Grid (DisCo)', value: 'National Grid' },
  { label: 'Petrol / Diesel Generator', value: 'Generator' },
  { label: 'None / Biomass / Kerosene', value: 'None' },
];

const WATER_SOURCES = [
  { label: 'Borehole (Solar / Motorized)', value: 'Borehole' },
  { label: 'Protected Hand Pump', value: 'Hand Pump' },
  { label: 'Hand-dug Well', value: 'Well' },
  { label: 'Public Tap / Piped Water', value: 'Public Tap' },
  { label: 'Water Vendor / Tanker / Cart', value: 'Water Vendor' },
  { label: 'Stream / River / Rainwater', value: 'Surface Water' },
  { label: 'Sachet / Bottled Water', value: 'Bottled Water' },
  { label: 'None / Other', value: 'Other' },
];

const HOUSE_TYPE_OPTIONS = [
  { label: 'Duplex', value: 'Duplex' },
  { label: 'Two Bedroom Flat', value: 'Two Bedroom Flat' },
  { label: 'Three+ Bedroom Flat', value: 'Three+ Bedroom Flat' },
  { label: 'Bungalow', value: 'Bungalow' },
  { label: 'Terrace / Townhouse', value: 'Terrace' },
  { label: 'Compound / Face-Me-I-Face-You', value: 'Compound' },
  { label: 'Single Room / Self-Contain', value: 'Single Room' },
  { label: 'Traditional / Mud & Thatch House', value: 'Traditional Mud' },
  { label: 'Other', value: 'Other' },
];

const COMMON_OCCUPATIONS = [
  'Crop Farmer',
  'Livestock Farmer',
  'Fisherman',
  'Trader / Merchant',
  'Civil Servant',
  'Teacher',
  'Artisan / Technician',
  'Transport Operator',
  'Business Owner',
  'Student',
  'Retired',
  'Homemaker',
];

const STEPS = [
  { id: 1, title: 'NIN Verification' },
  { id: 2, title: 'Personal Details' },
  { id: 3, title: 'Location & Dwelling' },
  { id: 4, title: 'Family & Livestock' },
  { id: 5, title: 'Utilities & Energy' },
];

const MIN_AGE = 18;
const GPS_WARN_METERS = 100;

// ── Helpers ──
const parseDate = (value?: string | null): Date | null => {
  if (!value) return null;
  const v = String(value).trim();
  // dd-mm-yyyy or dd/mm/yyyy
  const dmy = v.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  const d = dmy ? new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1])) : new Date(v);
  return isNaN(d.getTime()) ? null : d;
};

const toIsoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const calcAge = (value?: string | null): number | null => {
  const d = parseDate(value);
  if (!d) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age >= 0 && age < 130 ? age : null;
};

const formatDate = (value?: string | null) => {
  const d = parseDate(value);
  return d
    ? d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : value || '';
};

const pretty = (value?: string | null) =>
  (value || '')
    .replace(/[-_]+/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

const labelFor = (options: { label: string; value: string }[], value?: string | null) =>
  options.find((o) => o.value === (value || '').toUpperCase().replace(/[\s-]+/g, '_'))?.label ||
  pretty(value);

const norm = (s?: string | null) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

export default function HouseholdCaptureScreen({ navigation, route }: { navigation: any; route?: any }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [reviewVisible, setReviewVisible] = useState(false);

  // ── Step 1: NIN ──
  const [ninInput, setNinInput] = useState('');
  const [validatingNin, setValidatingNin] = useState(false);
  const [ninVerified, setNinVerified] = useState(false);
  const [ninData, setNinData] = useState<any>(null);

  // ── Step 2: Personal ──
  const [headFirstName, setHeadFirstName] = useState('');
  const [headMiddleName, setHeadMiddleName] = useState('');
  const [headLastName, setHeadLastName] = useState('');
  const [headPhone, setHeadPhone] = useState('');
  const [headPhoneVerified, setHeadPhoneVerified] = useState(false);
  const [showPhoneVerificationModal, setShowPhoneVerificationModal] = useState(false);
  const [phoneVerificationSkipped, setPhoneVerificationSkipped] = useState(false);
  const [headEmail, setHeadEmail] = useState('');
  const [headGender, setHeadGender] = useState<'MALE' | 'FEMALE'>('MALE');
  const [headDateOfBirth, setHeadDateOfBirth] = useState('');
  const [headMaritalStatus, setHeadMaritalStatus] = useState('MARRIED');
  const [headEmployment, setHeadEmployment] = useState('');
  const [headOccupation, setHeadOccupation] = useState('');
  const [headEducation, setHeadEducation] = useState('');
  const [headPhotoUrl, setHeadPhotoUrl] = useState<string | null>(null);

  // ── Step 3: Location ──
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [locationCapturedAt, setLocationCapturedAt] = useState<string | null>(null);
  const [gpsAddress, setGpsAddress] = useState('');
  const [locating, setLocating] = useState(false);
  const autoLocateTried = useRef(false);

  const [state, setState] = useState('');
  const [lga, setLga] = useState('');
  const [ward, setWard] = useState('');
  const [pollingUnit, setPollingUnit] = useState('');
  const [address, setAddress] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const houseSeq = useRef<number>(Math.floor(1 + Math.random() * 998));
  const [houseFrontPhoto, setHouseFrontPhoto] = useState<string | null>(null);
  const [houseType, setHouseType] = useState('Bungalow');
  const [customHouseType, setCustomHouseType] = useState('');

  // ── Step 4: Family & Livestock ──
  const [farmingMembersCount,setFarmingMembersCount]=useState('');
  const [wivesCount, setWivesCount] = useState('0');
  const [childrenCount, setChildrenCount] = useState('0');
  const [otherDependentsCount, setOtherDependentsCount] = useState('0');
  const [hasLivestock, setHasLivestock] = useState(false);
  const [cattleCount, setCattleCount] = useState('0');
  const [horsesCount, setHorsesCount] = useState('0');
  const [sheepCount, setSheepCount] = useState('0');
  const [goatsCount, setGoatsCount] = useState('0');
  const [poultryCount, setPoultryCount] = useState('0');
  const [donkeysCount, setDonkeysCount] = useState('0');
  const [otherAnimalsCount, setOtherAnimalsCount] = useState('0');
  const [livestockNotes, setLivestockNotes] = useState('');

  // ── Step 5: Utilities & Energy ──
  const [telcoProviders, setTelcoProviders] = useState<string[]>([]);
  const [networkType, setNetworkType] = useState('');
  const [commercialCustomers, setCommercialCustomers] = useState('0');
  const [hasPue, setHasPue] = useState(false);
  const [pueType, setPueType] = useState('Milling');
  const [pueEquipment, setPueEquipment] = useState('');
  const [primaryEnergySource, setPrimaryEnergySource] = useState('Solar Mini-Grid');
  const [waterSource, setWaterSource] = useState('Borehole');
  const [meterNumber, setMeterNumber] = useState('');
  const [meterModel, setMeterModel] = useState('');
  const [meterManufacturer, setMeterManufacturer] = useState('');
  const [meterName, setMeterName] = useState('');

  const [saving, setSaving] = useState(false);

  const calculatedTotalAnimals =
    (parseInt(cattleCount, 10) || 0) +
    (parseInt(horsesCount, 10) || 0) +
    (parseInt(sheepCount, 10) || 0) +
    (parseInt(goatsCount, 10) || 0) +
    (parseInt(poultryCount, 10) || 0) +
    (parseInt(donkeysCount, 10) || 0) +
    (parseInt(otherAnimalsCount, 10) || 0);

  const gpsCaptured = latitude !== null && longitude !== null;
  const age = calcAge(headDateOfBirth);

  // House number is only synthesized once GPS is pinned and the full boundary is chosen
  useEffect(() => {
    if (gpsCaptured && state && lga && ward && pollingUnit) {
      setHouseNumber(generateHouseNumber(state, lga, ward, pollingUnit, houseSeq.current));
    } else {
      setHouseNumber('');
    }
  }, [gpsCaptured, state, lga, ward, pollingUnit]);

  // Start GPS capture automatically the first time the agent reaches the location step
  useEffect(() => {
    if (currentStep === 3 && !autoLocateTried.current && !gpsCaptured) {
      autoLocateTried.current = true;
      captureLocation();
    }
  }, [currentStep]);

  const applyBoundaryGuess = async (
    stateName?: string | null,
    lgaName?: string | null
  ) => {
    try {
      if (!stateName) return;
      const states: any[] = await Promise.resolve((lazyLocationService as any).getStates());
      const target = norm(stateName).replace(/^fct|federalcapitalterritory/, 'abuja') || norm(stateName);
      const st = states.find(
        (s) => norm(s.name) === norm(stateName) || norm(s.value) === target || norm(s.name).includes(target)
      );
      if (!st) return;
      setState((prev) => prev || st.value);
      if (!lgaName) return;
      const lgas: any[] = await Promise.resolve((lazyLocationService as any).getLGAs(st.value));
      const l = lgas.find((x) => norm(x.name) === norm(lgaName));
      if (l) setLga((prev) => prev || l.value);
    } catch (e) {
      console.warn('Boundary prefill failed:', e);
    }
  };

  const captureLocation = async () => {
    try {
      setLocating(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Location Permission Required', 'Please allow location access to pin the dwelling.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setLatitude(loc.coords.latitude);
      setLongitude(loc.coords.longitude);
      setAccuracy(loc.coords.accuracy ?? null);
      setLocationCapturedAt(new Date().toISOString());

      let region: string | null = null;
      let subregion: string | null = null;
      try {
        const [place] = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
        if (place) {
          const line = [place.name, place.street, place.district, place.city, place.subregion, place.region]
            .filter((p, i, arr) => p && arr.indexOf(p) === i)
            .join(', ');
          setGpsAddress(line);
          setAddress((prev) => prev || [place.name, place.street, place.district].filter(Boolean).join(', '));
          region = place.region || null;
          subregion = place.subregion || place.city || null;
        }
      } catch {
        // Geocoding is best effort (offline etc.)
      }

      if (!state) {
        if (region) {
          await applyBoundaryGuess(region, subregion);
        } else if (ninData?.residenceState) {
          await applyBoundaryGuess(ninData.residenceState, ninData.residenceLga);
        }
      }
    } catch (e: any) {
      Alert.alert('GPS Error', e?.message || 'Could not capture location. Move to open sky and try again.');
    } finally {
      setLocating(false);
    }
  };

  // ── NIN Lookup ──
  const handleNINLookup = async () => {
    const cleanedNin = ninInput.trim();
    if (!/^\d{11}$/.test(cleanedNin)) {
      Alert.alert('Invalid NIN', 'Please enter a valid 11-digit National Identification Number.');
      return;
    }

    try {
      setValidatingNin(true);
      const data = await ninService.lookupNIN(cleanedNin);

      setNinData(data);
      setNinVerified(true);

      setHeadFirstName(data.firstName || '');
      setHeadMiddleName(data.middleName || '');
      setHeadLastName(data.lastName || '');
      const dob = parseDate(data.dateOfBirth);
      setHeadDateOfBirth(dob ? toIsoDate(dob) : data.dateOfBirth || '');
      if (data.gender) setHeadGender(String(data.gender).toUpperCase().startsWith('F') ? 'FEMALE' : 'MALE');
      if (data.maritalStatus) setHeadMaritalStatus(String(data.maritalStatus).toUpperCase());
      if (data.employmentStatus) setHeadEmployment(String(data.employmentStatus).toUpperCase().replace(/[\s-]+/g, '_'));
      if (data.educationLevel) setHeadEducation(String(data.educationLevel).toUpperCase().replace(/[\s-]+/g, '_'));
      if (data.email) setHeadEmail(String(data.email).trim());

      const rawPhone = data.phone || data._rawData?.telephoneno || data._rawData?.msisdn;
      if (rawPhone) setHeadPhone(String(rawPhone).trim());
      if (data.residenceAddress && !address) setAddress(String(data.residenceAddress));
    } catch (err: any) {
      setNinVerified(false);
      setNinData(null);
      Alert.alert('NIN Verification Failed', err.message || 'Unable to verify this NIN. Check the number and try again.');
    } finally {
      setValidatingNin(false);
    }
  };

  const resetNinVerification = () => {
    setNinVerified(false);
    setNinData(null);
  };

  const handleCaptureHouseFront = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Camera Permission Required', 'Please enable camera access to capture dwelling photo.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        quality: 0.3,
        base64: true,
        allowsEditing: false,
      });
      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        setHouseFrontPhoto(asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri);
      }
    } catch (e: any) {
      Alert.alert('Camera Error', e.message || 'Could not take photo');
    }
  };

  const toggleTelco = (telco: string) => {
    setTelcoProviders((prev) => (prev.includes(telco) ? prev.filter((t) => t !== telco) : [...prev, telco]));
  };

  const calculatedTotalMembers =
    1 + (parseInt(wivesCount, 10) || 0) + (parseInt(childrenCount, 10) || 0) + (parseInt(otherDependentsCount, 10) || 0);

  const handleVerifyPhone = () => {
    const cleanPhone = headPhone.replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      Alert.alert('Invalid Phone', 'Please enter a valid phone number (at least 10 digits) before sending OTP.');
      return;
    }
    setShowPhoneVerificationModal(true);
  };

  const handlePhoneVerificationComplete = () => {
    setHeadPhoneVerified(true);
    setPhoneVerificationSkipped(false);
    setShowPhoneVerificationModal(false);
  };

  const handlePhoneVerificationSkip = () => {
    setHeadPhoneVerified(false);
    setPhoneVerificationSkipped(true);
    setShowPhoneVerificationModal(false);
    Alert.alert(
      'Verification Skipped',
      'Phone number marked as Not Validated. You can proceed with registration.'
    );
  };

  const validateStep = (step: number): boolean => {
    if (step === 1) {
      if (!ninVerified) {
        Alert.alert('Verification Required', 'Validate the head of household\'s NIN to continue.');
        return false;
      }
    } else if (step === 2) {
      if (!headFirstName.trim() || !headLastName.trim()) {
        Alert.alert('Required Fields', 'First and last name are required.');
        return false;
      }
      if (!parseDate(headDateOfBirth)) {
        Alert.alert('Date of Birth', 'A valid date of birth (YYYY-MM-DD) is required.');
        return false;
      }
      if (age !== null && age < MIN_AGE) {
        Alert.alert('Age Requirement', `The head of household must be at least ${MIN_AGE} years old.`);
        return false;
      }
      if (!capturePhone(headPhone)) {
        Alert.alert('Required Fields', 'Enter a complete 11-digit Nigerian mobile number, for example 08012345678.');
        return false;
      }
      if (!headPhoneVerified && !phoneVerificationSkipped) {
        Alert.alert(
          'Phone Verification Required',
          'Please verify this phone number via OTP before continuing. If the OTP is not delivered after 3 attempts, you will be able to skip.',
          [
            {
              text: 'Verify via OTP',
              onPress: handleVerifyPhone,
            },
            { text: 'Cancel', style: 'cancel' },
          ]
        );
        return false;
      }
      if (headEmail.trim() && !/^\S+@\S+\.\S+$/.test(headEmail.trim())) {
        Alert.alert('Email', 'Please enter a valid email address or leave it blank.');
        return false;
      }
      if (!headGender) {
        Alert.alert('Required Fields', 'Please select gender.');
        return false;
      }
      if (!headMaritalStatus) {
        Alert.alert('Required Fields', 'Please select marital status.');
        return false;
      }
      if (!headEmployment) {
        Alert.alert('Required Fields', 'Please select employment status.');
        return false;
      }
      if (!headOccupation.trim()) {
        Alert.alert('Required Fields', 'Please enter or select major occupation.');
        return false;
      }
      if (!headEducation) {
        Alert.alert('Required Fields', 'Please select education level.');
        return false;
      }
    } else if (step === 3) {
      if (!gpsCaptured) {
        Alert.alert('Location Required', 'Capture the dwelling GPS location before continuing.');
        return false;
      }
      if (!state || !lga || !ward || !pollingUnit) {
        Alert.alert('Location Required', 'Please select State, LGA, Ward, and Polling Unit.');
        return false;
      }
      if (!houseType || (houseType === 'Other' && !customHouseType.trim())) {
        Alert.alert('Required Fields', 'Please select or specify the dwelling / house type.');
        return false;
      }
    } else if (step === 4) {
      if(!/^\d+$/.test(farmingMembersCount)||Number(farmingMembersCount)>calculatedTotalMembers){Alert.alert('Household farmers','Enter how many household members farm, including the head when applicable. The count cannot exceed total members.');return false;}
    } else if (step === 5) {
      if (!primaryEnergySource) {
        Alert.alert('Required Fields', 'Please select the primary energy source.');
        return false;
      }
      if (!waterSource) {
        Alert.alert('Required Fields', 'Please select the primary water source.');
        return false;
      }
      if (!networkType) {
        Alert.alert('Required Fields', 'Please select the dominant mobile network quality.');
        return false;
      }
      if (hasPue && !pueType) {
        Alert.alert('Required Fields', 'Please select the Productive Use of Energy (PUE) activity type.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(currentStep)) return;
    if (currentStep < STEPS.length) setCurrentStep(currentStep + 1);
  };

  const handlePrev = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const resetForm = () => {
    setNinInput('');
    setNinVerified(false);
    setNinData(null);
    setHeadFirstName('');
    setHeadMiddleName('');
    setHeadLastName('');
    setHeadPhone('');
    setHeadPhoneVerified(false);
    setPhoneVerificationSkipped(false);
    setShowPhoneVerificationModal(false);
    setHeadEmail('');
    setHeadDateOfBirth('');
    setHeadEmployment('');
    setHeadOccupation('');
    setHeadEducation('');
    setHeadPhotoUrl(null);
    setLatitude(null);
    setLongitude(null);
    setAccuracy(null);
    setLocationCapturedAt(null);
    setGpsAddress('');
    autoLocateTried.current = false;
    houseSeq.current = Math.floor(1 + Math.random() * 998);
    setState('');
    setLga('');
    setWard('');
    setPollingUnit('');
    setAddress('');
    setHouseNumber('');
    setHouseFrontPhoto(null);
    setHouseType('Bungalow');
    setCustomHouseType('');
    setFarmingMembersCount('');
    setWivesCount('0');
    setChildrenCount('0');
    setOtherDependentsCount('0');
    setHasLivestock(false);
    setCattleCount('0');
    setHorsesCount('0');
    setSheepCount('0');
    setGoatsCount('0');
    setPoultryCount('0');
    setDonkeysCount('0');
    setOtherAnimalsCount('0');
    setLivestockNotes('');
    setPrimaryEnergySource('Solar Mini-Grid');
    setWaterSource('Borehole');
    setMeterNumber('');
    setMeterModel('');
    setMeterManufacturer('');
    setMeterName('');
    setHasPue(false);
    setPueEquipment('');
    setCurrentStep(1);
  };

  // Reset form when navigated to with reset param
  useEffect(() => {
    if (route?.params?.reset) {
      resetForm();
      navigation.setParams({ reset: undefined });
    }
  }, [route?.params?.reset]);

  const handleSubmit = async (confirmed = false) => {
    for (const s of [1, 2, 3, 5]) {
      if (!validateStep(s)) {
        setCurrentStep(s);
        return;
      }
    }
    if (!confirmed) { setReviewVisible(true); return; }

    try {
      setSaving(true);
      const effectiveHouseType =
        houseType === 'Other' && customHouseType.trim() ? customHouseType.trim() : houseType;

      const result = await householdService.submitHousehold({
        houseNumber,
        state,
        lga,
        ward,
        pollingUnit: formatPollingUnit(pollingUnit),
        address: address.trim() || undefined,
        latitude,
        longitude,
        accuracy,
        gpsAddress: gpsAddress || undefined,
        locationCapturedAt,
        houseFrontPhotoUrl: houseFrontPhoto,
        houseType: effectiveHouseType,
        headFirstName: headFirstName.trim(),
        headMiddleName: headMiddleName.trim() || undefined,
        headLastName: headLastName.trim(),
        headPhone: capturePhone(headPhone)!,
        headPhoneVerified,
        headEmail: headEmail.trim() || undefined,
        headGender,
        headDateOfBirth: headDateOfBirth || undefined,
        headMaritalStatus,
        headEmploymentStatus: headEmployment || undefined,
        headOccupation: headOccupation.trim() || undefined,
        headEducationLevel: headEducation || undefined,
        headStateOfOrigin: ninData?.birthState || ninData?.state || undefined,
        headLgaOfOrigin: ninData?.birthLga || ninData?.lga || undefined,
        headResidenceAddress: ninData?.residenceAddress || undefined,
        headNin: ninInput.trim(),
        headNinVerified: ninVerified,
        headPhotoUrl,
        farmingMembersCount:Number(farmingMembersCount),
        wivesCount: parseInt(wivesCount, 10) || 0,
        childrenCount: parseInt(childrenCount, 10) || 0,
        otherDependentsCount: parseInt(otherDependentsCount, 10) || 0,
        totalHouseholdMembers: calculatedTotalMembers,
        hasLivestock,
        cattleCount: parseInt(cattleCount, 10) || 0,
        horsesCount: parseInt(horsesCount, 10) || 0,
        sheepCount: parseInt(sheepCount, 10) || 0,
        goatsCount: parseInt(goatsCount, 10) || 0,
        poultryCount: parseInt(poultryCount, 10) || 0,
        donkeysCount: parseInt(donkeysCount, 10) || 0,
        otherAnimalsCount: parseInt(otherAnimalsCount, 10) || 0,
        livestockNotes: livestockNotes.trim() || undefined,
        totalAnimalsCount: calculatedTotalAnimals,
        telcoProviders,
        networkType: networkType || null,
        commercialCustomersCount: parseInt(commercialCustomers, 10) || 0,
        hasPUE: hasPue,
        pueType: hasPue ? pueType : undefined,
        pueEquipment: pueEquipment.trim() ? pueEquipment.split(',').map((s) => s.trim()) : [],
        primaryEnergySource,
        waterSource,
        meterNumber: meterNumber.trim() || null,
        meterModel: meterModel.trim() || null,
        meterManufacturer: meterManufacturer.trim() || null,
        meterName: meterName.trim() || null,
        interventionStatus: 'Captured',
      });

      void draft.clear();
      const assignedHouseNumber = result.household?.houseNumber || houseNumber;
      const isOnline = result.mode === 'online';

      // Immediately reset the entire form state back to Step 1 (fresh slate)
      resetForm();

      Alert.alert(
        isOnline ? 'Household Registered' : 'Household Saved Offline',
        isOnline
          ? `House number:\n${assignedHouseNumber}\n\nSubmitted and synced with server successfully.`
          : `House number:\n${assignedHouseNumber}\n\nNo internet connection. Record saved locally on device and queued for automatic sync.`,
        [
          {
            text: 'Capture Another',
            onPress: () => {
              resetForm();
            },
          },
          {
            text: Number(farmingMembersCount)>0?'Capture household farmers':'View Household List',
            onPress: () => {
              resetForm();
              if(Number(farmingMembersCount)>0&&result.household)navigation.navigate('HouseholdDetails',{household:result.household});else navigation.navigate('HouseholdList');
            },
          },
        ]
      );
    } catch (e: any) {
      Alert.alert('Save Error', e.message || 'Could not save household record.');
    } finally {
      setSaving(false);
    }
  };

  const draftValues = { farmingMembersCount, ninInput, headFirstName, headMiddleName, headLastName, headPhone, headEmail, headGender, headDateOfBirth, headMaritalStatus, headEmployment, headOccupation, headEducation, latitude, longitude, accuracy, locationCapturedAt, gpsAddress, state, lga, ward, pollingUnit, address, houseNumber, houseType, customHouseType, wivesCount, childrenCount, otherDependentsCount, hasLivestock, cattleCount, horsesCount, sheepCount, goatsCount, poultryCount, donkeysCount, otherAnimalsCount, livestockNotes, telcoProviders, networkType, commercialCustomers, hasPue, pueType, pueEquipment, primaryEnergySource, waterSource, meterNumber, meterModel, meterManufacturer, meterName };
  const draft = useFormDraft('household-capture', draftValues, (values: any) => {
    const setters: Record<string, (value: any) => void> = { farmingMembersCount:setFarmingMembersCount, ninInput: setNinInput, headFirstName: setHeadFirstName, headMiddleName: setHeadMiddleName, headLastName: setHeadLastName, headPhone: setHeadPhone, headEmail: setHeadEmail, headGender: setHeadGender, headDateOfBirth: setHeadDateOfBirth, headMaritalStatus: setHeadMaritalStatus, headEmployment: setHeadEmployment, headOccupation: setHeadOccupation, headEducation: setHeadEducation, latitude: setLatitude, longitude: setLongitude, accuracy: setAccuracy, locationCapturedAt: setLocationCapturedAt, gpsAddress: setGpsAddress, state: setState, lga: setLga, ward: setWard, pollingUnit: setPollingUnit, address: setAddress, houseNumber: setHouseNumber, houseType: setHouseType, customHouseType: setCustomHouseType, wivesCount: setWivesCount, childrenCount: setChildrenCount, otherDependentsCount: setOtherDependentsCount, hasLivestock: setHasLivestock, cattleCount: setCattleCount, horsesCount: setHorsesCount, sheepCount: setSheepCount, goatsCount: setGoatsCount, poultryCount: setPoultryCount, donkeysCount: setDonkeysCount, otherAnimalsCount: setOtherAnimalsCount, livestockNotes: setLivestockNotes, telcoProviders: setTelcoProviders, networkType: setNetworkType, commercialCustomers: setCommercialCustomers, hasPue: setHasPue, pueType: setPueType, pueEquipment: setPueEquipment, primaryEnergySource: setPrimaryEnergySource, waterSource: setWaterSource, meterNumber: setMeterNumber, meterModel: setMeterModel, meterManufacturer: setMeterManufacturer, meterName: setMeterName };
    Object.keys(setters).forEach(key => { if (Object.prototype.hasOwnProperty.call(values, key)) setters[key](values[key]); });
    setCurrentStep(1); setNinVerified(false); setNinData(null); setHeadPhoneVerified(false); setPhoneVerificationSkipped(false);
  });

  // ── Small render helpers ──
  const renderStepHeader = (icon: any, title: string, desc: string) => (
    <View style={styles.stepHeader}>
      <Ionicons name={icon} size={48} color={brand.colors.primary} />
      <Text style={styles.stepTitle}>{title}</Text>
      <Text style={styles.stepDesc}>{desc}</Text>
    </View>
  );

  const renderInfoRows = (rows: [string, string | null | undefined][]) =>
    rows
      .filter(([, v]) => v)
      .map(([k, v], i, arr) => (
        <View key={k} style={[styles.infoRow, i === arr.length - 1 && { borderBottomWidth: 0 }]}>
          <Text style={styles.infoLabel}>{k}</Text>
          <Text style={styles.infoValue}>{v}</Text>
        </View>
      ));

  const fullName = [headFirstName, headMiddleName, headLastName].filter(Boolean).join(' ');

  return (
    <SafeAreaView style={styles.container}>
      <ReviewSheet visible={reviewVisible} title="Review household" rows={[["House reference", houseNumber], ["Head of household", [headFirstName, headLastName].filter(Boolean).join(' ')], ["Phone", headPhone], ["Location", [address, lga, state].filter(Boolean).join(', ')], ["NIN", ninInput]]} busy={saving} onCancel={() => setReviewVisible(false)} onConfirm={() => { setReviewVisible(false); void handleSubmit(true); }} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
        <DraftBanner draft={draft} />
        {/* Header with progress */}
        <View style={styles.header}>
          <Text style={styles.title}>Household Enrollment</Text>
          <Text style={styles.stepText}>
            Step {currentStep} of {STEPS.length}: {STEPS[currentStep - 1].title}
          </Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${(currentStep / STEPS.length) * 100}%` }]} />
          </View>
        </View>

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ──── STEP 1: NIN ──── */}
          {currentStep === 1 && (
            <View style={styles.stepContainer}>
              {renderStepHeader(
                'id-card-outline',
                'Head of Household',
                "Enter the household head's National Identification Number (NIN) for NIMC verification."
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.label}>National Identification Number (NIN) *</Text>
                <View style={styles.ninInputRow}>
                  <View style={[styles.inputContainer, { flex: 1 }]}>
                    <Ionicons name="finger-print" size={20} color={brand.colors.gray} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      placeholder="Enter 11-digit NIN"
                      placeholderTextColor={brand.colors.gray}
                      value={ninInput}
                      onChangeText={(val) => {
                        setNinInput(val.replace(/\D/g, ''));
                        if (ninVerified) resetNinVerification();
                      }}
                      keyboardType="numeric"
                      maxLength={11}
                    />
                  </View>
                  <TouchableOpacity accessibilityRole="button" hitSlop={12}
                    style={[
                      styles.validateBtn,
                      (validatingNin || ninInput.length !== 11) && { opacity: 0.6 },
                    ]}
                    onPress={handleNINLookup}
                    disabled={validatingNin || ninInput.length !== 11}
                  >
                    {validatingNin ? (
                      <ActivityIndicator size="small" color={brand.colors.white} />
                    ) : (
                      <Text style={styles.validateBtnText}>{ninVerified ? 'Re-check' : 'Validate'}</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {ninVerified && ninData && (
                <>
                  <View style={styles.successBox}>
                    <Ionicons name="checkmark-circle" size={20} color={brand.colors.success} />
                    <Text style={styles.successText}>NIMC identity confirmed</Text>
                  </View>

                  <Text style={styles.sectionTitle}>NIMC Record</Text>
                  <View style={styles.infoCard}>
                    {renderInfoRows([
                      ['Full name', fullName],
                      [
                        'Date of birth',
                        headDateOfBirth
                          ? `${formatDate(headDateOfBirth)}${age !== null ? ` (${age} yrs)` : ''}`
                          : '',
                      ],
                      ['Gender', labelFor(GENDER_OPTIONS, headGender)],
                      ['Marital status', ninData.maritalStatus ? labelFor(MARITAL_STATUS_OPTIONS, ninData.maritalStatus) : ''],
                      ['Employment', ninData.employmentStatus ? labelFor(EMPLOYMENT_OPTIONS, ninData.employmentStatus) : ''],
                      ['Education', ninData.educationLevel ? labelFor(EDUCATION_OPTIONS, ninData.educationLevel) : ''],
                      ['Phone', ninData.phone || headPhone],
                      ['Email', ninData.email],
                      [
                        'State / LGA of origin',
                        [ninData.birthState || ninData.state, ninData.birthLga || ninData.lga]
                          .filter(Boolean)
                          .map(pretty)
                          .join(' / '),
                      ],
                      ['Residence on record', ninData.residenceAddress],
                    ])}
                  </View>
                  {age !== null && age < MIN_AGE && (
                    <View style={styles.warnBox}>
                      <Ionicons name="alert-circle" size={20} color={brand.colors.warning} />
                      <Text style={styles.warnText}>
                        This person is under {MIN_AGE} and cannot be enrolled as head of household.
                      </Text>
                    </View>
                  )}
                </>
              )}
            </View>
          )}

          {/* ──── STEP 2: PERSONAL ──── */}
          {currentStep === 2 && (
            <View style={styles.stepContainer}>
              {renderStepHeader(
                'person-outline',
                'Personal Details',
                'Confirm the verified details of the head of household.'
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.label}>First Name *</Text>
                <View style={[styles.inputContainer, ninVerified && styles.inputLocked]}>
                  <Ionicons name="person-outline" size={20} color={brand.colors.gray} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="First name"
                    placeholderTextColor={brand.colors.gray}
                    value={headFirstName}
                    onChangeText={setHeadFirstName}
                    editable={!ninVerified}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Middle Name</Text>
                <View style={[styles.inputContainer, ninVerified && styles.inputLocked]}>
                  <Ionicons name="person-outline" size={20} color={brand.colors.gray} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Middle name (optional)"
                    placeholderTextColor={brand.colors.gray}
                    value={headMiddleName}
                    onChangeText={setHeadMiddleName}
                    editable={!ninVerified}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Last Name *</Text>
                <View style={[styles.inputContainer, ninVerified && styles.inputLocked]}>
                  <Ionicons name="person-outline" size={20} color={brand.colors.gray} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Last name"
                    placeholderTextColor={brand.colors.gray}
                    value={headLastName}
                    onChangeText={setHeadLastName}
                    editable={!ninVerified}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Date of Birth *</Text>
                <View
                  style={[styles.inputContainer, ninData?.dateOfBirth ? styles.inputLocked : null]}
                >
                  <Ionicons name="calendar-outline" size={20} color={brand.colors.gray} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={brand.colors.gray}
                    value={headDateOfBirth}
                    onChangeText={setHeadDateOfBirth}
                    editable={!ninData?.dateOfBirth}
                    keyboardType="numbers-and-punctuation"
                    maxLength={10}
                  />
                  {age !== null && <Text style={styles.ageTag}>{age} yrs</Text>}
                </View>
              </View>

              <View style={styles.row}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.label}>Gender *</Text>
                  <CustomSelect
                    options={GENDER_OPTIONS as any}
                    selectedValue={headGender}
                    onValueChange={(val: any) => setHeadGender(val)}
                    placeholder="Select"
                    disabled={!!ninData?.gender}
                  />
                </View>
                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                  <Text style={styles.label}>Marital Status</Text>
                  <CustomSelect
                    options={MARITAL_STATUS_OPTIONS as any}
                    selectedValue={headMaritalStatus}
                    onValueChange={(val: any) => setHeadMaritalStatus(val)}
                    placeholder="Select"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Employment Status</Text>
                <CustomSelect
                  options={EMPLOYMENT_OPTIONS as any}
                  selectedValue={headEmployment}
                  onValueChange={(val: any) => setHeadEmployment(val)}
                  placeholder="Select employment status"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Major Occupation</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="briefcase-outline" size={20} color={brand.colors.gray} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Crop Farmer, Trader, Civil Servant"
                    placeholderTextColor={brand.colors.gray}
                    value={headOccupation}
                    onChangeText={setHeadOccupation}
                  />
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                  <View style={{ flexDirection: 'row', paddingVertical: 2 }}>
                    {COMMON_OCCUPATIONS.map((occ) => {
                      const selected = headOccupation.toLowerCase() === occ.toLowerCase();
                      return (
                        <TouchableOpacity accessibilityRole="button" hitSlop={12}
                          key={occ}
                          onPress={() => setHeadOccupation(occ)}
                          style={[
                            styles.chip,
                            selected && styles.chipSelected,
                            { paddingHorizontal: 10, paddingVertical: 6, marginRight: 6 }
                          ]}
                          activeOpacity={0.7}
                        >
                          <Text style={[styles.chipText, selected && styles.chipTextSelected, { fontSize: 13 }]}>
                            {occ}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Education Level</Text>
                <CustomSelect
                  options={EDUCATION_OPTIONS as any}
                  selectedValue={headEducation}
                  onValueChange={(val: any) => setHeadEducation(val)}
                  placeholder="Select education level"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Phone Number *</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="call-outline" size={20} color={brand.colors.gray} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. 08012345678"
                    placeholderTextColor={brand.colors.gray}
                    value={headPhone}
                    onChangeText={(val) => {
                      setHeadPhone(val);
                      setHeadPhoneVerified(false);
                      setPhoneVerificationSkipped(false);
                    }}
                    keyboardType="phone-pad"
                    maxLength={11}
                  />
                  {headPhoneVerified && (
                    <Ionicons name="checkmark-circle" size={20} color={brand.colors.success} style={{ marginRight: 12 }} />
                  )}
                </View>

                {/* Verification Status & Action */}
                {headPhoneVerified ? (
                  <View style={styles.phoneStatusRow}>
                    <Ionicons name="checkmark-circle" size={16} color={brand.colors.success} />
                    <Text style={styles.phoneVerifiedText}>Phone Number Validated via OTP</Text>
                  </View>
                ) : (
                  <View style={styles.phoneVerificationActionRow}>
                    <View style={styles.phoneUnverifiedBadge}>
                      <Ionicons
                        name={phoneVerificationSkipped ? 'alert-circle-outline' : 'time-outline'}
                        size={14}
                        color={phoneVerificationSkipped ? brand.colors.warning : brand.colors.darkGray}
                      />
                      <Text
                        style={[
                          styles.phoneUnverifiedText,
                          phoneVerificationSkipped && { color: brand.colors.warning },
                        ]}
                      >
                        {phoneVerificationSkipped ? 'Not Validated (Skipped)' : 'Not Validated'}
                      </Text>
                    </View>

                    <TouchableOpacity accessibilityRole="button" hitSlop={12}
                      style={styles.verifyPhoneBtn}
                      onPress={handleVerifyPhone}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="shield-checkmark-outline" size={14} color={brand.colors.white} />
                      <Text style={styles.verifyPhoneBtnText}>
                        {phoneVerificationSkipped ? 'Retry OTP' : 'Verify via OTP'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="mail-outline" size={20} color={brand.colors.gray} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Email (optional)"
                    placeholderTextColor={brand.colors.gray}
                    value={headEmail}
                    onChangeText={setHeadEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
              </View>
            </View>
          )}

          {/* ──── STEP 3: LOCATION ──── */}
          {currentStep === 3 && (
            <View style={styles.stepContainer}>
              {renderStepHeader(
                'location-outline',
                'Dwelling Location',
                'Stand at the dwelling to pin its GPS location, then confirm the administrative boundary.'
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.label}>GPS Location *</Text>
                <View style={styles.gpsBox}>
                  <View style={{ flex: 1 }}>
                    {gpsCaptured ? (
                      <>
                        <Text style={styles.gpsCoords}>
                          {latitude!.toFixed(6)}, {longitude!.toFixed(6)}
                        </Text>
                        <Text style={styles.gpsMeta}>
                          Accuracy ±{Math.round(accuracy || 0)} m
                          {locationCapturedAt
                            ? ` • ${new Date(locationCapturedAt).toLocaleTimeString('en-GB', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}`
                            : ''}
                        </Text>
                      </>
                    ) : (
                      <Text style={styles.gpsMeta}>{locating ? 'Acquiring GPS fix…' : 'Location not captured yet'}</Text>
                    )}
                  </View>
                  <TouchableOpacity accessibilityRole="button" hitSlop={12} style={styles.gpsButton} onPress={captureLocation} disabled={locating}>
                    {locating ? (
                      <ActivityIndicator size="small" color={brand.colors.white} />
                    ) : (
                      <Text style={styles.gpsButtonText}>{gpsCaptured ? 'Re-pin' : 'Capture'}</Text>
                    )}
                  </TouchableOpacity>
                </View>
                {gpsCaptured && (accuracy || 0) > GPS_WARN_METERS && (
                  <Text style={styles.warnInline}>
                    Accuracy is weaker than {GPS_WARN_METERS} m. Move to open ground and re-pin for a better fix.
                  </Text>
                )}
                {gpsCaptured && gpsAddress ? (
                  <Text style={styles.fieldHint}>Detected: {gpsAddress}</Text>
                ) : null}
              </View>

              {gpsCaptured && (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>State *</Text>
                    <StateSelect
                      selectedValue={state}
                      onValueChange={(val: string) => {
                        setState(val);
                        setLga('');
                        setWard('');
                        setPollingUnit('');
                      }}
                      placeholder="Select State"
                      error={false}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Local Government Area (LGA) *</Text>
                    <LGASelect
                      selectedState={state}
                      selectedValue={lga}
                      onValueChange={(val: string) => {
                        setLga(val);
                        setWard('');
                        setPollingUnit('');
                      }}
                      placeholder="Select LGA"
                      error={false}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Ward *</Text>
                    <WardSelect
                      selectedState={state}
                      selectedLGA={lga}
                      selectedValue={ward}
                      onValueChange={(val: string) => {
                        setWard(val);
                        setPollingUnit('');
                      }}
                      placeholder="Select Ward"
                      error={false}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Polling Unit *</Text>
                    <PollingUnitSelect
                      selectedState={state}
                      selectedLGA={lga}
                      selectedWard={ward}
                      selectedValue={pollingUnit}
                      onValueChange={(val: string) => setPollingUnit(val)}
                      placeholder="Select Polling Unit"
                      error={false}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Compound / Street Address / Landmark</Text>
                    <View style={styles.inputContainer}>
                      <Ionicons name="map-outline" size={20} color={brand.colors.gray} style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        placeholder="e.g. Unguwar Sarki, Near Central Mosque"
                        placeholderTextColor={brand.colors.gray}
                        value={address}
                        onChangeText={setAddress}
                      />
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Type of House / Dwelling *</Text>
                    <CustomSelect
                      options={HOUSE_TYPE_OPTIONS as any}
                      selectedValue={houseType}
                      onValueChange={(val: string) => setHouseType(val)}
                      placeholder="Select house type"
                    />
                    {houseType === 'Other' && (
                      <View style={[styles.inputContainer, { marginTop: 8 }]}>
                        <Ionicons name="home-outline" size={20} color={brand.colors.gray} style={styles.inputIcon} />
                        <TextInput
                          style={styles.input}
                          placeholder="Specify dwelling type"
                          placeholderTextColor={brand.colors.gray}
                          value={customHouseType}
                          onChangeText={setCustomHouseType}
                        />
                      </View>
                    )}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Dwelling Front Photograph</Text>
                    {houseFrontPhoto ? (
                      <View>
                        <Image source={{ uri: houseFrontPhoto }} style={styles.housePhoto} />
                        <TouchableOpacity accessibilityRole="button" hitSlop={12} onPress={handleCaptureHouseFront} style={styles.linkBtn}>
                          <Ionicons name="camera" size={16} color={brand.colors.primary} />
                          <Text style={styles.linkBtnText}>Retake photo</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity accessibilityRole="button" hitSlop={12} style={styles.takePhotoBox} onPress={handleCaptureHouseFront}>
                        <Ionicons name="camera-outline" size={30} color={brand.colors.primary} />
                        <Text style={styles.takePhotoTitle}>Take dwelling front photo</Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* House number appears only after GPS + full boundary are set */}
                  {houseNumber ? (
                    <View style={styles.houseNumberBox}>
                      <Text style={styles.houseNumberLabel}>House number</Text>
                      <Text style={styles.houseNumberValue}>{houseNumber}</Text>
                    </View>
                  ) : (
                    <Text style={styles.fieldHint}>
                      The house number is assigned once ward and polling unit are selected.
                    </Text>
                  )}
                </>
              )}
            </View>
          )}

          {/* ──── STEP 4: FAMILY ──── */}
          {currentStep === 4 && (
            <View style={styles.stepContainer}>
              {renderStepHeader(
                'people-outline',
                'Family Members',
                'Enter the number of people living in this household.'
              )}

              <View style={styles.totalRow}>
                <Text style={styles.totalNumber}>{calculatedTotalMembers}</Text>
                <Text style={styles.totalLabel}>total occupants including the head</Text>
              </View>

              {[
                { label: 'Members who are farmers (including head, if applicable) *', icon: 'leaf-outline', value: farmingMembersCount, set: setFarmingMembersCount },
                { label: 'Number of Wives', icon: 'heart-outline', value: wivesCount, set: setWivesCount },
                { label: 'Number of Children', icon: 'happy-outline', value: childrenCount, set: setChildrenCount },
                {
                  label: 'Other Dependents',
                  icon: 'person-add-outline',
                  value: otherDependentsCount,
                  set: setOtherDependentsCount,
                },
              ].map((f) => (
                <View key={f.label} style={styles.inputGroup}>
                  <Text style={styles.label}>{f.label}</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons name={f.icon as any} size={20} color={brand.colors.gray} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      placeholder="0"
                      placeholderTextColor={brand.colors.gray}
                      value={f.value}
                      onChangeText={(v) => f.set(v.replace(/\D/g, ''))}
                      keyboardType="numeric"
                    />
                  </View>
                </View>
              ))}

<Text style={{color:brand.colors.darkGray,marginTop:12}}>After saving and syncing the household, open its details → Farmers in this household to register each farming member and capture their farms.</Text>
              {/* Livestock & Domestic Animals */}
              <View style={{ marginTop: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: brand.colors.lightGray }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <Ionicons name="paw-outline" size={20} color={brand.colors.primary} style={{ marginRight: 8 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: brand.colors.text }}>Livestock & Domestic Animals</Text>
                    <Text style={{ fontSize: 13, color: brand.colors.darkGray }}>Record domestic animals owned or kept by the household.</Text>
                  </View>
                </View>

                {/* Yes / No Toggle for Livestock */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Does this household keep or own animals?</Text>
                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                    <TouchableOpacity accessibilityRole="button" hitSlop={12}
                      style={[
                        styles.chip,
                        hasLivestock && styles.chipSelected,
                        { flex: 1, alignItems: 'center', paddingVertical: 10 }
                      ]}
                      onPress={() => setHasLivestock(true)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.chipText, hasLivestock && styles.chipTextSelected, { fontWeight: '600' }]}>
                        Yes, has animals
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity accessibilityRole="button" hitSlop={12}
                      style={[
                        styles.chip,
                        !hasLivestock && styles.chipSelected,
                        { flex: 1, alignItems: 'center', paddingVertical: 10 }
                      ]}
                      onPress={() => {
                        setHasLivestock(false);
                        setCattleCount('0');
                        setHorsesCount('0');
                        setSheepCount('0');
                        setGoatsCount('0');
                        setPoultryCount('0');
                        setDonkeysCount('0');
                        setOtherAnimalsCount('0');
                        setLivestockNotes('');
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.chipText, !hasLivestock && styles.chipTextSelected, { fontWeight: '600' }]}>
                        No animals
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {hasLivestock && (
                  <View style={{ marginTop: 8 }}>
                    {/* Total animals badge */}
                    <View style={[styles.totalRow, { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0', borderWidth: 1 }]}>
                      <Text style={[styles.totalNumber, { color: brand.colors.success }]}>{calculatedTotalAnimals}</Text>
                      <Text style={[styles.totalLabel, { color: '#166534' }]}>total domestic animals recorded</Text>
                    </View>

                    {[
                      { label: 'Cattle (Cows, Bulls, Calves)', icon: 'paw-outline', value: cattleCount, set: setCattleCount },
                      { label: 'Horses', icon: 'speedometer-outline', value: horsesCount, set: setHorsesCount },
                      { label: 'Sheep', icon: 'paw-outline', value: sheepCount, set: setSheepCount },
                      { label: 'Goats (Small Ruminants)', icon: 'paw-outline', value: goatsCount, set: setGoatsCount },
                      { label: 'Poultry (Chickens, Ducks, Turkeys)', icon: 'egg-outline', value: poultryCount, set: setPoultryCount },
                      { label: 'Donkeys / Camels', icon: 'paw-outline', value: donkeysCount, set: setDonkeysCount },
                      { label: 'Other Domestic Animals', icon: 'add-circle-outline', value: otherAnimalsCount, set: setOtherAnimalsCount },
                    ].map((animal) => (
                      <View key={animal.label} style={styles.inputGroup}>
                        <Text style={styles.label}>{animal.label}</Text>
                        <View style={styles.inputContainer}>
                          <Ionicons name={animal.icon as any} size={20} color={brand.colors.gray} style={styles.inputIcon} />
                          <TextInput
                            style={styles.input}
                            placeholder="0"
                            placeholderTextColor={brand.colors.gray}
                            value={animal.value}
                            onChangeText={(v) => animal.set(v.replace(/\D/g, ''))}
                            keyboardType="numeric"
                          />
                        </View>
                      </View>
                    ))}

                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Other Animal Details / Notes (Optional)</Text>
                      <View style={styles.inputContainer}>
                        <Ionicons name="document-text-outline" size={20} color={brand.colors.gray} style={styles.inputIcon} />
                        <TextInput
                          style={styles.input}
                          placeholder="e.g. 5 Ducks, 2 Camels, mixed local breeds"
                          placeholderTextColor={brand.colors.gray}
                          value={livestockNotes}
                          onChangeText={setLivestockNotes}
                        />
                      </View>
                    </View>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* ──── STEP 5: CONNECTIVITY & ENERGY ──── */}
          {currentStep === 5 && (
            <View style={styles.stepContainer}>
              {renderStepHeader(
                'flash-outline',
                'Utilities, Connectivity & Energy',
                'Record network coverage, electricity source, primary water source and productive energy.'
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Available Mobile Networks</Text>
                <View style={styles.chipsContainer}>
                  {TELCO_OPTIONS.map((telco) => {
                    const selected = telcoProviders.includes(telco);
                    return (
                      <TouchableOpacity accessibilityRole="button" hitSlop={12}
                        key={telco}
                        style={[styles.chip, selected && styles.chipSelected]}
                        onPress={() => toggleTelco(telco)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{telco}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Reported network class</Text>
                <Text style={styles.label}>Select reported or verified coverage. Leave unselected when unknown.</Text>
                <View style={styles.chipsContainer}>
                  {NETWORK_TYPES.map((type) => {
                    const selected = networkType === type;
                    return (
                      <TouchableOpacity accessibilityRole="button" hitSlop={12}
                        key={type}
                        style={[styles.chip, selected && styles.chipSelected]}
                        onPress={() => setNetworkType(selected ? '' : type)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{type}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Primary Energy / Electricity Source</Text>
                <CustomSelect
                  options={ENERGY_SOURCES as any}
                  selectedValue={primaryEnergySource}
                  onValueChange={setPrimaryEnergySource}
                  placeholder="Select energy source"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Primary Water Source *</Text>
                <CustomSelect
                  options={WATER_SOURCES as any}
                  selectedValue={waterSource}
                  onValueChange={setWaterSource}
                  placeholder="Select source of water"
                />
              </View>

              <View
                style={{
                  marginTop: 4,
                  marginBottom: 14,
                  padding: 14,
                  borderRadius: 12,
                  backgroundColor: '#f8fafc',
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                }}
              >
                <Text style={[styles.label, { marginBottom: 2, color: brand.colors.primary }]}>
                  Meter Records (Optional)
                </Text>
                <Text style={[styles.fieldHint, { marginBottom: 10 }]}>
                  Capture electricity or mini-grid meter details if installed.
                </Text>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Meter Number</Text>
                  <TextInput
                    style={styles.input}
                    value={meterNumber}
                    onChangeText={setMeterNumber}
                    placeholder="e.g. 04218890123"
                    placeholderTextColor="#94a3b8"
                  />
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Meter Model Number</Text>
                  <TextInput
                    style={styles.input}
                    value={meterModel}
                    onChangeText={setMeterModel}
                    placeholder="e.g. DDSY23S"
                    placeholderTextColor="#94a3b8"
                  />
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Meter Manufacturer</Text>
                  <TextInput
                    style={styles.input}
                    value={meterManufacturer}
                    onChangeText={setMeterManufacturer}
                    placeholder="e.g. Hexing, Conlog, MOJEC"
                    placeholderTextColor="#94a3b8"
                  />
                </View>
                <View style={[styles.inputGroup, { marginBottom: 0 }]}>
                  <Text style={styles.label}>Meter Name</Text>
                  <TextInput
                    style={styles.input}
                    value={meterName}
                    onChangeText={setMeterName}
                    placeholder="e.g. Prepaid Smart Meter"
                    placeholderTextColor="#94a3b8"
                  />
                </View>
              </View>

              <View style={[styles.inputGroup, styles.toggleRow]}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={[styles.label, { marginBottom: 2 }]}>Productive Use of Energy</Text>
                  <Text style={styles.fieldHint}>Does this dwelling host an income-generating business?</Text>
                </View>
                <TouchableOpacity accessibilityRole="button" hitSlop={12}
                  style={[styles.toggleSwitch, hasPue && styles.toggleSwitchActive]}
                  onPress={() => setHasPue(!hasPue)}
                >
                  <View style={[styles.toggleThumb, hasPue && styles.toggleThumbActive]} />
                </TouchableOpacity>
              </View>

              {hasPue && (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Commercial Activity</Text>
                    <CustomSelect
                      options={PUE_TYPES as any}
                      selectedValue={pueType}
                      onValueChange={setPueType}
                      placeholder="Select activity"
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Daily Customers</Text>
                    <View style={styles.inputContainer}>
                      <Ionicons name="people-outline" size={20} color={brand.colors.gray} style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        placeholder="e.g. 25"
                        placeholderTextColor={brand.colors.gray}
                        value={commercialCustomers}
                        onChangeText={(v) => setCommercialCustomers(v.replace(/\D/g, ''))}
                        keyboardType="numeric"
                      />
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Machinery / Equipment</Text>
                    <View style={styles.inputContainer}>
                      <Ionicons name="hardware-chip-outline" size={20} color={brand.colors.gray} style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        placeholder="e.g. 5HP Grinding Mill, Deep Freezer"
                        placeholderTextColor={brand.colors.gray}
                        value={pueEquipment}
                        onChangeText={setPueEquipment}
                      />
                    </View>
                  </View>
                </>
              )}

              {/* Review */}
              <Text style={styles.sectionTitle}>Review</Text>
              <View style={styles.infoCard}>
                <View style={styles.reviewHead}>
                  {headPhotoUrl ? (
                    <Image source={{ uri: headPhotoUrl }} style={styles.reviewAvatar} />
                  ) : (
                    <View style={[styles.reviewAvatar, { backgroundColor: brand.colors.lightGray, alignItems: 'center', justifyContent: 'center' }]}>
                      <Ionicons name="person" size={26} color={brand.colors.darkGray} />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.reviewName}>{fullName}</Text>
                    <Text style={styles.reviewSub}>
                      {[age !== null ? `${age} yrs` : '', labelFor(GENDER_OPTIONS, headGender)]
                        .filter(Boolean)
                        .join(' • ')}
                    </Text>
                  </View>
                </View>
                {renderInfoRows([
                  ['House number', houseNumber],
                  ['NIN', ninInput ? `${ninInput} (verified)` : ''],
                  ['Phone', `${headPhone} (${headPhoneVerified ? 'Validated' : 'Not Validated'})`],
                  ['Location', [pretty(ward), pretty(lga), pretty(state)].filter(Boolean).join(', ')],
                  [
                    'GPS',
                    gpsCaptured ? `${latitude!.toFixed(5)}, ${longitude!.toFixed(5)} (±${Math.round(accuracy || 0)} m)` : '',
                  ],
                  ['Occupants', `${calculatedTotalMembers}`],
                  ['Energy', `${primaryEnergySource}${hasPue ? ` • PUE: ${pueType}` : ''}`],
                ])}
              </View>
            </View>
          )}
        </ScrollView>

        {/* Bottom navigation */}
        <View style={styles.navigation}>
          {currentStep > 1 ? (
            <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Back" style={styles.backButton} onPress={handlePrev}>
              <Ionicons name="arrow-back" size={20} color={brand.colors.darkGray} />
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
          ) : (
            <View />
          )}

          {currentStep < STEPS.length ? (
            <TouchableOpacity accessibilityRole="button" hitSlop={12} style={styles.nextButton} onPress={handleNext}>
              <Text style={styles.nextButtonText}>Next</Text>
              <Ionicons name="arrow-forward" size={20} color={brand.colors.white} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity accessibilityRole="button" hitSlop={12} style={styles.submitButton} onPress={() => void handleSubmit()} disabled={saving}>
              {saving ? (
                <ActivityIndicator size="small" color={brand.colors.white} />
              ) : (
                <>
                  <Ionicons name="checkmark" size={20} color={brand.colors.white} style={{ marginRight: 8 }} />
                  <Text style={styles.submitButtonText}>Register Household</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>

      <PhoneVerificationModal
        visible={showPhoneVerificationModal}
        phoneNumber={headPhone}
        onVerificationComplete={handlePhoneVerificationComplete}
        onCancel={() => setShowPhoneVerificationModal(false)}
        onSkip={handlePhoneVerificationSkip}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: brand.colors.white },
  keyboardView: { flex: 1 },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: brand.colors.lightGray,
    backgroundColor: brand.colors.offWhite,
  },
  title: { fontSize: 24, fontWeight: 'bold', color: brand.colors.text },
  stepText: { fontSize: 14, color: brand.colors.darkGray, marginTop: 4, marginBottom: 12 },
  progressBar: { height: 6, backgroundColor: brand.colors.lightGray, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: brand.colors.primary, borderRadius: 3 },
  content: { flex: 1, paddingHorizontal: 24, paddingVertical: 20 },
  stepContainer: { paddingBottom: 24 },
  stepHeader: { alignItems: 'center', marginBottom: 28 },
  stepTitle: { fontSize: 24, fontWeight: 'bold', color: brand.colors.text, marginTop: 12, marginBottom: 8 },
  stepDesc: { fontSize: 16, color: brand.colors.darkGray, textAlign: 'center', lineHeight: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: brand.colors.text, marginBottom: 10, marginTop: 8 },

  inputGroup: { marginBottom: 20 },
  row: { flexDirection: 'row' },
  label: { fontSize: 16, fontWeight: '600', color: brand.colors.text, marginBottom: 8 },
  fieldHint: { fontSize: 13, color: brand.colors.darkGray, marginTop: 6, lineHeight: 18 },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
    borderRadius: 12,
    backgroundColor: brand.colors.offWhite,
    minHeight: 56,
  },
  inputLocked: { backgroundColor: '#f3f4f6' },
  inputIcon: { marginLeft: 16, marginRight: 4 },
  input: { flex: 1, paddingVertical: 14, paddingHorizontal: 12, fontSize: 16, color: brand.colors.text },
  ageTag: { fontSize: 13, fontWeight: '600', color: brand.colors.primary, marginRight: 14 },

  ninInputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  validateBtn: {
    backgroundColor: brand.colors.primary,
    paddingHorizontal: 18,
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 96,
  },
  validateBtnText: { color: brand.colors.white, fontSize: 15, fontWeight: '600' },

  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  successText: { fontSize: 14, fontWeight: '600', color: '#166534', flex: 1 },
  warnBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: brand.colors.warningSoft,
    borderRadius: 12,
    padding: 14,
    marginTop: 14,
  },
  warnText: { fontSize: 14, color: '#92400e', flex: 1, lineHeight: 20 },
  warnInline: { fontSize: 13, color: brand.colors.warning, marginTop: 8, lineHeight: 18 },

  infoCard: {
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
    borderRadius: 12,
    backgroundColor: brand.colors.white,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    gap: 16,
  },
  infoLabel: { fontSize: 14, color: brand.colors.darkGray },
  infoValue: { fontSize: 14, color: brand.colors.text, fontWeight: '600', flex: 1, textAlign: 'right' },

  photoSection: { alignItems: 'center', marginBottom: 24 },
  avatarWrap: { marginBottom: 8 },
  avatar: { width: 112, height: 112, borderRadius: 56, borderWidth: 2, borderColor: brand.colors.primary },
  avatarEmpty: {
    backgroundColor: brand.colors.offWhite,
    borderColor: brand.colors.lightGray,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, alignSelf: 'center' },
  linkBtnText: { fontSize: 15, fontWeight: '600', color: brand.colors.primary },

  gpsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
    borderRadius: 12,
    backgroundColor: brand.colors.offWhite,
    padding: 14,
    gap: 12,
  },
  gpsCoords: { fontSize: 16, fontWeight: '600', color: brand.colors.text },
  gpsMeta: { fontSize: 13, color: brand.colors.darkGray, marginTop: 2 },
  gpsButton: {
    backgroundColor: brand.colors.primary,
    paddingHorizontal: 16,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 82,
  },
  gpsButtonText: { color: brand.colors.white, fontSize: 14, fontWeight: '600' },

  houseNumberBox: {
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
    borderRadius: 12,
    backgroundColor: brand.colors.offWhite,
    padding: 16,
    marginBottom: 8,
  },
  houseNumberLabel: { fontSize: 13, color: brand.colors.darkGray, marginBottom: 4 },
  houseNumberValue: { fontSize: 20, fontWeight: '700', color: brand.colors.primary, letterSpacing: 0.5 },

  housePhoto: { width: '100%', height: 180, borderRadius: 12, resizeMode: 'cover' },
  takePhotoBox: {
    borderWidth: 1.5,
    borderColor: brand.colors.lightGray,
    borderStyle: 'dashed',
    borderRadius: 12,
    backgroundColor: brand.colors.offWhite,
    paddingVertical: 24,
    alignItems: 'center',
  },
  takePhotoTitle: { fontSize: 15, fontWeight: '600', color: brand.colors.primary, marginTop: 8 },

  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    backgroundColor: brand.colors.infoSoft,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  totalNumber: { fontSize: 28, fontWeight: '700', color: brand.colors.primary },
  totalLabel: { fontSize: 14, color: '#1e3a8a', flex: 1 },

  chipsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: brand.colors.offWhite,
    borderWidth: 1,
    borderColor: brand.colors.lightGray,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  chipSelected: { backgroundColor: brand.colors.primary, borderColor: brand.colors.primary },
  chipText: { fontSize: 14, color: brand.colors.text, fontWeight: '500' },
  chipTextSelected: { color: brand.colors.white, fontWeight: '600' },

  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggleSwitch: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: brand.colors.lightGray,
    padding: 2,
    justifyContent: 'center',
  },
  toggleSwitchActive: { backgroundColor: brand.colors.success },
  toggleThumb: { width: 24, height: 24, borderRadius: 12, backgroundColor: brand.colors.white },
  toggleThumbActive: { alignSelf: 'flex-end' },

  reviewHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  reviewAvatar: { width: 52, height: 52, borderRadius: 26 },
  reviewName: { fontSize: 16, fontWeight: '700', color: brand.colors.text },
  reviewSub: { fontSize: 13, color: brand.colors.darkGray, marginTop: 2 },

  navigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderTopWidth: 1,
    borderTopColor: brand.colors.lightGray,
    backgroundColor: brand.colors.white,
  },
  backButton: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16 },
  backButtonText: { fontSize: 16, color: brand.colors.darkGray, marginLeft: 8, fontWeight: '500' },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: brand.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  nextButtonText: { fontSize: 16, color: brand.colors.white, marginRight: 8, fontWeight: '600' },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: brand.colors.success,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 8,
  },
  submitButtonText: { fontSize: 16, color: brand.colors.white, fontWeight: '600' },

  phoneStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 4,
  },
  phoneVerifiedText: {
    fontSize: 13,
    color: brand.colors.success,
    fontWeight: '600',
  },
  phoneVerificationActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingHorizontal: 2,
  },
  phoneUnverifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  phoneUnverifiedText: {
    fontSize: 13,
    color: brand.colors.darkGray,
    fontWeight: '500',
  },
  verifyPhoneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: brand.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  verifyPhoneBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: brand.colors.white,
  },
});
