import { Image } from 'expo-image';
import { useEffect } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolate,
  Keyframe,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { CornerRating } from '@/components/ui';
import { EASE_OUT } from '@/lib/motion';
import { borderWidth, colors, motion, radius, type } from '@/theme';

// One pin on the Map: a photo on a small white card. A place shows its best
// photo (a friend's first). A group of places close together shows two
// cards, one peeking out from behind the other, and a count, so a stack
// always means more than one place. Colour on a pin always means something:
//
//   pink outline  - someone you follow posted here (the Friends rating's pink)
//   blue star     - your For you match is 4.5 or more
//   black number  - several places close together; tapping zooms in
//
// A picked pin grows a little and fans out two photos: a group's first two
// places, or a place's first two photos (its second slides out from behind
// the first). While one place has the screen to itself, every other pin
// fades back.
//
// Apple Maps (iOS) shows a marker as a live view, so there a new pin fades in
// and a picked pin eases into its fanned-out look. Google Maps (Android) shows
// a snapshot of it instead, so on Android the pin switches straight between
// its looks and places-map.tsx retakes the snapshot.
// It only draws; the marker around it handles taps.

const CARD = 48; // one card, outline included
const FRAME = 2; // the white border round the photo
const FRIEND_OUTLINE = 2; // thick enough for the pink to read; everyone else's is a hairline

// The box the marker draws in. It leaves room for the fanned-out look, which
// matters on Android because anything outside it is cut off.
const PIN_SIZE = 88;

const ANIMATES = Platform.OS === 'ios';

// Where the two cards sit, front first: [x, y, degrees]. At rest the front
// card is straight and a group's second card peeks out behind it; a place's
// second card starts hidden right behind the first. Picked, they spread a
// little, like two cards in a hand.
const REST = [
  [0, 0, 0],
  [5, -5, 6],
];
const HIDDEN = [0, 0, 0];
const FANNED = [
  [-5, 0, -5],
  [7, -3, 7],
];
const SELECTED_SCALE = 1.12;
// How see-through the other pins get while one place has the screen.
export const FADED_OPACITY = 0.45;

// A new pin fades in from slightly smaller: quick, and no bounce.
const APPEAR = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.85 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: EASE_OUT },
}).duration(motion.duration.fast);

type MapPinProps = {
  images: string[]; // first = the front card; at most 2 are drawn
  rating?: number; // the corner chip on a single place
  count?: number; // how many places a group holds; 2 or more shows the number
  friend?: boolean;
  strongMatch?: boolean;
  selected?: boolean;
  // Another place has the screen, so this one steps back. On Android the
  // marker fades instead (places-map.tsx), so the snapshot needn't change.
  faded?: boolean;
  onReady?: () => void; // the front photo has loaded (or failed, or there isn't one)
};

