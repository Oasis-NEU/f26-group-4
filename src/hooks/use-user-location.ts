// Where the phone is, for the Map's locate button and the distances on its
// cards. It asks for permission only when someone taps the button, never
// on its own, and it only ever asks for "while using the app".
import * as Location from 'expo-location';
import { useState } from 'react';

import type { LatLng } from '@/lib/map-geo';

export type LocateResult =
  | { kind: 'found'; coords: LatLng }
  | { kind: 'denied' } // the person said no, now or before
  | { kind: 'unavailable' }; // location services are off, or the phone couldn't get a fix

// A position from the last couple of minutes is close enough, and much faster.
const RECENT_ENOUGH_MS = 2 * 60 * 1000;

export function useUserLocation() {
  const [coords, setCoords] = useState<LatLng | null>(null);

  async function locate(): Promise<LocateResult> {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) return { kind: 'denied' };

      const position =
        (await Location.getLastKnownPositionAsync({ maxAge: RECENT_ENOUGH_MS })) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      const found = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      setCoords(found);
      return { kind: 'found', coords: found };
    } catch {
      return { kind: 'unavailable' };
    }
  }

  return { coords, locate };
}
