import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { RatePlaceSheet } from '@/components/rate-place-sheet';
import { RatingBadge } from '@/components/ui';
import { useForYouRating } from '@/hooks/use-for-you';
import { useMyRating } from '@/hooks/use-reviews';
import { useUserId } from '@/hooks/use-session';
import type { Place } from '@/types/place';

// The "You" rating badge on a place, which you can tap to rate the place
// yourself. Used on the Explore cards and on Place details.
//
// What it shows:
//   - your own rating, once you've rated the place (here or by posting)
//   - otherwise the app's guess at what you'd rate it (src/lib/for-you-rating.ts)
//   - otherwise a greyed-out dash, because it can't guess yet
//
// Your own rating wins over the guess: once you've said what you think, the
// app has no business guessing.

type YourRatingBadgeProps = {
  place: Place;
  // On the feed card it sits on the photo next to the average, so it wears the
  // same white pill. On Place details it's one of a row of badges on the page,
  // and keeps its usual pale blue look.
  onPhoto?: boolean;
};

export function YourRatingBadge({ place, onPhoto = false }: YourRatingBadgeProps) {
  const forYou = useForYouRating(place);
  const myRating = useMyRating(place.id);
  const userId = useUserId();
  const [isRating, setIsRating] = useState(false);

  const guess = forYou.kind === 'rating' ? forYou.value : undefined;
  const shown = myRating ?? guess;

  // Whether you've written about this place, so the sheet can say your post stays as it is.
  const hasPost =
    place.reviews?.some(
      (review) => review.authorId === userId && (!!review.reviewText?.trim() || review.media.length > 0),
    ) ?? false;

  let accessibilityLabel = 'Add your rating.';
  if (myRating !== undefined) {
    accessibilityLabel = `Your rating, ${myRating} out of 5. Change your rating.`;
  } else if (guess !== undefined) {
    accessibilityLabel = `We think you'd rate it ${guess.toFixed(1)}. Add your rating.`;
  } else if (forYou.kind === 'needsMoreInfo') {
    accessibilityLabel = `Add your rating. ${forYou.reason}`;
  }

  return (
    <>
      <Pressable
        onPress={() => setIsRating(true)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        // The badge is about 40pt tall; this takes the tap area past 44.
        hitSlop={4}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <RatingBadge variant="forYou" rating={shown} onPhoto={onPhoto} />
      </Pressable>

      {isRating && (
        <RatePlaceSheet
          placeId={place.id}
          placeName={place.name}
          currentRating={myRating}
          hasPost={hasPost}
          onClose={() => setIsRating(false)}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.7,
  },
});
