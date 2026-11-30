import { Image } from 'expo-image';
import { useEffect } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  ZoomIn,
  type SharedValue,
} from 'react-native-reanimated';

import { CornerRating } from '@/components/ui';
import { borderWidth, colors, motion, radius, type } from '@/theme';

// One pin on the Map: up to three photos stacked like polaroids, friends'
// photos on top. Colour on a pin always means something:
//
//   pink ring     - someone you follow posted here (the Friends rating's pink)
//   blue star     - your For you match is 4.5 or more
//   black number  - several places close together; tapping zooms in
//
// A selected pin grows and fans its photos out.
//
// Apple Maps (iOS) shows a marker as a live view, so the pop-in and the fan
// animate there. Google Maps (Android) shows a snapshot of it instead, so on
// Android the pin switches straight between its two looks, with a smaller fan
// that fits inside the snapshot, and places-map.tsx retakes the snapshot.
// It only draws; the marker around it handles taps.

const PHOTO = 48; // each photo, white frame included
const FRAME = 3; // the white polaroid border
const RING = 2; // round the front photo: pink for friends, a hairline otherwise
const OUTER = PHOTO + RING * 2;

// The box the marker draws in. It leaves room for the fanned-out look, which
// matters on Android because anything outside it is cut off.
export const PIN_SIZE = 88;

const ANIMATES = Platform.OS === 'ios';

// Where each photo sits, front first: [x, y, degrees], resting and fanned out.
const REST = [
  [0, 0, -4],
  [4, -6, 7],
  [8, -12, 14],
];
const FANNED = ANIMATES
  ? [
      [0, -2, 0],
      [-14, -5, -12],
      [14, -5, 12],
    ]
  : [
      [0, -2, 0],
      [-9, -5, -9],
      [9, -5, 9],
    ];
const SELECTED_SCALE = ANIMATES ? 1.2 : 1.12;

type MapPinProps = {
  images: string[]; // first = front of the stack; at most 3 are drawn
  rating?: number; // the corner chip on a single place
  count?: number; // how many places a cluster holds; 2 or more shows the number
  friend?: boolean;
  strongMatch?: boolean;
  selected?: boolean;
  onReady?: () => void; // the front photo has loaded (or failed, or there isn't one)
};

export function MapPin({
  images,
  rating,
  count = 1,
  friend = false,
  strongMatch = false,
  selected = false,
  onReady,
}: MapPinProps) {
  const shown = images.slice(0, 3);
  const isCluster = count >= 2;

  const progress = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    progress.value = ANIMATES ? withSpring(selected ? 1 : 0, motion.spring.snappy) : selected ? 1 : 0;
  }, [selected, progress]);

  // A pin with no photos has nothing to wait for.
  useEffect(() => {
    if (shown.length === 0) onReady?.();
  }, [shown.length, onReady]);

  const stackStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(progress.value, [0, 1], [1, SELECTED_SCALE]) }],
  }));
  const photoStyles = [usePhotoStyle(progress, 0), usePhotoStyle(progress, 1), usePhotoStyle(progress, 2)];

  return (
    <Animated.View
      style={styles.box}
      entering={
        ANIMATES ? ZoomIn.springify().damping(motion.spring.snappy.damping).stiffness(motion.spring.snappy.stiffness) : undefined
      }
    >
      <Animated.View style={[styles.stack, stackStyle]}>
        {shown.length === 0 && (
          <View style={[styles.ring, friend ? styles.ringFriend : styles.ringPlain]}>
            <View style={[styles.photo, styles.empty]}>
              <Text style={styles.emptyText}>📍</Text>
            </View>
          </View>
        )}

        {/* Back to front, so the front photo is drawn last and sits on top. */}
        {[...shown].reverse().map((uri, reversedIndex) => {
          const depth = shown.length - 1 - reversedIndex;
          const front = depth === 0;
          return (
            <Animated.View
              key={`${depth}-${uri}`}
              style={[styles.ring, front && (friend ? styles.ringFriend : styles.ringPlain), photoStyles[depth]]}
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

// One photo's place in the stack, sliding between resting and fanned out.
function usePhotoStyle(progress: SharedValue<number>, depth: number) {
  const rest = REST[depth];
  const fanned = FANNED[depth];
  return useAnimatedStyle(() => ({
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
    width: OUTER,
    height: OUTER,
    // Nudged down so the photos peeking out above stay inside the box.
    marginTop: 8,
  },
  ring: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: OUTER,
    height: OUTER,
    borderRadius: radius.image + RING,
    borderWidth: RING,
    borderColor: 'transparent',
  },
  ringPlain: {
    borderColor: colors.hairline,
  },
  ringFriend: {
    borderColor: colors.ratingFriendsBorder,
  },
  photo: {
    width: PHOTO,
    height: PHOTO,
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
