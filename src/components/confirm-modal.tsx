import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { colors, letterSpacing, lineHeight, radius, spacing, type } from '@/theme';

// A generic "are you sure" dialog: friends-only on/off, log out, delete
// account, block. A plain Modal (not the OS Alert) so it renders consistently
// on web too.
//
// The card is the warm canvas with 22pt corners, a heavy title, and the
// shared 48pt buttons: the black main button to go ahead, the pale one to back
// out. The design system has no red button -- colour means identity, not
// danger (docs/design/README.md, rule 3) -- so `destructive` doesn't change
// the colour yet. The callers still pass it, so a destructive look can come
// back in one place if the team adds one.

type ConfirmModalProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel} accessibilityRole="button" accessibilityLabel={cancelLabel} />
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        <Text style={styles.message}>{message}</Text>
        <View style={styles.buttons}>
          <Button label={confirmLabel} size="large" align="stretch" onPress={onConfirm} />
          <Button label={cancelLabel} variant="secondary" size="large" align="stretch" onPress={onCancel} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // No token for the dimmed backdrop yet (docs/design doesn't draw one).
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  card: {
    position: 'absolute',
    left: spacing.xl,
    right: spacing.xl,
    top: '32%',
    backgroundColor: colors.canvas,
    borderRadius: radius.photoCard,
    padding: spacing.xl,
  },
  title: {
    fontSize: type.title,
    fontWeight: '800',
    letterSpacing: letterSpacing.title,
    color: colors.text,
    textAlign: 'center',
  },
  message: {
    marginTop: spacing.sm,
    fontSize: type.body,
    lineHeight: lineHeight.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  buttons: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
});
