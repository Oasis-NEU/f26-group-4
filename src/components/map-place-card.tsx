import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CornerRating, IconButton, RatingBadge } from '@/components/ui';
import { usePlaceSave } from '@/components/use-place-save';
import { useForYouRating } from '@/hooks/use-for-you';
import { formatDistance } from '@/lib/map-geo';
import { borderWidth, colors, radius, spacing, type } from '@/theme';
import type { Place } from '@/types/place';
import { getCountryFlag } from '@/utils/country-flags';
import { getTagEmoji } from '@/utils/tag-emoji';

// A place as a white card: its photo with the average rating and a save
// button, then the name, where it is, all three ratings, and which friends
// posted it. It's the "place row" from the design boards
// (docs/design/components.md#place-row) on a white surface with 22pt corners.
//
// The Map shows these in its carousel, the Profile map shows one under a
// tapped pin, and the web fallback lists them. Tapping the card opens Place
// details; the screen decides how.

type MapPlaceCardProps = {
  place: Place;
  friendUsernames: string[];
  distance?: number; // metres from you, once the phone's location is known
  width?: number; // set by the carousel; otherwise the card fills its row
  onPress: () => void;
};

export function MapPlaceCard({ place, friendUsernames, distance, width, onPress }: MapPlaceCardProps) {
  const { isSaved, toggle } = usePlaceSave(place);
  const forYou = useForYouRating(place);

  const typeLabel = `${getTagEmoji(place.placeType)} ${place.placeType}`.trim();
  const where = [`${getCountryFlag(place.country)} ${place.city}`.trim(), typeLabel, distance !== undefined ? formatDistance(distance) : null]
    .filter(Boolean)
    .join(' · ');

  const friends = friendsWhoPosted(place, friendUsernames);
  const postCount = place.reviews?.length ?? 0;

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
          {where}
        </Text>

        <View style={styles.ratings}>
          <RatingBadge variant="average" rating={place.averageRating} />
          {place.friendsRating !== undefined && <RatingBadge variant="friends" rating={place.friendsRating} />}
          <RatingBadge
            variant="forYou"
            rating={forYou.kind === 'rating' ? forYou.value : undefined}
            hint={forYou.kind === 'needsMoreInfo' ? forYou.reason : undefined}
          />
        </View>

        {friends.length > 0 ? (
          <View style={styles.friendsRow}>
            {/* Pink is the friends colour, the same as the Friends rating's outline. */}
            <View style={styles.friendDot} />
            <Text style={styles.friendsText} numberOfLines={1}>
              <Text style={styles.friendName}>{friends[0]}</Text>
              {friends.length === 2 && (
                <>
                  {' and '}
                  <Text style={styles.friendName}>{friends[1]}</Text>
                </>
              )}
              {friends.length > 2 && ` and ${friends.length - 1} friends`}
              {' posted here'}
            </Text>
          </View>
        ) : (
          <Text style={styles.friendsText} numberOfLines={1}>
            {postCount === 0 ? 'No posts yet' : `${postCount} ${postCount === 1 ? 'post' : 'posts'}`}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

// The people you follow who've posted this place, each named once.
function friendsWhoPosted(place: Place, friendUsernames: string[]): string[] {
  const names: string[] = [];
  for (const review of place.reviews ?? []) {
    if (friendUsernames.includes(review.profileName) && !names.includes(review.profileName)) {
      names.push(review.profileName);
    }
  }
  return names;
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
    flexDirection: 'row',
    gap: 6,
    marginTop: spacing.xs,
  },
  friendsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  friendDot: {
    width: 6,
    height: 6,
    borderRadius: radius.round,
    backgroundColor: colors.rose,
  },
  friendsText: {
    flexShrink: 1,
    fontSize: type.small,
    color: colors.textMuted,
  },
  friendName: {
    fontWeight: '600',
    color: colors.text,
  },
});
