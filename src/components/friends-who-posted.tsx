import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useFriendUsernames } from '@/hooks/use-follows';
import { friendsWhoPosted } from '@/lib/place-search';
import { colors, radius, type } from '@/theme';
import type { Place } from '@/types/place';

// Who has posted a place: "● Maya and Theo posted here", the dot in the
// friends pink (the Friends rating's outline). When nobody you follow has,
// how many posts it has instead. `withCount` adds the count after the
// friends too: "… posted here · 3 posts". Used by the Map's cards and its
// place preview.

const NO_USERNAMES: string[] = [];

type FriendsWhoPostedProps = {
  place: Place;
  withCount?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function FriendsWhoPosted({ place, withCount = false, style }: FriendsWhoPostedProps) {
  const friendUsernames = useFriendUsernames().data ?? NO_USERNAMES;
  const friends = friendsWhoPosted(place, friendUsernames);
  const postCount = place.reviews?.length ?? 0;
  const posts = postCount === 0 ? 'No posts yet' : `${postCount} ${postCount === 1 ? 'post' : 'posts'}`;

  if (friends.length === 0) {
    return (
      <Text style={[styles.text, style]} numberOfLines={1}>
        {posts}
      </Text>
    );
  }

  return (
    <View style={[styles.row, style]}>
      <View style={styles.dot} />
      <Text style={styles.text} numberOfLines={1}>
        <Text style={styles.name}>{friends[0]}</Text>
        {friends.length === 2 && (
          <>
            {' and '}
            <Text style={styles.name}>{friends[1]}</Text>
          </>
        )}
        {friends.length > 2 && ` and ${friends.length - 1} friends`}
        {' posted here'}
        {withCount && ` · ${posts}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: radius.round,
    backgroundColor: colors.rose,
  },
  text: {
    flexShrink: 1,
    fontSize: type.small,
    color: colors.textMuted,
  },
  name: {
    fontWeight: '600',
    color: colors.text,
  },
});
