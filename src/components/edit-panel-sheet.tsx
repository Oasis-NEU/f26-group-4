import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, KeyboardSafeView } from '@/components/ui';
import { colors, letterSpacing, radius, spacing, type } from '@/theme';

// The sheet shell every Edit profile panel (cover, photo, name, status, bio,
// interests...) is built on, so they share one look instead of seven slightly
// different ones. The profile's two small sheets (follow requests, and the
// bell on someone's profile) use it too. "Done" just closes the panel -- it
// never saves; Save lives on the Edit profile screen itself.
//
// The look: the warm canvas, like a page, with 22pt top corners and a heavy
// 22pt title, so the white fields and pills inside it sit on paper the way
// they do on a screen (docs/design/README.md, rules 1 and 8).
//
// NOTE: this is a plain Modal, not a real drag-to-resize bottom sheet (no
// @gorhom/bottom-sheet yet -- see the Edit profile plan's note to check with
// the group before adding it). The bar at the top is decorative, not a
// working drag handle.

type EditPanelSheetProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  headerContent?: ReactNode;
  doneDisabled?: boolean;
  showDone?: boolean;
};

export function EditPanelSheet({ visible, title, onClose, children, headerContent, doneDisabled = false, showDone = true }: EditPanelSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
      {/* fill={false}: the backdrop above takes the whole screen, so this
          sizes to the sheet and sits at the bottom. */}
      <KeyboardSafeView fill={false}>
      {/* The bottom padding keeps the last row clear of the home indicator. */}
      <View style={[styles.sheet, { paddingBottom: spacing.lg + insets.bottom }]}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {showDone && <Button label="Done" onPress={onClose} disabled={doneDisabled} />}
        </View>
        {headerContent}
        <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </View>
      </KeyboardSafeView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // No token for the dimmed backdrop yet (docs/design doesn't draw one).
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  sheet: {
    backgroundColor: colors.canvas,
    borderTopLeftRadius: radius.photoCard,
    borderTopRightRadius: radius.photoCard,
    paddingHorizontal: spacing.page,
    paddingTop: spacing.md,
    maxHeight: '85%',
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: radius.round,
    backgroundColor: colors.hairline,
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  title: {
    flexShrink: 1,
    fontSize: type.title,
    fontWeight: '800',
    letterSpacing: letterSpacing.title,
    color: colors.text,
  },
});
