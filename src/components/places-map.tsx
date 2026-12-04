import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type Ref,
} from 'react';
import { FlatList, Platform, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FADED_OPACITY, MapPin } from '@/components/map-pin';
import { MapPlaceCard } from '@/components/map-place-card';
import { useFriendUsernames } from '@/hooks/use-follows';
import { useMyTagSlugs } from '@/hooks/use-for-you';
import { forYouRating } from '@/lib/for-you-rating';
import {
  apartZoom,
  buildClusterIndex,
  cameraFromRegion,
  cameraToShowAll,
  clustersAt,
  coordinatesOf,
  isNearRegion,
  MAX_CLUSTER_ZOOM,
  mercatorCenter,
  offsetByPixels,
  regionForCamera,
  regionForZoom,
  screenPoint,
  zoomFromRegion,
  type Cluster,
  type ClusterIndex,
  type LatLng,
  type MapCamera,
  type MapRegion,
} from '@/lib/map-geo';
import { friendsWhoPosted } from '@/lib/place-search';
import { colors, mapStyle, motion, spacing, type } from '@/theme';
import type { Place } from '@/types/place';
import { getMapPreviewImages } from '@/utils/map-preview-images';

// The map of places. Each place is a photo on a small card (MapPin) instead
// of a red pin, a friend's photo first. Places close together share one pin:
// two cards and a count.
//
// It draws, and moves when it's told to. What a tap means is the screen's
// call: the screen hears which place or group was tapped and moves the camera
// through the handle below (`showPlace`, `showGroup`, `show`, `restore`,
// `reveal`). Every move puts its place in the middle of the part of the map
// the screen's own controls aren't covering, not the middle of the whole map.
// The map stays north-up and flat.
//
// The picked place is marked wherever it's drawn: on its own pin, or, if it
// still shares one at this zoom, on that group, with its photo in front. So
// a pin never sits on top of the group it came from.
//
// Only the pins on screen or near it are drawn, so a map of a few hundred
// places costs about the same as one of twenty.
//
// Uses react-native-maps: Apple Maps on iOS, Google Maps on Android. If it
// isn't available (e.g. on web), this shows the places as a list of cards
// instead, so the Map tab never crashes.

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
const MapView = RNMaps?.default;
const Marker = RNMaps?.Marker;

type MapViewInstance = InstanceType<NonNullable<typeof RNMaps>['default']>;

// Zoomed all the way out, to see where in the world the places are. Apple
// Maps (iOS) zooms out to about here by hand on a phone, and starts a little
// further in (about 2.5, from Greenland to South Africa) however far out it's asked.
export const WORLD_CAMERA: MapCamera = { latitude: 20, longitude: 0, zoom: 2 };

// How far in looking at one place goes: its neighbourhood and the streets
// around it, so you can see where in its city it is. It's also as far as
// opening a group needs to go, once its places have come apart.
const PLACE_ZOOM = 13;
// How far in looking at one place goes to give it a pin of its own: a few
// streets. A place that still shares its pin there is shown on its group.
const MAX_PLACE_ZOOM = 16;

// Pins whose centres are closer than this on screen (in points) share one pin.
const CLUSTER_RADIUS = 56;
// How many photos a pin can show: its front card, and one behind it.
const PIN_PHOTOS = 2;
// A For you guess this high gets the blue star on its pin.
const STRONG_MATCH = 4.5;
// Places closer together than this never come apart by zooming in.
const SAME_SPOT_METERS = 30;
// How far a place has to be from the edges, and from the screen's own
// controls, to be comfortably in view: about a pin. `reveal` brings a place
// any closer to the middle, and opening a group keeps its places this far in.
const KEEP_CLEAR = 56;
// Moves aimed at a zoom level go this far past it, so they land clearly
// inside that level.
const LEVEL_MARGIN = 0.25;
// Pins up to this far off screen (a share of the screen past each edge) are
// still drawn, so a pan rarely reaches places that aren't there yet.
const DRAW_MARGIN = 1;
// How long a move of this component's own gets to report where it ended up
// before the map is taken to be where it was sent (see `expectArrival`).
const ARRIVAL_TIMEOUT_MS = 1500;
// How far up from the bottom Apple's Maps logo reaches, so the legal link can sit above it.
const APPLE_LOGO = 22;
const CENTER = { x: 0.5, y: 0.5 };
const NO_INSETS: MapInsets = { top: 0, bottom: 0 };
const NO_USERNAMES: string[] = [];

