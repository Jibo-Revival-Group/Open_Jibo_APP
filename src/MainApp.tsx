import React from 'react';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  Theme,
} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {AccountInfo} from './api/jiboApi';
import {AppContext} from './context/AppContext';
import {useTheme} from './ThemeContext';
import {ScreenHome} from './screens/main/ScreenHome';
import {ScreenLoop} from './screens/main/ScreenLoop';
import {ScreenMedia} from './screens/main/ScreenMedia';
import {ScreenMessages} from './screens/main/ScreenMessages';
import {ScreenSettings} from './screens/main/ScreenSettings';

export type MainStackParamList = {
  Home: undefined;
  Loop: {loopId?: string} | undefined;
  Photos: undefined;
  Jot: undefined;
  Settings: undefined;
};

const Stack = createNativeStackNavigator<MainStackParamList>();

type Props = {
  account: AccountInfo;
  serverUrl: string;
  onSignOut: () => void;
  onAddJibo: () => void;
};

export function MainApp({account, serverUrl, onSignOut, onAddJibo}: Props) {
  const {colors, scheme} = useTheme();
  const navTheme: Theme = {
    ...(scheme === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(scheme === 'dark' ? DarkTheme : DefaultTheme).colors,
      background: colors.bg,
      card: colors.surface,
      text: colors.ink,
      border: colors.line,
      primary: colors.jiboCyanDeep,
    },
  };
  return (
    <AppContext.Provider value={{account, serverUrl, onSignOut, onAddJibo}}>
      <SafeAreaProvider>
        <NavigationContainer theme={navTheme}>
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              animation: 'slide_from_right',
            }}>
            <Stack.Screen name="Home" component={ScreenHome} />
            <Stack.Screen name="Loop" component={ScreenLoop} />
            <Stack.Screen name="Photos" component={ScreenMedia} />
            <Stack.Screen name="Jot" component={ScreenMessages} />
            <Stack.Screen name="Settings" component={ScreenSettings} />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </AppContext.Provider>
  );
}
