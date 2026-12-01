-- Each city's own banner photos: three photos from Pixabay, copied into our
-- storage the first time anyone needs that city, then kept for good. The
-- Dream trip and Auto profile banners use them (the destination-photo Edge
-- Function, and docs/data-layer.md, "Dream trip cover").
--
-- Why copies: Pixabay's photo links stop working after 24 hours, and its API
-- rules don't let apps keep using them -- "If you intend to use the images,
-- please download them to your server first" (pixabay.com/api/docs). A Dream
-- trip banner saved as a Pixabay link went blank the next day.
--
-- The files live in the public `media` bucket under cities/, a folder no user
-- can write to (every media policy is "your own folder"). Only the
-- destination-photo Edge Function writes them, with the service role, so
-- there are no insert, update or delete policies or grants for anyone else.
create table public.city_photos (
  city_id text not null references public.cities (id) on delete cascade,
  position smallint not null check (position between 1 and 3), -- 1 is the city's main photo
  storage_path text not null, -- in the media bucket, e.g. cities/<uuid>.jpg
  source_url text, -- the photo's page on Pixabay, to credit it
  created_at timestamptz not null default now(),
  primary key (city_id, position)
);

alter table public.city_photos enable row level security;

-- Anyone signed in can see any city's photos, the same as the cities themselves.
create policy "city_photos: read" on public.city_photos
  for select to authenticated using (true);

revoke all on public.city_photos from anon, authenticated;

grant select on public.city_photos to authenticated;

grant all on public.city_photos to service_role;

-- Dream trip banners saved as Pixabay links before this have stopped working.
-- Clearing them makes those banners show their dream trip city's first photo
-- (ProfileCover) instead of a dead link, without anyone picking again.
update public.profiles
  set cover_path = null
  where cover_is_dream_trip and cover_path like 'https://pixabay.com/%';