// How much of the map's top and bottom the screen covers with its own controls.
export type MapInsets = { top: number; bottom: number };

// A tapped group of places that share a pin.
export type MapGroup = LatLng & {
  ids: string[]; // heaviest first: a friend's place, then the best rated
  zoom: number | null; // how far to zoom in for the group to split; null if its places are at the same spot
};

// How the screen moves the map. Every move is measured from where the map is
// heading, if it's already moving, so taps in quick succession add up.
// `insets` stand in for the current ones when the screen is about to change
// its controls, e.g. bringing up a preview at the same moment.
export type PlacesMapHandle = {
  // Where the map is looking: the centre of the whole map, and its zoom.
  camera(): MapCamera | null;
  // Brings a place to the middle, zoomed into its city: in at least as far
  // as PLACE_ZOOM, and further (up to a few streets) if it would still share
  // a pin there.
  showPlace(placeId: string, options?: { insets?: MapInsets }): void;
  // Opens a group: zooms in until its places come apart, as far as they all
  // still fit in the part of the map the screen leaves showing. A group
  // spread over a whole country stops where the country fits; one in a
  // single street goes in until its places stand apart.
  showGroup(group: MapGroup, options?: { insets?: MapInsets }): void;
  // Brings `target` to the middle of the part of the map the screen isn't
  // covering. It zooms to `zoom` if one is given; otherwise the zoom stays,
  // but goes in at least as far as `minZoom`.
  show(target: LatLng, options?: { zoom?: number; minZoom?: number; insets?: MapInsets }): void;
  // Goes back to exactly where `camera()` said the map was.
  restore(camera: MapCamera): void;
  // Leaves the map alone if `target` is comfortably in view. Otherwise brings
  // it to the middle, without changing the zoom.
  reveal(target: LatLng, options?: { insets?: MapInsets }): void;
};

// Everything a place's pin needs, worked out once per place.
type Pin = {
  place: Place;
  coordinate: LatLng;
  images: string[];
  friend: boolean; // someone you follow posted it
  strongMatch: boolean;
};

// What one marker draws at the current zoom: a place on its own, or several
// close together sharing a pin. `selected` marks the one with the picked place.
type Drawn =
  | { kind: 'place'; key: string; pin: Pin; selected: boolean }
  | {
      kind: 'group';
      key: string;
      at: LatLng;
      group: MapGroup; // what the screen hears when it's tapped
      images: string[]; // the front photos of its first two places with one: the picked one, then the heaviest
      friend: boolean; // someone you follow posted one of them
      count: number;
      selected: boolean;
      picked: string | null; // the picked place's name, for screen readers
    };

type PlacesMapProps = {
  ref?: Ref<PlacesMapHandle>;
  places: Place[];
  initialCamera: MapCamera; // where the map starts; after that it moves through the handle
  selectedId?: string | null; // the place being looked at; its pin (or its group's) fans out
  focused?: boolean; // the selected place has the screen to itself, so every other pin fades back
  onPressPlace: (placeId: string) => void;
  onPressGroup: (group: MapGroup) => void;
  onPressMap?: () => void; // a tap on the map itself, away from the pins
  onViewDetails: (placeId: string) => void; // used by the fallback list
  // The map came to rest. `byUser` is false when it was this component that moved it.
  onRegionSettled?: (region: MapRegion, details: { byUser: boolean; zoom: number }) => void;
  // What the screen covers. Moves keep places clear of it, and the map's own
  // logo and legal link stay visible above it.
  insets?: MapInsets;
  // The map fills the screen, up under the status bar (the Map tab), rather
  // than sitting in a page (the Profile map).
  fullScreen?: boolean;
  showsUserLocation?: boolean; // the blue dot; only once location permission is granted
};

