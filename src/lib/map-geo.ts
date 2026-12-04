// Maths for the Map: how far apart two places are, which places sit close
// enough on screen to share a pin, which places are on screen, where the
// camera should look, and where Back should take it.
//
// No React and no network, so it runs on its own in tests/map-geo.test.cjs.
// Positions use Web Mercator, the projection Apple and Google maps draw with.

export type LatLng = { latitude: number; longitude: number };

// What the map reports after it moves (react-native-maps calls it a Region):
// the centre, and how many degrees the screen spans each way.
export type MapRegion = LatLng & { latitudeDelta: number; longitudeDelta: number };

// Where the map looks: the centre and a Google-style zoom (1 is the whole world).
export type MapCamera = LatLng & { zoom: number };

// Where a place is, or null if it was posted without a location (it then
// stays off the map and gets no card).
export function coordinatesOf(place: { latitude?: number; longitude?: number } | undefined): LatLng | null {
  return place?.latitude !== undefined && place.longitude !== undefined
    ? { latitude: place.latitude, longitude: place.longitude }
    : null;
}

const EARTH_RADIUS_METERS = 6_371_000;
const MAX_LATITUDE = 85.05112878; // Web Mercator stops here
const TILE_SIZE = 256; // the whole world is 256 points wide at zoom 0

// The most zoomed-in level places are grouped at. Past it every place has its own pin.
export const MAX_CLUSTER_ZOOM = 18;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

// Metres between two points, along the surface of the Earth.
export function distanceMeters(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLng = toRadians(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

// "850 m away", "1.2 km away", "68 km away".
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} m away`;
  const km = meters / 1000;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km away`;
}

// Mercator x and y, from 0 to 1 across the whole world. y grows southwards,
// the same way screen coordinates grow downwards.
export function mercatorX(longitude: number): number {
  return longitude / 360 + 0.5;
}

export function mercatorY(latitude: number): number {
  const sin = Math.sin(toRadians(Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, latitude))));
  return 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
}

export function latitudeFromMercatorY(y: number): number {
  return (360 / Math.PI) * Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) - 90;
}

// How many screen points the whole world spans at the zoom the map is showing.
export function pixelsPerWorld(region: MapRegion, mapWidth: number): number {
  const span = Math.min(360, Math.max(region.longitudeDelta, 1e-9));
  return (mapWidth * 360) / span;
}

// The same for a Google-style zoom.
export function pixelsPerWorldAtZoom(zoom: number): number {
  return TILE_SIZE * Math.pow(2, zoom);
}

// The zoom the map is showing, worked out from what it reports. Fractional:
// 9.5 is halfway between zoom 9 and zoom 10.
export function zoomFromRegion(region: MapRegion, mapWidth: number): number {
  return Math.log2(pixelsPerWorld(region, mapWidth) / TILE_SIZE);
}

// A region that shows `center` at `zoom` on a map `mapWidth` points wide. Its
// latitude span is kept small so the width decides the zoom when Apple or
// Google fit it to the screen; they fill in the height themselves. Using this
// for every camera move keeps zoom levels the same on both platforms, and the
// same as the ones the pins are grouped by.
export function regionForZoom(center: LatLng, zoom: number, mapWidth: number): MapRegion {
  const longitudeDelta = Math.min(360, (360 * mapWidth) / pixelsPerWorldAtZoom(zoom));
  return { ...center, longitudeDelta, latitudeDelta: longitudeDelta / 4 };
}

// The region a map `size` points big shows when it looks at `camera`: what
// the map would report once it got there.
export function regionForCamera(camera: MapCamera, size: { width: number; height: number }): MapRegion {
  const world = pixelsPerWorldAtZoom(camera.zoom);
  const middle = mercatorY(camera.latitude);
  const north = latitudeFromMercatorY(Math.max(0, middle - size.height / 2 / world));
  const south = latitudeFromMercatorY(Math.min(1, middle + size.height / 2 / world));
  return {
    latitude: camera.latitude,
    longitude: camera.longitude,
    latitudeDelta: north - south,
    longitudeDelta: Math.min(360, (360 * size.width) / world),
  };
}

