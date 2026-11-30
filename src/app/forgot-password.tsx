import { AuthButton as Button } from '@/components/auth-button';
import { authStyles } from '@/components/auth-styles';
import { useState } from 'react';
import { Link } from 'expo-router';
import * as Linking from 'expo-linking';
import { ScrollView, Text } from 'react-native';

import { AuthInput } from '@/components/auth-input';
import { useRequestPasswordReset } from '@/hooks/use-password-reset';
import { KeyboardSafeView } from '@/components/ui';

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
    <KeyboardSafeView>
      <ScrollView
        style={authStyles.screen}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={authStyles.container}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Text style={authStyles.title}>Forgot password?</Text>

        <Text style={authStyles.description}>
          Enter your account’s email address and we’ll send you a link to
          choose a new password.
        </Text>

        <AuthInput appearance="outlined"
          label="Email"
          value={email}
          onChangeText={setEmail}
        />

        <Button
          title={isBusy ? 'Sending…' : 'Send reset link'}
          onPress={handleSendLink}
          disabled={isBusy}
        />

        <Text style={authStyles.message} accessibilityLiveRegion="polite">
          {message}
        </Text>

        <Link href="/login" style={authStyles.link}>
          Back to login
        </Link>
      </ScrollView>
    </KeyboardSafeView>
  );
}
