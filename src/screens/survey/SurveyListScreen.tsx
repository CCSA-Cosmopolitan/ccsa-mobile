import { SafeAreaView } from '../../components/ui/SafeArea';
import brand from '../../theme/brand';
import React, { useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl, StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSurveyStore } from '../../store/surveyStore';

export default function SurveyListScreen({ navigation }: { navigation: any }) {
  const { surveys, loadingSurveys, surveysError, loadSurveys, selectSurvey, clearSurvey } =
    useSurveyStore();

  useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      loadSurveys();
    });
    return unsub;
  }, [navigation]);

  const handleSelect = async (surveyId: string) => {
    clearSurvey();
    await selectSurvey(surveyId);
    navigation.navigate('FarmerSelect');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: brand.colors.infoSoft }}>
      <StatusBar barStyle="dark-content" backgroundColor={brand.colors.white} />

      {/* Navy Header */}
      <View style={{ backgroundColor: brand.colors.primary, paddingTop: 16, paddingBottom: 20, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View>
          <Text style={{ color: brand.colors.primaryLight, fontSize: 13, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' }}>
            CCSA
          </Text>
          <Text style={{ color: brand.colors.white, fontSize: 22, fontWeight: '700', marginTop: 2 }}>Surveys</Text>
          <Text style={{ color: brand.colors.primaryLight, fontSize: 13, marginTop: 2 }}>Select a survey to begin</Text>
        </View>
        <TouchableOpacity accessibilityRole="button" hitSlop={12}
          onPress={() => navigation.navigate('AgentProfile')}
          style={{ padding: 4, paddingBottom: 2 }}
        >
          <Ionicons name="person-circle-outline" size={28} color="rgba(255,255,255,0.85)" />
        </TouchableOpacity>
      </View>

      {loadingSurveys && surveys.length === 0 && (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={brand.colors.primary} />
        </View>
      )}

      {surveysError && !loadingSurveys && (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <Ionicons name="cloud-offline-outline" size={48} color={brand.colors.lightGray} />
          <Text style={{ color: brand.colors.darkGray, marginTop: 12, textAlign: 'center' }}>
            {surveysError}
          </Text>
          <TouchableOpacity accessibilityRole="button" hitSlop={12}
            onPress={loadSurveys}
            style={{ marginTop: 16, backgroundColor: brand.colors.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 }}
          >
            <Text style={{ color: brand.colors.white, fontWeight: '600' }}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {!loadingSurveys && !surveysError && surveys.length === 0 && (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <Ionicons name="clipboard-outline" size={52} color={brand.colors.lightGray} />
          <Text style={{ color: brand.colors.gray, marginTop: 14, fontSize: 15, textAlign: 'center' }}>
            No active surveys at the moment.{'\n'}Check back later.
          </Text>
        </View>
      )}

      <FlatList
        data={surveys}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl refreshing={loadingSurveys} onRefresh={loadSurveys} colors={[brand.colors.primary]} />
        }
        renderItem={({ item }) => (
          <TouchableOpacity accessibilityRole="button" hitSlop={12}
            onPress={() => handleSelect(item.id)}
            activeOpacity={0.8}
            style={{
              backgroundColor: brand.colors.white,
              borderRadius: 14,
              padding: 18,
              marginBottom: 12,
              flexDirection: 'row',
              alignItems: 'center',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.06,
              shadowRadius: 5,
              elevation: 2,
            }}
          >
            <View
              style={{
                width: 46, height: 46, borderRadius: 12,
                backgroundColor: brand.colors.successSoft, alignItems: 'center', justifyContent: 'center',
                marginRight: 14,
              }}
            >
              <Ionicons name="clipboard-outline" size={22} color="#065f46" />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: brand.colors.text }}>
                {item.title}
              </Text>
              {item.description ? (
                <Text numberOfLines={1} style={{ fontSize: 13, color: brand.colors.darkGray, marginTop: 2 }}>
                  {item.description}
                </Text>
              ) : null}
              <Text style={{ fontSize: 13, color: brand.colors.gray, marginTop: 4 }}>
                {item._count.questions} question{item._count.questions !== 1 ? 's' : ''} ·{' '}
                {item._count.responses} response{item._count.responses !== 1 ? 's' : ''}
              </Text>
            </View>

            <Ionicons name="chevron-forward" size={18} color={brand.colors.lightGray} />
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}