// How far east of `fromLongitude` a longitude is, from -180 to 180, going the
// short way round the world.
export function longitudeOffset(longitude: number, fromLongitude: number): number {
  return ((((longitude - fromLongitude) % 360) + 540) % 360) - 180;
}

// The camera a region stands for: its centre and zoom.
export function cameraFromRegion(region: MapRegion, mapWidth: number): MapCamera {
  return { latitude: region.latitude, longitude: region.longitude, zoom: zoomFromRegion(region, mapWidth) };
}

// Google Maps (Android) reports a region's centre as the average of its top
// and bottom latitudes, which isn't the middle of the screen: Mercator
// stretches the map towards the poles. This finds the real middle, which
// matters when zoomed far out.
export function mercatorCenter(region: MapRegion): MapRegion {
  const north = mercatorY(region.latitude + region.latitudeDelta / 2);
  const south = mercatorY(region.latitude - region.latitudeDelta / 2);
  return { ...region, latitude: latitudeFromMercatorY((north + south) / 2) };
}

// Where a point is drawn, in screen points from the map's top-left corner,
// when the map's centre is at `camera`.
export function screenPoint(point: LatLng, camera: MapCamera, size: { width: number; height: number }) {
  const world = pixelsPerWorldAtZoom(camera.zoom);
  return {
    x: size.width / 2 + (longitudeOffset(point.longitude, camera.longitude) / 360) * world,
    y: size.height / 2 + (mercatorY(point.latitude) - mercatorY(camera.latitude)) * world,
  };
}

// The point `dy` screen points below `point` (above it when `dy` is negative)
// at `zoom`. The camera aims there to put `point` in the middle of the part of
// the map the screen's own controls aren't covering, instead of the middle of
// the whole map.
export function offsetByPixels(point: LatLng, dy: number, zoom: number): LatLng {
  const y = mercatorY(point.latitude) + dy / pixelsPerWorldAtZoom(zoom);
  return { latitude: latitudeFromMercatorY(Math.max(0, Math.min(1, y))), longitude: point.longitude };
}

// Each time the Map zooms in for you, it remembers where it was, so Back can
// return there. Once you've zoomed out by hand as far as one of those places,
// going back to it would zoom in instead, so it's forgotten.
export function stepsStillBehind<T extends { camera: MapCamera }>(steps: T[], zoom: number): T[] {
  let keep = steps.length;
  while (keep > 0 && steps[keep - 1].camera.zoom >= zoom - 0.25) keep--;
  return keep === steps.length ? steps : steps.slice(0, keep);
}

// Whether a point is on screen, or not far off it: within `margin` of the
// screen's size past each edge (0.2 = a fifth of the screen).
export function isNearRegion(point: LatLng, region: MapRegion, margin: number): boolean {
  const reach = 0.5 + margin;
  const nearLatitude = Math.abs(point.latitude - region.latitude) <= region.latitudeDelta * reach;
  if (region.longitudeDelta >= 360) return nearLatitude;
  return nearLatitude && Math.abs(longitudeOffset(point.longitude, region.longitude)) <= region.longitudeDelta * reach;
}

// ---------------------------------------------------------------------------
// Grouping places that would overlap
// ---------------------------------------------------------------------------
//
// The groups for every zoom level are worked out once, from the most
// zoomed-in level outwards: each level groups the level below it, never the
// places from scratch. So a group always splits into the groups it was made
// of as you zoom in, places never swap between groups, and the groups only
// change at whole zoom levels (pinching within a level leaves them alone).
// Places at the same spot share a pin however far in you zoom.
//
// This is how supercluster works too. It's a simple pass over every pair at
// each level, which is plenty for a few hundred places; if the map ever holds
// thousands, swap in supercluster itself. Places either side of the 180th
// meridian (the middle of the Pacific) are treated as far apart.