// How long a camera move takes on Android (Apple Maps sets its own pace):
// a little longer the further it zooms, so a big zoom stays easy to follow.
function moveDuration(fromZoom: number | undefined, toZoom: number) {
  const change = fromZoom === undefined ? 0 : Math.abs(toZoom - fromZoom);
  return motion.duration.slow + Math.min(300, change * 30);
}

// Every move goes through animateToRegion with a region built for an exact
// zoom, so a zoom means the same thing on both platforms (and the same thing
// the pins are grouped by).
function animate(map: MapViewInstance, camera: MapCamera, fromZoom: number | undefined, width: number) {
  map.animateToRegion(regionForZoom(camera, camera.zoom, width), moveDuration(fromZoom, camera.zoom));
}

// Google Maps (Android) reports a region by its corners: its centre is the
// average of the top and bottom, and its width goes negative when it crosses
// the middle of the Pacific. This turns that into what Apple reports.
function fromGoogle(region: MapRegion): MapRegion {
  const longitudeDelta = region.longitudeDelta < 0 ? region.longitudeDelta + 360 : region.longitudeDelta;
  return mercatorCenter({ ...region, longitudeDelta });
}

export function PlacesMap({
  ref,
  places,
  initialCamera,
  selectedId = null,
  focused = false,
  onPressPlace,
  onPressGroup,
  onPressMap,
  onViewDetails,
  onRegionSettled,
  insets = NO_INSETS,
  fullScreen = false,
  showsUserLocation = false,
}: PlacesMapProps) {
  const mapRef = useRef<MapViewInstance>(null);
  // Apple Maps (iOS) puts the middle of the map in the middle of its safe
  // area, which on a full-screen map starts below the status bar: half the
  // bar's height lower than the middle of the view. Moves allow for it.
  const statusBar = useSafeAreaInsets().top;
  const middleDrop = Platform.OS === 'ios' && fullScreen ? statusBar / 2 : 0;
  // Whether a finger has touched the map since this component last moved it.
  // Every move a person makes starts with a touch, so a region change after
  // one is theirs, and one without is this component's own.
  const touched = useRef(false);
  // Where this component last sent the map, until a finger takes over. Moves
  // are measured from here, so they add up even while the map is on its way.
  const heading = useRef<MapCamera | null>(null);
  // A move asked for before the map had a size, made as soon as it has one.
  const queued = useRef<{ camera: MapCamera; from?: number } | null>(null);
  // Waiting to hear where this component's last move ended up.
  const arrival = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [size, setSize] = useState({ width: 0, height: 0 });
  const screenWidth = useWindowDimensions().width;
  const [region, setRegion] = useState<MapRegion | null>(null);
  const { top: insetTop, bottom: insetBottom } = insets;
  const { latitude: startLatitude, longitude: startLongitude, zoom: startZoom } = initialCamera;
  const start = { latitude: startLatitude, longitude: startLongitude };

  // Groups change only at whole zoom levels, so pinching within one leaves the pins alone.
  const zoom = region && size.width > 0 ? zoomFromRegion(region, size.width) : startZoom;
  const level = Math.max(0, Math.min(MAX_CLUSTER_ZOOM + 1, Math.floor(zoom)));

  const { pinsById, index } = usePins(places);
  const drawn = useDrawn(index, pinsById, level, selectedId);
  // Only what's on screen or near it, once the map has said where it is, and the picked place wherever it is.
  const nearby = region
    ? drawn.filter(
        (item) => item.selected || isNearRegion(item.kind === 'place' ? item.pin.coordinate : item.at, region, DRAW_MARGIN),
      )
    : drawn;

  // The screen's handlers change whenever its focus does. The markers get
  // ones that never change and call the screen's latest instead, so a card
  // swipe doesn't redraw every pin.
  const latest = useRef({ onPressPlace, onPressGroup, onRegionSettled });
  useLayoutEffect(() => {
    latest.current = { onPressPlace, onPressGroup, onRegionSettled };
  });
  const pressPlace = useCallback((placeId: string) => latest.current.onPressPlace(placeId), []);
  const pressGroup = useCallback((group: MapGroup) => latest.current.onPressGroup(group), []);

  // The map has come to rest at `next`.
  const settle = useCallback((next: MapRegion, zoom: number) => {
    if (arrival.current) clearTimeout(arrival.current);
    arrival.current = null;
    setRegion(next);
    latest.current.onRegionSettled?.(next, { byUser: touched.current, zoom });
  }, []);

  // Apple Maps (iOS) sometimes jumps rather than animating a long move, like
  // from one searched country to another, and react-native-maps then drops
  // the event that says where the map ended up. Without it the pins and
  // groups would stay worked out for where the map was. So each move of this
  // component's own notes where it's going, and if the map hasn't said where
  // it is by the time the move should be over, it's taken to be there.
  const expectArrival = useCallback(
    (camera: MapCamera, mapSize: { width: number; height: number }) => {
      if (arrival.current) clearTimeout(arrival.current);
      arrival.current = setTimeout(() => settle(regionForCamera(camera, mapSize), camera.zoom), ARRIVAL_TIMEOUT_MS);
    },
    [settle],
  );
  useEffect(
    () => () => {
      if (arrival.current) clearTimeout(arrival.current);
    },
    [],
  );

  useImperativeHandle(
    ref,
    () => {
      // Where the map is, or where it's heading if this component moved it.
      // Until it first comes to rest, it's still where it started.
      function now(): MapCamera | null {
        if (heading.current) return heading.current;
        if (!region) return { latitude: startLatitude, longitude: startLongitude, zoom: startZoom };
        return size.width > 0 ? cameraFromRegion(region, size.width) : null;
      }

      function moveTo(camera: MapCamera) {
        const from = now()?.zoom;
        heading.current = camera;
        touched.current = false;
        if (!mapRef.current || size.width === 0) {
          queued.current = { camera, from };
          return;
        }
        animate(mapRef.current, camera, from, size.width);
        expectArrival(camera, size);
      }

      function show(target: LatLng, options: { zoom?: number; minZoom?: number; insets?: MapInsets } = {}) {
        const covered = options.insets ?? { top: insetTop, bottom: insetBottom };
        const kept = options.zoom ?? now()?.zoom ?? options.minZoom;
        if (kept === undefined) return;
        const wanted = options.zoom === undefined && options.minZoom !== undefined ? Math.max(kept, options.minZoom) : kept;
        const zoomTo = Math.max(0, Math.min(MAX_CLUSTER_ZOOM + 2, wanted));
        // The camera aims a little below the place, by half the difference
        // between what's covered at the bottom and at the top, so the place
        // lands in the middle of what's left.
        const center = offsetByPixels(target, (covered.bottom - covered.top) / 2 + middleDrop, zoomTo);
        moveTo({ ...center, zoom: zoomTo });
      }

      return {
        camera: now,

        showPlace(placeId, options = {}) {
          const pin = pinsById.get(placeId);
          if (!pin) return;
          const alone = Math.min(apartZoom(index, [placeId]) + LEVEL_MARGIN, MAX_PLACE_ZOOM);
          show(pin.coordinate, { minZoom: Math.max(PLACE_ZOOM, alone), insets: options.insets });
        },

        showGroup(group, options = {}) {
          const covered = options.insets ?? { top: insetTop, bottom: insetBottom };
          // Places at the same spot never come apart: a look at the street they share.
          if (group.zoom === null) {
            show(group, { minZoom: PLACE_ZOOM, insets: covered });
            return;
          }
          const all = cameraToShowAll(
            group.ids.flatMap((id) => pinsById.get(id)?.coordinate ?? []),
            {
              width: size.width - KEEP_CLEAR * 2,
              height: size.height - covered.top - covered.bottom - KEEP_CLEAR * 2,
            },
          );
          if (!all) return;
          // As far in as they all fit, but no further than it takes to bring
          // them apart (or into a city, if that's further), and always far
          // enough for the group to split.
          const apart = apartZoom(index, group.ids) + LEVEL_MARGIN;
          const zoom = Math.max(group.zoom, Math.min(all.zoom, Math.max(apart, PLACE_ZOOM)));
          show(all, { zoom, insets: covered });
        },

        show,
        restore: moveTo,
        reveal(target, options = {}) {
          const at = now();
          if (!at || size.width === 0) return;
          const covered = options.insets ?? { top: insetTop, bottom: insetBottom };
          const point = screenPoint(target, at, size);
          const y = point.y + middleDrop;
          const inView =
            point.x >= KEEP_CLEAR &&
            point.x <= size.width - KEEP_CLEAR &&
            y >= covered.top + KEEP_CLEAR &&
            y <= size.height - covered.bottom - KEEP_CLEAR;
          if (!inView) show(target, { insets: covered });
        },
      };
    },
    [size, region, insetTop, insetBottom, middleDrop, startLatitude, startLongitude, startZoom, pinsById, index, expectArrival],
  );

  function layout(width: number, height: number) {
    setSize({ width, height });
    const waiting = queued.current;
    if (!waiting || width === 0 || !mapRef.current) return;
    queued.current = null;
    animate(mapRef.current, waiting.camera, waiting.from, width);
    expectArrival(waiting.camera, { width, height });
  }

  if (!MapView || !Marker) {
    return (
      <FlatList
        data={places}
        keyExtractor={(place) => place.id}
        contentContainerStyle={[
          styles.list,
          { paddingTop: insetTop + spacing.md, paddingBottom: insetBottom + spacing.md },
        ]}
        ListHeaderComponent={<Text style={styles.notice}>{"The map isn't available here, so here are the places."}</Text>}
        renderItem={({ item }) => <MapPlaceCard place={item} onPress={() => onViewDetails(item.id)} />}
      />
    );
  }

  return (
    <MapView
      ref={mapRef}
      style={styles.map}
      // Where the map starts. Google Maps (Android) takes the zoom as it is.
      // Apple Maps (iOS) would place its first camera by height above the
      // ground, which doesn't line up with zoom levels, so it gets the region
      // that shows the zoom across the map instead, as every move does. It
      // sets that region once it starts drawing, by when the map has
      // measured itself; until then the screen's width stands in.
      initialCamera={Platform.OS === 'android' ? { center: start, zoom: startZoom, heading: 0, pitch: 0 } : undefined}
      initialRegion={Platform.OS === 'ios' ? regionForZoom(start, startZoom, size.width || screenWidth) : undefined}
      // The quiet look: Apple's muted map on iOS, the paper style from theme.ts
      // on Android, always light (the app is light-only), and no shops or
      // compass competing with the photos. North stays up and the map stays
      // flat, so it's always easy to tell where you are.
      mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
      customMapStyle={Platform.OS === 'android' ? mapStyle : undefined}
      userInterfaceStyle="light"
      showsPointsOfInterests={false}
      showsCompass={false}
      showsMyLocationButton={false}
      toolbarEnabled={false}
      moveOnMarkerPress={false}
      rotateEnabled={false}
      pitchEnabled={false}
      showsUserLocation={showsUserLocation}
      // No mapPadding: Google Maps would move the camera's centre with it,
      // and the camera would aim differently on Android and iOS. Moves allow
      // for the screen's controls themselves (see `show`). Apple's legal link
      // sits above whatever covers the bottom, and never on the Maps logo.
      legalLabelInsets={
        Platform.OS === 'ios'
          ? { top: 0, right: 0, bottom: Math.max(insetBottom, APPLE_LOGO) + spacing.sm, left: spacing.md }
          : undefined
      }
      onLayout={(event) => layout(event.nativeEvent.layout.width, event.nativeEvent.layout.height)}
      // A finger on the map means whatever moves next is the person's doing.
      onTouchStart={() => {
        touched.current = true;
        heading.current = null;
        // The person's own moves always report where they end up.
        if (arrival.current) clearTimeout(arrival.current);
        arrival.current = null;
      }}
      onRegionChangeComplete={(reported) => {
        const next = Platform.OS === 'android' ? fromGoogle(reported) : reported;
        settle(next, size.width > 0 ? zoomFromRegion(next, size.width) : startZoom);
      }}
      onPress={onPressMap}
    >
      {nearby.map((item) =>
        item.kind === 'place' ? (
          <PlaceMarker
            key={item.key}
            pin={item.pin}
            selected={item.selected}
            faded={focused && !item.selected}
            onPress={pressPlace}
          />
        ) : (
          <GroupMarker key={item.key} item={item} faded={focused && !item.selected} onPress={pressGroup} />
        ),
      )}
    </MapView>
  );
}

