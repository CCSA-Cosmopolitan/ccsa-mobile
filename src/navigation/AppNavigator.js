import brand from '../theme/brand';
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../store/AuthContext';

// Import screens
import WelcomeScreen from '../screens/WelcomeScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ApplyScreen from '../screens/ApplyScreen';
import AgriBusinessScreen from '../screens/AgriBusinessScreen';
import AgriBusinessLeadFormScreen from '../screens/AgriBusinessLeadFormScreen';
import AddFarmerScreen from '../screens/AddFarmerScreen';
import AddFarmScreen from '../screens/AddFarmScreen';
import FarmersListScreen from '../screens/FarmersListScreen';
import SearchFarmerScreen from '../screens/SearchFarmerScreen';
import CertificateScreen from '../screens/CertificateScreen';
import FarmerDetailsScreen from '../screens/FarmerDetailsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import AnalyticsScreen from '../screens/AnalyticsScreen';
import ChangePasswordScreen from '../screens/ChangePasswordScreen';
import AttendanceScreen from '../screens/AttendanceScreen';
import LoadingScreen from '../screens/LoadingScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import HomeScreen from '../screens/HomeScreen';
import ZoraScreen from '../screens/ZoraScreen';
import CorrectionNavigator from './CorrectionNavigator';
import SurveyNavigator from './SurveyNavigator';
import HouseholdNavigator from './HouseholdNavigator';
import HouseholdDetailsScreen from '../screens/household/HouseholdDetailsScreen';
import HouseholdSlipScreen from '../screens/household/HouseholdSlipScreen';
import BrandedSplashScreen from '../screens/BrandedSplashScreen';
import WorkspaceMoreScreen from '../screens/WorkspaceMoreScreen';
import SyncCentreScreen from '../screens/SyncCentreScreen';
import { defaultModule } from './workspace-model';


const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();
const EnrollmentStack = createStackNavigator();
const WorkspaceTab = createBottomTabNavigator();

function RecordsScreen() {
  const { user } = useAuth();
  const module = defaultModule(user?.role);
  if (module?.id === 'farmers') return <MainTabNavigator />;
  if (module?.id === 'households') return <HouseholdNavigator />;
  if (module?.id === 'surveys') return <SurveyNavigator />;
  if (module?.id === 'corrections') return <CorrectionNavigator />;
  if (module?.id === 'businesses') return <AgriBusinessNavigator />;
  return <View style={{ padding: 24 }}><Text style={{ color: brand.colors.darkGray }}>No field module is assigned to this account.</Text></View>;
}

function WorkspaceTabs() {
  return <WorkspaceTab.Navigator screenOptions={({ route }) => ({
    headerTitle: 'CCSA FIMS', headerTitleStyle: { fontWeight: '600', fontSize: 17 },
    headerStyle: { backgroundColor: brand.colors.white }, headerTintColor: brand.colors.text,
    tabBarActiveTintColor: brand.colors.primary, tabBarInactiveTintColor: brand.colors.darkGray,
    tabBarLabelStyle: { fontSize: 12, fontWeight: '600' }, tabBarItemStyle: { minHeight: 48 },
    tabBarIcon: ({ color, size }) => <Ionicons name={({ Home: 'home-outline', Records: 'folder-open-outline', Activity: 'bar-chart-outline', More: 'grid-outline' })[route.name]} color={color} size={size} />,
  })}>
    <WorkspaceTab.Screen name="Home" component={HomeScreen} />
    <WorkspaceTab.Screen name="Records" component={RecordsScreen} />
    <WorkspaceTab.Screen name="Activity" component={AnalyticsScreen} />
    <WorkspaceTab.Screen name="More" component={WorkspaceMoreScreen} />
  </WorkspaceTab.Navigator>;
}

// Existing route names are retained so record actions and incoming module links keep working.
function MainTabNavigator() {
  return <EnrollmentStack.Navigator initialRouteName="FarmersList" screenOptions={{ headerShown: false, cardStyle: { backgroundColor: brand.colors.offWhite } }}>
    <EnrollmentStack.Screen name="FarmersList" component={FarmersListScreen} />
    <EnrollmentStack.Screen name="AddFarmer" component={AddFarmerScreen} />
    <EnrollmentStack.Screen name="Search" component={SearchFarmerScreen} />
    <EnrollmentStack.Screen name="Certificate" component={CertificateScreen} />
  </EnrollmentStack.Navigator>;
}

