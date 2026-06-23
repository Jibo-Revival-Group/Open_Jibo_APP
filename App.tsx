import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {StatusBar} from 'expo-status-bar';

import {SlideContainer} from './src/components/SlideContainer';
import {ScreenWelcome} from './src/screens/ScreenWelcome';
import {ScreenAuth} from './src/screens/ScreenAuth';
import {ScreenTip, TipData} from './src/screens/ScreenTip';
import {ScreenWifi} from './src/screens/ScreenWifi';
import {ScreenQR} from './src/screens/ScreenQR';
import {ScreenSetup} from './src/screens/ScreenSetup';
import {MainApp} from './src/MainApp';
import {STATIC_ACCESS_TOKEN, createJiboWifiQrCodes} from './src/wifiQr';
import {AccountInfo, prepareRobot} from './src/api/jiboApi';
import {saveSession, loadSession, clearSession} from './src/storage/session';
import {Palette} from './src/theme';
import {ThemeProvider, useTheme, useThemedStyles} from './src/ThemeContext';
import {HeroKind} from './src/components/HeroCard';
import {OPENJIBO_SERVER_URL} from './src/config';

const TIPS: TipData[] = [
  {
    idx: 1,
    eyebrow: 'Power',
    title: 'Plug Jibo into a steady outlet.',
    body: "Use the included power cable and place him on a flat, dry surface.",
    image: require('./src/assets/media/img_setup_plugin.png'),
    heroKind: 'transparent' as HeroKind,
  },
  {
    idx: 2,
    eyebrow: 'Battery',
    title: 'He has a battery — but plug him in for setup.',
    body: "You can move him later, but the setup is much smoother while he's tethered to power.",
    image: require('./src/assets/media/new_tips_4_5.png'),
    heroKind: 'plain' as HeroKind,
  },
  {
    idx: 3,
    eyebrow: 'Hand-off',
    title: "Next, you'll show Jibo his setup codes.",
    body: "The codes include WiFi and account setup together. Jibo reads them from the screen.",
    image: require('./src/assets/media/new_tips_4_6.jpg'),
    heroKind: 'photoContain' as HeroKind,
  },
];

// Steps: 0=welcome, 1=auth, 2-4=tips, 5=wifi, 6=qr, 7=setup
const AUTH_STEP = 1;
const TIP_STEPS = TIPS.length;
const SETUP_START_STEP = AUTH_STEP + 1;     // 2
const WIFI_STEP = AUTH_STEP + TIP_STEPS + 1; // 5
const QR_STEP = WIFI_STEP + 1;               // 6
const MAX_STEP = QR_STEP + 1;               // 7
const TOTAL_STEPS = TIP_STEPS + 3;          // 6
const ADD_JIBO_TOTAL_STEPS = TIP_STEPS + 2; // tips + wifi + qr

export default function App() {
  return (
    <GestureHandlerRootView style={appStyles.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          <ThemedStatusBar />
          <JiboRoot />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function ThemedStatusBar() {
  const {scheme} = useTheme();
  return <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />;
}

function JiboRoot() {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [serverUrl, setServerUrl] = useState(OPENJIBO_SERVER_URL);
  const [showMainApp, setShowMainApp] = useState(false);
  const [addJiboStep, setAddJiboStep] = useState<number | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);

  useEffect(() => {
    loadSession()
      .then(session => {
        if (session) {
          const resolvedServerUrl = OPENJIBO_SERVER_URL || session.serverUrl;
          setAccount(session.account);
          setServerUrl(resolvedServerUrl);
          setShowMainApp(true);
        }
      })
      .finally(() => setSessionLoading(false));
  }, []);

  const handleSignOut = useCallback(async () => {
    await clearSession();
    setAccount(null);
    setServerUrl(OPENJIBO_SERVER_URL);
    setShowMainApp(false);
    setAddJiboStep(null);
  }, []);

  const handleAddJibo = useCallback(() => {
    setAddJiboStep(SETUP_START_STEP);
    setShowMainApp(false);
  }, []);

  const handleCancelAddJibo = useCallback(() => {
    setAddJiboStep(null);
    setShowMainApp(Boolean(account));
  }, [account]);

  const handleOpenApp = useCallback(
    async (resolvedAccount: AccountInfo, resolvedUrl: string) => {
      await saveSession(resolvedAccount, resolvedUrl);
      setAddJiboStep(null);
      setShowMainApp(true);
    },
    [],
  );

  if (sessionLoading) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={colors.jiboCyan} />
      </View>
    );
  }

  if (showMainApp && account) {
    return (
      <MainApp
        account={account}
        serverUrl={serverUrl}
        onSignOut={handleSignOut}
        onAddJibo={handleAddJibo}
      />
    );
  }

  return (
    <JiboFlow
      account={account}
      serverUrl={serverUrl}
      setAccount={setAccount}
      setServerUrl={setServerUrl}
      onOpenApp={handleOpenApp}
      onCancelAddJibo={handleCancelAddJibo}
      initialStep={addJiboStep ?? 0}
      isAddingJibo={addJiboStep !== null}
    />
  );
}

interface FlowProps {
  account: AccountInfo | null;
  serverUrl: string;
  setAccount: (a: AccountInfo) => void;
  setServerUrl: (u: string) => void;
  onOpenApp: (account: AccountInfo, serverUrl: string) => Promise<void>;
  onCancelAddJibo: () => void;
  initialStep: number;
  isAddingJibo: boolean;
}