export type ClusterPoint = LatLng & { id: string; weight: number };

// The places sharing one pin at one zoom level.
export type Cluster = LatLng & {
  ids: string[]; // heaviest first, so a friend's place is the face of the group
  // Zooming in to this level splits the group up. Null if nothing ever does:
  // it's one place, or places at the same spot.
  expansionZoom: number | null;
};

type ClusterNode = {
  x: number; // Mercator, the middle of the places in it
  y: number;
  ids: string[];
  children: number[]; // where it came from in the level below (one more zoomed in)
};

export type ClusterIndex = { levels: ClusterNode[][]; maxZoom: number };

// `radius` is how close two pins' centres can get on screen, in points, before
// they share. Places closer together than `sameSpotMeters` never come apart.
// Heavier places (a friend's, then the best rated) lead each group.
export function buildClusterIndex(
  points: ClusterPoint[],
  radius: number,
  { maxZoom = MAX_CLUSTER_ZOOM, sameSpotMeters = 0 }: { maxZoom?: number; sameSpotMeters?: number } = {},
): ClusterIndex {
  const weights = new Map(points.map((point) => [point.id, point.weight]));
  const heaviestFirst = (a: string, b: string) => (weights.get(b) ?? 0) - (weights.get(a) ?? 0) || (a < b ? -1 : 1);
  const places: ClusterNode[] = [...points]
    .sort((a, b) => heaviestFirst(a.id, b.id))
    .map((point) => ({ x: mercatorX(point.longitude), y: mercatorY(point.latitude), ids: [point.id], children: [] }));

  const levels: ClusterNode[][] = [];
  // The most zoomed-in level: every place on its own, except places at the
  // same spot. (Its `children` point at the places themselves, which aren't kept.)
  let below = groupLevel(
    places,
    (lead, other) => sameSpotMeters > 0 && distanceMeters(pinOf(lead), pinOf(other)) < sameSpotMeters,
    heaviestFirst,
  );
  levels[maxZoom + 1] = below;
  for (let zoom = maxZoom; zoom >= 0; zoom--) {
    const reach = radius / pixelsPerWorldAtZoom(zoom);
    below = groupLevel(below, (lead, other) => (other.x - lead.x) ** 2 + (other.y - lead.y) ** 2 <= reach * reach, heaviestFirst);
    levels[zoom] = below;
  }
  return { levels, maxZoom };
}

// One level of groups: each group, heaviest first, takes in every one after
// it that's `near` and not already taken. The new group's pin sits in the
// middle of all its places, so a big group sits where most of them are.
function groupLevel(
  below: ClusterNode[],
  near: (lead: ClusterNode, other: ClusterNode) => boolean,
  heaviestFirst: (a: string, b: string) => number,
): ClusterNode[] {
  const taken = new Array<boolean>(below.length).fill(false);
  const level: ClusterNode[] = [];

  for (let i = 0; i < below.length; i++) {
    if (taken[i]) continue;
    taken[i] = true;
    const lead = below[i];
    const children = [i];
    for (let j = i + 1; j < below.length; j++) {
      if (!taken[j] && near(lead, below[j])) {
        taken[j] = true;
        children.push(j);
      }
    }

    if (children.length === 1) {
      level.push({ ...lead, children });
      continue;
    }
    let x = 0;
    let y = 0;
    const ids: string[] = [];
    for (const child of children) {
      const node = below[child];
      x += node.x * node.ids.length;
      y += node.y * node.ids.length;
      ids.push(...node.ids);
    }
    ids.sort(heaviestFirst);
    level.push({ x: x / ids.length, y: y / ids.length, ids, children });
  }
  return level;
}

// Where a group's pin sits.
function pinOf(node: ClusterNode): LatLng {
  return { latitude: latitudeFromMercatorY(node.y), longitude: (node.x - 0.5) * 360 };
}

