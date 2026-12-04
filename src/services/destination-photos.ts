// A city's three photos, main photo first, for the profile banners and the
// "Dream trip" cover option (profile-cover.tsx, edit-cover-panel.tsx). Calls
// the destination-photo Edge Function, which holds the Pixabay API key
// server-side -- the app never sees it, only the photo URLs it hands back.
// Those are our own saved copies in storage, which never expire, so a URL
// from here is safe to keep as someone's banner.

import { supabase } from '@/lib/supabase';

export async function getDestinationPhotos(cityId: string): Promise<string[]> {
  const { data, error } = await supabase.functions.invoke('destination-photo', { body: { cityId } });
  if (error) throw error;
  return (data as { photos?: string[] } | null)?.photos ?? [];
}