export function MapPin({
  images,
  rating,
  count = 1,
  friend = false,
  strongMatch = false,
  selected = false,
  faded = false,
  onReady,
}: MapPinProps) {
  const isCluster = count >= 2;
  // A group always shows two cards. A place shows one, and its second photo
  // only while it's picked, so no pin loads a photo nobody can see.
  const shown = images.slice(0, isCluster || selected ? 2 : 1);

  const progress = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    const target = selected ? 1 : 0;
    progress.value = ANIMATES ? withTiming(target, { duration: motion.duration.base, easing: EASE_OUT }) : target;
  }, [selected, progress]);

  const fade = useSharedValue(ANIMATES && faded ? 1 : 0);
  useEffect(() => {
    if (ANIMATES) fade.value = withTiming(faded ? 1 : 0, { duration: motion.duration.base, easing: EASE_OUT });
  }, [faded, fade]);

  // A pin with no photos has nothing to wait for.
  useEffect(() => {
    if (shown.length === 0) onReady?.();
  }, [shown.length, onReady]);

  const stackStyle = useAnimatedStyle(() => ({
    opacity: interpolate(fade.value, [0, 1], [1, FADED_OPACITY]),
    transform: [{ scale: interpolate(progress.value, [0, 1], [1, SELECTED_SCALE]) }],
  }));
  const cardStyles = [useCardStyle(progress, 0, true), useCardStyle(progress, 1, isCluster)];

  return (
    <Animated.View style={styles.box} entering={ANIMATES ? APPEAR : undefined}>
      <Animated.View style={[styles.stack, stackStyle]}>
        {shown.length === 0 && (
          <View style={[styles.card, friend && styles.cardFriend]}>
            <View style={[styles.photo, styles.empty]}>
              <Text style={styles.emptyText}>📍</Text>
            </View>
          </View>
        )}

        {/* Back to front, so the front card is drawn last and sits on top. */}
        {[...shown].reverse().map((uri, reversedIndex) => {
          const depth = shown.length - 1 - reversedIndex;
          const front = depth === 0;
          return (
            <Animated.View
              key={`${depth}-${uri}`}
              style={[styles.card, front && friend && styles.cardFriend, cardStyles[depth]]}
            >
              <Image
                source={{ uri }}
                style={styles.photo}
                contentFit="cover"
                onLoad={front ? onReady : undefined}
                onError={front ? onReady : undefined}
              />
              {front && !isCluster && rating !== undefined && <CornerRating rating={rating} />}
            </Animated.View>
          );
        })}

        {isCluster && (
          <View style={styles.count}>
            <Text style={styles.countText}>{count}</Text>
          </View>
        )}
        {!isCluster && strongMatch && (
          <View style={styles.match}>
            <Text style={styles.matchStar}>★</Text>
          </View>
        )}
      </Animated.View>
    </Animated.View>
  );
}

// One card's place in the stack, sliding between resting and fanned out. A
// card that starts hidden fades in as it fans out.
function useCardStyle(progress: SharedValue<number>, depth: number, showsAtRest: boolean) {
  const rest = showsAtRest ? REST[depth] : HIDDEN;
  const fanned = FANNED[depth];
  return useAnimatedStyle(() => ({
    opacity: showsAtRest ? 1 : progress.value,
    transform: [
      { translateX: interpolate(progress.value, [0, 1], [rest[0], fanned[0]]) },
      { translateY: interpolate(progress.value, [0, 1], [rest[1], fanned[1]]) },
      { rotate: `${interpolate(progress.value, [0, 1], [rest[2], fanned[2]])}deg` },
    ],
  }));
}

const styles = StyleSheet.create({
  box: {
    width: PIN_SIZE,
    height: PIN_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stack: {
    width: CARD,
    height: CARD,
  },
  // A hairline round the white frame, so the card keeps its edge on a pale map.
  card: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: CARD,
    height: CARD,
    borderRadius: radius.image + borderWidth.hairline,
    borderWidth: borderWidth.hairline,
    borderColor: colors.hairline,
    backgroundColor: colors.card,
  },
  cardFriend: {
    borderRadius: radius.image + FRIEND_OUTLINE,
    borderWidth: FRIEND_OUTLINE,
    borderColor: colors.ratingFriendsBorder,
  },
  photo: {
    flex: 1,
    borderRadius: radius.image,
    borderWidth: FRAME,
    borderColor: colors.card,
    backgroundColor: colors.fill,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: type.title,
  },
  count: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: radius.round,
    borderWidth: 2,
    borderColor: colors.card,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontSize: type.tiny,
    fontWeight: '700',
    color: colors.textOnDark,
  },
  match: {
    position: 'absolute',
    top: -5,
    right: -7,
    width: 20,
    height: 20,
    borderRadius: radius.round,
    borderWidth: borderWidth.ratingBadge,
    borderColor: colors.card,
    backgroundColor: colors.ratingForYouFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchStar: {
    fontSize: type.tiny,
    color: colors.starForYou,
  },
});
