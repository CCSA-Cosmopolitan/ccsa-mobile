import { SafeAreaView } from '../../components/ui/SafeArea';
import { Button } from '../../components/ui/kit';
import brand from '../../theme/brand';
import React, { useState } from 'react';
import {
  View, Text, TextInput, FlatList, TouchableOpacity,
  ActivityIndicator, Alert, StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSurveyStore } from '../../store/surveyStore';

export default function FarmerSelectScreen({ navigation }: { navigation: any }) {
  const {
    selectedSurvey, loadingDetail, detailError,
    farmerQuery, farmerResults, searchingFarmers, farmerAlreadyCompleted,
    setFarmerQuery, searchFarmers, selectFarmer,
  } = useSurveyStore();

  const [localQuery, setLocalQuery] = useState(farmerQuery);

  if (loadingDetail) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={brand.colors.primary} />
        <Text style={{ color: brand.colors.darkGray, marginTop: 12 }}>Loading survey…</Text>
      </View>
    );
  }

  if (detailError || !selectedSurvey) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <Ionicons name="warning-outline" size={48} color="#fca5a5" />
        <Text style={{ color: brand.colors.darkGray, marginTop: 12, textAlign: 'center' }}>
          {detailError ?? 'Survey could not be loaded'}
        </Text>
        <TouchableOpacity accessibilityRole="button" hitSlop={12} onPress={() => navigation.goBack()} style={{ marginTop: 16 }}>
          <Text style={{ color: brand.colors.primary, fontWeight: '600' }}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleSearch = () => {
    setFarmerQuery(localQuery);
    searchFarmers();
  };

  const handleSelectFarmer = async (farmer: any) => {
    await selectFarmer(farmer);
    if (farmerAlreadyCompleted) {
      Alert.alert(
        'Already Completed',
        `${farmer.firstName} ${farmer.lastName} has already completed this survey.`,
        [{ text: 'OK' }],
      );
      return;
    }
    navigation.navigate('Questionnaire');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: brand.colors.infoSoft }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}><Button title="Back to surveys" variant="secondary" icon="arrow-back-outline" onPress={() => navigation.navigate('SurveyList')} /></View>
      <StatusBar barStyle="dark-content" backgroundColor={brand.colors.white} />
      {/* Navy Header */}
      <View style={{ backgroundColor: brand.colors.primary, paddingTop: 16, paddingBottom: 20, paddingHorizontal: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
          <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Back" onPress={() => navigation.goBack()} style={{ marginRight: 12 }}>
            <Ionicons name="arrow-back" size={22} color={brand.colors.white} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={{ color: brand.colors.primaryLight, fontSize: 13, fontWeight: '600' }}>SELECT FARMER</Text>
            <Text style={{ color: brand.colors.white, fontSize: 17, fontWeight: '700' }} numberOfLines={1}>
              {selectedSurvey.title}
            </Text>
          </View>
        </View>
        <View style={{ backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7 }}>
          <Text style={{ color: '#bfdbfe', fontSize: 13 }}>
            {selectedSurvey.questions.length} question{selectedSurvey.questions.length !== 1 ? 's' : ''} · Search and select a farmer below
          </Text>
        </View>
      </View>

      {/* Search input */}
      <View style={{ padding: 16 }}>
        <View
          style={{
            flexDirection: 'row', alignItems: 'center',
            backgroundColor: brand.colors.white, borderRadius: 12,
            paddingHorizontal: 14, paddingVertical: 10,
            shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
          }}
        >
          <Ionicons name="search-outline" size={18} color={brand.colors.gray} style={{ marginRight: 10 }} />
          <TextInput
            style={{ flex: 1, fontSize: 14, color: brand.colors.text }}
            placeholder="Search by name, NIN or phone…"
            placeholderTextColor={brand.colors.gray}
            value={localQuery}
            onChangeText={setLocalQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          {searchingFarmers ? (
            <ActivityIndicator size="small" color={brand.colors.primary} />
          ) : (
            <TouchableOpacity accessibilityRole="button" hitSlop={12} onPress={handleSearch}>
              <Ionicons name="arrow-forward-circle" size={22} color={brand.colors.primary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Results */}
      <FlatList
        data={farmerResults}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
        ListEmptyComponent={
          !searchingFarmers && localQuery.trim() ? (
            <View style={{ alignItems: 'center', paddingTop: 16 }}>
              <Ionicons name="person-outline" size={44} color={brand.colors.lightGray} />
              <Text style={{ color: brand.colors.gray, marginTop: 12 }}>No farmers found</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <TouchableOpacity accessibilityRole="button" hitSlop={12}
            onPress={() => handleSelectFarmer(item)}
            activeOpacity={0.8}
            style={{
              backgroundColor: brand.colors.white, borderRadius: 12, padding: 16, marginBottom: 10,
              flexDirection: 'row', alignItems: 'center',
              shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
              borderLeftWidth: item.surveyed ? 3 : 0,
              borderLeftColor: '#22c55e',
            }}
          >
            <View
              style={{
                width: 40, height: 40, borderRadius: 10,
                backgroundColor: item.surveyed ? brand.colors.successSoft : '#dbeafe',
                alignItems: 'center', justifyContent: 'center',
                marginRight: 14,
              }}
            >
              <Ionicons
                name={item.surveyed ? 'checkmark-circle' : 'person'}
                size={18}
                color={item.surveyed ? brand.colors.success : brand.colors.primary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: brand.colors.text }}>
                {item.firstName} {item.middleName ? item.middleName + ' ' : ''}{item.lastName}
              </Text>
              <Text style={{ fontSize: 13, color: brand.colors.darkGray, marginTop: 2 }}>
                NIN: {item.nin} · {item.state ?? '—'}
              </Text>
              {item.surveyed && (
                <Text style={{ fontSize: 13, color: brand.colors.success, fontWeight: '600', marginTop: 2 }}>
                  Already completed
                </Text>
              )}
            </View>
            <Ionicons name="chevron-forward" size={16} color={brand.colors.lightGray} />
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}
