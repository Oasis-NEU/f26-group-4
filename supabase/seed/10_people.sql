-- People: profiles, home and travel status, settings, interests and goals.
-- Sign-up already made each account's profiles, settings and profile_locations
-- rows, so this file updates them.
--
-- The story: Folake lives in Boston and is traveling in Paris. Her account is
-- friends-only and Kenji is her close friend. Kenji lives in Tokyo and is
-- planning Rome next month. Amara is new, at home in Lagos.
--
-- The background people write most of the other posts. Each has a home city
-- that matches where they post most, so their profiles make sense when
-- someone taps their name on a card.

update public.profiles set
  bio = 'Chasing good coffee and better views.',
  avatar_path = 'https://i.pravatar.cc/200?img=47',
  dream_trip_city_id = 'tokyo-jp',
  account_type = 'friends_only'
where id = seed.user('folake');

update public.profiles set
  bio = 'Tokyo. I travel for the food and take too many photos of it.',
  avatar_path = 'https://i.pravatar.cc/200?img=12'
where id = seed.user('kenji_travels');

update public.profiles set
  bio = 'New here!',
  avatar_path = 'https://i.pravatar.cc/200?img=32'
where id = seed.user('amara');

update public.profile_locations set
  home_city_id = 'boston-us',
  status_kind = 'traveling',
  status_city_id = 'paris-fr',
  status_until = current_date + 12,
  -- Close friends see the city and the dates; everyone else only the country.
  share_close_friends_country = true,
  share_close_friends_city = true,
  share_close_friends_dates = true,
  share_everyone_country = true,
  share_everyone_city = false,
  share_everyone_dates = false
where user_id = seed.user('folake');

update public.profile_locations set
  home_city_id = 'tokyo-jp',
  status_kind = 'planning',
  status_city_id = 'rome-it',
  status_month = date_trunc('month', current_date + interval '1 month')::date,
  share_close_friends_country = true,
  share_close_friends_city = true,
  share_close_friends_dates = true,
  share_everyone_country = true,
  share_everyone_city = false,
  share_everyone_dates = false
where user_id = seed.user('kenji_travels');

update public.profile_locations set
  home_city_id = 'lagos-ng'
where user_id = seed.user('amara');

-- Background people: a bio and a home city each.
update public.profiles p set bio = b.bio
from (values
  ('dgonzalez', 'Chilango. Tacos first, museums second, a boat on Sunday.'),
  ('s.whitfield', 'Weekend walker. I will travel for a good market or a long hill.'),
  ('j_okafor', 'Lagos. Out of office whenever I can be.'),
  ('anneke.v', 'Amsterdam. Museums when it rains, mountains when it doesn''t.'),
  ('l.ferreira', 'Lisboeta. Ask me where to watch the sunset.'),
  ('priya_n', 'Designer in New York. I rate cafés by their plug sockets.'),
  ('d.lindqvist', 'Swede in Geneva. Up a mountain most weekends.'),
  ('samir.aziz', 'Marrakech local. Happy to tell you where to eat.'),
  ('o_mbeki', 'Cape Town. Early hikes, cold swims.'),
  ('claire.dup', 'Parisienne. Gardens, galleries and long lunches.'),
  ('yuki_t', 'Kyoto. I know when the shrines are empty.'),
  ('f.adeyemi', 'Lagos to Berlin. Working from cafés, one city at a time.'),
  ('minji.k', 'Seoul. I plan trips around what I want to eat.'),
  ('arjun.m', 'Singapore by way of Mumbai. Hawker centres and old temples.'),
  ('bea.santos', 'Carioca. Beach in the morning, football at night.'),
  ('liam.chen', 'Vancouver. Mountains in winter, more mountains in summer.'),
  ('wanjiru.k', 'Nairobi. Wildlife photographer on weekends.')
) as b(username, bio)
where p.id = seed.user(b.username);

