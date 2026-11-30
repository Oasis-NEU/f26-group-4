import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';

import { MapPlaceCard } from '@/components/map-place-card';
import { PlacesMap, WORLD_CAMERA } from '@/components/places-map';
import { useFriendUsernames } from '@/hooks/use-follows';
import { cameraToFit } from '@/lib/map-geo';
import { motion, radius, spacing } from '@/theme';
import type { Place } from '@/types/place';

// The Map tab on a profile: the places someone has posted, as photo pins,
// zoomed to fit them. Tapping a pin shows that place's card under the map,
// and tapping the card opens the place.
//
// The map sits inside the profile's scrolling page, and a finger dragging the
// map would otherwise scroll the page instead. So it tells the screen while a
// finger is on it, and the screen pauses its scrolling until the finger lifts.

const NO_USERNAMES: string[] = [];
// If a lifted finger never gets reported, scrolling comes back on its own after this long.
const TOUCH_TIMEOUT_MS = 4000;

type ProfileMapProps = {
  places: Place[];
  onOpenPlace: (placeId: string) => void;
  onTouchingChange?: (touching: boolean) => void;
};

export function ProfileMap({ places, onOpenPlace, onTouchingChange }: ProfileMapProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = places.find((place) => place.id === selectedId);
  const friendUsernames = useFriendUsernames().data ?? NO_USERNAMES;

  // Start on the places themselves rather than the whole world.
  const camera = useMemo(() => {
    const points = places.flatMap((place) =>
      place.latitude !== undefined && place.longitude !== undefined ? [{ latitude: place.latitude, longitude: place.longitude }] : [],
    );
    return cameraToFit(points, { minZoom: 1, maxZoom: 9, tightZoom: 9 }) ?? WORLD_CAMERA;
  }, [places]);

  const releaseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function touching(active: boolean) {
    if (releaseTimer.current) clearTimeout(releaseTimer.current);
    releaseTimer.current = active ? setTimeout(() => onTouchingChange?.(false), TOUCH_TIMEOUT_MS) : null;
    onTouchingChange?.(active);
  }
  useEffect(
    () => () => {
      if (releaseTimer.current) clearTimeout(releaseTimer.current);
    },
    [],
  );

  return (
    <View style={styles.wrap}>
      <View
        style={styles.map}
        onTouchStart={() => touching(true)}
        onTouchEnd={() => touching(false)}
        onTouchCancel={() => touching(false)}
      >
        <PlacesMap
          places={places}
          friendUsernames={friendUsernames}
          camera={camera}
          selectedId={selected?.id ?? null}
          onSelectPlace={setSelectedId}
          onViewDetails={onOpenPlace}
        />
      </View>

      {selected && (
        <Animated.View
          key={selected.id}
          entering={FadeInDown.springify().damping(motion.spring.soft.damping).stiffness(motion.spring.soft.stiffness)}
          exiting={FadeOut.duration(motion.duration.fast)}
        >
          <MapPlaceCard place={selected} friendUsernames={friendUsernames} onPress={() => onOpenPlace(selected.id)} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.md,
  },
  map: {
    height: 360,
    borderRadius: radius.card,
    overflow: 'hidden',
  },
});
