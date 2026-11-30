import { useState } from 'react';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AuthInput } from '@/components/auth-input';
import { AuthButton } from '@/components/auth-button';
import { authStyles } from '@/components/auth-styles';
import { useSession } from '@/hooks/use-session';
import { colors, spacing, type } from '@/theme';
import { KeyboardSafeView } from '@/components/ui';

export default function ResetPasswordPage() {
  const {
    recoveryReady, recoveryError, resetPassword, leaveRecovery,
  } = useSession();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    if (isBusy || !recoveryReady || saved) return;
    if (!password || !confirmation) {
      setMessage('Please enter and confirm your new password.');
      return;
    }
    if (password.length < 6) {
      setMessage('Use at least 6 characters.');
      return;
    }
    if (password !== confirmation) {
      setMessage('The passwords do not match.');
      return;
    }

    setIsBusy(true);
    setMessage('');
    try {
      await resetPassword(password);
      setPassword('');
      setConfirmation('');
      setSaved(true);
    } catch {
      setMessage('Could not change your password. Try a different password, or request a new reset link.');
    } finally {
      setIsBusy(false);
    }
  }

  async function handleLeave() {
    if (isBusy) return;
    setIsBusy(true);
    setMessage('');
    try {
      await leaveRecovery();
      router.replace('/login');
    } catch {
      setMessage('Could not return to login. Please try again.');
      setIsBusy(false);
    }
  }

  return (
    <KeyboardSafeView>
      <ScrollView
        style={authStyles.screen}
        keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={authStyles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.form}>
          <Text style={authStyles.title}>Reset password</Text>

          {saved ? (
            <Text style={styles.body} accessibilityLiveRegion="polite">
              Your password has been changed. Return to login and use your new password.
            </Text>
          ) : recoveryReady ? (
            <>
              <Text style={styles.body}>Choose a new password with at least 6 characters.</Text>
              {!isBusy && (
                <>
                  <AuthInput appearance="outlined" label="New password" value={password} onChangeText={setPassword} isPassword />
                  <AuthInput appearance="outlined" label="Confirm new password" value={confirmation} onChangeText={setConfirmation} isPassword />
                </>
              )}
              <AuthButton
                title={isBusy ? 'Saving…' : 'Save password'}
                onPress={handleSave}
                disabled={isBusy}
              />
            </>
          ) : (
            <Text style={styles.body} accessibilityRole="alert">
              {recoveryError || 'This reset link is invalid or expired. Return to login and request a new link using Forgot password.'}
            </Text>
          )}

          {message ? (
            <Text style={styles.body} accessibilityRole="alert">{message}</Text>
          ) : null}

          <AuthButton
            title={saved ? 'Return to login' : 'Cancel and return to login'}
            secondary
            onPress={handleLeave}
            disabled={isBusy}
          />
        </View>
      </ScrollView>
    </KeyboardSafeView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  form: { gap: spacing.lg },
  title: {
    fontSize: type.screenTitle,
    fontWeight: 'bold',
    color: colors.text,
  },
  body: { fontSize: type.body, color: colors.text, lineHeight: type.body * 1.5 },
});
