// A city's banner photos, for the "Dream trip" and Auto profile banners (see
// EditCoverPanel / ProfileCover). Called from the app as
// supabase.functions.invoke('destination-photo', { body: { cityId } }), and
// answers { photos: string[] }: up to three photo URLs, the first being the
// city's main photo.
//
// The photos are OUR copies. The first time anyone needs a city, this finds
// three photos on Pixabay, copies them into the public `media` bucket under
// cities/, and records them in the city_photos table
// (supabase/migrations/20261201054659_city_photos.sql). Every later request,
// from anyone, gets those same copies back, so a city's photos never change
// and never expire. Pixabay's own links stop working after 24 hours, and its
// rules don't let apps keep them ("If you intend to use the images, please
// download them to your server first", pixabay.com/api/docs) -- a banner saved
// as one went blank the next day.
//
// Pixabay's API key lives only here, as the PIXABAY_API_KEY secret
// (`supabase secrets set`, or supabase/functions/destination-photo/.env for
// local `supabase functions serve` -- gitignored, never committed). The app
// never sees it.
//
// Takes a cityId rather than a free-text search, and looks the city up in
// our own table, so a signed-in user can only ever get photos of a real city
// in the app -- not use this as an open, unlimited proxy onto Pixabay's API.
//
// withSupabase({ auth: 'user' }) only runs this for a signed-in user.
// supabaseAdmin uses the project's secret key from the function's
// environment, which is what lets it write to cities/ and city_photos (no
// user can); the key never goes in the app.
import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';

const PHOTOS_PER_CITY = 3;
const BUCKET = 'media';

type PixabayHit = { webformatURL: string; largeImageURL?: string; pageURL?: string };

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: 'Expected a JSON body with cityId.' }, { status: 400 });
    }
    const cityId = (body as { cityId?: unknown } | null)?.cityId;
    if (typeof cityId !== 'string' || !cityId) {
      return Response.json({ error: 'cityId is required.' }, { status: 400 });
    }

    const admin = ctx.supabaseAdmin;
    const storage = admin.storage.from(BUCKET);

    // This city's saved photos as public URLs, main photo first. Null if the
    // table can't be read (say, the city_photos migration hasn't run yet).
    async function savedPhotos(id: string): Promise<string[] | null> {
      const { data, error } = await admin
        .from('city_photos')
        .select('storage_path')
        .eq('city_id', id)
        .order('position');
      if (error) {
        console.error('destination-photo: reading city_photos failed', error);
        return null;
      }
      return (data as { storage_path: string }[]).map((row) => storage.getPublicUrl(row.storage_path).data.publicUrl);
    }

    // 1. Someone has already needed this city: hand back its photos.
    const saved = await savedPhotos(cityId);
    if (saved && saved.length > 0) {
      return Response.json({ photos: saved });
    }

    // 2. The first time: find photos of it on Pixabay.
    const { data: city, error: cityError } = await admin
      .from('cities')
      .select('name, country')
      .eq('id', cityId)
      .maybeSingle();
    if (cityError) {
      console.error('destination-photo: city lookup failed', cityError);
      return Response.json({ error: "Couldn't look up that city." }, { status: 500 });
    }
    if (!city) {
      return Response.json({ error: 'Unknown city.' }, { status: 404 });
    }

    const apiKey = Deno.env.get('PIXABAY_API_KEY');
    if (!apiKey) {
      console.error('destination-photo: PIXABAY_API_KEY is not set');
      return Response.json({ error: 'Photo search is not configured.' }, { status: 500 });
    }

    const params = new URLSearchParams({
      key: apiKey,
      q: `${city.name} ${city.country}`,
      image_type: 'photo',
      orientation: 'horizontal',
      safesearch: 'true',
      per_page: String(PHOTOS_PER_CITY),
    });

    let hits: PixabayHit[];
    try {
      const response = await fetch(`https://pixabay.com/api/?${params}`);
      if (!response.ok) {
        console.error('destination-photo: Pixabay returned', response.status, await response.text());
        return Response.json({ error: "Couldn't reach the photo service." }, { status: 502 });
      }
      const result = await response.json();
      hits = ((result.hits ?? []) as PixabayHit[]).slice(0, PHOTOS_PER_CITY);
    } catch (error) {
      console.error('destination-photo: Pixabay request failed', error);
      return Response.json({ error: "Couldn't reach the photo service." }, { status: 502 });
    }

    // Pixabay's links are fine to show right now, just not to keep. They're
    // the answer when there's nowhere to keep copies yet.
    const pixabayLinks = hits.map((hit) => hit.webformatURL);
    if (saved === null || hits.length === 0) {
      return Response.json({ photos: pixabayLinks });
    }

    // 3. Copy each photo into our storage, in Pixabay's order. The larger
    // size, because a banner is as wide as the phone. One that fails to copy
    // is skipped.
    const rows: { city_id: string; position: number; storage_path: string; source_url: string | null }[] = [];
    for (const hit of hits) {
      try {
        const image = await fetch(hit.largeImageURL ?? hit.webformatURL);
        if (!image.ok) {
          console.error('destination-photo: downloading a photo returned', image.status);
          continue;
        }
        const contentType = image.headers.get('content-type') ?? 'image/jpeg';
        const extension = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
        const path = `cities/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await storage.upload(path, await image.arrayBuffer(), { contentType });
        if (uploadError) {
          console.error('destination-photo: storing a photo failed', uploadError);
          continue;
        }
        rows.push({ city_id: cityId, position: rows.length + 1, storage_path: path, source_url: hit.pageURL ?? null });
      } catch (error) {
        console.error('destination-photo: copying a photo failed', error);
      }
    }

    // 4. Record them. If two people open the same new city at the same
    // moment, both copy photos, and the table keeps whichever set lands
    // first; reading back below gives both of them that same set.
    if (rows.length > 0) {
      const { error: insertError } = await admin
        .from('city_photos')
        .upsert(rows, { onConflict: 'city_id,position', ignoreDuplicates: true });
      if (insertError) console.error('destination-photo: saving city_photos failed', insertError);
    }

    const stored = await savedPhotos(cityId);
    return Response.json({ photos: stored && stored.length > 0 ? stored : pixabayLinks });
  }),
};
