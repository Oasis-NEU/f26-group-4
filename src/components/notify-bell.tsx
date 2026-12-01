import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { EditPanelSheet } from '@/components/edit-panel-sheet';
import { SettingsGroup, SettingsRow } from '@/components/settings-row';
import { IconButton, Switch } from '@/components/ui';
import { colors, spacing, type } from '@/theme';

// The bell after the Following and Share profile buttons on someone else's
// profile, once you follow them -- a white line-icon circle, crossed out while
// it's off. Opens a sheet with two switches for notifications about that one
// person. Unrelated to Settings › Notifications, which covers everything else.

type NotifyBellProps = {
  name: string; // the person being followed, e.g. "Kenji"
  notifyPosts: boolean;
  notifyStatus: boolean;
  // Whether this viewer can see any part of this person's travel status at all
  // (via getVisibleStatus). If not, the status switch has nothing to attach to
  // and is hidden rather than shown disabled.
  canSeeStatusUpdates: boolean;
  onChange: (prefs: { notifyPosts: boolean; notifyStatus: boolean }) => void;
};

export function NotifyBell({ name, notifyPosts, notifyStatus, canSeeStatusUpdates, onChange }: NotifyBellProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const isOn = notifyPosts || notifyStatus;

  return (
    <>
      <IconButton
        name={isOn ? 'bell' : 'bell-off'}
        // The 40pt white circle, the nearest in size to the buttons beside it.
        variant="surface"
        accessibilityLabel={`Notifications about ${name}, ${isOn ? 'on' : 'off'}`}
        onPress={() => setSheetOpen(true)}
      />

      <EditPanelSheet visible={sheetOpen} title={`Notify me when ${name}…`} onClose={() => setSheetOpen(false)}>
        <SettingsGroup>
          <SettingsRow
            title="Posts a new place"
            right={
              <Switch
                value={notifyPosts}
                accessibilityLabel="Posts a new place"
                onValueChange={(value) => onChange({ notifyPosts: value, notifyStatus })}
              />
            }
          />
          {canSeeStatusUpdates && (
            <SettingsRow
              title="Updates their status"
              right={
                <Switch
                  value={notifyStatus}
                  accessibilityLabel="Updates their status"
                  onValueChange={(value) => onChange({ notifyPosts, notifyStatus: value })}
                />
              }
            />
          )}
        </SettingsGroup>

        <Text style={styles.note}>{name} isn&apos;t told you turned this on.</Text>
      </EditPanelSheet>
    </>
  );
}

const styles = StyleSheet.create({
  note: {
    marginTop: spacing.md,
    fontSize: type.small,
    color: colors.textMuted,
  },
});
