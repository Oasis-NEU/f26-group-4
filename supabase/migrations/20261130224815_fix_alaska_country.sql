-- Fix sample data: "Alaska" was added as a city in Albania. Alaska is in the
-- United States. (They sit next to each other in Upload's country picker:
-- typing "Al" offers Albania first.)
--
-- This is data, not schema. The row was added through the app, so it's only
-- on the shared project and isn't in any seed file. A city's id is made from
-- its name and country ('alaska-albania'), so rather than edit the row in
-- place and leave Albania in its id, this finds or makes the right city,
-- points everything at it, and removes the wrong one. The four columns that
-- point at a city are places.city_id, profiles.dream_trip_city_id and
-- profile_locations.home_city_id and status_city_id (20261108190649_core.sql).
--
-- It changes nothing on a database without the wrong row, like a fresh local
-- stack, and running it twice is the same as running it once.

do $$
declare
  v_wrong text;
  v_right text;
begin
  for v_wrong in
    select c.id from public.cities c
    where lower(trim(c.name)) = 'alaska' and lower(trim(c.country)) = 'albania'
  loop
    -- The right city, if someone has already added Alaska under the United States.
    select c.id into v_right from public.cities c
    where lower(trim(c.name)) = 'alaska' and lower(trim(c.country)) = 'united states';

    if v_right is null then
      v_right := private.slugify('Alaska United States');
      insert into public.cities (id, name, country, country_code, latitude, longitude, cover_path, created_by, created_at)
      select v_right, 'Alaska', 'United States', 'US', c.latitude, c.longitude, c.cover_path, c.created_by, c.created_at
      from public.cities c
      where c.id = v_wrong;
    end if;

    update public.places set city_id = v_right where city_id = v_wrong;
    update public.profiles set dream_trip_city_id = v_right where dream_trip_city_id = v_wrong;
    update public.profile_locations set home_city_id = v_right where home_city_id = v_wrong;
    update public.profile_locations set status_city_id = v_right where status_city_id = v_wrong;

    delete from public.cities where id = v_wrong;

    raise notice 'Moved city % to %', v_wrong, v_right;
  end loop;
end;
$$;
