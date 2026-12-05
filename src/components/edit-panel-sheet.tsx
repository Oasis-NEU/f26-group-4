import type { ReactNode } from 'react';
import { useState } from 'react';
import {
  Animated,
  LayoutAnimation,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, KeyboardSafeView } from '@/components/ui';
import { colors, letterSpacing, radius, spacing, type } from '@/theme';

// The sheet shell every Edit profile panel (cover, photo, name, status, bio,
// interests...) is built on, so they share one look instead of seven slightly
// different ones. The other sheets use it too: follow requests, the bell on
// someone's profile, a post's ••• menu (ActionSheet) and Edit post. "Done"
// calls onClose, the same as tapping above the sheet or pulling it down. The
// sheet itself never saves anything; on Edit profile, closing a panel is what
// saves it (edit-profile.tsx, closePanel).
//
// The look: the warm canvas, like a page, with 22pt top corners and a heavy
// 22pt title, so the white fields and pills inside it sit on paper the way
// they do on a screen (docs/design/README.md, rules 1 and 8).
//
// The bar at the top is a real handle. Drag it (or the title) up and the
// sheet opens out to nearly the whole screen; drag down and it goes back to
// its own size, or closes if you pull far or fast, like Done. React Native's
// own PanResponder does the dragging -- no bottom-sheet library, so nothing
// new to install (the Edit profile plan said to check with the group before
// adding @gorhom/bottom-sheet).

type EditPanelSheetProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  headerContent?: ReactNode;
  doneDisabled?: boolean;
  showDone?: boolean;
  // Always open at its full size, instead of shrinking to fit what's inside.
  // For a panel with a SEARCHABLE LIST in it: without this the sheet is as
  // tall as its results, so it jumps up and down the screen as you type and
  // the row you were about to tap has moved by the time you reach it.
  fillHeight?: boolean;
  // Called once the sheet has finished sliding away -- on iPhone and the web
  // only, since React Native doesn't report it on Android (Modal's onDismiss).
  // A sheet that opens another pop-up waits for this (see ActionSheet).
  onDismiss?: () => void;
};

// How far a drag has to go, or how fast, to count. Small ones spring back.
const DRAG_DISTANCE = 24;
const CLOSE_DISTANCE = 96;
const FLICK_SPEED = 0.5;

export function EditPanelSheet({
  visible,
  title,
  onClose,
  children,
  headerContent,
  doneDisabled = false,
  showDone = true,
  fillHeight = false,
  onDismiss,
}: EditPanelSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [isExpanded, setIsExpanded] = useState(false);
  // How far the sheet is being pulled down, while a finger is on the handle.
  const [dragY] = useState(() => new Animated.Value(0));

  // Every time the sheet opens, it starts at its own size again.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (!visible) setIsExpanded(false);
  }

  function resize(expand: boolean) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExpanded(expand);
  }

  const drag = PanResponder.create({
    // Taps on Done still go to Done: the button claims a touch before this does.
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_event, gesture) => Math.abs(gesture.dy) > 4,
    // The sheet follows the finger down. Going up it stays put and opens out
    // when you let go.
    onPanResponderMove: (_event, gesture) => dragY.setValue(Math.max(0, gesture.dy)),
    onPanResponderRelease: (_event, gesture) => {
      Animated.spring(dragY, { toValue: 0, useNativeDriver: false, bounciness: 0 }).start();
      const pulledUp = gesture.dy < -DRAG_DISTANCE || gesture.vy < -FLICK_SPEED;
      const flungDown = gesture.vy > FLICK_SPEED * 2;
      if (pulledUp) {
        if (!isExpanded) resize(true);
      } else if (isExpanded) {
        // Opened out: a pull down goes back to its own size, a long or fast one closes it.
        if (gesture.dy > CLOSE_DISTANCE * 2 || flungDown) onClose();
        else if (gesture.dy > DRAG_DISTANCE) resize(false);
      } else if (gesture.dy > CLOSE_DISTANCE || flungDown) {
        onClose();
      }
    },
    onPanResponderTerminate: () => {
      Animated.spring(dragY, { toValue: 0, useNativeDriver: false, bounciness: 0 }).start();
    },
  });

  // Opened out: the whole screen but the status bar and a strip of backdrop.
  const expandedHeight = windowHeight - insets.top - spacing.xl;

  // Closed up: 85% of the SCREEN.
  //
  // This used to be `maxHeight: '85%'` in the stylesheet, and it was wrong in a
  // way that broke the sheet. A percentage is measured against the parent, and
  // the parent here is the KeyboardSafeView, which is deliberately fill={false}
  // -- so it has no height of its own, it's as tall as whatever's inside it.
  // The sheet asked for 85% of its parent, the parent asked for the height of
  // the sheet, and the answer came out as 85% of the CONTENT: a sheet taller
  // than the screen, hanging off the bottom with its last row out of reach,
  // and no backdrop left to tap to get out of it. Measuring the window
  // directly is the fix.
  const collapsedHeight = Math.round(windowHeight * 0.85);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} onDismiss={onDismiss}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
      {/* fill={false}: the backdrop above takes the whole screen, so this
          sizes to the sheet and sits at the bottom. */}
      <KeyboardSafeView fill={false}>
      {/* The bottom padding keeps the last row clear of the home indicator. */}
      <Animated.View
        style={[
          styles.sheet,
          isExpanded
            ? { height: expandedHeight, maxHeight: expandedHeight }
            : fillHeight
              ? { height: collapsedHeight, maxHeight: collapsedHeight }
              : { maxHeight: collapsedHeight },
          { paddingBottom: spacing.lg + insets.bottom, transform: [{ translateY: dragY }] },
        ]}
      >
        {/* What you grab: the bar and the title row. */}
        <View {...drag.panHandlers}>
          <View
            style={styles.handleArea}
            accessible
            accessibilityRole="button"
            accessibilityLabel={isExpanded ? 'Make this smaller' : 'Make this bigger'}
            accessibilityActions={[{ name: 'activate' }]}
            onAccessibilityAction={() => resize(!isExpanded)}
          >
            <View style={styles.handle} />
          </View>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
            {showDone && <Button label="Done" onPress={onClose} disabled={doneDisabled} />}
          </View>
        </View>
        {headerContent}
        {/* No rubbery bounce when everything already fits. */}
        <ScrollView keyboardShouldPersistTaps="handled" alwaysBounceVertical={false}>
          {children}
        </ScrollView>
      </Animated.View>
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
  },
  // A taller strip than the bar itself, so it's easy to catch.
  handleArea: {
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: radius.round,
    backgroundColor: colors.hairline,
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
