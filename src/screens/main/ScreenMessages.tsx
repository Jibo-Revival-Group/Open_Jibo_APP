import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {MessageSquareText} from 'lucide-react-native';
import {BackButton} from '../../components/BackButton';
import {Palette} from '../../theme';
import {useTheme, useThemedStyles} from '../../ThemeContext';

export function ScreenMessages() {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <BackButton />
        <Text style={styles.headerTitle}>Jot</Text>
      </View>
      <View style={styles.center}>
        <View style={styles.iconWrap}>
          <MessageSquareText color={colors.jiboCyanDeep} size={44} strokeWidth={1.9} />
        </View>
        <Text style={styles.title}>Jot Messages</Text>
        <Text style={styles.body}>
          Leave voice or text notes for Jibo to deliver to your family.{'\n\n'}
          This feature is coming soon.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Palette) => StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.bg},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
    backgroundColor: colors.surface,
  },
  headerTitle: {fontSize: 20, fontWeight: '700', color: colors.ink},
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  iconWrap: {
    alignItems: 'center',
    backgroundColor: colors.jiboCyanWash,
    borderRadius: 999,
    height: 72,
    justifyContent: 'center',
    marginBottom: 16,
    width: 72,
  },
  title: {fontSize: 20, fontWeight: '700', color: colors.ink, marginBottom: 8},
  body: {color: colors.ink3, fontSize: 14, textAlign: 'center', lineHeight: 20},
});
