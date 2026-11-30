import brand from '../theme/brand';
import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import SurveyListScreen from '../screens/survey/SurveyListScreen';
import FarmerSelectScreen from '../screens/survey/FarmerSelectScreen';
import QuestionnaireScreen from '../screens/survey/QuestionnaireScreen';
import SurveyReviewScreen from '../screens/survey/SurveyReviewScreen';
import SurveyCompleteScreen from '../screens/survey/SurveyCompleteScreen';
import AgentProfileScreen from '../screens/shared/AgentProfileScreen';
import AgentAttendanceScreen from '../screens/shared/AgentAttendanceScreen';

const Stack = createStackNavigator();

const HEADER = {
  headerStyle: { backgroundColor: brand.colors.white },
  headerTintColor: brand.colors.text,
  headerTitleStyle: { fontWeight: '600' as const },
};

export default function SurveyNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, cardStyle: { backgroundColor: brand.colors.infoSoft } }}
    >
      <Stack.Screen
        name="SurveyList"
        component={SurveyListScreen}
        options={{ ...HEADER, title: 'Surveys', headerShown: false }}
      />
      <Stack.Screen
        name="FarmerSelect"
        component={FarmerSelectScreen}
        options={{ ...HEADER, title: 'Select Farmer' }}
      />
      <Stack.Screen
        name="Questionnaire"
        component={QuestionnaireScreen}
        options={{ ...HEADER, title: 'Questionnaire' }}
      />
      <Stack.Screen
        name="SurveyReview"
        component={SurveyReviewScreen}
        options={{ ...HEADER, title: 'Review Answers' }}
      />
      <Stack.Screen
        name="SurveyComplete"
        component={SurveyCompleteScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="AgentProfile"
        component={AgentProfileScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="AgentAttendance"
        component={AgentAttendanceScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}
