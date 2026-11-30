import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Platform, StyleSheet, Text } from 'react-native';

import { MapPin } from '@/components/map-pin';
import { MapPlaceCard } from '@/components/map-place-card';
import { useMyTagSlugs } from '@/hooks/use-for-you';
import { forYouRating } from '@/lib/for-you-rating';
import {
  centerToShowPointAt,
  clusterPoints,
  pixelsPerWorld,
  pixelsPerWorldAtZoom,
  spanMeters,
  type Cluster,
  type LatLng,
  type MapCamera,
  type MapRegion,
} from '@/lib/map-geo';
import { colors, mapStyle, motion, spacing } from '@/theme';
import type { Place } from '@/types/place';
import { getMapPreviewImages } from '@/utils/map-preview-images';

// The map of places. Each place is a little stack of photos (MapPin) instead
// of a red pin, friends' photos first. Places close together share one pin
// with a count, and tapping it zooms in until they separate.
//
// Uses react-native-maps: Apple Maps on iOS, Google Maps on Android. If it
// isn't available (e.g. on web), this shows the places as a list of cards
// instead, so the Map tab never crashes.
// It holds no data itself: the screen passes in the places and hears back
// which one was tapped.

// react-native-maps may not be available (e.g. on web), so it is loaded inside try/catch
let RNMaps: typeof import('react-native-maps') | null = null;
if (Platform.OS !== 'web') {
  try {
    // require() instead of import, so a missing native module can be caught here
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    RNMaps = require('react-native-maps');
  } catch {
    RNMaps = null;
  }
}

export type { MapCamera } from '@/lib/map-geo';

// Apple Maps (iOS) ignores `zoom` and only understands `altitude` (metres above the ground), so
// we send both. This roughly matches Google's zoom levels: zoom 1 is the whole globe.
function zoomToAltitude(zoom: number) {
  return 40_000_000 / Math.pow(2, zoom);
}

// Starts zoomed all the way out so you see the globe
export const WORLD_CAMERA: MapCamera = { latitude: 20, longitude: 0, zoom: 1 };

// Pins whose centres are closer than this on screen (in points) share one pin.
const CLUSTER_RADIUS = 56;
// A For you guess this high gets the blue star on its pin.
const STRONG_MATCH = 4.5;
// Places closer together than this never come apart by zooming in, so tapping
// their shared pin shows their cards instead.
const SAME_SPOT_METERS = 30;
// Room kept round the places when a cluster zooms in.
const FIT_PADDING = 72;
const CENTER = { x: 0.5, y: 0.5 };
const NO_INSETS = { top: 0, bottom: 0 };

type MarkerComponent = NonNullable<typeof RNMaps>['Marker'];

// Everything a place's pin needs, worked out once per place.
type Pin = {
  place: Place;
  coordinate: LatLng;
  images: string[];
  friend: boolean; // someone you follow posted it
  strongMatch: boolean;
};

type PlacesMapProps = {
  places: Place[];
  friendUsernames?: string[]; // whose photos go on top, and whose posts ring a pin pink
  camera: MapCamera; // where the map is looking; change it to move the map
  selectedId?: string | null; // the place whose card is showing; its pin is drawn on its own, fanned out
  onSelectPlace: (placeId: string | null) => void; // a pin was tapped, or null when the map was
  onViewDetails: (placeId: string) => void; // used by the fallback list
  // How much of the map's top and bottom the screen covers with its own
  // controls. A selected pin is moved clear of them, and the map's own logo
  // and legal link stay visible above them.
  insets?: { top: number; bottom: number };
  showsUserLocation?: boolean; // the blue dot; only once location permission is granted
};

