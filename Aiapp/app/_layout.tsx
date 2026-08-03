import 'react-native-gesture-handler';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Drawer } from 'expo-router/drawer';
import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import HistoryChatsDrawer from '../src/HistoryChatsDrawer';
import { ChatProvider } from '../src/state/ChatProvider';
import React, { useState, useEffect } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import AnimatedSplashScreen from '../src/components/AnimatedSplashScreen';

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

const appTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#1D1D1D',
    background: '#F5F5F5',
    card: '#FFFFFF',
  },
};

export default function RootLayout() {
  const [isSplashFinished, setIsSplashFinished] = useState(false);
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    // Hide the native splash screen once our animated one is mounted
    setAppReady(true);
    SplashScreen.hideAsync();
  }, []);

  if (!appReady) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {!isSplashFinished && (
        <AnimatedSplashScreen onFinish={() => setIsSplashFinished(true)} />
      )}
      <ThemeProvider value={appTheme}>
        <ChatProvider>
          <Drawer
            drawerContent={(props) => <HistoryChatsDrawer {...props} />}
            screenOptions={{
              headerShown: false,
              overlayColor: 'rgba(0,0,0,0.15)',
              drawerStyle: {
                backgroundColor: '#F5F5F5',
                width: 298,
                borderRightWidth: 1,
                borderRightColor: '#E8E8E8',
              },
            }}
          >
            <Drawer.Screen name="index" options={{ drawerLabel: 'NEXA AI' }} />
            <Drawer.Screen name="chat/[id]" options={{ drawerItemStyle: { display: 'none' } }} />
          </Drawer>
        </ChatProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