// Each place's pin, and the groups they make at every zoom level (see
// map-geo.ts), worked out once whenever the places (or who you follow, or
// your interests) change. A place posted without a location has nowhere to
// go on the map, so it gets no pin.
function usePins(places: Place[]) {
  const friendUsernames = useFriendUsernames().data ?? NO_USERNAMES;
  const myTagSlugs = useMyTagSlugs();

  return useMemo(() => {
    const pins: Pin[] = [];
    for (const place of places) {
      const coordinate = coordinatesOf(place);
      if (!coordinate) continue;
      const guess = forYouRating(place, myTagSlugs);
      pins.push({
        place,
        coordinate,
        images: getMapPreviewImages(place, friendUsernames, PIN_PHOTOS),
        friend: friendsWhoPosted(place, friendUsernames).length > 0,
        strongMatch: guess.kind === 'rating' && guess.value >= STRONG_MATCH,
      });
    }
    const index = buildClusterIndex(
      pins.map((pin) => ({ id: pin.place.id, ...pin.coordinate, weight: (pin.friend ? 100 : 0) + pin.place.averageRating })),
      CLUSTER_RADIUS,
      { sameSpotMeters: SAME_SPOT_METERS },
    );
    return { pinsById: new Map(pins.map((pin) => [pin.place.id, pin])), index };
  }, [places, friendUsernames, myTagSlugs]);
}