import AgriBusinessNavigator from './AgriBusinessNavigator';

// Drawer Navigator for secondary navigation
function DrawerNavigator() {
  const { user } = useAuth();
  const role = user?.role;
  const isSuper = role === 'admin' || role === 'manager';

  const initialRoute = 'Workspace';

  const canAccessFarmers = isSuper || role === 'agent' || !role;
  const canAccessHouseholds = isSuper || role === 'household_agent';
  const canAccessAgriBusiness = isSuper || role === 'agri_business_agent';
  const canAccessSurveys = isSuper || role === 'survey_agent';
  const canAccessCorrections = isSuper || role === 'data_correction_agent';

  return (
    <Drawer.Navigator
      initialRouteName={initialRoute}
      screenOptions={({ navigation }) => ({
        drawerActiveTintColor: brand.colors.primary,
        drawerInactiveTintColor: 'gray',
        headerStyle: {
          backgroundColor: brand.colors.white,
        },
        headerTintColor: brand.colors.text,
        headerTitle: 'CCSA FIMS',
        headerLeft: () => <Pressable accessibilityRole="button" accessibilityLabel="Back to workspace" hitSlop={12} onPress={() => navigation.navigate('Workspace', { screen: 'Home' })} style={{ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-back" color={brand.colors.text} size={24} /></Pressable>,
      })}
    >
      <Drawer.Screen name="Workspace" component={WorkspaceTabs} options={{ title: 'Workspace', headerShown: false, drawerIcon: ({ color }) => <Ionicons name="home-outline" size={22} color={color} /> }} />
      <Drawer.Screen name="SyncCentre" component={SyncCentreScreen} options={{ title: 'Device sync status' }} />
      {canAccessFarmers && (
        <Drawer.Screen 
          name="MainTabs" 
          component={MainTabNavigator} 
          options={{ 
            title: 'Farmer Enrollment',
            drawerIcon: ({ color }) => <Ionicons name="leaf-outline" size={22} color={color} />
          }}
        />
      )}
      {canAccessHouseholds && (
        <Drawer.Screen 
          name="HouseholdApp" 
          component={HouseholdNavigator} 
          options={{ 
            title: 'Household Enrollment',
            drawerIcon: ({ color }) => <Ionicons name="home-outline" size={22} color={color} />
          }}
        />
      )}
      {canAccessAgriBusiness && (
        <Drawer.Screen 
          name="AgriBusinessApp" 
          component={AgriBusinessNavigator} 
          options={{ 
            title: 'Agri-Business Directory',
            drawerIcon: ({ color }) => <Ionicons name="business-outline" size={22} color={color} />
          }}
        />
      )}
      {canAccessSurveys && (
        <Drawer.Screen 
          name="SurveyApp" 
          component={SurveyNavigator} 
          options={{ 
            title: 'Field Surveys',
            drawerIcon: ({ color }) => <Ionicons name="clipboard-outline" size={22} color={color} />
          }}
        />
      )}
      {canAccessCorrections && (
        <Drawer.Screen 
          name="CorrectionApp" 
          component={CorrectionNavigator} 
          options={{ 
            title: 'Data Correction',
            drawerIcon: ({ color }) => <Ionicons name="pencil-outline" size={22} color={color} />
          }}
        />
      )}
      <Drawer.Screen 
        name="ZoraAI" 
        component={ZoraScreen} 
        options={{ 
          title: 'Zora AI Agronomist',
          drawerIcon: ({ color }) => <Ionicons name="sparkles" size={22} color={brand.colors.success} />
        }}
      />
      <Drawer.Screen 
        name="Attendance" 
        component={AttendanceScreen} 
        options={{ 
          drawerIcon: ({ color }) => <Ionicons name="time-outline" size={22} color={color} />
        }}
      />
      <Drawer.Screen 
        name="Analytics" 
        component={AnalyticsScreen} 
        options={{ 
          drawerIcon: ({ color }) => <Ionicons name="analytics-outline" size={22} color={color} />
        }}
      />
      <Drawer.Screen 
        name="Profile" 
        component={ProfileScreen} 
        options={{ 
          drawerIcon: ({ color }) => <Ionicons name="person-outline" size={22} color={color} />
        }}
      />
    </Drawer.Navigator>
  );
}

// Temporary placeholder — replaced in later sprints when module navigators are built
function ComingSoonScreen({ route }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: brand.colors.infoSoft }}>
      <Text style={{ fontSize: 18, fontWeight: '600', color: brand.colors.darkGray }}>
        {route.params?.title ?? 'Coming Soon'}
      </Text>
      <Text style={{ fontSize: 14, color: brand.colors.gray, marginTop: 8 }}>
        This module is being prepared
      </Text>
    </View>
  );
}