export function PlacesMap({
  places,
  friendUsernames = [],
  camera,
  selectedId = null,
  onSelectPlace,
  onViewDetails,
  insets = NO_INSETS,
  showsUserLocation = false,
}: PlacesMapProps) {
  const MapView = RNMaps?.default;
  const Marker = RNMaps?.Marker;
  const mapRef = useRef<InstanceType<NonNullable<typeof MapView>>>(null);
  const myTagSlugs = useMyTagSlugs();

  const [size, setSize] = useState({ width: 0, height: 0 });
  const [region, setRegion] = useState<MapRegion | null>(null);

  const pins = useMemo(() => {
    const list: Pin[] = [];
    for (const place of places) {
      // A place posted without a location has nowhere to go on the map.
      if (place.latitude === undefined || place.longitude === undefined) continue;
      const guess = forYouRating(place, myTagSlugs);
      list.push({
        place,
        coordinate: { latitude: place.latitude, longitude: place.longitude },
        images: getMapPreviewImages(place, friendUsernames),
        friend: (place.reviews ?? []).some((review) => friendUsernames.includes(review.profileName)),
        strongMatch: guess.kind === 'rating' && guess.value >= STRONG_MATCH,
      });
    }
    return list;
  }, [places, friendUsernames, myTagSlugs]);

  const pinsById = useMemo(() => new Map(pins.map((pin) => [pin.place.id, pin])), [pins]);
  const selectedPin = selectedId ? pinsById.get(selectedId) : undefined;

  // How wide the world is on screen right now decides which pins share.
  const worldPixels = region && size.width > 0 ? pixelsPerWorld(region, size.width) : pixelsPerWorldAtZoom(camera.zoom);

  // The selected place always gets its own pin, so it's left out of the groups.
  const clusters = useMemo(
    () =>
      clusterPoints(
        pins
          .filter((pin) => pin.place.id !== selectedPin?.place.id)
          .map((pin) => ({ id: pin.place.id, ...pin.coordinate, weight: (pin.friend ? 100 : 0) + pin.place.averageRating })),
        worldPixels,
        CLUSTER_RADIUS,
      ),
    [pins, selectedPin, worldPixels],
  );

  // Move the map when the screen changes the camera (e.g. after a search)
  useEffect(() => {
    mapRef.current?.animateCamera(
      {
        center: { latitude: camera.latitude, longitude: camera.longitude },
        zoom: camera.zoom,
        altitude: zoomToAltitude(camera.zoom),
      },
      { duration: 500 },
    );
  }, [camera]);

  // The latest layout, for the next effect to read without re-running on every change.
  const latest = useRef({ region, size, insets, pinsById });
  useEffect(() => {
    latest.current = { region, size, insets, pinsById };
  });

  // When a place is picked (from a pin or by swiping through the cards), bring
  // its pin to the middle of the part of the map the screen isn't covering.
  useEffect(() => {
    if (!selectedId) return;
    const { region: shown, size: box, insets: covered, pinsById: byId } = latest.current;
    const pin = byId.get(selectedId);
    if (!pin) return;
    let center = pin.coordinate;
    // Android's map already leaves room for the screen's controls (mapPadding
    // below) when it centres. Apple Maps doesn't, so on iOS the centre moves.
    if (Platform.OS === 'ios' && shown && box.height > 0) {
      const middle = covered.top + (box.height - covered.top - covered.bottom) / 2;
      center = centerToShowPointAt(pin.coordinate, shown, box.height, middle);
    }
    mapRef.current?.animateCamera({ center }, { duration: motion.duration.slow });
  }, [selectedId]);

  function openCluster(cluster: Cluster) {
    const coordinates: LatLng[] = [];
    for (const id of cluster.ids) {
      const pin = pinsById.get(id);
      if (pin) coordinates.push(pin.coordinate);
    }
    if (spanMeters(coordinates) < SAME_SPOT_METERS) {
      onSelectPlace(cluster.ids[0]);
      return;
    }
    mapRef.current?.fitToCoordinates(coordinates, {
      edgePadding: {
        top: insets.top + FIT_PADDING,
        right: FIT_PADDING,
        bottom: insets.bottom + FIT_PADDING,
        left: FIT_PADDING,
      },
      animated: true,
    });
  }

  if (!MapView || !Marker) {
    return (
      <FlatList
        data={places}
        keyExtractor={(place) => place.id}
        contentContainerStyle={[
          styles.list,
          { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md },
        ]}
        ListHeaderComponent={<Text style={styles.notice}>{"The map isn't available here, so here are the places."}</Text>}
        renderItem={({ item }) => (
          <MapPlaceCard place={item} friendUsernames={friendUsernames} onPress={() => onViewDetails(item.id)} />
        )}
      />
    );
  }

  // One list for every marker, the selected pin included, so a pin that
  // becomes selected keeps its marker instead of being drawn again.
  const markers: { key: string; cluster?: Cluster; pin?: Pin; selected: boolean }[] = [];
  for (const cluster of clusters) {
    const single = cluster.ids.length === 1 ? pinsById.get(cluster.ids[0]) : undefined;
    if (single) markers.push({ key: single.place.id, pin: single, selected: false });
    else markers.push({ key: `cluster:${cluster.ids.join('|')}`, cluster, selected: false });
  }
  if (selectedPin) markers.push({ key: selectedPin.place.id, pin: selectedPin, selected: true });

  return (
    <MapView
      ref={mapRef}
      style={styles.map}
      initialCamera={{
        center: { latitude: camera.latitude, longitude: camera.longitude },
        zoom: camera.zoom,
        altitude: zoomToAltitude(camera.zoom),
        heading: 0,
        pitch: 0,
      }}
      // The quiet look: Apple's muted map on iOS, the paper style from theme.ts
      // on Android, always light (the app is light-only), and no shops or
      // compass competing with the photos.
      mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
      customMapStyle={Platform.OS === 'android' ? mapStyle : undefined}
      userInterfaceStyle="light"
      showsPointsOfInterests={false}
      showsCompass={false}
      showsMyLocationButton={false}
      toolbarEnabled={false}
      moveOnMarkerPress={false}
      showsUserLocation={showsUserLocation}
      mapPadding={Platform.OS === 'android' ? { top: insets.top, right: 0, bottom: insets.bottom, left: 0 } : undefined}
      legalLabelInsets={
        Platform.OS === 'ios' ? { top: 0, right: 0, bottom: insets.bottom + spacing.sm, left: spacing.md } : undefined
      }
      onLayout={(event) => setSize({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })}
      onRegionChangeComplete={(next) => setRegion(next)}
      onPress={() => onSelectPlace(null)}
    >
      {markers.map((marker) =>
        marker.pin ? (
          <PlaceMarker
            key={marker.key}
            Marker={Marker}
            pin={marker.pin}
            selected={marker.selected}
            onPress={() => onSelectPlace(marker.pin?.place.id ?? null)}
          />
        ) : marker.cluster ? (
          <ClusterMarker
            key={marker.key}
            Marker={Marker}
            cluster={marker.cluster}
            members={marker.cluster.ids.flatMap((id) => pinsById.get(id) ?? [])}
            onPress={() => marker.cluster && openCluster(marker.cluster)}
          />
        ) : null,
      )}
    </MapView>
  );
}

