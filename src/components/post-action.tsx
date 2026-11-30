import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Icon } from '@/components/ui';
import { colors, radius, type } from '@/theme';

// One button in the row under a feed post: "♡ 24", "💬 6", "🔖 Save"
// (docs/design/components.md#feed-post). A line icon, then a short grey word
// or number. The heart, comment and bookmark buttons are all this.
//
// `color` recolours the icon and the text together (the heart goes pink when
// it's liked). `background` puts a pill behind them: the bookmark uses it for
// the butter "saved" look, which is the one place a filled shape marks "this".
//
// Every one has the same side padding, with or without a background, so the
// row doesn't shift sideways when a button switches on. The row that holds
// them pulls itself left by that padding to line up with the page margin.

type PostActionProps = {
  icon: ComponentProps<typeof Icon>['name'];
  label?: string;
  color?: string;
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
      <Icon name={icon} size={18} color={color} />
      {label !== undefined && <Text style={[styles.label, { color }]}>{label}</Text>}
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
