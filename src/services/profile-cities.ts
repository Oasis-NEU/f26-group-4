// The city list behind "Lives in", "Dream trip" and travel status in Edit
// profile: the `cities` table, the same one places use. Picked from a list
// instead of typed freely, because there's more than one city with a given name
// (e.g. more than one "Boston"); a city's id tells them apart.
//
// Named `profile-cities.ts` (not `cities.ts`) because src/services/cities.ts is
// the Explore page's view of the same table, with counts and covers.

import { currentUserId, supabase } from '@/lib/supabase';

export type ProfileCity = {
  id: string; // 'boston-us'
  name: string; // "Boston"
  country: string; // "United States" -- shown in full next to the name
  countryCode: string; // "US" -- 2-letter, for the flag; empty for cities people added
};

type CityRow = { id: string; name: string; country: string; country_code: string | null };

function toProfileCity(row: CityRow): ProfileCity {
  return { id: row.id, name: row.name, country: row.country, countryCode: row.country_code ?? '' };
}

// One city by its id, or null if there isn't one with that id.
export async function getProfileCity(id: string): Promise<ProfileCity | null> {
  const { data, error } = await supabase
    .from('cities')
    .select('id, name, country, country_code')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data ? toProfileCity(data) : null;
}

// A city's id from its name + country, for ProfileCover's "Auto" photo: the
// status only ever carries a city's name (TravelStatus), never its id, so
// this is the only way to turn "Rome, Italy" back into a real city row.
export async function getCityIdByName(name: string, country: string): Promise<string | null> {
  const { data, error } = await supabase.from('cities').select('id').ilike('name', name).ilike('country', country).maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

// Shared catalog cities plus the signed-in user’s custom additions.
// A custom profile destination is never suggested to another account.
export async function searchProfileCities(query: string): Promise<ProfileCity[]> {
  const me = await currentUserId();
  const { data, error } = await supabase.from('cities')
    .select('id, name, country, country_code')
    .or(`created_by.is.null,created_by.eq.${me}`)
    .order('name');
  if (error) throw error;

  const q = query.trim().toLowerCase();
  const cities = data.map(toProfileCity);
  if (!q) return cities;
  return cities.filter((city) => city.name.toLowerCase().includes(q) || city.country.toLowerCase().includes(q));
}

// Custom entries retain their creator; picker searches exclude other users’
// additions. City rows remain readable by id for profile display, not private data.
export async function addProfileCity(name: string, country: string): Promise<ProfileCity> {
  const me = await currentUserId();
  const cleanName = name.trim();
  const cleanCountry = country.trim();
  if (!cleanName || !cleanCountry) throw new Error('Enter a city and country.');
  // Escape user-entered % and _ so they are not wildcard matches.
  const lookup = () => supabase.from('cities')
    .select('id, name, country, country_code')
    .ilike('name', cleanName.replace(/[\\%_]/g, '\\$&'))
    .ilike('country', cleanCountry.replace(/[\\%_]/g, '\\$&'))
    .maybeSingle();
  const existing = await lookup();
  if (existing.error) throw existing.error;
  if (existing.data) return toProfileCity(existing.data);
  const { data, error } = await supabase.from('cities')
    .insert({ id: `custom-${me}-${encodeURIComponent(cleanName.toLowerCase())}-${encodeURIComponent(cleanCountry.toLowerCase())}`, name: cleanName, country: cleanCountry, created_by: me })
    .select('id, name, country, country_code').single();
  if (error?.code === '23505') {
    const retry = await lookup();
    if (retry.error) throw retry.error;
    if (retry.data) return toProfileCity(retry.data);
  }
  if (error) throw error;
  return toProfileCity(data);

}
