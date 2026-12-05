-- Saves and collections. Putting a place in a collection also saves it.
--
-- Folake is in Paris, so her France collection has the places she's lining
-- up there, and her private Someday list is mostly Japan (Tokyo is her dream
-- trip). Kenji's Italy in December is his Rome trip next month. Amara, who
-- likes museums, has started a list.

insert into public.collections (id, owner_id, parent_id, name, cover_path, is_private, created_at)
select seed.id('collection', c.key), seed.user(c.owner), case when c.parent is null then null else seed.id('collection', c.parent) end,
  c.name, c.cover, c.is_private, now() - c.age
from (values
  -- Parents first: a sub-collection's parent has to exist already.
  ('folake/europe-trip', 'folake', null, 'Europe Trip', 'seed/giardino-bardini-1.jpg', false, interval '90 days'),
  ('folake/france', 'folake', 'folake/europe-trip', 'France', 'seed/sacre-coeur-1.jpg', false, interval '89 days'),
  ('folake/italy', 'folake', 'folake/europe-trip', 'Italy', 'seed/trattoria-da-nino-1.jpg', false, interval '88 days'),
  ('folake/coffee-shops', 'folake', null, 'Coffee Shops', 'seed/mountain-peak-cafe-1.jpg', false, interval '60 days'),
  ('folake/someday', 'folake', null, 'Someday', null, true, interval '30 days'),
  ('kenji/italy-in-december', 'kenji_travels', null, 'Italy in December', 'seed/pantheon-rome-1.jpg', false, interval '14 days'),
  ('kenji/mexico-city', 'kenji_travels', null, 'Mexico City', null, false, interval '13 days'),
  ('amara/museums', 'amara', null, 'Museums to see', null, false, interval '5 days')
) as c(key, owner, parent, name, cover, is_private, age)
on conflict do nothing;

insert into public.collection_places (collection_id, place_id)
select seed.id('collection', cp.collection), seed.id('place', cp.place)
from (values
  ('folake/france', 'mountain-peak-cafe'),
  ('folake/france', 'les-deux-alpes-lookout'),
  ('folake/france', 'aiguille-du-midi'),
  ('folake/france', 'musee-de-l-orangerie'),
  ('folake/france', 'jardin-du-luxembourg'),
  ('folake/france', 'sacre-coeur'),
  ('folake/italy', 'trattoria-da-nino'),
  ('folake/italy', 'giardino-bardini'),
  ('folake/italy', 'pantheon-rome'),
  ('folake/coffee-shops', 'mountain-peak-cafe'),
  ('folake/coffee-shops', 'cafe-belle-rive'),
  ('folake/coffee-shops', 'pasteis-de-belem'),
  ('folake/someday', 'giardino-bardini'),
  ('folake/someday', 'fushimi-inari'),
  ('folake/someday', 'omoide-yokocho'),
  ('folake/someday', 'tsukiji-outer-market'),
  ('folake/someday', 'table-mountain'),
  ('kenji/italy-in-december', 'trattoria-da-nino'),
  ('kenji/italy-in-december', 'giardino-bardini'),
  ('kenji/italy-in-december', 'pantheon-rome'),
  ('kenji/italy-in-december', 'galleria-borghese'),
  ('kenji/italy-in-december', 'da-enzo-al-29'),
  ('kenji/mexico-city', 'museo-frida-kahlo'),
  ('kenji/mexico-city', 'xochimilco'),
  ('amara/museums', 'rijksmuseum'),
  ('amara/museums', 'tate-modern'),
  ('amara/museums', 'musee-de-l-orangerie'),
  ('amara/museums', 'museo-frida-kahlo')
) as cp(collection, place)
on conflict do nothing;

-- Saved but not in any collection, so the Saved page's loose section has something in it.
insert into public.saves (user_id, place_id)
select seed.user(s.username), seed.id('place', s.place)
from (values
  ('folake', 'kaffeehaus-nord'),
  ('folake', 'miradouro-senhora-do-monte'),
  ('kenji_travels', 'boulders-beach'),
  ('amara', 'table-mountain')
) as s(username, place)
on conflict do nothing;
