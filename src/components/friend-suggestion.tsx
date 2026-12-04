import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/ui';
// THEME CODE -- design system. See the note above the styles at the bottom.
import { colors, radius, spacing, type } from '@/theme';

import type { Profile } from '@/types/profile';

// One suggested friend in the Profile page's horizontal "Suggested friends" row:
// a white card on the canvas with their avatar, their name, a reason line
// (e.g. "4 mutuals", "Also in Lisbon"), and an Add button.

type FriendSuggestionProps = {
  profile: Profile; // the suggested person
  reason?: string; // why they're suggested, e.g. "4 mutuals"
  onPress?: () => void; // called when the card itself (avatar/name) is tapped -- opens their profile
  onAddPress?: () => void; // called when "Add" is tapped
};

export function FriendSuggestion({ profile, reason, onPress, onAddPress }: FriendSuggestionProps) {
  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${profile.name}'s profile${reason ? `, ${reason}` : ''}`}
    >
      <Avatar
        name={profile.name}
        username={profile.username}
        uri={profile.profilePicture}
        userId={profile.id}
        avatarHue={profile.avatarHue}
        size={56}
      />
      <Text style={styles.name} numberOfLines={1}>
        {profile.name}
      </Text>
      {/* A space when there's no reason, so every card is the same height and
          the Add buttons line up across the row. */}
      <Text style={styles.reason} numberOfLines={1}>
        {reason ?? ' '}
      </Text>
      <View style={styles.addButton}>
        <Button label="Add" variant="secondary" align="stretch" onPress={onAddPress} />
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// THEME CODE (design system) -- Ruby
//
// Colours, corner radius and spacing now come from src/theme.ts instead of
// being typed in here. These are LOOKS ONLY -- no logic changed, nothing moved,
// no props changed. Anything marked THEME CODE is safe to ignore while you work.
//
// To change a colour, change it in src/theme.ts so every screen updates, rather
// than putting a hex code back in here.
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  card: {
    width: 132,
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.photoCard,
    backgroundColor: colors.card,
  },
  name: {
    marginTop: spacing.xs,
    fontSize: type.body,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  reason: {
    fontSize: type.label,
    color: colors.textMuted,
    textAlign: 'center',
  },
  addButton: {
    alignSelf: 'stretch',
    marginTop: spacing.sm,
  },
});
