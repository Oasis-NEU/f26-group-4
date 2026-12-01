import { useState } from 'react';
import { Linking, StyleSheet, Text } from 'react-native';

import { SettingsPage } from '@/components/settings-page';
import { SettingsGroup, SettingsRow } from '@/components/settings-row';
import { colors, type } from '@/theme';

export default function HelpScreen() {
  const [error, setError] = useState('');

  async function reportProblem() {
    setError('');
    try {
      await Linking.openURL('https://github.com/Oasis-NEU/f26-group-4/issues/new');
    } catch {
      setError('Could not open the issue tracker. Try again.');
    }
  }

  return (
    <SettingsPage title="Help & about">
      <SettingsGroup>
        <SettingsRow title="Report a problem" onPress={() => void reportProblem()} />
        <SettingsRow title="Terms of service" subtitle="Coming soon" />
        <SettingsRow title="Privacy policy" subtitle="Coming soon" />
        <SettingsRow title="App version" subtitle="1.0.0" />
      </SettingsGroup>
      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
    </SettingsPage>
  );
}

const styles = StyleSheet.create({
  // There's no red in the design system; this is the darkened pink AuthInput
  // already uses for errors.
  error: {
    color: colors.roseText,
    fontSize: type.label,
  },
});
