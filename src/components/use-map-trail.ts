import { useRef, useState, type RefObject } from 'react';

import type { PlacesMapHandle } from '@/components/places-map';
import { stepsStillBehind, type MapCamera } from '@/lib/map-geo';

// The way back out of a map that zooms in for you, for the Map and the
// Profile map. Before each zoom-in the screen calls `remember` with what it's
// showing; `back` takes the map to where it was and hands that back, for the
// screen to show again. Zooming out by hand past a remembered spot forgets
// it, since going back there would zoom in.

type Step<S> = { camera: MapCamera; state: S };

// A zoom-out smaller than this is the drift at the end of a pinch, not a zoom-out.
const ZOOM_OUT_SLACK = 0.1;

export function useMapTrail<S>(map: RefObject<PlacesMapHandle | null>) {
  const [steps, setSteps] = useState<Step<S>[]>([]);
  // The zoom the map last came to rest at. Only the next rest reads it, so
  // it isn't state: the screen doesn't redraw every time the map stops.
  const lastZoom = useRef<number | null>(null);

  return {
    canGoBack: steps.length > 0,

    // Notes where the map is, and what the screen is showing, before it zooms in.
    remember(state: S) {
      const camera = map.current?.camera();
      if (camera) setSteps((list) => [...list, { camera, state }]);
    },

    // Takes the map back to the last remembered spot and returns what the
    // screen showed there, or undefined if there's nowhere to go back to.
    back(): S | undefined {
      const step = steps[steps.length - 1];
      if (!step) return undefined;
      setSteps(steps.slice(0, -1));
      map.current?.restore(step.camera);
      return step.state;
    },

    // A fresh start, e.g. a new search.
    clear() {
      setSteps((list) => (list.length === 0 ? list : []));
    },

    // For the map's onRegionSettled.
    settled(zoom: number, byUser: boolean) {
      const before = lastZoom.current;
      lastZoom.current = zoom;
      if (byUser && before !== null && zoom < before - ZOOM_OUT_SLACK) {
        setSteps((list) => stepsStillBehind(list, zoom));
      }
    },
  };
}
