import HouseholdFarmDetailsScreen from '../screens/household/HouseholdFarmDetailsScreen';
import AddFarmScreen from '../screens/AddFarmScreen';
import EnrollmentReviewsScreen from '../screens/correction/EnrollmentReviewsScreen';
import brand from '../theme/brand';
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../store/AuthContext';
import HouseholdCaptureScreen from '../screens/household/HouseholdCaptureScreen';
import HouseholdListScreen from '../screens/household/HouseholdListScreen';
import HouseholdSearchScreen from '../screens/household/HouseholdSearchScreen';
import HouseholdSlipScreen from '../screens/household/HouseholdSlipScreen';
import HouseholdDetailsScreen from '../screens/household/HouseholdDetailsScreen';

const Stack = createStackNavigator();
const HouseholdRecords = createStackNavigator();

function HouseholdAccessDeniedScreen({ navigation }: { navigation: any }) {
  return (
    <View style={styles.deniedContainer}>
      <View style={styles.deniedIconBox}>
        <Ionicons name="lock-closed" size={40} color={brand.colors.error} />
      </View>
      <Text style={styles.deniedTitle}>Access Restricted</Text>
      <Text style={styles.deniedDesc}>
        Household enrollment is restricted specifically to Household Enrollment Agents.
      </Text>
      <TouchableOpacity accessibilityRole="button" hitSlop={12} accessibilityLabel="Back"
        style={styles.backBtn}
        onPress={() => navigation.navigate('MainApp')}
      >
        <Ionicons name="arrow-back" size={16} color={brand.colors.white} style={{ marginRight: 6 }} />
        <Text style={styles.backBtnText}>Return to Dashboard</Text>
      </TouchableOpacity>
    </View>
  );
}

// ── Footer Tab Navigator matching MainTabNavigator ──
function HouseholdTabNavigator() {
  return (
    <HouseholdRecords.Navigator initialRouteName="HouseholdList" screenOptions={{ headerShown: false }}>
      <HouseholdRecords.Screen
        name="HouseholdCapture"
        component={HouseholdCaptureScreen}
        options={{ title: 'Add Household' }}
      />
      <HouseholdRecords.Screen
        name="HouseholdList"
        component={HouseholdListScreen}
        options={{ title: 'View Households' }}
      />
      <HouseholdRecords.Screen
        name="HouseholdSearch"
        component={HouseholdSearchScreen}
        options={{ title: 'Search' }}
      />
      <HouseholdRecords.Screen
        name="HouseholdSlip"
        component={HouseholdSlipScreen}
        options={{ title: 'Dwelling Slip' }}
      />
    </HouseholdRecords.Navigator>
  );
}

export default function HouseholdNavigator() {
  const { user } = useAuth() as any;
  const role = user?.role;
  const isAuthorized =
    role === 'household_agent' || role === 'agent' || role === 'admin' || role === 'manager';

  if (!isAuthorized) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false, cardStyle: { backgroundColor: brand.colors.offWhite } }}>
        <Stack.Screen name="HouseholdAccessDenied" component={HouseholdAccessDeniedScreen} />
      </Stack.Navigator>
    );
  }

  return (
    <Stack.Navigator
      initialRouteName="HouseholdTabs"
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: brand.colors.offWhite },
      }}
    >
      <Stack.Screen name="HouseholdFarmDetails" component={HouseholdFarmDetailsScreen} options={{headerShown:true,title:"Household farm"}}/>
      <Stack.Screen name="AddFarm" component={AddFarmScreen} options={{headerShown:true,title:"Add household farm"}}/>
      <Stack.Screen name="EnrollmentReviews" component={EnrollmentReviewsScreen} options={{headerShown:true,title:"My corrections"}}/>
      <Stack.Screen name="HouseholdTabs" component={HouseholdTabNavigator} />
      <Stack.Screen
        name="HouseholdDetails"
        component={HouseholdDetailsScreen}
        options={{
          headerShown: true,
          title: 'Household Details',
          headerBackTitle: 'Back',
          headerStyle: { backgroundColor: brand.colors.white },
          headerTintColor: brand.colors.primary,
        }}
      />
      <Stack.Screen
        name="HouseholdSlip"
        component={HouseholdSlipScreen}
        options={{
          headerShown: true,
          title: 'Dwelling Slip',
          headerBackTitle: 'Back',
          headerStyle: { backgroundColor: brand.colors.white },
          headerTintColor: brand.colors.primary,
        }}
      />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  deniedContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: brand.colors.offWhite,
  },
  deniedIconBox: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: brand.colors.errorSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  deniedTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: brand.colors.text,
    marginBottom: 8,
  },
  deniedDesc: {
    fontSize: 14,
    color: brand.colors.darkGray,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: brand.colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backBtnText: {
    color: brand.colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
});
