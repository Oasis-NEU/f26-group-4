import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { MapBackButton } from '@/components/map-back-button';
import { MapPlaceCard } from '@/components/map-place-card';
import { PlacesMap, WORLD_CAMERA, type MapGroup, type PlacesMapHandle } from '@/components/places-map';
import { useCameraChange } from '@/components/use-camera-change';
import { useMapTrail } from '@/components/use-map-trail';
import { cameraToFit, coordinatesOf } from '@/lib/map-geo';
import { fadeOut, riseIn } from '@/lib/motion';
import { radius, spacing } from '@/theme';
import type { Place } from '@/types/place';

// The Map tab on a profile: the places someone has posted, as photo pins,
// zoomed to fit them. It works like the Map tab, one level shallower:
// tapping a group zooms in until its places come apart (as far as they all
// fit), tapping a place zooms into its city and shows its card under the
// map, and Back returns to where the map was. Tapping the card opens the place.
//
// The map sits inside the profile's scrolling page, and a finger dragging the
// map would otherwise scroll the page instead. So it tells the screen while a
// finger is on it, and the screen pauses its scrolling until the finger lifts.

// If a lifted finger never gets reported, scrolling comes back on its own after this long.
const TOUCH_TIMEOUT_MS = 4000;

type ProfileMapProps = {
  places: Place[];
  onOpenPlace: (placeId: string) => void;
  onTouchingChange?: (touching: boolean) => void;
};

export function ProfileMap({ places, onOpenPlace, onTouchingChange }: ProfileMapProps) {
  const mapRef = useRef<PlacesMapHandle>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Each Back step remembers which place was picked then.
  const trail = useMapTrail<string | null>(mapRef);
  const selected = places.find((place) => place.id === selectedId);

  // Start on the places themselves rather than the whole world, and show
  // them all again if they change (they often arrive after the map does).
  const fit =
    cameraToFit(places.flatMap((place) => coordinatesOf(place) ?? []), { minZoom: 1, maxZoom: 9, tightZoom: 9 }) ??
    WORLD_CAMERA;
  useCameraChange(fit, (camera) => mapRef.current?.show(camera, { zoom: camera.zoom }));

  // A place on its own: zoom into its city, with its card under the map.
  // Moving between places from there doesn't add to Back.
  function pickPlace(placeId: string) {
    if (!coordinatesOf(places.find((place) => place.id === placeId))) return;
    if (selectedId === null) trail.remember(selectedId);
    setSelectedId(placeId);
    mapRef.current?.showPlace(placeId);
  }

  // A group: zoom in until its places come apart, as far as they all fit.
  // Places at the same spot never come apart, so the first one's card shows
  // straight away.
  function openGroup(group: MapGroup) {
    trail.remember(selectedId);
    setSelectedId(group.zoom === null ? group.ids[0] : null);
    mapRef.current?.showGroup(group);
  }

  function goBack() {
    setSelectedId(trail.back() ?? null);
  }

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
          ref={mapRef}
          places={places}
          initialCamera={fit}
          selectedId={selected?.id ?? null}
          focused={selected !== undefined}
          onPressPlace={pickPlace}
          onPressGroup={openGroup}
          onPressMap={() => setSelectedId(null)}
          onViewDetails={onOpenPlace}
          onRegionSettled={(_region, { byUser, zoom }) => trail.settled(zoom, byUser)}
        />

        {(trail.canGoBack || selected) && (
          <View style={styles.back} pointerEvents="box-none">
            <MapBackButton onPress={goBack} />
          </View>
        )}
      </View>

      {selected && (
        <Animated.View key={selected.id} entering={riseIn} exiting={fadeOut}>
          <MapPlaceCard place={selected} onPress={() => onOpenPlace(selected.id)} />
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
    borderRadius: radius.photoCard, // the design's photo-card corners, as on the Profile pages
    overflow: 'hidden',
  },
  // Top left, clear of the map's own logo and legal link along the bottom.
  back: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
  },
});