function JiboFlow({
  account,
  serverUrl,
  setAccount,
  setServerUrl,
  onOpenApp,
  onCancelAddJibo,
  initialStep,
  isAddingJibo,
}: FlowProps) {
  const styles = useThemedStyles(makeStyles);
  const [step, setStep] = useState(initialStep);
  const [dir, setDir] = useState<1 | -1>(1);

  const [ssid, setSsid] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [useStaticIp, setUseStaticIp] = useState(false);
  const [staticIP, setStaticIP] = useState('');
  const [netmask, setNetmask] = useState('');
  const [gateway, setGateway] = useState('');
  const [dns1, setDns1] = useState('');
  const [dns2, setDns2] = useState('');

  const [oobeToken, setOobeToken] = useState<string | null>(null);
  const [fetchingToken, setFetchingToken] = useState(false);

  const wifiQrCodes = useMemo(
    () =>
      ssid.trim()
        ? createJiboWifiQrCodes(
            {
              ssid,
              password,
              staticSettings: useStaticIp ? {staticIP, netmask, gateway, dns1, dns2} : null,
            },
            oobeToken ?? undefined,
          )
        : [],
    [ssid, password, useStaticIp, staticIP, netmask, gateway, dns1, dns2, oobeToken],
  );

  const go = useCallback((delta: number) => {
    setDir(delta > 0 ? 1 : -1);
    setStep(s => Math.max(0, Math.min(MAX_STEP, s + delta)));
  }, []);

  const goBack = useCallback(() => {
    if (isAddingJibo && step <= SETUP_START_STEP) {
      onCancelAddJibo();
      return;
    }
    go(-1);
  }, [go, isAddingJibo, onCancelAddJibo, step]);

  const jumpTo = useCallback(
    (n: number) => {
      setDir(n > step ? 1 : -1);
      setStep(n);
    },
    [step],
  );

  const handleAuth = useCallback(
    async (resolvedAccount: AccountInfo, resolvedUrl: string) => {
      setAccount(resolvedAccount);
      setServerUrl(resolvedUrl);
      await onOpenApp(resolvedAccount, resolvedUrl);
    },
    [onOpenApp, setAccount, setServerUrl],
  );

  const handleWifiNext = useCallback(() => {
    const url = serverUrl.trim();
    if (!url) {
      setOobeToken(null);
      go(1);
      return;
    }
    setFetchingToken(true);
    prepareRobot(url, account?.id)
      .then(token => { setOobeToken(token); go(1); })
      .catch(() => { setOobeToken(STATIC_ACCESS_TOKEN); go(1); })
      .finally(() => setFetchingToken(false));
  }, [serverUrl, account, go]);

  const progressStep = isAddingJibo ? Math.max(1, step - AUTH_STEP) : step;
  const progressTotal = isAddingJibo ? ADD_JIBO_TOTAL_STEPS : TOTAL_STEPS;

  const renderScreen = () => {
    if (step === 0) {
      return <ScreenWelcome onNext={() => go(1)} />;
    }

    if (step === AUTH_STEP) {
      return (
          <ScreenAuth
            onBack={goBack}
            onNext={handleAuth}
            serverUrl={serverUrl}
            step={1}
            total={1}
          />
      );
    }

    if (step >= AUTH_STEP + 1 && step <= AUTH_STEP + TIP_STEPS) {
      const tip = TIPS[step - (AUTH_STEP + 1)];
      return (
        <ScreenTip
          key={`tip-${tip.idx}`}
          data={tip}
          onBack={goBack}
          onNext={() => go(1)}
          onSkip={step < AUTH_STEP + TIP_STEPS ? () => jumpTo(WIFI_STEP) : undefined}
          step={progressStep}
          total={progressTotal}
        />
      );
    }

    if (step === WIFI_STEP) {
      return (
        <ScreenWifi
          canContinue={Boolean(ssid.trim()) && !(password.length > 0 && password.length < 8)}
          dns1={dns1}
          dns2={dns2}
          gateway={gateway}
          netmask={netmask}
          nextLoading={fetchingToken}
          onBack={goBack}
          onNext={handleWifiNext}
          password={password}
          setDns1={setDns1}
          setDns2={setDns2}
          setGateway={setGateway}
          setNetmask={setNetmask}
          setPassword={setPassword}
          setShowPassword={setShowPassword}
          setSsid={setSsid}
          setStaticIP={setStaticIP}
          setUseStaticIp={setUseStaticIp}
          showPassword={showPassword}
          ssid={ssid}
          staticIP={staticIP}
          step={progressStep}
          total={progressTotal}
          useStaticIp={useStaticIp}
        />
      );
    }

    if (step === QR_STEP) {
      return (
        <ScreenQR
          onBack={goBack}
          onNext={() => go(1)}
          wifiQrCodes={wifiQrCodes}
          ssid={ssid}
          serverUrl={serverUrl}
        />
      );
    }

    return (
      <ScreenSetup
        onOpenApp={account ? () => onOpenApp(account, serverUrl) : () => go(-QR_STEP)}
        ssid={ssid}
        serverUrl={serverUrl}
        oobeToken={oobeToken ?? undefined}
      />
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, step === QR_STEP && styles.safeAreaDark]}>
      <SlideContainer dir={dir} step={step}>
        <View key={step} style={styles.step}>
          {renderScreen()}
        </View>
      </SlideContainer>
    </SafeAreaView>
  );
}

const appStyles = StyleSheet.create({
  root: {flex: 1},
});

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    splash: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg},
    safeArea: {backgroundColor: colors.bg, flex: 1},
    safeAreaDark: {backgroundColor: colors.black},
    step: {flex: 1},
  });
