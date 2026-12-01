import type { ComponentProps } from 'react';
import { useRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { EditPanelSheet } from '@/components/edit-panel-sheet';
import { SettingsGroup } from '@/components/settings-row';
import { Button, Icon } from '@/components/ui';
import { colors, spacing, type } from '@/theme';

// A short menu that slides up from the bottom: a few actions on a white card,
// and Cancel under them -- what a ••• button opens. The same sheet as the
// Edit profile panels, so every sheet in the app looks alike. A destructive
// action ("Delete post") is the dark pink the app uses for warnings.
//
//   <ActionSheet
//     visible={isMenuOpen}
//     title="Your post"
//     actions={[
//       { label: 'Edit post', icon: 'edit', onPress: openEditor },
//       { label: 'Delete post', icon: 'trash', destructive: true, onPress: askToDelete },
//     ]}
//     onClose={() => setIsMenuOpen(false)}
//   />
//
// An action usually opens another pop-up (an editor, an "are you sure?").
// An iPhone won't show a new pop-up while this one is still sliding away, so
// the action runs once it has gone (the sheet's onDismiss). Android doesn't
// report that, and doesn't need to wait, so there it runs straight away.

type SheetAction = {
  label: string;
  icon?: ComponentProps<typeof Icon>['name'];
  destructive?: boolean;
  onPress: () => void;
};

type ActionSheetProps = {
  visible: boolean;
  title: string;
  actions: SheetAction[];
  onClose: () => void;
};

export function ActionSheet({ visible, title, actions, onClose }: ActionSheetProps) {
  // The action picked, waiting for the sheet to finish closing.
  const pendingAction = useRef<(() => void) | null>(null);

  function pick(action: SheetAction) {
    if (Platform.OS === 'android') {
      onClose();
      action.onPress();
      return;
    }
    pendingAction.current = action.onPress;
    onClose();
  }

  function runPendingAction() {
    const run = pendingAction.current;
    pendingAction.current = null;
    run?.();
  }

  return (
    <EditPanelSheet visible={visible} title={title} onClose={onClose} showDone={false} onDismiss={runPendingAction}>
      <SettingsGroup>
        {actions.map((action) => {
          const color = action.destructive ? colors.roseText : colors.text;
          return (
            <Pressable
              key={action.label}
              style={({ pressed }) => [styles.action, pressed && styles.pressed]}
              onPress={() => pick(action)}
              accessibilityRole="button"
            >
              {!!action.icon && <Icon name={action.icon} size={20} color={color} />}
              <Text style={[styles.label, { color }]}>{action.label}</Text>
            </Pressable>
          );
        })}
      </SettingsGroup>

      <View style={styles.cancel}>
        <Button label="Cancel" variant="secondary" size="large" align="stretch" onPress={onClose} />
      </View>
    </EditPanelSheet>
  );
}

const styles = StyleSheet.create({
  // No lines between actions: each row's own padding keeps them apart, the
  // same as the Settings rows.
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  pressed: {
    backgroundColor: colors.fill,
  },
  label: {
    fontSize: type.body,
    fontWeight: '600',
  },
  cancel: {
    marginTop: spacing.md,
  },
});
