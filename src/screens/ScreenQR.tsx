import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import {activateKeepAwake, deactivateKeepAwake} from 'expo-keep-awake';
import {StatusBar} from 'expo-status-bar';
import * as Brightness from 'expo-brightness';
import {ChevronLeft, ChevronRight} from 'lucide-react-native';

import {Header} from '../components/Header';
import {PrimaryButton} from '../components/PrimaryButton';
import {Palette, radius} from '../theme';
import {useTheme, useThemedStyles} from '../ThemeContext';

interface ScreenQRProps {
  onBack: () => void;
  onNext: () => void;
  wifiQrCodes: string[];
  ssid: string;
  serverUrl: string;
}

export function ScreenQR({
  onBack,
  onNext,
  wifiQrCodes,
  ssid,
  serverUrl,
}: ScreenQRProps) {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  const {width} = useWindowDimensions();
  const pulse = useRef(new Animated.Value(0.5)).current;
  const [qrIndex, setQrIndex] = useState(0);

  useEffect(() => {
    setQrIndex(0);
  }, [wifiQrCodes]);

  useEffect(() => {
    let originalBrightness = 0.5;
    try { activateKeepAwake(); } catch {}
    Brightness.getBrightnessAsync()
      .then(b => { originalBrightness = b; return Brightness.setBrightnessAsync(1.0); })
      .catch(() => {});

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {toValue: 1.0, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true}),
        Animated.timing(pulse, {toValue: 0.5, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true}),
      ]),
    );
    loop.start();
    return () => {
      try { deactivateKeepAwake(); } catch {}
      Brightness.setBrightnessAsync(originalBrightness).catch(() => {});
      loop.stop();
    };
  }, [pulse]);

  // ── derived state ──────────────────────────────────────────────────────────

  const totalCodes = wifiQrCodes.length;
  const currentQr = wifiQrCodes[qrIndex] ?? '';
  const onLastCode = qrIndex >= totalCodes - 1;
  const qrSize = Math.min(Math.max(width - 52, 280), 460);

  // ── navigation ─────────────────────────────────────────────────────────────

  function handlePrimary() {
    if (!onLastCode) {
      setQrIndex(i => i + 1);
    } else {
      onNext();
    }
  }

  function primaryLabel(): string {
    return onLastCode ? 'Done' : 'Next code';
  }

  // ── render ─────────────────────────────────────────────────────────────────

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <Header onBack={onBack} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>
          {totalCodes > 1 ? `Code ${qrIndex + 1} of ${totalCodes}` : 'Setup code'}
        </Text>
        <Text style={styles.title}>Show Jibo{'\n'}this code.</Text>
        <Text style={styles.body}>
          {totalCodes > 1
            ? `Hold each code in front of Jibo's camera one by one.`
            : `Hold the code flat in front of Jibo's camera so he can connect and finish setup.`}
        </Text>

        <View style={styles.card}>
          <View style={styles.qrWrap}>
            <Animated.View
              style={[
                styles.qrFrame,
                {height: qrSize + 30, opacity: pulse, width: qrSize + 30},
              ]}>
              <CornerBrackets color={colors.white} />
            </Animated.View>
            <View style={styles.qrContainer}>
              <QRCode
                backgroundColor={colors.white}
                color={colors.black}
                ecl="M"
                size={qrSize}
                value={currentQr || 'placeholder'}
              />
            </View>
          </View>

          {totalCodes > 1 && (
            <View style={styles.pagerRow}>
              <Pressable
                disabled={qrIndex === 0}
                onPress={() => setQrIndex(i => Math.max(0, i - 1))}
                style={[styles.pagerBtn, qrIndex === 0 && styles.pagerBtnDisabled]}>
                <ChevronLeft
                  color={qrIndex === 0 ? colors.ink4 : colors.white}
                  size={16}
                  strokeWidth={2.6}
                />
                <Text style={[styles.pagerBtnText, qrIndex === 0 && styles.pagerBtnTextDisabled]}>Prev</Text>
              </Pressable>
              <Text style={styles.pagerLabel}>Code {qrIndex + 1} of {totalCodes}</Text>
              <Pressable
                disabled={qrIndex >= totalCodes - 1}
                onPress={() => setQrIndex(i => Math.min(totalCodes - 1, i + 1))}
                style={[styles.pagerBtn, qrIndex >= totalCodes - 1 && styles.pagerBtnDisabled]}>
                <Text style={[styles.pagerBtnText, qrIndex >= totalCodes - 1 && styles.pagerBtnTextDisabled]}>Next</Text>
                <ChevronRight
                  color={qrIndex >= totalCodes - 1 ? colors.ink4 : colors.white}
                  size={16}
                  strokeWidth={2.6}
                />
              </Pressable>
            </View>
          )}

          <View style={styles.infoRow}>
            <View style={styles.infoBlock}>
              <Text style={styles.infoLabel}>Network</Text>
              <Text style={styles.infoValue} numberOfLines={1}>{ssid || '—'}</Text>
            </View>
            <View style={styles.infoBlock}>
              <Text style={styles.infoLabel}>Server</Text>
              <Text style={styles.infoValue} numberOfLines={1}>{serverUrl || 'fallback token'}</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton onPress={handlePrimary}>{primaryLabel()}</PrimaryButton>
      </View>
    </View>
  );
}

