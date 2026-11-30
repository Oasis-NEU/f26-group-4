import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';

import { SettingsRow } from '@/components/settings-row';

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
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <SettingsRow title="Report a problem" onPress={() => void reportProblem()} />
        <View style={styles.divider} />
        <SettingsRow title="Terms of service" subtitle="Coming soon" />
        <View style={styles.divider} />
        <SettingsRow title="Privacy policy" subtitle="Coming soon" />
        <View style={styles.divider} />
        <SettingsRow title="App version" subtitle="1.0.0" />
      </View>
      {!!error && <Text accessibilityRole="alert">{error}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
  },
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginLeft: 16,
  },
});
