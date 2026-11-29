import { useState } from 'react';
import { Link } from 'expo-router';
import * as Linking from 'expo-linking';
import { Button, ScrollView, StyleSheet, Text } from 'react-native';

import { AuthInput } from '@/components/auth-input';
import { useRequestPasswordReset } from '@/hooks/use-password-reset';
import { colors } from '@/theme';

export default function ForgotPasswordPage() {
  const requestReset = useRequestPasswordReset();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  async function handleSendLink() {
    if (isBusy) return;

    const address = email.trim();

    if (!address) {
      setMessage('Please enter your email address.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setMessage('Please enter a valid email address.');
      return;
    }

    setIsBusy(true);
    setMessage('');

    try {
      const redirectTo = Linking.createURL('/reset-password');

      await requestReset.mutateAsync({ email: address, redirectTo });

      setMessage(
        'If an account uses this email, you’ll receive a password-reset link. Check your inbox and spam folder.',
      );
    } catch {
      setMessage('Could not request a reset link. Please try again shortly.');
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Forgot password?</Text>

      <Text style={styles.description}>
        Enter your account’s email address and we’ll send you a link to
        choose a new password.
      </Text>

      <AuthInput
        label="Email"
        value={email}
        onChangeText={setEmail}
      />

      <Button
        title={isBusy ? 'Sending…' : 'Send reset link'}
        onPress={handleSendLink}
        disabled={isBusy}
      />

      <Text style={styles.message} accessibilityLiveRegion="polite">
        {message}
      </Text>

      <Link href="/login" style={styles.link}>
        Back to login
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 24,
  },
  message: {
    marginTop: 16,
    fontSize: 16,
  },
  link: {
    marginTop: 20,
    color: colors.link,
    fontSize: 16,
  },
});