// Google Maps (Android) draws each marker from a snapshot, retaken while
// `tracksViewChanges` is on. That's slow with many markers, so it stays on
// only until the photo has loaded and for a moment after the pin's look
// changes. Apple Maps ignores it.
function useSnapshotTracking(selected: boolean) {
  const [ready, setReady] = useState(false);
  const [drawnSelected, setDrawnSelected] = useState(selected);
  const changing = drawnSelected !== selected;

  useEffect(() => {
    if (!changing) return;
    const timer = setTimeout(() => setDrawnSelected(selected), 400);
    return () => clearTimeout(timer);
  }, [changing, selected]);

  // A photo that never loads shouldn't keep the marker redrawing forever.
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  return { tracking: !ready || changing, onReady: () => setReady(true) };
}

function PlaceMarker({
  Marker,
  pin,
  selected,
  onPress,
}: {
  Marker: MarkerComponent;
  pin: Pin;
  selected: boolean;
  onPress: () => void;
}) {
  const snapshot = useSnapshotTracking(selected);
  const { place } = pin;
  const label = [place.name, `rated ${place.averageRating.toFixed(1)}`, pin.friend ? 'a friend posted here' : null]
    .filter(Boolean)
    .join(', ');

  return (
    <Marker
      coordinate={pin.coordinate}
      anchor={CENTER}
      zIndex={selected ? 2 : 1}
      tracksViewChanges={snapshot.tracking}
      onPress={(event) => {
        event.stopPropagation(); // so the map's own onPress doesn't immediately close the card
        onPress();
      }}
      accessibilityLabel={label}
    >
      <MapPin
        images={pin.images}
        rating={place.averageRating}
        friend={pin.friend}
        strongMatch={pin.strongMatch}
        selected={selected}
        onReady={snapshot.onReady}
      />
    </Marker>
  );
}

function ClusterMarker({
  Marker,
  cluster,
  members,
  onPress,
}: {
  Marker: MarkerComponent;
  cluster: Cluster;
  members: Pin[];
  onPress: () => void;
}) {
  const snapshot = useSnapshotTracking(false);
  // Members come heaviest first, so a friend's photo ends up on top.
  const images = members.slice(0, 3).flatMap((pin) => (pin.images[0] ? [pin.images[0]] : []));

  return (
    <Marker
      coordinate={{ latitude: cluster.latitude, longitude: cluster.longitude }}
      anchor={CENTER}
      zIndex={1}
      tracksViewChanges={snapshot.tracking}
      onPress={(event) => {
        event.stopPropagation();
        onPress();
      }}
      accessibilityLabel={`${members.length} places close together. Zooms in.`}
    >
      <MapPin images={images} count={members.length} friend={members.some((pin) => pin.friend)} onReady={snapshot.onReady} />
    </Marker>
  );
}

// ---------------------------------------------------------------------------
// THEME CODE (design system) -- Ruby
//
// Colours, corner radius and spacing now come from src/theme.ts instead of
// being typed in here. These are LOOKS ONLY -- no logic changed, nothing moved,
// no props changed. Anything marked THEME CODE is safe to ignore while you work.
//
// To change a colour, change it in src/theme.ts so every screen updates, rather
// than putting a hex code back in here.
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
  list: {
    paddingHorizontal: spacing.page,
    gap: spacing.md,
  },
  notice: {
    color: colors.textMuted,
  },
});
