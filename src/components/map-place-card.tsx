import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FriendsWhoPosted } from '@/components/friends-who-posted';
import { PlaceRatings } from '@/components/place-ratings';
import { CornerRating, IconButton } from '@/components/ui';
import { usePlaceSave } from '@/components/use-place-save';
import { borderWidth, colors, radius, spacing, type } from '@/theme';
import type { Place } from '@/types/place';
import { placeMetaLine } from '@/utils/place-meta';

// A place as a white card: its photo with the average rating and a save
// button, then the name, where it is, all three ratings, and which friends
// posted it. It's the "place row" from the design boards
// (docs/design/components.md#place-row) on a white surface with 22pt corners.
//
// The Map shows these in its row of cards, the Profile map shows one under a
// tapped pin, and the web fallback lists them. The screen decides what a tap
// does: on the Map it zooms in on the place, elsewhere it opens Place details.

type MapPlaceCardProps = {
  place: Place;
  distance?: number; // metres from you, once the phone's location is known
  width?: number; // set by the carousel; otherwise the card fills its row
  onPress: () => void;
};

export function MapPlaceCard({ place, distance, width, onPress }: MapPlaceCardProps) {
  const { isSaved, toggle } = usePlaceSave(place);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${place.name}, ${place.city}`}
      accessibilityHint="Opens the place"
      style={({ pressed }) => [styles.card, width !== undefined && { width }, pressed && styles.pressed]}
    >
      <View style={styles.photoBox}>
        <Image source={{ uri: place.coverImage }} style={styles.photo} contentFit="cover" />
        <CornerRating rating={place.averageRating} />
        <View style={styles.save}>
          <IconButton
            name="bookmark"
            variant="overlay"
            active={isSaved}
            onPress={toggle}
            accessibilityLabel={isSaved ? 'Remove from saved' : 'Save place'}
          />
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {place.name}
        </Text>
        <Text style={styles.where} numberOfLines={1}>
          {placeMetaLine(place, distance)}
        </Text>
        <PlaceRatings place={place} style={styles.ratings} />
        <FriendsWhoPosted place={place} style={styles.friends} />
      </View>
    </Pressable>
  );
}

const PHOTO = 104;

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.photoCard,
    borderWidth: borderWidth.hairline,
    borderColor: colors.hairline,
    backgroundColor: colors.card,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
  photoBox: {
    width: PHOTO,
    height: PHOTO,
    borderRadius: radius.image,
    overflow: 'hidden',
    backgroundColor: colors.fill,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  save: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  body: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    gap: spacing.xs,
  },
  name: {
    fontSize: type.heading,
    fontWeight: '800',
    color: colors.text,
  },
  where: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  ratings: {
    marginTop: spacing.xs,
  },
  friends: {
    marginTop: 2,
  },
});
