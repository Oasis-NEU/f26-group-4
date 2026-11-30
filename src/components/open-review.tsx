import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, lineHeight, type } from '@/theme';
import type { Review } from '@/types/review';

// The one-review caption under a feed post: the username in bold, then what
// they wrote, cut off after two lines. Tapping it opens the place's reviews;
// tapping the name opens that person's profile.

type OpenReviewProps = {
  review: Review;
  onPress: () => void;
};

export function OpenReview({ review, onPress }: OpenReviewProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View place details for ${review.profileName}’s review`}
      onPress={onPress}
    >
      <Text numberOfLines={2} style={styles.caption}>
        <Text
          style={styles.name}
          accessibilityRole="link"
          onPress={(event) => {
            event.stopPropagation();
            if (review.authorId) {
              router.push({ pathname: '/user/[id]', params: { id: review.authorId } });
            }
          }}
        >{review.profileName} </Text>
        {review.reviewText}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  caption: {
    fontSize: type.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  name: {
    fontWeight: '700',
  },
});
