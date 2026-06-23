import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing, Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {Bot, Link, RefreshCw, Wifi, Check} from 'lucide-react-native';
import {Header} from '../components/Header';
import {PrimaryButton} from '../components/PrimaryButton';
import {Palette} from '../theme';
import {useTheme, useThemedStyles} from '../ThemeContext';
import {getOobeStatus} from '../api/jiboApi';

const imgJibo = require('../assets/media/jibo_all_set_up.png');

interface ScreenSetupProps {
  onOpenApp: () => void;
  ssid: string;
  serverUrl?: string;
  oobeToken?: string;
}

type StepIconName = 'wifi' | 'link' | 'restart' | 'bot';
type Step = {icon: StepIconName; label: string; sub?: string; spinning?: true};

const STEPS: Step[] = [
  {icon: 'wifi', label: 'WiFi codes scanned'},
  {icon: 'link', label: 'Account linked to server'},
  {icon: 'restart', label: 'Jibo is restarting', sub: 'This happens 2-3 times. It is normal.', spinning: true},
  {icon: 'bot', label: 'Jibo will appear in your Loop'},
];

type SetupPhase = 'linking_account' | 'rebooting' | 'completed';

export function ScreenSetup({onOpenApp, ssid, serverUrl, oobeToken}: ScreenSetupProps) {
  const styles = useThemedStyles(makeStyles);
  const halo = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;

  const [phase, setPhase] = useState<SetupPhase>(
    oobeToken && serverUrl ? 'linking_account' : 'completed'
  );

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(halo, {toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true}),
        Animated.timing(halo, {toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true}),
      ]),
    ).start();

    Animated.loop(
      Animated.timing(spin, {toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: true}),
    ).start();
  }, [halo, spin]);

  // Polling OOBE Status
  useEffect(() => {
    if (phase !== 'linking_account' || !serverUrl || !oobeToken) return;

    let active = true;
    const interval = setInterval(() => {
      getOobeStatus(serverUrl, oobeToken)
        .then(complete => {
          if (complete && active) {
            setPhase('rebooting');
            clearInterval(interval);
          }
        })
        .catch(err => {
          console.warn('OOBE status polling error:', err);
        });
    }, 3000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [phase, serverUrl, oobeToken]);

  // Reboot simulation
  useEffect(() => {
    if (phase === 'rebooting') {
      const timeout = setTimeout(() => {
        setPhase('completed');
      }, 8000);
      return () => clearTimeout(timeout);
    }
  }, [phase]);

  const haloScale = halo.interpolate({inputRange: [0, 1], outputRange: [0.94, 1.06]});
  const haloOpacity = halo.interpolate({inputRange: [0, 1], outputRange: [0.35, 0.75]});
  const spinDeg = spin.interpolate({inputRange: [0, 1], outputRange: ['0deg', '360deg']});

  const getStepState = (idx: number): 'completed' | 'active' | 'pending' => {
    const phaseIndex = phase === 'linking_account' ? 1 : phase === 'rebooting' ? 2 : 3;
    if (idx < phaseIndex) return 'completed';
    if (idx === phaseIndex) return 'active';
    return 'pending';
  };

  return (
    <View style={styles.screen}>
      <Header />

      <View style={styles.heroArea}>
        <Animated.View style={[styles.halo, {transform: [{scale: haloScale}], opacity: haloOpacity}]} />
        <Image source={imgJibo} style={styles.hero} resizeMode="contain" />
      </View>

      <View style={styles.titleBlock}>
        <Text style={styles.eyebrow}>
          {phase === 'completed' ? 'Setup complete' : 'Setting up Jibo'}
        </Text>
        <Text style={styles.title}>
          {phase === 'completed' ? 'Jibo is\nwaking up.' : 'Linking to\nyour Jibo...'}
        </Text>
        <Text style={styles.sub}>
          {ssid ? `Joined ${ssid}. ` : ''}
          Give him a few minutes — he'll restart 2–3 times before he's ready.
        </Text>
      </View>

      <View style={styles.timeline}>
        {STEPS.map((s, i) => (
          <TimelineRow
            key={i}
            step={s}
            isLast={i === STEPS.length - 1}
            spinDeg={spinDeg}
            state={getStepState(i)}
          />
        ))}
      </View>

      <View style={styles.footer}>
        <PrimaryButton onPress={onOpenApp} disabled={phase !== 'completed'}>
          {phase === 'completed' ? 'Open Jibo' : 'Waiting for Jibo...'}
        </PrimaryButton>
        {phase !== 'completed' && (
          <Pressable onPress={onOpenApp} style={styles.skipButton}>
            <Text style={styles.skipText}>Skip Setup</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function TimelineRow({
  step,
  isLast,
  spinDeg,
  state,
}: {
  step: Step;
  isLast: boolean;
  spinDeg: Animated.AnimatedInterpolation<string>;
  state: 'completed' | 'active' | 'pending';
}) {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  const isSpinning = state === 'active' && step.spinning;
  return (
    <View style={styles.timelineRow}>
      <View style={styles.timelineLeft}>
        {isSpinning ? (
          <Animated.View style={[styles.timelineIconWrap, {transform: [{rotate: spinDeg}]}]}>
            <TimelineIcon icon={step.icon} state={state} />
          </Animated.View>
        ) : (
          <View style={styles.timelineIconWrap}>
            <TimelineIcon icon={step.icon} state={state} />
          </View>
        )}
        {!isLast && (
          <View
            style={[
              styles.timelineConnector,
              state === 'completed' && {backgroundColor: colors.jiboCyanDeep},
            ]}
          />
        )}
      </View>
      <View style={styles.timelineContent}>
        <Text
          style={[
            styles.timelineLabel,
            state === 'active' && styles.timelineLabelActive,
            state === 'pending' && styles.timelineLabelPending,
          ]}
        >
          {step.label}
        </Text>
        {step.sub && <Text style={styles.timelineSub}>{step.sub}</Text>}
      </View>
    </View>
  );
}

function TimelineIcon({icon, state}: {icon: StepIconName; state: 'completed' | 'active' | 'pending'}) {
  const {colors} = useTheme();
  if (state === 'completed') {
    return <Check color={colors.jiboCyanDeep} size={20} strokeWidth={3.2} />;
  }
  const color = state === 'active' ? colors.jiboCyanDeep : colors.ink4;
  const props = {color, size: 20, strokeWidth: 2.2};
  if (icon === 'wifi') return <Wifi {...props} />;
  if (icon === 'link') return <Link {...props} />;
  if (icon === 'restart') return <RefreshCw {...props} />;
  return <Bot {...props} />;
}

const makeStyles = (colors: Palette) => StyleSheet.create({
  screen: {backgroundColor: colors.bg, flex: 1},

  heroArea: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    height: 160,
  },
  halo: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 999,
    backgroundColor: colors.jiboCyanSoft,
  },
  hero: {width: 150, height: 150},

  titleBlock: {
    paddingHorizontal: 24,
    marginTop: 4,
    marginBottom: 16,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.jiboCyanDeep,
    marginBottom: 4,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.ink,
    lineHeight: 36,
    marginBottom: 8,
  },
  sub: {
    fontSize: 14,
    color: colors.ink3,
    lineHeight: 20,
  },

  timeline: {
    flex: 1,
    paddingHorizontal: 24,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 14,
    minHeight: 48,
  },
  timelineLeft: {
    alignItems: 'center',
    width: 28,
  },
  timelineIconWrap: {
    alignItems: 'center',
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  timelineConnector: {
    flex: 1,
    width: 2,
    backgroundColor: colors.line,
    marginVertical: 2,
    borderRadius: 1,
  },
  timelineContent: {
    flex: 1,
    paddingTop: 2,
    paddingBottom: 12,
  },
  timelineLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
  },
  timelineLabelActive: {
    color: colors.jiboCyanDeep,
  },
  timelineLabelPending: {
    color: colors.ink3,
  },
  timelineSub: {
    fontSize: 12,
    color: colors.ink4,
    marginTop: 2,
    lineHeight: 16,
  },

  footer: {
    gap: 8,
    padding: 22,
    paddingBottom: 32,
  },
  skipButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginTop: 8,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink4,
    textDecorationLine: 'underline',
  },
});
