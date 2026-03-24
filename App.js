import React from 'react';
import { StyleSheet, Text, View, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import 'react-native-gesture-handler';

// Navigation
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Auth & Context
import { ClerkProvider, SignedIn, SignedOut } from '@clerk/clerk-expo';
import { EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY } from "@env";
import { TransactionsProvider } from './context/TransactionsContext';

// Icons
import { Ionicons } from '@expo/vector-icons';

// Screens
import HomeScreen from './screens/HomeScreen';
import TradingScreen from './screens/TradingScreen';
import TransactionHistoryScreen from './screens/TransactionHistoryScreen';
import DetailScreen from './screens/DetailScreen';
import GeminiChatBotScreen from './screens/GeminiChatBotScreen';
import AccountScreen from './screens/AccountScreen';
import SignInScreen from './screens/SignInScreen';
import SignUpScreen from './screens/SignUpScreen';

// Theme - Strictly using your T tokens
import { T } from './theme';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// ─────────────────────────────────────────────────────────────────
// UI COMPONENTS - MONOCHROME GLASS
// ─────────────────────────────────────────────────────────────────

function TabIcon({ name, focused, color, label }) {
  return (
    <View style={tabStyles.iconContainer}>
      <Ionicons name={name} size={22} color={color} />
      {/* Added numberOfLines and adjusted styles below */}
      <Text
        numberOfLines={1}
        style={[tabStyles.tabLabel, { color }]}
      >
        {label}
      </Text>
      {focused && <View style={[tabStyles.activeDot, { backgroundColor: T.white }]} />}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────
// NAVIGATORS
// ─────────────────────────────────────────────────────────────────

function HomeNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: T.bg }
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Details" component={DetailScreen} />
      <Stack.Screen name="Trading" component={TradingScreen} />
      {/* Keeping TransactionHistory in stack as well for drill-down access */}
      <Stack.Screen name="TransactionHistory" component={TransactionHistoryScreen} />
    </Stack.Navigator>
  );
}

function AppTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarShowLabel: false,
        tabBarStyle: tabStyles.tabBar,
        tabBarActiveTintColor: T.white,        // White active state
        tabBarInactiveTintColor: T.white30,    // Muted inactive state
      }}
    >
      <Tab.Screen
        name="Markets"
        component={HomeNavigator}
        options={{
          tabBarIcon: ({ focused, color }) => (
            <TabIcon name={focused ? 'stats-chart' : 'stats-chart-outline'} focused={focused} color={color} label="Markets" />
          ),
        }}
      />
      <Tab.Screen
        name="History"
        component={TransactionHistoryScreen}
        options={{
          tabBarIcon: ({ focused, color }) => (
            <TabIcon name={focused ? 'receipt' : 'receipt-outline'} focused={focused} color={color} label="History" />
          ),
        }}
      />
      <Tab.Screen
        name="ChatBot"
        component={GeminiChatBotScreen}
        options={{
          tabBarIcon: ({ focused, color }) => (
            <TabIcon name={focused ? 'chatbubble-ellipses' : 'chatbubble-ellipses-outline'} focused={focused} color={color} label="AI Hub" />
          ),
        }}
      />
      <Tab.Screen
        name="Account"
        component={AccountScreen}
        options={{
          tabBarIcon: ({ focused, color }) => (
            <TabIcon name={focused ? 'person' : 'person-outline'} focused={focused} color={color} label="Account" />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

// ─────────────────────────────────────────────────────────────────
// ROOT COMPONENT
// ─────────────────────────────────────────────────────────────────

export default function App() {
  return (
    <ClerkProvider publishableKey={EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY}>
      <TransactionsProvider>
        <SafeAreaProvider>
          <NavigationContainer>
            <StatusBar style="light" />

            <SignedIn>
              <AppTabs />
            </SignedIn>

            <SignedOut>
              <Stack.Navigator screenOptions={{ headerShown: false, cardStyle: { backgroundColor: T.bg } }}>
                <Stack.Screen name="SignIn" component={SignInScreen} />
                <Stack.Screen name="SignUp" component={SignUpScreen} />
              </Stack.Navigator>
            </SignedOut>

          </NavigationContainer>
        </SafeAreaProvider>
      </TransactionsProvider>
    </ClerkProvider>
  );
}

// ─────────────────────────────────────────────────────────────────
// STYLES - OBSIDIAN THEME
// ─────────────────────────────────────────────────────────────────

const tabStyles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 32 : 24,
    left: 12,  // Reduced from 16 to give more horizontal room
    right: 12, // Reduced from 16
    height: 72,
    backgroundColor: 'rgba(10, 10, 10, 0.98)',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: T.border,
    elevation: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    flexDirection: 'row',
    paddingHorizontal: 8, // Adds room inside the bar
    marginHorizontal:20
  },
  iconContainer: {
    top:15,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    height: '100%',
    minWidth: 60, // Ensures a minimum clickable/viewable area
  },
  tabLabel: {
    fontSize: 10,        // Slightly smaller for better fit
    fontWeight: '700',
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.2,  // Reduced letter spacing to prevent wrapping
    width: '100%',       // Allow text to take full container width
    textAlign: 'center',
  },
  activeDot: {
    position: 'absolute',
    bottom: 8,
    width: 3,
    height: 3,
    borderRadius: 1.5,
    shadowColor: '#FFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 6,
  },
});