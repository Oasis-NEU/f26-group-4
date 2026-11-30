import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/theme';

// The small rating that sits in the corner of a photo or a thumbnail.
// Always a white pill with a pink star, because it has to stay readable on top
// of a photo we haven't seen yet.
//
// This is NOT the same thing as <RatingBadge>. That one comes in three colours
// because it has a label telling you which rating it is. This one has no room
// for a label, so it's always the average and always looks the same.
//
// The parent needs `position: 'relative'` for this to sit on top of it.
//
//   <View style={{ position: 'relative' }}>
//     <Image ... />
//     <CornerRating rating={4.6} />
//   </View>
//
// `size="large"` is the one on a big photo card
// (docs/design/components.md#corner-rating): taller, with a bigger number, and
// further in from the corner. The default is still the small one every
// thumbnail uses.

type CornerRatingProps = {
  rating: number;
  position?: 'topRight' | 'bottomLeft';
  size?: 'small' | 'large';
};

// 14pt in from the corner of a photo card, from the reference.
const LARGE_INSET = 14;

export function CornerRating({ rating, position = 'bottomLeft', size = 'small' }: CornerRatingProps) {
  const large = size === 'large';

  // How far in from the corner it sits.
  const corner =
    position === 'topRight'
      ? { top: large ? LARGE_INSET : 8, right: large ? LARGE_INSET : 8 }
      : { bottom: large ? LARGE_INSET : 4, left: large ? LARGE_INSET : 4 };

  return (
    <View style={[styles.badge, large && styles.badgeLarge, corner]}>
      <Text style={[styles.star, large && styles.starLarge]}>★</Text>
      <Text style={[styles.text, large && styles.textLarge]}>{rating.toFixed(1)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.cornerBadgeFill,
    borderRadius: radius.rating,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeLarge: {
    height: 29,
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 0,
    // A rounded rectangle at this size. The pill radius would make it an oval.
    borderRadius: radius.ratingRect,
  },
  star: {
    fontSize: type.tiny,
    color: colors.cornerBadgeStar,
  },
  starLarge: {
    fontSize: type.label,
  },
  text: {
    fontWeight: '600',
    fontSize: type.tiny,
    color: colors.cornerBadgeText,
  },
  textLarge: {
    fontWeight: '700',
    fontSize: type.label,
  },
});