// Main App Navigator
export default function AppNavigator() {
  const { user, loading, error } = useAuth();

  // Show loading screen while auth is initializing
  if (loading) {
    return <LoadingScreen />;
  }

  // Show error screen if auth initialization failed
  // if (error) {
  //   return (
  //     <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
  //       <Ionicons name="warning-outline" size={60} color="#ef4444" />
  //       <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#1f2937', marginTop: 16, textAlign: 'center' }}>
  //         Authentication Service Error
  //       </Text>
  //       <Text style={{ fontSize: 14, color: '#6b7280', marginTop: 8, textAlign: 'center' }}>
  //         {error}
  //       </Text>
  //       <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 16, textAlign: 'center' }}>
  //         Please restart the app or check your network connection.
  //       </Text>
  //     </View>
  //   );
  // }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, headerStyle: { backgroundColor: brand.colors.white }, headerTintColor: brand.colors.text, cardStyle: { backgroundColor: brand.colors.offWhite } }}>
      {user ? (
        // Authenticated screens
        <>
          {/* Main App with drawer — direct access without intermediate module hub */}
          <Stack.Screen
            name="MainApp"
            component={DrawerNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="EnrollmentApp"
            component={DrawerNavigator}
            options={{ headerShown: false }}
          />
          {/* Data Correction — full module navigator */}
          <Stack.Screen
            name="CorrectionApp"
            component={CorrectionNavigator}
            options={{ headerShown: false }}
          />
          {/* Surveys — full navigator */}
          <Stack.Screen
            name="SurveyApp"
            component={SurveyNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="ZoraApp"
            component={ZoraScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="AgriBusinessApp"
            component={AgriBusinessNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="HouseholdApp"
            component={HouseholdNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="AgriBusinessLeadForm"
            component={AgriBusinessLeadFormScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="FarmerDetails" 
            component={FarmerDetailsScreen}
            options={{ headerShown: true, title: 'Farmer Details' }}
          />
          <Stack.Screen 
            name="HouseholdDetails" 
            component={HouseholdDetailsScreen}
            options={{ 
              headerShown: true, 
              title: 'Household Details',
              headerBackTitle: 'Back'
            }}
          />
          <Stack.Screen 
            name="HouseholdSlip" 
            component={HouseholdSlipScreen}
            options={{ 
              headerShown: true, 
              title: 'Dwelling Slip',
              headerBackTitle: 'Back'
            }}
          />
          <Stack.Screen 
            name="AddFarm" 
            component={AddFarmScreen}
            options={{ 
              headerShown: true, 
              title: 'Add Farm',
              headerBackTitle: 'Back'
            }}
          />
          <Stack.Screen 
            name="ChangePassword" 
            component={ChangePasswordScreen}
            options={{ 
              headerShown: true,
              title: 'Change Password',
              headerBackTitle: 'Back'
            }}
          />
          <Stack.Screen 
            name="Certificate" 
            component={CertificateScreen}
            options={{ 
              headerShown: true,
              title: 'Certificate',
              headerBackTitle: 'Back'
            }}
          />
          <Stack.Screen 
            name="AttendanceDetails" 
            component={AttendanceScreen}
            options={{ 
              headerShown: true,
              title: 'Attendance Tracking',
              headerBackTitle: 'Back'
            }}
          />
          <Stack.Screen 
            name="EditProfile" 
            component={EditProfileScreen}
            options={{ 
              headerShown: true,
              title: 'Edit Profile',
              headerBackTitle: 'Back'
            }}
          />
        </>
      ) : (
        // Unauthenticated screens
        <>
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="Apply" component={ApplyScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}
