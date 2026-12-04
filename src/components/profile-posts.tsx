import { Image } from 'expo-image';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { PostTile } from '@/components/post-tile';
import { CornerRating } from '@/components/ui';
// THEME CODE -- design system. See profile-header.tsx for the convention.
import { colors, radius, spacing, type } from '@/theme';

// Shows the "places traveled/rated" section of a profile: a list of places
// this user has posted about, with the place name and the rating they gave it.
// Two layouts: "grid" (3 columns, used by "See all") and "horizontal" (the
// "Places I've been" row on the profile itself, as post tiles --
// docs/design/components.md#post-tile -- about 3 visible, the 4th cut off at
// the edge, to hint that there's more to scroll to).
//
// NOTE: neither `place.ts` nor `review.ts` currently has a `name`/`placeName`
// field, so there's no existing type that already has everything this list
// needs to display. This component defines its own small shape (below)
// for what it needs to be handed; whichever screen renders this component
// is responsible for looking up each post's place name and combining it
// with the review before passing it in. Flag this gap with the team.

export type ProfilePostSummary = {
  id: string; // the review's id -- opens it directly, at reviews/[id]
  placeName: string;
  rating: number;
  thumbnail?: string; // a photo to represent this post, if there is one
  caption?: string; // the review's own text, shown on the horizontal (post tile) layout only
};

type ProfilePostsProps = {
  posts: ProfilePostSummary[];
  variant?: 'grid' | 'horizontal'; // defaults to 'grid'
  // Gets the whole post, not just its id, since opening it needs placeId, not id.
  onPostPress?: (post: ProfilePostSummary) => void;
};

export function ProfilePosts({ posts, variant = 'grid', onPostPress }: ProfilePostsProps) {
  const isHorizontal = variant === 'horizontal';

  return (
    <FlatList
      data={posts}
      horizontal={isHorizontal}
      showsHorizontalScrollIndicator={false}
      numColumns={isHorizontal ? 1 : 3}
      key={variant} // FlatList can't change numColumns on a live instance; remount if variant ever changes
      keyExtractor={(post) => post.id}
      contentContainerStyle={isHorizontal ? styles.horizontalList : undefined}
      renderItem={({ item }) =>
        isHorizontal ? (
          <PostTile
            photoUrl={item.thumbnail}
            title={item.placeName}
            rating={item.rating}
            caption={item.caption}
            onPress={() => onPostPress?.(item)}
            accessibilityLabel={item.placeName}
          />
        ) : (
          <Pressable style={styles.tile} onPress={() => onPostPress?.(item)}>
            <View style={styles.thumbnailWrapper}>
              {item.thumbnail ? (
                <Image source={{ uri: item.thumbnail }} style={styles.thumbnail} />
              ) : (
                <View style={styles.thumbnailPlaceholder} />
              )}
              <CornerRating rating={item.rating} />
            </View>
            <Text style={styles.placeName} numberOfLines={1}>
              {item.placeName}
            </Text>
          </Pressable>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1 / 3,
    padding: spacing.xs,
  },
  // 12pt between post tiles (docs/design/components.md#post-tile). The strip
  // runs edge to edge: the page pulls it out past its 18pt margins, and this
  // padding puts the first tile back on the margin, so the last one can
  // scroll right off the screen instead of being clipped at the margin.
  horizontalList: {
    gap: spacing.md,
    paddingHorizontal: spacing.page,
  },
  thumbnailWrapper: {
    position: 'relative',
  },
  thumbnail: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.image,
  },
  thumbnailPlaceholder: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.image,
    backgroundColor: colors.fill,
  },
  placeName: {
    marginTop: spacing.xs,
    fontSize: type.small,
    color: colors.text,
  },
});
