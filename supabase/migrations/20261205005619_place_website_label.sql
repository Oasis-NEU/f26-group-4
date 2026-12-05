-- Save a place's website when someone posts it, and say what kind of link it is.
--
-- WHY: the new post form now has an optional "Website" box and a row of pills
-- for what the link is for (Booking / Reservations / General website / Other).
-- places.website already exists (core.sql), but nothing ever filled it in --
-- create_review() didn't read it -- and there was nowhere to put the kind.
--
-- TWO PARTS:
--   1. a website_label column on places, for the kind of link
--   2. create_review() reads website and website_label off the post it's given
--
-- The app already sends both keys. `post` is jsonb, so the extra keys have
-- been ignored harmlessly until now; once this is pushed they start landing.
--
-- NO RLS CHANGES: website_label is another column on places, which already has
-- its policies, and this adds no new table or function. No new grant is needed
-- either -- create_review()'s grant (core.sql) is unchanged, and the only new
-- thing it touches is a column on a table it already writes to.

-- 1. The kind of link ------------------------------------------------------

alter table public.places
  add column if not exists website_label text;

comment on column public.places.website_label is
  'What the website link is for: booking, reservations, general website, other. Null when unknown.';

-- Only the four the form offers, and null stays allowed because the box and
-- the pills are both optional.
alter table public.places
  drop constraint if exists places_website_label_check;

alter table public.places
  add constraint places_website_label_check
  check (website_label is null or website_label in ('booking', 'reservations', 'general website', 'other'));

-- 2. create_review() keeps them -------------------------------------------
--
-- Only the `insert into public.places` is different from the version in
-- 20261121211934_growable_suited_for_tags.sql; the rest is copied as it was so
-- the whole function is replaced in one piece.
--
-- The website is only set when the place is NEW. Letting every later poster
-- overwrite it would make the link whatever the most recent person typed, and
-- there's no way to tell a correction from a mistake. Editing a place's
-- website belongs on the place's own page, behind whoever may edit it.

create or replace function public.create_review(post jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_place uuid := nullif(post ->> 'place_id', '')::uuid;
  v_place_name text := nullif(trim(post ->> 'place_name'), '');
  v_city_name text := nullif(trim(post ->> 'city'), '');
  v_country text := nullif(trim(post ->> 'country'), '');
  v_rating int := (post ->> 'rating')::int;
  v_website text := nullif(trim(post ->> 'website'), '');
  v_website_label text := nullif(trim(post ->> 'website_label'), '');
  v_type text;
  v_tags text[];
  v_city text;
  v_review uuid;
  v_next_position int;
begin
  if v_user is null then
    raise exception 'Sign in to post.' using errcode = '42501';
  end if;
  if v_rating is null or v_rating not between 1 and 5 then
    raise exception 'Choose a rating from 1 to 5.' using errcode = '22023';
  end if;

  -- An http:// link is turned away rather than quietly saved. The app checks
  -- this too, but the app isn't the only thing that may call this.
  if v_website is not null and v_website not ilike 'https://%' then
    raise exception 'A website must be an https:// address.' using errcode = '22023';
  end if;

  -- A kind with no link is meaningless, so drop it.
  if v_website is null then
    v_website_label := null;
  end if;

  v_tags := private.collect_suited_for(post -> 'suited_for');

  if v_place is null then
    select pt.slug into v_type
    from public.place_types pt
    where lower(trim(post ->> 'place_type')) in (pt.slug, lower(pt.label));
    if v_type is null then
      raise exception 'Choose a place type.' using errcode = '22023';
    end if;
    if v_place_name is null or v_city_name is null or v_country is null then
      raise exception 'A new place needs a name, city and country.' using errcode = '22023';
    end if;

    select c.id into v_city
    from public.cities c
    where lower(c.name) = lower(v_city_name) and lower(c.country) = lower(v_country);
    if v_city is null then
      v_city := private.slugify(v_city_name || ' ' || v_country);
      insert into public.cities (id, name, country) values (v_city, v_city_name, v_country);
    end if;

    select p.id into v_place
    from public.places p
    where p.city_id = v_city and lower(p.name) = lower(v_place_name)
    order by p.created_at
    limit 1;
    if v_place is null then
      -- CHANGED: website and website_label are kept now.
      insert into public.places (
        name, place_type, suited_for, address, city_id, latitude, longitude, website, website_label
      )
      values (
        v_place_name, v_type, v_tags, coalesce(trim(post ->> 'address'), ''), v_city,
        (post ->> 'latitude')::double precision, (post ->> 'longitude')::double precision,
        v_website, v_website_label
      )
      returning id into v_place;
    end if;
  end if;

  insert into public.reviews (place_id, author_id, rating, body, suited_for)
  values (v_place, v_user, v_rating, nullif(trim(post ->> 'body'), ''), v_tags)
  on conflict (place_id, author_id) do update
    set rating = excluded.rating, body = excluded.body, suited_for = excluded.suited_for
  returning id into v_review;

  select coalesce(max(m.position) + 1, 0) into v_next_position
  from public.review_media m
  where m.review_id = v_review;

  insert into public.review_media (review_id, kind, path, caption, position)
  select v_review, 'photo', photo ->> 'path', nullif(trim(photo ->> 'caption'), ''), v_next_position + n::int - 1
  from jsonb_array_elements(coalesce(post -> 'media', '[]'::jsonb)) with ordinality as photos(photo, n)
  where coalesce(photo ->> 'path', '') <> '';

  return v_place;
end;
$$;
