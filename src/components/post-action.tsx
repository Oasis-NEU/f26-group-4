import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Icon } from '@/components/ui';
import { colors, radius, type } from '@/theme';

// One button in the row under a feed post: "♡ 24", "💬 6", "🔖 Save"
// (docs/design/components.md#feed-post). A line icon, then a short grey word
// or number. The heart, comment and bookmark buttons are all this.
//
// All three keep their colour all the time -- the heart is pink whether or not
// you've liked it. What CHANGES when one is switched on is that the icon fills
// in: an outline heart becomes a solid one. That's `filled`.
//
// `color` recolours the icon and the text together. `background` puts a pill
// behind them; nothing uses it now that the fill shows the state, but it's
// left here because it costs nothing and a future button may want it.
//
// Every one has the same side padding, with or without a background, so the
// row doesn't shift sideways when a button switches on. The row that holds
// them pulls itself left by that padding to line up with the page margin.

type PostActionProps = {
  icon: ComponentProps<typeof Icon>['name'];
  label?: string;
  color?: string;
  // The word next to the icon, when it shouldn't match the icon's colour. The
  // bookmark's butter yellow is a lovely icon and an unreadable word, so it
  // keeps the normal grey for "Save".
  labelColor?: string;
  filled?: boolean; // solid icon instead of an outline: this one is switched on
  background?: string;
  onPress: () => void;
  accessibilityLabel: string;
};

// How far a button's own padding reaches past its icon. The row under a post
// uses the same number to line up with the page margin.
export const POST_ACTION_PADDING = 10;

export function PostAction({
  icon,
  label,
  color = colors.textMuted,
  labelColor,
  filled = false,
  background,
  onPress,
  accessibilityLabel,
}: PostActionProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      // 36pt tall, plus this, reaches the 44pt a finger needs.
      hitSlop={4}
      style={[styles.action, background !== undefined && { backgroundColor: background }]}
    >
      <Icon name={icon} size={18} color={color} filled={filled} />
      {label !== undefined && <Text style={[styles.label, { color: labelColor ?? color }]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: POST_ACTION_PADDING,
    borderRadius: radius.round,
  },
  label: {
    fontSize: type.label,
  },
});
