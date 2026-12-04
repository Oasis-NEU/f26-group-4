import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { RatingBadge } from '@/components/ui';
import { useForYouRating } from '@/hooks/use-for-you';
import type { Place } from '@/types/place';

// A place's three ratings side by side: everyone's average, its friends'
// rating (once someone you follow has rated it), and the For you guess,
// which says why when it can't guess yet. Used by the Map's cards and its
// place preview.
export function PlaceRatings({ place, style }: { place: Place; style?: StyleProp<ViewStyle> }) {
  const forYou = useForYouRating(place);

  return (
    <View style={[styles.row, style]}>
      <RatingBadge variant="average" rating={place.averageRating} />
      {place.friendsRating !== undefined && <RatingBadge variant="friends" rating={place.friendsRating} />}
      <RatingBadge
        variant="forYou"
        rating={forYou.kind === 'rating' ? forYou.value : undefined}
        hint={forYou.kind === 'needsMoreInfo' ? forYou.reason : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 6,
  },
});
