import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Platform, StyleSheet, View } from 'react-native';
import 'react-native-url-polyfill/auto';
import AppNavigator from './src/navigation/AppNavigator';
import { AuthProvider } from './src/store/AuthContext';
import ErrorBoundary from './src/components/ErrorBoundary';
import NetworkStatusBanner from './src/components/NetworkStatusBanner';
import brand from './src/theme/brand';

const navigationTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, primary: brand.colors.primary, background: brand.colors.offWhite, card: brand.colors.white, text: brand.colors.text, border: brand.colors.lightGray, notification: brand.colors.error } };

export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <View style={styles.container}>
          <AuthProvider>
            <NavigationContainer theme={navigationTheme}>
              <View style={styles.container}>
                <NetworkStatusBanner />
                <AppNavigator />
              </View>
              <StatusBar 
                style="dark" 
                backgroundColor="transparent"
                translucent={Platform.OS === 'android'}
              />
            </NavigationContainer>
          </AuthProvider>
        </View>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: brand.colors.offWhite,
  },
});
