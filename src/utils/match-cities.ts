import type { ProfileCity } from '@/services/profile-cities';

// The cities whose name or country contains what's been typed.
//
//   matchCities(cities, 'france')  ->  Paris, Chamonix, Les Deux Alpes
//   matchCities(cities, 'par')     ->  Paris
//   matchCities(cities, '')        ->  all of them
//
// WHY THIS EXISTS. The city list is small and doesn't change, so the app asks
// the server for it ONCE and does the matching here, as you type. Asking the
// server per keystroke meant a round trip for every letter, and the results
// arriving a beat behind the box you were typing in.

export function matchCities(cities: ProfileCity[], query: string): ProfileCity[] {
  const text = query.trim().toLowerCase();

  if (text === '') {
    return cities;
  }

  return cities.filter(
    (city) => city.name.toLowerCase().includes(text) || city.country.toLowerCase().includes(text),
  );
}
