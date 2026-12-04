import { useEffect, useEffectEvent, useRef } from 'react';

import type { MapCamera } from '@/lib/map-geo';

// Calls `onChange` when `camera` really changes: another place or zoom, not
// just a new object with the same numbers. Not for the camera it starts with,
// which the map is already showing. For a camera worked out from data that
// loads or changes, like where a search wants the Map, or the fit of a
// profile's places.
export function useCameraChange(camera: MapCamera, onChange: (camera: MapCamera) => void) {
  const { latitude, longitude, zoom } = camera;
  const shown = useRef({ latitude, longitude, zoom });
  const change = useEffectEvent(onChange);

  useEffect(() => {
    const last = shown.current;
    if (last.latitude === latitude && last.longitude === longitude && last.zoom === zoom) return;
    shown.current = { latitude, longitude, zoom };
    change({ latitude, longitude, zoom });
  }, [latitude, longitude, zoom]);
}
