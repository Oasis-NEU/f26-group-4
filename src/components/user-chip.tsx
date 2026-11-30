import { Pressable, StyleSheet, Text } from 'react-native';

import { Avatar } from '@/components/avatar';
import { colors, radius, spacing, type } from '@/theme';

// "Who posted this": a small white pill with a round avatar and a username, in
// the top-left corner of a photo (docs/design/components.md#chips, "User").
// It's 94% white like every control that sits on a photo, so the picture still
// shows faintly through.
//
//   <UserChip name="mara_k" userId={review.authorId} onPress={openProfile} />

type UserChipProps = {
  name: string; // the username shown, and where the avatar's initials come from
  userId?: string; // picks the avatar's colour; the name does if it's missing
  onPress?: () => void;
};

export function UserChip({ name, userId, onPress }: UserChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${name}'s profile`}
      // 30pt tall, plus this, reaches the 44pt a finger needs.
      hitSlop={7}
      style={styles.chip}
    >
      <Avatar name={name} userId={userId ?? name} size={20} />
      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    height: 30,
    // The avatar sits 4pt from the left edge, so it looks tucked into the end
    // of the pill; the text side has a normal 12pt of room.
    paddingLeft: spacing.xs,
    paddingRight: spacing.md,
    backgroundColor: colors.overlay,
    borderRadius: radius.round,
  },
  name: {
    flexShrink: 1,
    fontSize: type.label,
    fontWeight: '600',
    color: colors.text,
  },
});
