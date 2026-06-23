import React, {useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {BackButton} from '../../components/BackButton';
import {useApp} from '../../context/AppContext';
import {changePassword, updateAccount} from '../../api/jiboApi';
import {Palette, radius} from '../../theme';
import {useTheme, useThemedStyles} from '../../ThemeContext';

export function ScreenSettings() {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  const {account, serverUrl, onSignOut} = useApp();
  const [firstName, setFirstName] = useState(account.firstName);
  const [lastName, setLastName] = useState(account.lastName);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [changingPw, setChangingPw] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ok: boolean; text: string} | null>(null);

  const handleSaveProfile = async () => {
    if (!firstName.trim()) {
      setSaveMsg('First name is required.');
      return;
    }
    setSaving(true);
    setSaveMsg(null);
    try {
      await updateAccount(serverUrl, account.id, firstName.trim(), lastName.trim());
      setSaveMsg('Profile saved.');
    } catch (e) {
      setSaveMsg(e instanceof Error ? e.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPw || !newPw) {
      setPwMsg({ok: false, text: 'All password fields are required.'});
      return;
    }
    if (newPw !== confirmPw) {
      setPwMsg({ok: false, text: 'New passwords do not match.'});
      return;
    }
    if (newPw.length < 8) {
      setPwMsg({ok: false, text: 'New password must be at least 8 characters.'});
      return;
    }
    setChangingPw(true);
    setPwMsg(null);
    try {
      await changePassword(serverUrl, account.id, currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setPwMsg({ok: true, text: 'Password changed successfully.'});
    } catch (e) {
      setPwMsg({ok: false, text: e instanceof Error ? e.message : 'Could not change password.'});
    } finally {
      setChangingPw(false);
    }
  };

  const confirmSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Sign Out', style: 'destructive', onPress: onSignOut},
      ],
    );
  };

  const initial =
    ((account.firstName[0] ?? '') + (account.lastName[0] ?? '')).toUpperCase() || '?';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <BackButton />
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Account card */}
        <View style={styles.avatarCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <Text style={styles.avatarName}>
            {account.firstName} {account.lastName}
          </Text>
          <Text style={styles.avatarEmail}>{account.email}</Text>
        </View>

        {/* Profile */}
        <Section label="Profile">
          <View style={styles.inputRow}>
            <Field label="First Name" value={firstName} onChangeText={setFirstName} autoCapitalize="words" />
            <Field label="Last Name" value={lastName} onChangeText={setLastName} autoCapitalize="words" />
          </View>

          {saveMsg && (
            <View style={[
              styles.msg,
              saveMsg === 'Profile saved.' ? styles.msgOk : styles.msgErr,
            ]}>
              <Text style={styles.msgText}>{saveMsg}</Text>
            </View>
          )}

          <Pressable
            onPress={handleSaveProfile}
            disabled={saving}
            style={[styles.btn, saving && styles.btnDisabled]}>
            {saving
              ? <ActivityIndicator color={colors.ink} size="small" />
              : <Text style={styles.btnText}>Save Profile</Text>}
          </Pressable>
        </Section>

        {/* Change password */}
        <Section label="Change Password">
          <Field label="Current Password" value={currentPw} onChangeText={setCurrentPw} secureTextEntry />
          <Field label="New Password" value={newPw} onChangeText={setNewPw} secureTextEntry />
          <Field label="Confirm New Password" value={confirmPw} onChangeText={setConfirmPw} secureTextEntry />

          {pwMsg && (
            <View style={[styles.msg, pwMsg.ok ? styles.msgOk : styles.msgErr]}>
              <Text style={styles.msgText}>{pwMsg.text}</Text>
            </View>
          )}

          <Pressable
            onPress={handleChangePassword}
            disabled={changingPw}
            style={[styles.btn, styles.btnSecondary, changingPw && styles.btnDisabled]}>
            {changingPw
              ? <ActivityIndicator color={colors.jiboCyanDeep} size="small" />
              : <Text style={[styles.btnText, styles.btnSecondaryText]}>Change Password</Text>}
          </Pressable>
        </Section>

        {/* Sign out */}
        <Section label="">
          <Pressable onPress={confirmSignOut} style={styles.signOutBtn}>
            <Text style={styles.signOutText}>Sign Out</Text>
          </Pressable>
        </Section>

        <Text style={styles.footer}>OpenJibo</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── sub-components ─────────────────────────────────────────────────────────────

function Section({label, children}: {label: string; children: React.ReactNode}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.section}>
      {label ? <Text style={styles.sectionLabel}>{label}</Text> : null}
      <View style={styles.sectionCard}>{children}</View>
    </View>
  );
}

function Field({
  label,
  value,
  onChangeText,
  secureTextEntry,
  autoCapitalize,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'words';
}) {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize ?? 'none'}
        autoCorrect={false}
        placeholderTextColor={colors.ink4}
      />
    </View>
  );
}

// ── styles ─────────────────────────────────────────────────────────────────────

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
  content: {paddingBottom: 48},

  avatarCard: {
    alignItems: 'center',
    paddingVertical: 28,
    backgroundColor: colors.surface,
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: 24,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.jiboCyan,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: {fontSize: 28, fontWeight: '800', color: colors.ink},
  avatarName: {fontSize: 18, fontWeight: '700', color: colors.ink, marginBottom: 4},
  avatarEmail: {fontSize: 13, color: colors.ink4},

  section: {paddingHorizontal: 20, marginBottom: 24},
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.ink3,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    overflow: 'hidden',
    shadowColor: colors.ink,
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    padding: 16,
    gap: 12,
  },

  inputRow: {flexDirection: 'row', gap: 12},
  fieldWrap: {flex: 1},
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.ink3,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.bg,
    borderColor: colors.line,
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.ink,
  },

  msg: {borderRadius: 8, padding: 10},
  msgOk: {backgroundColor: colors.successWash},
  msgErr: {backgroundColor: colors.dangerWash},
  msgText: {fontSize: 13, color: colors.ink},

  btn: {
    backgroundColor: colors.jiboCyan,
    borderRadius: radius.btn,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.jiboCyan,
  },
  btnDisabled: {opacity: 0.5},
  btnText: {fontWeight: '700', fontSize: 15, color: colors.ink},
  btnSecondaryText: {color: colors.jiboCyanDeep},

  signOutBtn: {
    borderRadius: radius.btn,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.danger,
  },
  signOutText: {color: colors.danger, fontWeight: '700', fontSize: 15},

  footer: {
    textAlign: 'center',
    fontSize: 11,
    color: colors.ink4,
    paddingBottom: 16,
    marginTop: 8,
  },
});
