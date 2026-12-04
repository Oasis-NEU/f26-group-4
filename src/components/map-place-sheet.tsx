import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { FriendsWhoPosted } from '@/components/friends-who-posted';
import { PlaceRatings } from '@/components/place-ratings';
import { Button, IconButton } from '@/components/ui';
import { usePlaceSave } from '@/components/use-place-save';
import { useFriendUsernames } from '@/hooks/use-follows';
import { fadeIn, fadeOut, riseIn, sinkOut } from '@/lib/motion';
import { borderWidth, colors, letterSpacing, radius, spacing, type } from '@/theme';
import type { Place } from '@/types/place';
import { getMapPreviewImages } from '@/utils/map-preview-images';
import { placeMetaLine } from '@/utils/place-meta';
import { getTagEmoji } from '@/utils/tag-emoji';

// The preview of one place, once it has the Map to itself: tapping a place
// zooms the map into its city and brings this up from the bottom. It's Place
// details in brief: the photos people posted, where it is, all three ratings,
// which friends went, and what people say about it. The whole card opens
// Place details, and so does its button.
//
// Switching to another place crossfades what's inside; the card stays put.
// The screen positions it and decides what opening means.

const PHOTO_HEIGHT = 112;
const MAX_PHOTOS = 8;
const PAD = spacing.md;
const GAP = spacing.sm;
const NO_USERNAMES: string[] = [];

// What the card measures with a quote, before it has measured itself.
export const PLACE_SHEET_HEIGHT_GUESS = 350;

type MapPlaceSheetProps = {
  place: Place;
  distance?: number; // metres from you, once the phone's location is known
  onOpen: () => void;
  onHeight?: (height: number) => void; // so the screen can keep the place clear of the card
};

export function MapPlaceSheet({ place, distance, onOpen, onHeight }: MapPlaceSheetProps) {
  const { width } = useWindowDimensions();
  // The card sits a page margin in from each side of the screen.
  const inner = width - spacing.page * 2 - PAD * 2;

  return (
    <Animated.View
      entering={riseIn}
      exiting={sinkOut}
      onLayout={(event) => onHeight?.(event.nativeEvent.layout.height)}
      style={styles.sheet}
    >
      <Animated.View key={place.id} entering={fadeIn} exiting={fadeOut}>
        <Preview place={place} distance={distance} width={inner} onOpen={onOpen} />
      </Animated.View>
    </Animated.View>
  );
}

function Preview({
  place,
  distance,
  width,
  onOpen,
}: {
  place: Place;
  distance?: number;
  width: number;
  onOpen: () => void;
}) {
  const { isSaved, toggle } = usePlaceSave(place);
  const friendUsernames = useFriendUsernames().data ?? NO_USERNAMES;
  const quote = quoteFor(place, friendUsernames);

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${place.name}, ${place.city}`}
      accessibilityHint="Opens the place"
      style={({ pressed }) => [styles.body, pressed && styles.pressed]}
    >
      <Photos
        photos={getMapPreviewImages(place, friendUsernames, MAX_PHOTOS)}
        width={width}
        emoji={getTagEmoji(place.placeType)}
      />

      <View style={styles.header}>
        <View style={styles.titles}>
          <Text style={styles.name} numberOfLines={1}>
            {place.name}
          </Text>
          <Text style={styles.where} numberOfLines={1}>
            {placeMetaLine(place, distance)}
          </Text>
        </View>
        <IconButton
          name="bookmark"
          active={isSaved}
          onPress={toggle}
          accessibilityLabel={isSaved ? 'Remove from saved' : 'Save place'}
        />
      </View>

      <PlaceRatings place={place} />
      <FriendsWhoPosted place={place} withCount />

      {quote && (
        <Text style={styles.quote} numberOfLines={2}>
          <Text style={styles.quoteLead}>{quote.lead}</Text> {quote.text}
        </Text>
      )}

      <View style={styles.action}>
        <Button label="Open place" align="stretch" onPress={onOpen} />
      </View>
    </Pressable>
  );
}

// The photos people posted, friends' first: one fills the width, two share
// it, and more scroll sideways with the next one peeking in.
function Photos({ photos, width, emoji }: { photos: string[]; width: number; emoji: string }) {
  if (photos.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyEmoji}>{emoji || '📍'}</Text>
        <Text style={styles.emptyText}>No photos yet</Text>
      </View>
    );
  }

  if (photos.length === 1) {
    return <Image source={{ uri: photos[0] }} style={[styles.photo, { width }]} contentFit="cover" />;
  }

  const tile = photos.length === 2 ? (width - GAP) / 2 : (width - GAP * 2) / 2.4;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      scrollEnabled={photos.length > 2}
      style={styles.strip}
      contentContainerStyle={styles.stripContent}
    >
      {photos.map((uri) => (
        <Image key={uri} source={{ uri }} recyclingKey={uri} style={[styles.photo, { width: tile }]} contentFit="cover" />
      ))}
    </ScrollView>
  );
}

// The line that best says what a place is like: the newest thing a friend
// wrote, then the summary of everyone's posts, then the newest thing anyone wrote.
function quoteFor(place: Place, friendUsernames: string[]): { lead: string; text: string } | null {
  const written = (place.reviews ?? [])
    .flatMap((review) => {
      const text = review.reviewText?.trim();
      return text ? [{ author: review.profileName, text }] : [];
    })
    .reverse(); // reviews come oldest first
  const byFriend = written.find((review) => friendUsernames.includes(review.author));
  if (byFriend) return { lead: byFriend.author, text: byFriend.text };
  const summary = place.aiSummary?.trim();
  if (summary) return { lead: 'Summary', text: summary };
  const latest = written[0];
  return latest ? { lead: latest.author, text: latest.text } : null;
}

const styles = StyleSheet.create({
  sheet: {
    borderRadius: radius.photoCard,
    borderWidth: borderWidth.hairline,
    borderColor: colors.hairline,
    backgroundColor: colors.card,
    overflow: 'hidden', // the photos scroll under the rounded corners
  },
  body: {
    padding: PAD,
    gap: spacing.sm,
  },
  pressed: {
    opacity: 0.92,
  },
  strip: {
    flexGrow: 0,
    marginHorizontal: -PAD,
  },
  stripContent: {
    paddingHorizontal: PAD,
    gap: GAP,
  },
  photo: {
    height: PHOTO_HEIGHT,
    borderRadius: radius.image,
    backgroundColor: colors.fill,
  },
  empty: {
    height: PHOTO_HEIGHT,
    borderRadius: radius.image,
    backgroundColor: colors.fill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  emptyEmoji: {
    fontSize: type.largeTitle,
  },
  emptyText: {
    fontSize: type.small,
    color: colors.textMuted,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  titles: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  name: {
    fontSize: type.title,
    fontWeight: '800',
    letterSpacing: letterSpacing.title,
    color: colors.text,
  },
  where: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  quote: {
    fontSize: type.label,
    color: colors.text,
  },
  quoteLead: {
    fontWeight: '700',
  },
  action: {
    marginTop: spacing.xs,
  },
});
