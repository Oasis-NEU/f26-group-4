import { StyleSheet, Text, View } from 'react-native';

import { SettingsPage } from '@/components/settings-page';
import { SettingsGroup, SettingsRow } from '@/components/settings-row';
import { Switch } from '@/components/ui';
import { useSettings, useUpdateSettings } from '@/hooks/use-settings';
import { colors, spacing, type } from '@/theme';
import type { Settings } from '@/types/settings';

export default function NotificationsScreen() {
  const settingsQuery = useSettings();
  // Each switch flips straight away and flips back if saving fails.
  const updateSettings = useUpdateSettings();

  const settings = settingsQuery.data;
  if (!settings) return null;

  const { notifications } = settings;

  function patchNotifications(changes: Partial<Settings['notifications']>) {
    updateSettings.mutate({ notifications: { ...notifications, ...changes } });
  }

  return (
    <SettingsPage title="Notifications">
      <SettingsGroup>
        <SettingsRow
          title="Pause all"
          right={
            <Switch
              value={notifications.paused}
              accessibilityLabel="Pause all"
              onValueChange={(value) => patchNotifications({ paused: value })}
            />
          }
        />
      </SettingsGroup>

      <View style={styles.block}>
        {/* Faded while everything's paused, to show these are on hold. */}
        <View style={notifications.paused && styles.disabled}>
          <SettingsGroup>
            <SettingsRow
              title="Someone follows me"
              right={
                <Switch
                  value={notifications.newFollower}
                  disabled={notifications.paused}
                  accessibilityLabel="Someone follows me"
                  onValueChange={(value) => patchNotifications({ newFollower: value })}
                />
              }
            />
            <SettingsRow
              title="Someone likes or comments on my post"
              right={
                <Switch
                  value={notifications.likesAndComments}
                  disabled={notifications.paused}
                  accessibilityLabel="Someone likes or comments on my post"
                  onValueChange={(value) => patchNotifications({ likesAndComments: value })}
                />
              }
            />
            <SettingsRow
              title="A close friend updates their status"
              right={
                <Switch
                  value={notifications.closeFriendStatus}
                  disabled={notifications.paused}
                  accessibilityLabel="A close friend updates their status"
                  onValueChange={(value) => patchNotifications({ closeFriendStatus: value })}
                />
              }
            />
            <SettingsRow
              title="Trip overlap alerts"
              subtitle="Later"
              right={<Switch value={false} disabled accessibilityLabel="Trip overlap alerts" />}
            />
          </SettingsGroup>
        </View>

        <Text style={styles.footnote}>
          For one specific person, tap the bell on their profile. These switches are for everything else.
        </Text>
      </View>

      {updateSettings.isError && <Text style={styles.error}>Couldn&apos;t save. Try again.</Text>}
    </SettingsPage>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: spacing.sm,
  },
  disabled: {
    opacity: 0.5,
  },
  footnote: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  // There's no red in the design system; this is the darkened pink AuthInput
  // already uses for errors.
  error: {
    color: colors.roseText,
    fontSize: type.label,
    textAlign: 'center',
  },
});
