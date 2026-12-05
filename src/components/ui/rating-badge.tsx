import { StyleSheet, Text, View } from 'react-native';

import { borderWidth, colors, radius, spacing, type } from '@/theme';

// The star rating badge. There are three kinds and they look DIFFERENT on
// purpose, so you can tell them apart at a glance without reading the label:
//
//   average - grey pill, grey star.      "what everyone thinks"
//   friends - white with a PINK OUTLINE. "what your friends think"
//   forYou  - pale blue, blue star.      "what the app thinks you'll think"
//
// The friends one is the only outlined thing in the entire app, which is what
// makes your eye land on it first. That's deliberate -- friends' opinions are
// the whole point of Oasis.
//
// "For you" has a fourth look: greyed out, with a dash instead of a number,
// for when the app doesn't know you or the place well enough to guess yet.
// Leave `rating` out to get it. It's shown rather than hidden on purpose --
// a missing badge looks broken, and this one says "ask me later" instead.
//
// `onPhoto` is the version that sits on a photo next to <CornerRating>: the
// same white pill, the same height, all on one line, so the pair matches. The
// star keeps its colour, which is what still tells them apart.
//
//   <RatingBadge variant="friends" rating={4.8} />
//   <RatingBadge variant="average" rating={4.6} showLabel={false} />
//   <RatingBadge variant="forYou" rating={3.9} onPhoto />
//   <RatingBadge variant="forYou" hint="Add a few interests to your profile." />

type RatingBadgeProps = {
  variant: 'average' | 'friends' | 'forYou';
  // Left out when there isn't enough to go on. Only "forYou" does that; the
  // other two always have a number by the time they're drawn.
  rating?: number;
  // Why there's no number. Not shown on screen -- there's no room -- but read
  // out by screen readers, so the badge isn't just an unexplained dash.
  hint?: string;
  showLabel?: boolean; // the small word under the number. Off inside tight spaces.
  onPhoto?: boolean; // the white one-line pill, to sit beside <CornerRating>
};

// The word under each number.
const LABELS = {
  average: 'Avg',
  friends: 'Friends',
  forYou: 'You',
};

export function RatingBadge({
  variant,
  rating,
  hint,
  showLabel = true,
  onPhoto = false,
}: RatingBadgeProps) {
  // Nothing to show yet: same shape and label, greyed out, with a dash where
  // the number goes. On a photo it stays the white pill, so the two badges
  // still line up -- only the star and the dash go grey.
  if (rating === undefined) {
    return (
      <View
        style={[styles.box, onPhoto ? styles.boxOnPhoto : styles.boxUnknown]}
        accessibilityLabel={hint ? `${LABELS[variant]}: ${hint}` : undefined}
      >
        <Text style={[styles.number, onPhoto && styles.numberOnPhoto, styles.textMuted]}>
          <Text style={styles.starUnknown}>★</Text> &ndash;
        </Text>
        {showLabel && (
          <Text style={[styles.label, onPhoto && styles.labelOnPhoto, styles.textMuted]}>
            {LABELS[variant]}
          </Text>
        )}
      </View>
    );
  }

  // Pick the three styles that go with this variant. Written out as plain ifs
  // rather than a lookup object so it's obvious what each one gets.
  let boxStyle = styles.boxAverage;
  let starStyle = styles.starAverage;
  let textStyle = styles.textDark;

  if (variant === 'friends') {
    boxStyle = styles.boxFriends;
    starStyle = styles.starFriends;
  }

  if (variant === 'forYou') {
    boxStyle = styles.boxForYou;
    starStyle = styles.starForYou;
    textStyle = styles.textBlue;
  }

  // On a photo every variant wears the same white pill, so it matches the
  // corner rating beside it; the star's colour is what tells them apart.
  return (
    <View style={[styles.box, onPhoto ? styles.boxOnPhoto : boxStyle]}>
      <Text style={[styles.number, onPhoto && styles.numberOnPhoto, onPhoto ? styles.textDark : textStyle]}>
        {/* Only the ★ gets the colour. The number stays dark so it's readable. */}
        <Text style={starStyle}>★</Text> {rating.toFixed(1)}
      </Text>
      {showLabel && (
        <Text style={[styles.label, onPhoto && styles.labelOnPhoto, onPhoto ? styles.textMuted : textStyle]}>
          {LABELS[variant]}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: radius.rating,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  boxAverage: {
    backgroundColor: colors.ratingAverageFill,
  },
  boxFriends: {
    backgroundColor: colors.ratingFriendsFill,
    borderWidth: borderWidth.ratingBadge,
    borderColor: colors.ratingFriendsBorder,
  },
  boxForYou: {
    backgroundColor: colors.ratingForYouFill,
  },
  // "Not enough info yet": the same pill, drained of colour, so it reads as
  // waiting rather than as a different kind of rating.
  boxUnknown: {
    backgroundColor: colors.fill,
  },
  // Beside <CornerRating> on a photo: the same white pill, the same 29pt, and
  // everything on one line instead of stacked.
  boxOnPhoto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 29,
    paddingHorizontal: 10,
    paddingVertical: 0,
    borderRadius: radius.ratingRect,
    backgroundColor: colors.cornerBadgeFill,
  },
  number: {
    fontWeight: '600',
    fontSize: type.label,
  },
  label: {
    fontSize: 10,
  },
  numberOnPhoto: {
    fontWeight: '700',
  },
  // The word sits NEXT to the number here, not under it, so it needs to be
  // small enough not to make the pill twice as wide.
  labelOnPhoto: {
    fontSize: type.tiny,
  },
  textDark: {
    color: colors.text,
  },
  textBlue: {
    color: colors.ratingForYouText,
  },
  textMuted: {
    color: colors.textMuted,
  },
  starAverage: {
    color: colors.starAverage,
  },
  starFriends: {
    color: colors.starFriends,
  },
  starForYou: {
    color: colors.starForYou,
  },
  starUnknown: {
    color: colors.textMuted,
  },
});
