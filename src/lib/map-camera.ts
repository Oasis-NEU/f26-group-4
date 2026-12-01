// Where the Map should look to show a box, like a country from
// country-bounds.ts. Plain maths, no map library, so it can be tested.
//
// Zoom is Google's scale (what places-map.tsx's camera uses): at zoom 0 the
// whole world is 256pt wide, and each step in doubles that. So the zoom that
// fits a box is the one where the box, plus a margin, just fits the map on
// screen, across and down.

// [south, west, north, east] in degrees. east can be past 180 for a box that
// crosses the date line.
export type Bounds = [number, number, number, number];

export type CameraTarget = { latitude: number; longitude: number; zoom: number };

// The width and height of the map on screen, in points.
export type Viewport = { width: number; height: number };

const TILE_SIZE = 256;

// A little room around the box, so its edges don't touch the screen's.
const MARGIN = 1.25;

// Close enough to see a city-state, far enough to see the world.
const MIN_ZOOM = 1;
const MAX_ZOOM = 10;

// Web Mercator, the projection both map apps use: how far up the map a
// latitude sits. It stretches towards the poles, which is why a box's height
// is measured this way and not in plain degrees.
function mercatorY(latitude: number): number {
  const clamped = Math.max(-85, Math.min(85, latitude));
  const radians = (clamped * Math.PI) / 180;
  return Math.log(Math.tan(Math.PI / 4 + radians / 2));
}

function latitudeFromMercatorY(y: number): number {
  return (Math.atan(Math.sinh(y)) * 180) / Math.PI;
}

export function cameraForBounds([south, west, north, east]: Bounds, viewport: Viewport): CameraTarget {
  const lngSpan = Math.max(east - west, 0.001);
  const ySpan = Math.max(mercatorY(north) - mercatorY(south), 0.00001);

  // The zoom at which the box just fits across, and just fits down.
  const zoomAcross = Math.log2((viewport.width * 360) / (MARGIN * TILE_SIZE * lngSpan));
  const zoomDown = Math.log2((viewport.height * 2 * Math.PI) / (MARGIN * TILE_SIZE * ySpan));
  const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoomAcross, zoomDown));

  // The middle of the box as it's drawn, so it sits in the middle of the screen.
  const latitude = latitudeFromMercatorY((mercatorY(north) + mercatorY(south)) / 2);
  let longitude = (west + east) / 2;
  if (longitude > 180) longitude -= 360;

  return { latitude, longitude, zoom };
}