// The groups to draw at a zoom. Fractional zooms use the level they're in.
export function clustersAt(index: ClusterIndex, zoom: number): Cluster[] {
  const level = Math.max(0, Math.min(index.maxZoom + 1, Math.floor(zoom)));
  return index.levels[level].map((node, i) => ({
    ...pinOf(node),
    ids: node.ids,
    expansionZoom: node.ids.length === 1 ? null : expansionZoom(index, level, i),
  }));
}

// The first level, zooming in from `level`, where the group falls apart, or
// null if it never does because its places are at the same spot.
function expansionZoom(index: ClusterIndex, level: number, i: number): number | null {
  let zoom = level;
  let at = i;
  while (zoom <= index.maxZoom) {
    const node = index.levels[zoom][at];
    if (node.children.length !== 1) return zoom + 1;
    at = node.children[0];
    zoom += 1;
  }
  return null;
}

// The first level at which the places in `ids` are as far apart as they'll
// get: each on a pin of its own, or sharing one only with places at the same
// spot. Zooming in further changes nothing for them.
export function apartZoom(index: ClusterIndex, ids: readonly string[]): number {
  // How many places share each place's pin at the most zoomed-in level.
  const finalShare = new Map<string, number>();
  for (const node of index.levels[index.maxZoom + 1]) {
    for (const id of node.ids) finalShare.set(id, node.ids.length);
  }
  const wanted = new Set(ids);
  for (let level = 0; level <= index.maxZoom; level++) {
    // Groups only ever split as you zoom in, so one that's down to the places
    // it will have in the end is done splitting.
    const apart = index.levels[level].every(
      (node) => node.ids.length === finalShare.get(node.ids[0]) || !node.ids.some((id) => wanted.has(id)),
    );
    if (apart) return level;
  }
  return index.maxZoom + 1;
}

// ---------------------------------------------------------------------------
// Fitting places on screen
// ---------------------------------------------------------------------------

// The camera that shows every point inside an area of the screen, `width` by
// `height` points: aimed at the middle of them, as far in as they all fit.
// Points at a single spot fit at any zoom, so their zoom is Infinity and the
// caller decides how far in is far enough. Null for no points.
export function cameraToShowAll(points: LatLng[], area: { width: number; height: number }): MapCamera | null {
  if (points.length === 0) return null;
  // Longitudes as a share of the world east of the first point, the short way
  // round, so places either side of the 180th meridian stay together.
  const from = points[0].longitude;
  const xs = points.map((point) => longitudeOffset(point.longitude, from) / 360);
  const ys = points.map((point) => mercatorY(point.latitude));
  const west = Math.min(...xs);
  const east = Math.max(...xs);
  const north = Math.min(...ys);
  const south = Math.max(...ys);
  // How wide the whole world can be drawn with every point still inside the area.
  const world = Math.min(Math.max(1, area.width) / (east - west), Math.max(1, area.height) / (south - north));
  return {
    latitude: latitudeFromMercatorY((north + south) / 2),
    longitude: longitudeOffset(from + ((west + east) / 2) * 360, 0),
    zoom: Math.log2(world / TILE_SIZE),
  };
}

// A rough camera for a set of places, for before the map has measured itself
// (where a country search or a profile's map starts): the middle of them,
// zoomed so they all fit. Points close together (or just one) get
// `tightZoom` instead, so one place doesn't fill the screen with streets.
export function cameraToFit(
  points: LatLng[],
  { minZoom = 3, maxZoom = 7, tightZoom = 5 }: { minZoom?: number; maxZoom?: number; tightZoom?: number } = {},
): MapCamera | null {
  if (points.length === 0) return null;
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const span = Math.max(maxLat - minLat, maxLng - minLng) * 1.6;
  const zoom = span < 1 ? tightZoom : Math.min(maxZoom, Math.max(minZoom, Math.log2(360 / span)));
  return { latitude: (minLat + maxLat) / 2, longitude: (minLng + maxLng) / 2, zoom };
}
