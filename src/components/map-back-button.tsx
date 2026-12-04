import { Pressable, StyleSheet, Text } from 'react-native';
import Animated from 'react-native-reanimated';

import { Icon, ICON_BUTTON_SIZE } from '@/components/ui';
import { fadeIn, fadeOut } from '@/lib/motion';
import { borderWidth, colors, radius, spacing, type } from '@/theme';

// "‹ Back" floating on a map. Each time the map zooms in for you (a group, a
// place) it remembers where it was, and this takes it back there.
//
// It's the overlay pill from the design boards (docs/design/components.md,
// "Overlay controls"), white with the search field's hairline because it sits
// on the pale map rather than on a photo, and as tall as the round
// `floating` IconButton beside it.

// The height of the Map's floating buttons: this pill, and the locate button.
export const MAP_BUTTON_HEIGHT = ICON_BUTTON_SIZE.floating;

export function MapBackButton({ onPress }: { onPress: () => void }) {
  return (
    <Animated.View entering={fadeIn} exiting={fadeOut}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Back"
        accessibilityHint="Zooms the map back out to where you were"
        style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
      >
        <Icon name="back" size={18} />
        <Text style={styles.label}>Back</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: MAP_BUTTON_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingLeft: 10, // the icon side sits a little closer, as in the boards
    paddingRight: spacing.lg,
    borderRadius: radius.round,
    borderWidth: borderWidth.hairline,
    borderColor: colors.hairline,
    backgroundColor: colors.card,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
  label: {
    fontSize: type.label,
    fontWeight: '600',
    color: colors.text,
  },
});
