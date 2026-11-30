import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, type } from '@/theme';

// One tile in a horizontal strip of posts (docs/design/components.md#post-tile):
// a photo, a title, a star rating, and a few lines of the review.
//
// `title` is deliberately generic rather than "author": on Place details it's
// who posted (several different people, one place), but on a profile it's
// the place name (one person -- you already know whose posts these are, so
// repeating your own name on every tile would be pointless). Same tile,
// different label underneath.
//
// Not shared with place-details.tsx's own inline posts strip -- that file is
// actively maintained by other people on the team, so this was built fresh
// from the spec rather than extracted from it. Whoever owns that screen can
// switch it over later if they want one shared component.

type PostTileProps = {
  photoUrl?: string;
  title: string;
  rating: number;
  caption?: string;
  width?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
};

export function PostTile({ photoUrl, title, rating, caption, width = 140, onPress, accessibilityLabel }: PostTileProps) {
  return (
    <Pressable
      style={[styles.tile, { width }]}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
    >
      {photoUrl ? (
        <Image source={{ uri: photoUrl }} style={styles.photo} contentFit="cover" />
      ) : (
        <View style={[styles.photo, styles.photoPlaceholder]} />
      )}

      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>

      <View style={styles.ratingRow}>
        <Text style={styles.star}>★</Text>
        <Text style={styles.ratingText}>{rating} / 5</Text>
      </View>

      {!!caption?.trim() && (
        <Text style={styles.caption} numberOfLines={3}>
          {caption}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    gap: spacing.xs,
  },
  photo: {
    width: '100%',
    aspectRatio: 10 / 7,
    borderRadius: radius.image,
  },
  photoPlaceholder: {
    backgroundColor: colors.fill,
  },
  title: {
    marginTop: spacing.xs,
    fontSize: type.body,
    fontWeight: '700',
    color: colors.text,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  star: {
    fontSize: type.small,
    color: colors.roseText,
  },
  ratingText: {
    fontSize: type.small,
    color: colors.textMuted,
  },
  caption: {
    fontSize: type.label,
    lineHeight: 20,
    color: colors.text,
  },
});
