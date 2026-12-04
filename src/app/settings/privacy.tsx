import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { ConfirmModal } from '@/components/confirm-modal';
import { OptionPills } from '@/components/option-pills';
import { SettingsPage, SettingsPills, SettingsSection } from '@/components/settings-page';
import { SettingsGroup, SettingsRow } from '@/components/settings-row';
import { SharingToggles } from '@/components/sharing-toggles';
import { Switch } from '@/components/ui';
import { useFollowRequests } from '@/hooks/use-follows';
import { useSettings, useUpdateSettings } from '@/hooks/use-settings';
import { colors, type } from '@/theme';
import { formatStatusText, trimStatus } from '@/utils/status-text';
import type { Audience, Settings } from '@/types/settings';
import type { TravelStatus } from '@/types/profile';


// Used just to show a live "they'd see: ..." example under the default
// sharing pills -- these aren't anyone's real status.
const EXAMPLE_STATUS: TravelStatus = { kind: 'traveling', city: 'Rome', country: 'Italy', until: '2026-11-20' };

const MAP_OPTIONS: { value: Audience; label: string }[] = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'closeFriends', label: 'Close friends' },
  { value: 'onlyMe', label: 'Only me' },
];

const HOME_OPTIONS: { value: 'city' | 'country' | 'hidden'; label: string }[] = [
  { value: 'city', label: 'City' },
  { value: 'country', label: 'Country only' },
  { value: 'hidden', label: 'Hidden' },
];

const FOLLOW_LIST_OPTIONS: { value: 'everyone' | 'onlyMe'; label: string }[] = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'onlyMe', label: 'Only me' },
];

const COLLECTION_OPTIONS: { value: 'public' | 'private'; label: string }[] = [
  { value: 'public', label: 'Public' },
  { value: 'private', label: 'Private' },
];