// What's drawn at a zoom level. Each level's groups are made ready to draw
// once. The picked place is marked on whatever it's drawn as at this zoom,
// its own pin or the group it's in, so only that one marker changes when
// the pick does.
function useDrawn(
  index: ClusterIndex,
  pinsById: ReadonlyMap<string, Pin>,
  level: number,
  selectedId: string | null,
): Drawn[] {
  const clusters = useMemo(() => clustersAt(index, level), [index, level]);
  const drawn = useMemo(() => clusters.map((cluster) => drawnFor(cluster, pinsById)), [clusters, pinsById]);

  return useMemo(() => {
    const at = selectedId ? clusters.findIndex((cluster) => cluster.ids.includes(selectedId)) : -1;
    if (!selectedId || at === -1) return drawn;
    const marked = [...drawn];
    marked[at] = withPick(drawn[at], selectedId, pinsById);
    return marked;
  }, [clusters, drawn, selectedId, pinsById]);
}

// One group at one zoom level, ready to draw.
function drawnFor(cluster: Cluster, pinsById: ReadonlyMap<string, Pin>): Drawn {
  const members = cluster.ids.flatMap((id) => pinsById.get(id) ?? []);
  const [first] = members;
  if (members.length === 1) return { kind: 'place', key: first.place.id, pin: first, selected: false };

  const at = { latitude: cluster.latitude, longitude: cluster.longitude };
  return {
    kind: 'group',
    key: `group:${cluster.ids.join('|')}`,
    at,
    group: {
      ...at,
      ids: cluster.ids,
      zoom: cluster.expansionZoom === null ? null : Math.min(cluster.expansionZoom + LEVEL_MARGIN, MAX_CLUSTER_ZOOM + 1),
    },
    // Members come heaviest first, so a friend's photo ends up on top.
    images: frontPhotos(members),
    friend: members.some((pin) => pin.friend),
    count: members.length,
    selected: false,
    picked: null,
  };
}

