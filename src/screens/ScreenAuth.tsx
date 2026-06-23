import React, {useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {Header} from '../components/Header';
import {PrimaryButton} from '../components/PrimaryButton';
import {ProgressBar} from '../components/ProgressBar';
import {Body, Eyebrow, Title} from '../components/Typography';
import {AccountInfo, createAccount, loginAccount} from '../api/jiboApi';
import {Palette, radius, spacing} from '../theme';
import {useTheme, useThemedStyles} from '../ThemeContext';

interface ScreenAuthProps {
  onBack: () => void;
  onNext: (account: AccountInfo, serverUrl: string) => void | Promise<void>;
  serverUrl: string;
  step: number;
  total: number;
}

type Mode = 'signup' | 'login';

export function ScreenAuth({onBack, onNext, serverUrl, step, total}: ScreenAuthProps) {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [mode, setMode] = useState<Mode>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const passwordMismatch =
    mode === 'signup' && confirmPassword.length > 0 && password !== confirmPassword;
  const canSubmit =
    !loading &&
    serverUrl.length > 0 &&
    email.trim().length > 0 &&
    password.length >= 8 &&
    (mode === 'login' || (!passwordMismatch && firstName.trim().length > 0));

  async function handleSubmit() {
    if (!canSubmit) return;
    setError(null);
    setLoading(true);
    try {
      const account =
        mode === 'signup'
          ? await createAccount(
              serverUrl.trim(),
              email.trim(),
              password,
              firstName.trim(),
              lastName.trim(),
            )
          : await loginAccount(serverUrl.trim(), email.trim(), password);
      await onNext(account, serverUrl.trim());
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Could not connect to server.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.kav}>
      <View style={styles.screen}>
        <Header onBack={onBack} />
        <ProgressBar step={step} total={total} />

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Eyebrow>OpenJibo Cloud</Eyebrow>
          <Title>
            {mode === 'signup'
              ? 'Create your\naccount.'
              : 'Welcome\nback.'}
          </Title>
          <Body>
            {mode === 'signup'
              ? 'Create an account on your OpenJibo server so Jibo knows who you are.'
              : 'Sign in to your OpenJibo account.'}
          </Body>

          <View style={styles.fields}>
            <View style={styles.modeTabs}>
              {(['signup', 'login'] as Mode[]).map(m => (
                <Pressable
                  key={m}
                  onPress={() => {
                    setMode(m);
                    setError(null);
                  }}
                  style={[styles.modeTab, mode === m && styles.modeTabActive]}>
                  <Text
                    style={[
                      styles.modeTabText,
                      mode === m && styles.modeTabTextActive,
                    ]}>
                    {m === 'signup' ? 'Sign Up' : 'Log In'}
                  </Text>
                </Pressable>
              ))}
            </View>

            {mode === 'signup' && (
              <View style={styles.nameRow}>
                <View style={styles.nameField}>
                  <Field
                    focusKey="firstName"
                    focusedField={focusedField}
                    label="First Name"
                    onBlur={() => setFocusedField(null)}
                    onChangeText={setFirstName}
                    onFocus={() => setFocusedField('firstName')}
                    placeholder="Ada"
                    value={firstName}
                    autoCapitalize="words"
                  />
                </View>
                <View style={styles.nameField}>
                  <Field
                    focusKey="lastName"
                    focusedField={focusedField}
                    label="Last Name"
                    onBlur={() => setFocusedField(null)}
                    onChangeText={setLastName}
                    onFocus={() => setFocusedField('lastName')}
                    placeholder="Lovelace"
                    value={lastName}
                    autoCapitalize="words"
                  />
                </View>
              </View>
            )}

            <Field
              focusKey="email"
              focusedField={focusedField}
              label="Email"
              onBlur={() => setFocusedField(null)}
              onChangeText={setEmail}
              onFocus={() => setFocusedField('email')}
              placeholder="you@example.com"
              value={email}
              keyboardType="email-address"
            />

            <Field
              focusKey="password"
              focusedField={focusedField}
              label="Password"
              hint={password.length > 0 && password.length < 8 ? undefined : 'At least 8 characters.'}
              error={
                password.length > 0 && password.length < 8
                  ? 'Password must be at least 8 characters.'
                  : undefined
              }
              onBlur={() => setFocusedField(null)}
              onChangeText={setPassword}
              onFocus={() => setFocusedField('password')}
              placeholder="••••••••"
              secureTextEntry={!showPassword}
              value={password}
              rightAction={
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setShowPassword(v => !v)}
                  style={styles.showHide}>
                  <Text style={styles.showHideText}>
                    {showPassword ? 'Hide' : 'Show'}
                  </Text>
                </Pressable>
              }
            />

            {mode === 'signup' && (
              <Field
                focusKey="confirmPassword"
                focusedField={focusedField}
                label="Confirm Password"
                error={passwordMismatch ? 'Passwords do not match.' : undefined}
                onBlur={() => setFocusedField(null)}
                onChangeText={setConfirmPassword}
                onFocus={() => setFocusedField('confirmPassword')}
                placeholder="••••••••"
                secureTextEntry={!showPassword}
                value={confirmPassword}
              />
            )}

            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}
            {!serverUrl && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>
                  Missing EXPO_PUBLIC_OPENJIBO_SERVER_URL in the app environment.
                </Text>
              </View>
            )}
          </View>

        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            disabled={!canSubmit}
            onPress={canSubmit ? handleSubmit : undefined}>
            {loading ? (
              <ActivityIndicator color={colors.ink} />
            ) : mode === 'signup' ? (
              'Create Account'
            ) : (
              'Log In'
            )}
          </PrimaryButton>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Field({
  focusKey,
  focusedField,
  hint,
  label,
  onBlur,
  onChangeText,
  onFocus,
  placeholder,
  rightAction,
  secureTextEntry,
  value,
  error,
  keyboardType,
  autoCapitalize,
}: {
  focusKey: string;
  focusedField: string | null;
  hint?: string;
  label: string;
  onBlur: () => void;
  onChangeText: (v: string) => void;
  onFocus: () => void;
  placeholder: string;
  rightAction?: React.ReactNode;
  secureTextEntry?: boolean;
  value: string;
  error?: string;
  keyboardType?: 'default' | 'email-address' | 'url';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}) {
  const {colors} = useTheme();
  const styles = useThemedStyles(makeStyles);
  const focused = focusedField === focusKey;
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View
        style={[
          styles.inputShell,
          focused && styles.inputShellFocused,
          error ? styles.inputShellError : null,
        ]}>
        <TextInput
          autoCapitalize={autoCapitalize ?? 'none'}
          autoCorrect={false}
          keyboardType={keyboardType}
          onBlur={onBlur}
          onChangeText={onChangeText}
          onFocus={onFocus}
          placeholder={placeholder}
          placeholderTextColor={colors.ink4}
          secureTextEntry={secureTextEntry}
          style={styles.input}
          value={value}
        />
        {rightAction}
      </View>
      {error ? (
        <Text style={styles.fieldError}>{error}</Text>
      ) : hint ? (
        <Text style={styles.fieldHint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: Palette) => StyleSheet.create({
  kav: {flex: 1},
  screen: {backgroundColor: colors.bg, flex: 1},
  content: {
    paddingBottom: 24,
    paddingHorizontal: 22,
    paddingTop: 20,
  },
  fields: {gap: spacing.xs},
  nameRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  nameField: {flex: 1},
  modeTabs: {
    backgroundColor: colors.surface2,
    borderRadius: radius.btn,
    flexDirection: 'row',
    marginVertical: spacing.md,
    padding: 4,
  },
  modeTab: {
    alignItems: 'center',
    borderRadius: radius.btn,
    flex: 1,
    paddingVertical: 9,
  },
  modeTabActive: {
    backgroundColor: colors.surface,
    shadowColor: colors.ink,
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  modeTabText: {
    color: colors.ink4,
    fontSize: 14,
    fontWeight: '600',
  },
  modeTabTextActive: {
    color: colors.ink,
  },
  fieldWrap: {marginTop: spacing.md},
  fieldLabel: {
    color: colors.ink3,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  inputShell: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: radius.card / 2,
    borderWidth: 1.5,
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  inputShellFocused: {borderColor: colors.jiboCyan},
  inputShellError: {borderColor: colors.danger},
  input: {
    color: colors.ink,
    flex: 1,
    fontSize: 15,
  },
  fieldHint: {
    color: colors.ink4,
    fontSize: 11,
    marginTop: 4,
  },
  fieldError: {
    color: colors.danger,
    fontSize: 11,
    marginTop: 4,
  },
  showHide: {paddingLeft: spacing.sm},
  showHideText: {
    color: colors.jiboCyanDeep,
    fontSize: 13,
    fontWeight: '700',
  },
  errorBox: {
    backgroundColor: colors.dangerWash,
    borderColor: colors.danger,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: spacing.md,
    padding: spacing.md,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '500',
  },
  footer: {
    padding: 22,
    paddingBottom: 32,
  },
});
