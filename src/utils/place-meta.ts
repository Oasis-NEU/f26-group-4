import { formatDistance } from '@/lib/map-geo';
import type { Place } from '@/types/place';
import { getCountryFlag } from '@/utils/country-flags';
import { getTagEmoji } from '@/utils/tag-emoji';

// The line under a place's name on the Map's cards and preview:
// "🇨🇭 Geneva · ☕ cafe · 850 m away". The distance only shows once the
// phone's location is known.
export function placeMetaLine(place: Place, distance?: number): string {
  return [
    `${getCountryFlag(place.country)} ${place.city}`.trim(),
    `${getTagEmoji(place.placeType)} ${place.placeType}`.trim(),
    distance !== undefined ? formatDistance(distance) : null,
  ]
    .filter(Boolean)
    .join(' · ');
}
