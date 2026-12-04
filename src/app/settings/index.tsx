import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { ConfirmModal } from '@/components/confirm-modal';
import { SettingsPage } from '@/components/settings-page';
import { SettingsGroup, SettingsRow } from '@/components/settings-row';
import { Button, Icon } from '@/components/ui';
import { useProfile } from '@/hooks/use-profiles';
import { useSession, useUserId } from '@/hooks/use-session';
import { useSettings } from '@/hooks/use-settings';
import { colors, radius, spacing, type } from '@/theme';

export default function SettingsIndexScreen() {
  const userId = useUserId();
  const { signOut } = useSession();
  const { data: profile } = useProfile(userId);
  const { data: settings } = useSettings();
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  // Signing out flips the login gate in _layout.tsx: the signed-in screens
  // are removed and Log in shows, so there's no history to go back into.
  async function handleLogOut() {
    setIsLogoutOpen(false);
    setLogoutError('');
    try {
      await signOut();
    } catch {
      setLogoutError("Couldn't log out. Try again.");
    }
  }

  if (!profile || !settings) return null;

  return (
    <SettingsPage title="Settings" isRoot>
      <Pressable
        style={({ pressed }) => [styles.profileCard, pressed && styles.pressed]}
        onPress={() => router.push('/edit-profile')}
        accessibilityRole="button"
        accessibilityLabel={`${profile.name}, @${profile.username}. Edit profile`}
      >
        <Avatar
          name={profile.name}
          username={profile.username}
          uri={profile.profilePicture}
          userId={profile.id}
          avatarHue={profile.avatarHue}
          size={48}
        />
        <View style={styles.profileText}>
          <Text style={styles.profileName} numberOfLines={1}>
            {profile.name}
          </Text>
          <Text style={styles.profileSub} numberOfLines={1}>
            @{profile.username} · <Text style={styles.editLink}>Edit profile</Text>
          </Text>
        </View>
        <Icon name="forward" size={18} color={colors.textMuted} />
      </Pressable>

      <SettingsGroup>
        <SettingsRow title="Privacy" subtitle="Status, map, who can find you" onPress={() => router.push('/settings/privacy')} />
        <SettingsRow
          title="Notifications"
          subtitle={settings.notifications.paused ? 'Paused' : 'On'}
          onPress={() => router.push('/settings/notifications')}
        />
        <SettingsRow title="Account" onPress={() => router.push('/settings/account')} />
        <SettingsRow title="Your travel" onPress={() => router.push('/settings/travel')} />
        <SettingsRow title="Help & about" onPress={() => router.push('/settings/help')} />
      </SettingsGroup>

      <View style={styles.logout}>
        <Button label="Log out" variant="secondary" size="large" align="stretch" onPress={() => setIsLogoutOpen(true)} />
        {!!logoutError && <Text style={styles.error}>{logoutError}</Text>}
      </View>

      <ConfirmModal
        visible={isLogoutOpen}
        title="Log out?"
        message="You can log back in anytime."
        confirmLabel="Log out"
        destructive
        onConfirm={handleLogOut}
        onCancel={() => setIsLogoutOpen(false)}
      />
    </SettingsPage>
  );
}

const styles = StyleSheet.create({
  // A white card on the canvas, like the groups below it.
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.photoCard,
    padding: spacing.lg,
  },
  pressed: {
    backgroundColor: colors.fill,
  },
  profileText: {
    flex: 1,
  },
  profileName: {
    fontSize: type.body,
    fontWeight: '700',
    color: colors.text,
  },
  profileSub: {
    fontSize: type.label,
    color: colors.textMuted,
    marginTop: 2,
  },
  editLink: {
    color: colors.link,
    fontWeight: '600',
  },
  logout: {
    gap: spacing.sm,
  },
  // There's no red in the design system; this is the darkened pink AuthInput
  // already uses for errors.
  error: {
    color: colors.roseText,
    fontSize: type.label,
    textAlign: 'center',
  },
});
