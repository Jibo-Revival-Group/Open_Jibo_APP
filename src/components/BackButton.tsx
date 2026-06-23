import React from 'react';
import {Pressable, StyleSheet} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {ChevronLeft} from 'lucide-react-native';
import {colors} from '../theme';

export function BackButton() {
  const navigation = useNavigation();
  return (
    <Pressable
      accessibilityLabel="Back"
      accessibilityRole="button"
      onPress={() => navigation.goBack()}
      hitSlop={8}
      style={styles.btn}>
      <ChevronLeft color={colors.ink2} size={24} strokeWidth={2.4} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
