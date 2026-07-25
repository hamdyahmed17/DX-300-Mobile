import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { View, Text, StyleSheet } from 'react-native';

import { COLORS } from './src/utils/colors';
import { TelemetryProvider } from './src/hooks/useTelemetry';
import RadarScreen from './src/screens/RadarScreen';
import MapScreen from './src/screens/MapScreen';
import ThreatListScreen from './src/screens/ThreatListScreen';
import SpectrumScreen from './src/screens/SpectrumScreen';
import SignalScreen from './src/screens/SignalScreen';

const Tab = createBottomTabNavigator();

const DarkTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: COLORS.appbg,
    card: COLORS.panelbg,
    border: COLORS.panelborder,
    text: COLORS.textbody,
    primary: COLORS.accent,
  },
};

function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  const icons: Record<string, string> = {
    Radar: '📡',
    Map: '🗺️',
    Threats: '🛡️',
    Spectrum: '〰️',
    Signal: '📶',
  };
  return (
    <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>
      {icons[name] || '●'}
    </Text>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <TelemetryProvider>
          <NavigationContainer theme={DarkTheme}>
            <StatusBar style="light" backgroundColor={COLORS.appbg} />
            <Tab.Navigator
              screenOptions={({ route }) => ({
                headerShown: false,
                tabBarStyle: styles.tabBar,
                tabBarActiveTintColor: COLORS.accent,
                tabBarInactiveTintColor: COLORS.textmuted,
                tabBarLabelStyle: styles.tabLabel,
                tabBarIcon: ({ focused }) => (
                  <TabIcon name={route.name} focused={focused} />
                ),
              })}
            >
              <Tab.Screen name="Radar" component={RadarScreen} />
              <Tab.Screen name="Map" component={MapScreen} />
              <Tab.Screen name="Threats" component={ThreatListScreen} />
              <Tab.Screen name="Spectrum" component={SpectrumScreen} />
              <Tab.Screen name="Signal" component={SignalScreen} />
            </Tab.Navigator>
          </NavigationContainer>
        </TelemetryProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: COLORS.panelbg,
    borderTopColor: COLORS.panelborder,
    borderTopWidth: 1,
    height: 60,
    paddingBottom: 6,
    paddingTop: 4,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
