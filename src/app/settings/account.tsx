import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ConfirmModal } from '@/components/confirm-modal';
import { SettingsPage } from '@/components/settings-page';
import { SettingsGroup, SettingsRow } from '@/components/settings-row';
import { useSession } from '@/hooks/use-session';
import { colors, spacing, type } from '@/theme';

// Your account: the email you sign in with, logging out, and deleting the
// account for good. Changing your email or password needs its own flow, which
// isn't built yet. Phone and birthday aren't stored (docs/backend-plan.md,
// open decision 11).

export default function AccountScreen() {
  const { user, signOut, deleteAccount } = useSession();
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [error, setError] = useState('');

  // Signing out (or deleting the account) ends the session, and the root
  // layout's login gate moves the app to Log in by itself.
  async function handleLogOut() {
    setError('');
    try {
      await signOut();
    } catch {
      setError("Couldn't log out. Try again.");
    }
  }

  async function handleDelete() {
    setIsDeleteOpen(false);
    setError('');
    try {
      await deleteAccount();
    } catch {
      setError("Couldn't delete your account. Try again.");
    }
  }

  return (
    <SettingsPage title="Account">
      <View style={styles.block}>
        <Text style={styles.note}>Only you can see these.</Text>
        <SettingsGroup>
          <SettingsRow title="Email" subtitle={user?.email ?? ''} />
          <SettingsRow title="Password" subtitle="Changing it isn't built yet" />
        </SettingsGroup>
      </View>

      <SettingsGroup>
        <SettingsRow title="Log out" onPress={handleLogOut} />
        <SettingsRow title="Delete account" destructive onPress={() => setIsDeleteOpen(true)} />
      </SettingsGroup>

      {!!error && <Text style={styles.error}>{error}</Text>}

      <ConfirmModal
        visible={isDeleteOpen}
        title="Delete account?"
        message="This deletes your profile, posts, photos and collections for good."
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setIsDeleteOpen(false)}
      />
    </SettingsPage>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: spacing.sm,
  },
  note: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  // There's no red in the design system; this is the darkened pink AuthInput
  // already uses for errors.
  error: {
    fontSize: type.label,
    color: colors.roseText,
  },
});