update public.profile_locations l set home_city_id = seed.city(h.city, h.country)
from (values
  ('dgonzalez', 'Mexico City', 'Mexico'),
  ('s.whitfield', 'London', 'United Kingdom'),
  ('j_okafor', 'Lagos', 'Nigeria'),
  ('anneke.v', 'Amsterdam', 'Netherlands'),
  ('l.ferreira', 'Lisbon', 'Portugal'),
  ('priya_n', 'New York', 'United States'),
  ('d.lindqvist', 'Geneva', 'Switzerland'),
  ('samir.aziz', 'Marrakech', 'Morocco'),
  ('o_mbeki', 'Cape Town', 'South Africa'),
  ('claire.dup', 'Paris', 'France'),
  ('yuki_t', 'Kyoto', 'Japan'),
  ('f.adeyemi', 'Berlin', 'Germany'),
  ('minji.k', 'Seoul', 'South Korea'),
  ('arjun.m', 'Singapore', 'Singapore'),
  ('bea.santos', 'Rio de Janeiro', 'Brazil'),
  ('liam.chen', 'Vancouver', 'Canada'),
  ('wanjiru.k', 'Nairobi', 'Kenya')
) as h(username, city, country)
where l.user_id = seed.user(h.username);

-- Background accounts exist to write reviews. Keep them out of Suggested
-- friends, so suggestions show the demo characters.
update public.settings set show_in_suggestions = false
where user_id in (
  seed.user('dgonzalez'), seed.user('s.whitfield'), seed.user('j_okafor'), seed.user('anneke.v'),
  seed.user('l.ferreira'), seed.user('priya_n'), seed.user('d.lindqvist'), seed.user('samir.aziz'),
  seed.user('o_mbeki'), seed.user('claire.dup'), seed.user('yuki_t'), seed.user('f.adeyemi'),
  seed.user('minji.k'), seed.user('arjun.m'), seed.user('bea.santos'), seed.user('liam.chen'), seed.user('wanjiru.k')
);

-- Interests. The "For you" rating needs at least three before it guesses
-- (src/lib/for-you-rating.ts), and compares them with each place's tags, so
-- the demo people have three or four that the places in 20_places.sql use.
insert into public.profile_interests (profile_id, interest_id)
select seed.user(i.username), seed.interest(i.slug)
from (values
  ('folake', 'hiking'), ('folake', 'photography'), ('folake', 'coffee'), ('folake', 'nature'),
  ('kenji_travels', 'food'), ('kenji_travels', 'photography'), ('kenji_travels', 'street-food'), ('kenji_travels', 'history'),
  ('amara', 'museums'), ('amara', 'hiking'), ('amara', 'art'),

  ('dgonzalez', 'food'), ('dgonzalez', 'art'), ('dgonzalez', 'history'),
  ('s.whitfield', 'hiking'), ('s.whitfield', 'food'), ('s.whitfield', 'nature'),
  ('j_okafor', 'adventure'), ('j_okafor', 'nature'), ('j_okafor', 'art'),
  ('anneke.v', 'museums'), ('anneke.v', 'art'), ('anneke.v', 'hiking'),
  ('l.ferreira', 'photography'), ('l.ferreira', 'food'), ('l.ferreira', 'beaches'),
  ('priya_n', 'coffee'), ('priya_n', 'food'), ('priya_n', 'photography'),
  ('d.lindqvist', 'hiking'), ('d.lindqvist', 'adventure'), ('d.lindqvist', 'nature'),
  ('samir.aziz', 'food'), ('samir.aziz', 'history'), ('samir.aziz', 'photography'),
  ('o_mbeki', 'hiking'), ('o_mbeki', 'beaches'), ('o_mbeki', 'adventure'),
  ('claire.dup', 'art'), ('claire.dup', 'museums'), ('claire.dup', 'food'),
  ('yuki_t', 'history'), ('yuki_t', 'photography'), ('yuki_t', 'nature'),
  ('f.adeyemi', 'coffee'), ('f.adeyemi', 'nightlife'), ('f.adeyemi', 'art'),
  ('minji.k', 'food'), ('minji.k', 'street-food'), ('minji.k', 'nightlife'),
  ('arjun.m', 'food'), ('arjun.m', 'history'), ('arjun.m', 'photography'),
  ('bea.santos', 'beaches'), ('bea.santos', 'adventure'), ('bea.santos', 'food'),
  ('liam.chen', 'hiking'), ('liam.chen', 'adventure'), ('liam.chen', 'coffee'),
  ('wanjiru.k', 'nature'), ('wanjiru.k', 'photography'), ('wanjiru.k', 'art')
) as i(username, slug)
on conflict do nothing;

-- This year's goals. Folake's reviews cover 4 countries so far (France, Italy,
-- Germany, the United States); Kenji has reviewed 9 places.
insert into public.travel_goals (user_id, year, metric, target) values
  (seed.user('folake'), extract(year from current_date)::smallint, 'countries', 5),
  (seed.user('kenji_travels'), extract(year from current_date)::smallint, 'places', 10)
on conflict do nothing;