export default function PrivacyScreen() {
  const settingsQuery = useSettings();
  const requests = useFollowRequests();
  // Each change shows straight away and flips back if saving fails.
  const updateSettings = useUpdateSettings();
  const [confirmAction, setConfirmAction] = useState<'turnOn' | 'turnOff' | null>(null);

  const settings = settingsQuery.data;
  if (!settings) return null;

  const pendingRequestCount = requests.data?.length ?? 0;

  function patch(changes: Partial<Settings>) {
    updateSettings.mutate(changes);
  }

  function confirmTurnOn() {
    setConfirmAction(null);
    patch({ accountType: 'friendsOnly' });
  }

  function confirmTurnOff() {
    setConfirmAction(null);
    // Turning friends-only off also accepts every waiting request (a database
    // rule). The inbox count refreshes once it's saved.
    patch({ accountType: 'public' });
  }

  const isFriendsOnly = settings.accountType === 'friendsOnly';
  const friendsOnlySubtitle = isFriendsOnly
    ? pendingRequestCount > 0
      ? `On. ${pendingRequestCount} request${pendingRequestCount === 1 ? '' : 's'} waiting in the inbox on your profile.`
      : 'On. No requests waiting.'
    : 'Anyone can follow you without asking.';

  return (
    <SettingsPage title="Privacy">
      <SettingsSection title="Account type">
        <SettingsGroup>
          <SettingsRow
            title="Friends-only account"
            subtitle={friendsOnlySubtitle}
            right={
              <Switch
                value={isFriendsOnly}
                accessibilityLabel="Friends-only account"
                onValueChange={() => setConfirmAction(isFriendsOnly ? 'turnOff' : 'turnOn')}
              />
            }
          />
        </SettingsGroup>
      </SettingsSection>

      <SettingsSection title="Your status">
        <SettingsPills
          label="Close friends see"
          hint={`e.g. ${formatStatusText(trimStatus(EXAMPLE_STATUS, settings.defaultStatusSharing.closeFriends)) ?? 'Nothing'}`}
        >
          <SharingToggles
            value={settings.defaultStatusSharing.closeFriends}
            onChange={(value) => patch({ defaultStatusSharing: { ...settings.defaultStatusSharing, closeFriends: value } })}
          />
        </SettingsPills>

        <SettingsPills
          label="Everyone else sees"
          hint={`e.g. ${formatStatusText(trimStatus(EXAMPLE_STATUS, settings.defaultStatusSharing.everyone)) ?? 'Nothing'}`}
        >
          <SharingToggles
            value={settings.defaultStatusSharing.everyone}
            onChange={(value) => patch({ defaultStatusSharing: { ...settings.defaultStatusSharing, everyone: value } })}
          />
        </SettingsPills>

        <SettingsGroup>
          <SettingsRow
            title="Close friends"
            subtitle={`${settings.closeFriendIds.length} ${settings.closeFriendIds.length === 1 ? 'person' : 'people'}`}
            onPress={() => router.push('/settings/close-friends')}
          />
        </SettingsGroup>
      </SettingsSection>

      <SettingsSection title="Your profile">
        <SettingsPills label="Who can see your Map tab">
          <OptionPills options={MAP_OPTIONS} selected={settings.mapVisibility} onSelect={(value) => patch({ mapVisibility: value })} />
        </SettingsPills>
        <SettingsPills label={'"Lives in" shows'}>
          <OptionPills options={HOME_OPTIONS} selected={settings.homeVisibility} onSelect={(value) => patch({ homeVisibility: value })} />
        </SettingsPills>
        <SettingsPills label="Who can see your followers & following">
          <OptionPills
            options={FOLLOW_LIST_OPTIONS}
            selected={settings.followListsVisibility}
            onSelect={(value) => patch({ followListsVisibility: value })}
          />
        </SettingsPills>
        <SettingsPills label="New collections start as">
          <OptionPills
            options={COLLECTION_OPTIONS}
            selected={settings.newCollectionsPrivate ? 'private' : 'public'}
            onSelect={(value) => patch({ newCollectionsPrivate: value === 'private' })}
          />
        </SettingsPills>
      </SettingsSection>

      <SettingsSection title="Finding you">
        <SettingsGroup>
          <SettingsRow
            title="Show me in Suggested friends"
            right={
              <Switch
                value={settings.showInSuggestions}
                accessibilityLabel="Show me in Suggested friends"
                onValueChange={(value) => patch({ showInSuggestions: value })}
              />
            }
          />
          <SettingsRow
            title="Let people find me by email or phone"
            right={
              <Switch
                value={settings.findableByContact}
                accessibilityLabel="Let people find me by email or phone"
                onValueChange={(value) => patch({ findableByContact: value })}
              />
            }
          />
          <SettingsRow
            title="Blocked accounts"
            subtitle={`${settings.blockedIds.length} blocked`}
            onPress={() => router.push('/settings/blocked')}
          />
        </SettingsGroup>
      </SettingsSection>

      {updateSettings.isError && <Text style={styles.error}>Couldn&apos;t save. Try again.</Text>}

      <ConfirmModal
        visible={confirmAction === 'turnOn'}
        title="Make your account friends-only?"
        message="New followers will need your OK. Their requests go to the inbox on your profile. People who already follow you stay."
        confirmLabel="Turn on"
        onConfirm={confirmTurnOn}
        onCancel={() => setConfirmAction(null)}
      />

      <ConfirmModal
        visible={confirmAction === 'turnOff'}
        title="Turn off friends-only?"
        message={
          pendingRequestCount > 0
            ? `Your ${pendingRequestCount} waiting request${pendingRequestCount === 1 ? '' : 's'} will be accepted, and anyone will be able to follow you again.`
            : 'Anyone will be able to follow you again.'
        }
        confirmLabel="Turn off"
        onConfirm={confirmTurnOff}
        onCancel={() => setConfirmAction(null)}
      />
    </SettingsPage>
  );
}

const styles = StyleSheet.create({
  // There's no red in the design system; this is the darkened pink AuthInput
  // already uses for errors.
  error: {
    color: colors.roseText,
    fontSize: type.label,
    textAlign: 'center',
  },
});