// The pin the picked place is drawn on, marked. A group puts the picked
// place's photo in front, so the stack shows which of its places it is.
function withPick(item: Drawn, placeId: string, pinsById: ReadonlyMap<string, Pin>): Drawn {
  if (item.kind === 'place') return { ...item, selected: true };
  const members = item.group.ids.flatMap((id) => pinsById.get(id) ?? []);
  const picked = members.filter((pin) => pin.place.id === placeId);
  const rest = members.filter((pin) => pin.place.id !== placeId);
  return { ...item, selected: true, picked: picked[0]?.place.name ?? null, images: frontPhotos([...picked, ...rest]) };
}

// A group's two cards: the front photos of its first two places that have one.
function frontPhotos(pins: Pin[]): string[] {
  return pins.flatMap((pin) => (pin.images[0] ? [pin.images[0]] : [])).slice(0, PIN_PHOTOS);
}

// Google Maps (Android) draws each marker from a snapshot, retaken while
// `tracksViewChanges` is on. That's slow with many markers, so it stays on
// only until the photo has loaded, and for a moment after the pin's look
// changes (picked, or another photo in front). Apple Maps (iOS) shows
// markers as live views and ignores it, so there's nothing to keep track of there.
const useSnapshot = Platform.OS === 'android' ? useAndroidSnapshot : useLiveView;