function CornerBrackets({color}: {color: string}) {
  const styles = useThemedStyles(makeStyles);
  const corners = [
    {key: 'tl', style: styles.cornerTopLeft, hStyle: styles.cornerHTop, vStyle: styles.cornerVLeft},
    {key: 'tr', style: styles.cornerTopRight, hStyle: styles.cornerHTop, vStyle: styles.cornerVRight},
    {key: 'bl', style: styles.cornerBottomLeft, hStyle: styles.cornerHBottom, vStyle: styles.cornerVLeft},
    {key: 'br', style: styles.cornerBottomRight, hStyle: styles.cornerHBottom, vStyle: styles.cornerVRight},
  ] as const;

  return (
    <>
      {corners.map(c => (
        <View key={c.key} style={[styles.corner, c.style]}>
          <View style={[styles.cornerBar, styles.cornerHorizontal, c.hStyle, {backgroundColor: color}]} />
          <View style={[styles.cornerBar, styles.cornerVertical, c.vStyle, {backgroundColor: color}]} />
        </View>
      ))}
    </>
  );
}

// ── styles ────────────────────────────────────────────────────────────────────

const makeStyles = (colors: Palette) => StyleSheet.create({
  screen: {backgroundColor: colors.black, flex: 1},
  content: {paddingBottom: 18, paddingHorizontal: 14, paddingTop: 18},
  eyebrow: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.white,
    fontSize: 34,
    fontWeight: '800',
    lineHeight: 40,
  },
  body: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
  },

  card: {
    backgroundColor: colors.black,
    borderRadius: radius.card,
    marginTop: 18,
    padding: 12,
    shadowColor: colors.ink,
  },
  qrWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    position: 'relative',
  },
  qrFrame: {
    justifyContent: 'center',
    position: 'absolute',
  },
  qrContainer: {backgroundColor: colors.white, borderRadius: 8, overflow: 'hidden', padding: 8},

  corner: {height: 28, position: 'absolute', width: 28, zIndex: 1},
  cornerTopLeft: {left: -6, top: -6},
  cornerTopRight: {right: -6, top: -6},
  cornerBottomLeft: {bottom: -6, left: -6},
  cornerBottomRight: {bottom: -6, right: -6},
  cornerBar: {borderRadius: 99, position: 'absolute'},
  cornerHorizontal: {height: 4, width: 28},
  cornerVertical: {height: 28, width: 4},
  cornerHTop: {top: 0},
  cornerHBottom: {bottom: 0},
  cornerVLeft: {left: 0},
  cornerVRight: {right: 0},

  pagerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  pagerBtn: {alignItems: 'center', flexDirection: 'row', gap: 3, paddingHorizontal: 12, paddingVertical: 8},
  pagerBtnDisabled: {opacity: 0.35},
  pagerBtnText: {color: colors.white, fontSize: 14, fontWeight: '700'},
  pagerBtnTextDisabled: {color: colors.ink4},
  pagerLabel: {color: colors.white, fontSize: 13, fontWeight: '700'},

  infoRow: {
    borderTopColor: 'rgba(255,255,255,0.16)',
    borderTopWidth: 1,
    gap: 12,
    marginTop: 14,
    paddingTop: 14,
  },
  infoBlock: {alignItems: 'center'},
  infoLabel: {
    color: 'rgba(255,255,255,0.58)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  infoValue: {color: colors.white, fontSize: 14, fontWeight: '700', marginTop: 2},

  footer: {padding: 22, paddingBottom: 32},
});
