import { AuthButton as Button } from '@/components/auth-button';
import { authStyles } from '@/components/auth-styles';
import { type ComponentRef, useRef, useState } from 'react';
import { Link, Stack } from 'expo-router';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AuthInput } from '@/components/auth-input';
import { DEMO_LOGINS_ENABLED, useSession } from '@/hooks/use-session';
import { colors, radius, spacing, type } from '@/theme';
import { KeyboardSafeView } from '@/components/ui';

const DEMO_USERS = [
  {
    username: 'folake',
    name: 'Folake',
    blurb: 'Traveling in Paris. Friends-only, with reviews and collections.',
  },
  {
    username: 'kenji_travels',
    name: 'Kenji',
    blurb: "Planning Rome. Folake's close friend.",
  },
  {
    username: 'amara',
    name: 'Amara',
    blurb: 'New here, waiting for Folake to accept her follow.',
  },
];

type LoginField = 'email' | 'password';

function validateLogin(email: string, password: string): Partial<Record<LoginField, string>> {
  const errors: Partial<Record<LoginField, string>> = {};
  if (!email.trim()) errors.email = 'Enter your email.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Enter your password.';
  return errors;
}

export default function LoginPage() {
  const { signIn, signInAsDemoUser } = useSession();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [credentialsRejected, setCredentialsRejected] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const positions = useRef({ email: 0, password: 0 });
  const errors = attempted ? validateLogin(email, password) : {};

  function scrollToField(field: LoginField) {
    scroll.current?.scrollTo({ y: positions.current[field], animated: true });
  }

  // Successful sign-in lets the root layout open the app.
  async function run(action: () => Promise<void>, failure: string, passwordLogin = false) {
    if (isBusy) return;
    setIsBusy(true);
    setMessage('');
    setCredentialsRejected(false);

    try {
      await action();
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
      if (passwordLogin && code === 'invalid_credentials') {
        setCredentialsRejected(true);
        scrollToField('email');
      } else if (passwordLogin && code === 'email_not_confirmed') {
        setMessage('Confirm your email before logging in.');
      } else {
        setMessage(failure);
      }
      setIsBusy(false);
    }
  }

  function handleLogin() {
    if (isBusy) return;
    setAttempted(true);
    setMessage('');
    setCredentialsRejected(false);
    const validationErrors = validateLogin(email, password);
    if (validationErrors.email || validationErrors.password) {
      scrollToField(validationErrors.email ? 'email' : 'password');
      return;
    }

    void run(
      () => signIn(email.trim(), password),
      "Couldn't log in. Check your connection and try again.",
      true,
    );
  }

  return (
    <KeyboardSafeView>
      <ScrollView
        ref={scroll}
        style={authStyles.screen}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[authStyles.container, styles.centered]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Stack.Screen options={{ headerShown: false }} />
        <Text accessibilityRole="header" style={styles.brand}>Vamo</Text>
        <Text accessibilityRole="header" style={[authStyles.title, styles.heading]}>Log in to Vamo</Text>
        <Text style={styles.subtitle}>Your next discovery starts here.</Text>

        <View onLayout={({ nativeEvent }) => { positions.current.email = nativeEvent.layout.y; }}>
          <AuthInput appearance="outlined"
            label="Email"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setCredentialsRejected(false);
              setMessage('');
            }}
            error={errors.email || (credentialsRejected ? 'Check your email and password.' : undefined)}
            disabled={isBusy}
          />
        </View>

        <View onLayout={({ nativeEvent }) => { positions.current.password = nativeEvent.layout.y; }}>
          <AuthInput appearance="outlined"
            label="Password"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setCredentialsRejected(false);
              setMessage('');
            }}
            isPassword
            error={errors.password || (credentialsRejected ? 'Email or password is incorrect.' : undefined)}
            disabled={isBusy}
          />
        </View>

        <Link href="/forgot-password" asChild>
          <Pressable
            accessibilityRole="link"
            disabled={isBusy}
            accessibilityState={{ disabled: isBusy }}
            style={styles.linkContainer}
          >
            <Text style={styles.linkText}>Forgot password?</Text>
          </Pressable>
        </Link>

        <Button
          title={isBusy ? 'Logging in…' : 'Log in'}
          onPress={handleLogin}
          disabled={isBusy}
        />
        <View style={styles.signupRow}>
          <Text style={styles.signupPrompt}>New to Vamo?</Text>
          <Link href="/create-account" asChild>
            <Pressable accessibilityRole="link" disabled={isBusy} accessibilityState={{ disabled: isBusy }} style={styles.signupLink}>
              <Text style={styles.linkText}>Create account</Text>
            </Pressable>
          </Link>
        </View>

        {message ? (
          <Text style={authStyles.message} accessibilityRole="alert" accessibilityLiveRegion="polite">
            {message}
          </Text>
        ) : null}

        {DEMO_LOGINS_ENABLED && (
          <View style={styles.demo}>
            <Text style={styles.demoHeading}>Demo: continue as</Text>

            {DEMO_USERS.map((demoUser) => (
              <Pressable
                key={demoUser.username}
                accessibilityRole="button"
                accessibilityLabel={`Continue as ${demoUser.name}`}
                disabled={isBusy}
                onPress={() =>
                  run(
                    () => signInAsDemoUser(demoUser.username),
                    `Couldn't sign in as ${demoUser.name}. Has the demo data been loaded (npm run demo:reset)?`,
                  )
                }
                style={({ pressed }) => [
                  styles.demoUser,
                  pressed && styles.demoUserPressed,
                ]}
              >
                <Text style={styles.demoName}>{demoUser.name}</Text>
                <Text style={styles.demoBlurb}>{demoUser.blurb}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </KeyboardSafeView>
  );
}

const styles = StyleSheet.create({
  centered: { justifyContent: 'center', maxWidth: 440 },
  brand: { textAlign: 'center', color: colors.periwinkleText, fontSize: type.heading, fontWeight: '700', marginBottom: spacing.sm },
  heading: { textAlign: 'center', marginTop: 0, marginBottom: spacing.sm },
  subtitle: { textAlign: 'center', color: colors.textMuted, fontSize: type.body, lineHeight: 22, marginBottom: spacing.xl * 2 },
  signupRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, marginTop: spacing.lg },
  signupPrompt: { color: colors.textMuted, fontSize: type.body },
  signupLink: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.xs },
  linkText: { fontSize: type.body, color: colors.link, fontWeight: '600' },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 24,
  },
  buttons: {
    gap: 12,
  },
  linkContainer: {
    marginTop: -spacing.sm,
    marginBottom: spacing.md,
    minHeight: 44,
    justifyContent: 'center',
    alignSelf: 'flex-end',
  },
  link: {
    color: colors.link,
    fontSize: 16,
  },
  message: {
    marginTop: 16,
    fontSize: 16,
  },
  demo: {
    marginTop: 40,
    gap: 10,
  },
  demoHeading: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  demoUser: {
    padding: 14,
    borderRadius: radius.card,
    backgroundColor: colors.fill,
  },
  demoUserPressed: {
    opacity: 0.7,
  },
  demoName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  demoBlurb: {
    marginTop: 2,
    fontSize: 14,
    color: colors.textMuted,
  },
});