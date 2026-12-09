import EnrollmentReviewsScreen from '../screens/correction/EnrollmentReviewsScreen';
import AddFarmScreen from '../screens/AddFarmScreen';
import brand from '../theme/brand';
import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import FarmerSearchScreen from '../screens/correction/FarmerSearchScreen';
import FarmerCorrectionDetailScreen from '../screens/correction/FarmerCorrectionDetailScreen';
import FarmerEditScreen from '../screens/correction/FarmerEditScreen';
import FarmCorrectionDetailScreen from '../screens/correction/FarmCorrectionDetailScreen';
import FarmEditScreen from '../screens/correction/FarmEditScreen';
import RefereeEditScreen from '../screens/correction/RefereeEditScreen';
import AgentProfileScreen from '../screens/shared/AgentProfileScreen';
import AgentAttendanceScreen from '../screens/shared/AgentAttendanceScreen';

const Stack = createStackNavigator();

export default function CorrectionNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: brand.colors.infoSoft },
      }}
    >
      <Stack.Screen name="EnrollmentReviews" component={EnrollmentReviewsScreen}/>
      <Stack.Screen name="AddFarm" component={AddFarmScreen}/>
      <Stack.Screen name="CorrectionSearch"      component={FarmerSearchScreen} />
      <Stack.Screen name="CorrectionDetail"      component={FarmerCorrectionDetailScreen} />
      <Stack.Screen name="CorrectionEdit"        component={FarmerEditScreen} />
      <Stack.Screen name="FarmCorrectionDetail"  component={FarmCorrectionDetailScreen} />
      <Stack.Screen name="FarmEdit"              component={FarmEditScreen} />
      <Stack.Screen name="RefereeEdit"           component={RefereeEditScreen} />
      <Stack.Screen name="AgentProfile"          component={AgentProfileScreen} />
      <Stack.Screen name="AgentAttendance"       component={AgentAttendanceScreen} />
    </Stack.Navigator>
  );
}
