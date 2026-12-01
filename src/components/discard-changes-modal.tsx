import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { colors, letterSpacing, lineHeight, radius, spacing, type } from '@/theme';

// Confirms leaving a form with unsaved changes. Used by Edit profile and Upload.
//
// The card is the warm canvas with 22pt corners and the shared 48pt buttons.
// The design system has no red button (colour means identity, not danger), so
// Discard is the black main button and the title says what it does.

type DiscardChangesModalProps = {
  visible: boolean;
  title?: string;
  onDiscard: () => void;
  onKeepEditing: () => void;
};

export function DiscardChangesModal({ visible, title = 'Discard changes?', onDiscard, onKeepEditing }: DiscardChangesModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onKeepEditing}>
      <Pressable style={styles.backdrop} onPress={onKeepEditing} accessibilityRole="button" accessibilityLabel="Keep editing" />
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        <Text style={styles.message}>If you leave now, your edits won&apos;t be saved.</Text>
        <View style={styles.buttons}>
          <Button label="Discard" size="large" align="stretch" onPress={onDiscard} />
          <Button label="Keep editing" variant="secondary" size="large" align="stretch" onPress={onKeepEditing} />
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
    top: '35%',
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
