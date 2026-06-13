import React from 'react';
import {Platform, StyleSheet} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {Bot, Camera, MessageSquareText, Settings, UsersRound} from 'lucide-react-native';
import {AccountInfo} from './api/jiboApi';
import {AppContext} from './context/AppContext';
import {ScreenLoop} from './screens/main/ScreenLoop';
import {ScreenMedia} from './screens/main/ScreenMedia';
import {ScreenMessages} from './screens/main/ScreenMessages';
import {ScreenSettings} from './screens/main/ScreenSettings';
import {colors} from './theme';

const Tab = createBottomTabNavigator();

type Props = {
  account: AccountInfo;
  serverUrl: string;
  onSignOut: () => void;
  onAddJibo: () => void;
};

export function MainApp({account, serverUrl, onSignOut, onAddJibo}: Props) {
  return (
    <AppContext.Provider value={{account, serverUrl, onSignOut, onAddJibo}}>
      <SafeAreaProvider>
        <NavigationContainer>
          <Tab.Navigator
            screenOptions={({route}) => ({
              headerShown: false,
              tabBarActiveTintColor: colors.jiboCyanDeep,
              tabBarInactiveTintColor: colors.ink4,
              tabBarStyle: styles.tabBar,
              tabBarLabelStyle: styles.tabLabel,
              tabBarIcon: ({focused, color, size}) =>
                tabIcon(route.name, focused, color, size),
            })}>
            <Tab.Screen name="Loop" component={ScreenLoop} />
            <Tab.Screen name="Photos" component={ScreenMedia} />
            <Tab.Screen name="Jot" component={ScreenMessages} />
            <Tab.Screen name="Settings" component={ScreenSettings} />
          </Tab.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </AppContext.Provider>
  );
}

function tabIcon(name: string, focused: boolean, color: string, size: number) {
  const strokeWidth = focused ? 2.6 : 2.1;
  if (name === 'Loop') return <UsersRound color={color} size={size} strokeWidth={strokeWidth} />;
  if (name === 'Photos') return <Camera color={color} size={size} strokeWidth={strokeWidth} />;
  if (name === 'Jot') return <MessageSquareText color={color} size={size} strokeWidth={strokeWidth} />;
  if (name === 'Settings') return <Settings color={color} size={size} strokeWidth={strokeWidth} />;
  return <Bot color={color} size={size} strokeWidth={strokeWidth} />;
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingBottom: Platform.OS === 'ios' ? 0 : 6,
    height: Platform.OS === 'ios' ? 84 : 64,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: Platform.OS === 'ios' ? 0 : 4,
  },
});
