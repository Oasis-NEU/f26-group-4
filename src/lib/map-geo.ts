// Maths for the Map: how far apart two places are, where the camera should
// look, and which places sit close enough on screen to share one pin.
//
// No React and no network, so it runs on its own in tests/map-geo.test.cjs.
// Positions use Web Mercator, the projection Apple and Google maps draw with.

export type LatLng = { latitude: number; longitude: number };

// What the map reports after it moves (react-native-maps calls it a Region):
// the centre, and how many degrees the screen spans each way.
export type MapRegion = LatLng & { latitudeDelta: number; longitudeDelta: number };

// Where the map looks: the centre and a Google-style zoom (1 is the whole world).
export type MapCamera = LatLng & { zoom: number };

const EARTH_RADIUS_METERS = 6_371_000;
const MAX_LATITUDE = 85.05112878; // Web Mercator stops here
const TILE_SIZE = 256; // the whole world is 256 points wide at zoom 0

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

// How far apart the two furthest corners of a group of points are, in metres.
export function spanMeters(points: LatLng[]): number {
  if (points.length < 2) return 0;
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  return distanceMeters(
    { latitude: Math.min(...lats), longitude: Math.min(...lngs) },
    { latitude: Math.max(...lats), longitude: Math.max(...lngs) },
  );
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

// The same for a Google-style zoom, before the map has reported a region.
export function pixelsPerWorldAtZoom(zoom: number): number {
  return TILE_SIZE * Math.pow(2, zoom);
}

export type ClusterPoint = LatLng & { id: string; weight: number };
export type Cluster = LatLng & { ids: string[] };

// Groups places whose pins would overlap on screen.
//
// Places are visited heaviest first (a friend's place, then the best rated),
// and every place within `radius` screen points of one that's already been
// picked joins its group. So the heaviest place is the face of its group, and
// the group's pin sits on that place rather than wandering between them.
// `ids` comes back heaviest first too.
//
// It's a simple pass over every pair, which is plenty for a few hundred
// places. If the map ever holds thousands, swap in a library like supercluster.
// Places either side of the 180th meridian (the middle of the Pacific) are
// treated as far apart.
export function clusterPoints(points: ClusterPoint[], worldPixels: number, radius: number): Cluster[] {
  const placed = points
    .map((point) => ({ point, x: mercatorX(point.longitude) * worldPixels, y: mercatorY(point.latitude) * worldPixels }))
    .sort((a, b) => b.point.weight - a.point.weight || (a.point.id < b.point.id ? -1 : 1));

  const taken = new Set<string>();
  const clusters: Cluster[] = [];
  for (const seed of placed) {
    if (taken.has(seed.point.id)) continue;
    taken.add(seed.point.id);
    const ids = [seed.point.id];
    for (const other of placed) {
      if (taken.has(other.point.id)) continue;
      if (Math.hypot(seed.x - other.x, seed.y - other.y) < radius) {
        taken.add(other.point.id);
        ids.push(other.point.id);
      }
    }
    clusters.push({ ids, latitude: seed.point.latitude, longitude: seed.point.longitude });
  }
  return clusters;
}

// The centre that puts `point` `screenY` points down from the top of the map
// instead of in the middle, at the zoom `region` shows. The Map uses it to
// keep a selected pin clear of the cards along the bottom.
export function centerToShowPointAt(point: LatLng, region: MapRegion, mapHeight: number, screenY: number): LatLng {
  const top = mercatorY(region.latitude + region.latitudeDelta / 2);
  const bottom = mercatorY(region.latitude - region.latitudeDelta / 2);
  const worldPerPoint = (bottom - top) / mapHeight;
  const centerY = mercatorY(point.latitude) + (mapHeight / 2 - screenY) * worldPerPoint;
  return { latitude: latitudeFromMercatorY(centerY), longitude: point.longitude };
}

// A camera that shows every point: the middle of them, zoomed so they all
// fit. Points close together (or just one) get `tightZoom` instead, so one
// place doesn't fill the screen with streets.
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