const LIVE_VIEW = { tracking: false, onReady: () => {} };

function useLiveView(_look: string) {
  return LIVE_VIEW;
}

function useAndroidSnapshot(look: string) {
  const [ready, setReady] = useState(false);
  const [drawnLook, setDrawnLook] = useState(look);
  const changing = drawnLook !== look;

  useEffect(() => {
    if (!changing) return;
    const timer = setTimeout(() => setDrawnLook(look), 400);
    return () => clearTimeout(timer);
  }, [changing, look]);

  // A photo that never loads shouldn't keep the marker redrawing forever.
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => setReady(true), 3000);
    return () => clearTimeout(timer);
  }, [ready]);

  return { tracking: !ready || changing, onReady: () => setReady(true) };
}

type PinMarkerProps = Omit<ComponentProps<typeof MapPin>, 'onReady'> & {
  coordinate: LatLng;
  label: string;
  onPress: () => void;
};

// The marker around a pin: centred on its spot, faded as a whole on Android
// (so its snapshot needn't be retaken), and a tap that stops at the pin
// instead of reaching the map underneath.
function PinMarker({ coordinate, label, onPress, ...look }: PinMarkerProps) {
  const snapshot = useSnapshot(`${look.selected ? 'picked' : 'resting'} ${look.images[0] ?? ''}`);
  if (!Marker) return null;

  return (
    <Marker
      coordinate={coordinate}
      anchor={CENTER}
      zIndex={look.selected ? 2 : 1}
      opacity={Platform.OS === 'android' && look.faded ? FADED_OPACITY : 1}
      tracksViewChanges={snapshot.tracking}
      onPress={(event) => {
        event.stopPropagation(); // so the map's own onPress doesn't fire too
        onPress();
      }}
      accessibilityLabel={label}
    >
      <MapPin {...look} onReady={snapshot.onReady} />
    </Marker>
  );
}

// Markers only redraw when their own pin changes, not every time the map does.
const PlaceMarker = memo(function PlaceMarker({
  pin,
  selected,
  faded,
  onPress,
}: {
  pin: Pin;
  selected: boolean;
  faded: boolean;
  onPress: (placeId: string) => void;
}) {
  const { place } = pin;
  const label = [place.name, `rated ${place.averageRating.toFixed(1)}`, pin.friend ? 'a friend posted here' : null]
    .filter(Boolean)
    .join(', ');

  return (
    <PinMarker
      coordinate={pin.coordinate}
      label={label}
      onPress={() => onPress(place.id)}
      images={pin.images}
      rating={place.averageRating}
      friend={pin.friend}
      strongMatch={pin.strongMatch}
      selected={selected}
      faded={faded}
    />
  );
});

const GroupMarker = memo(function GroupMarker({
  item,
  faded,
  onPress,
}: {
  item: Extract<Drawn, { kind: 'group' }>;
  faded: boolean;
  onPress: (group: MapGroup) => void;
}) {
  const including = item.picked ? `, including ${item.picked}` : '';
  return (
    <PinMarker
      coordinate={item.at}
      label={`${item.count} places close together${including}. Zooms in.`}
      onPress={() => onPress(item.group)}
      images={item.images}
      count={item.count}
      friend={item.friend}
      selected={item.selected}
      faded={faded}
    />
  );
});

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
    fontSize: type.label,
    color: colors.textMuted,
  },
});
