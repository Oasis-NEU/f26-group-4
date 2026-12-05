-- Places, reviews and review photos: what Explore, the Map and Place details show.
--
-- Places don't belong to an account, so they're upserted by key: running this
-- again replaces them instead of adding copies. Their city is looked up by name
-- and country (seed.city), since 05_cities.sql may have found one someone added.
-- A place is dated an hour before its first review, so Explore (newest place
-- first) follows when each place was first posted.
--
-- Photos are files in supabase/seed/photos/, from Wikimedia Commons under free
-- licences. photos/CREDITS.md says who took each one and under which licence.
-- Places are real; the people and their reviews are made up.

insert into public.places
  (id, name, place_type, suited_for, address, city_id, latitude, longitude, website, cover_path, description, ai_summary, is_verified, created_at)
select seed.id('place', p.key), p.name, p.type, p.tags, p.address, seed.city(p.city, p.country), p.lat, p.lng,
  p.website, p.cover, p.description, p.summary, p.verified, now() - p.age
from (values
  -- Chamonix, France
  ('mountain-peak-cafe', 'Mountain Peak Café', 'cafe', array['solo', 'skiers', 'remote work', 'coffee'],
    '123 Alpine Road, Chamonix', 'Chamonix', 'France', 45.9237, 6.8694, null, 'seed/mountain-peak-cafe-1.jpg',
    'A cozy café at the base of the slopes with great coffee and a view of Mont Blanc.',
    'Visitors keep mentioning the view and the coffee. It gets busy right after the lifts open, so most people suggest going early.',
    true, interval '160 days 1 hour'),
  ('aiguille-du-midi', 'Aiguille du Midi', 'excursion', array['adventure', 'photography', 'skiers'],
    '100 Place de l’Aiguille du Midi, 74400 Chamonix-Mont-Blanc', 'Chamonix', 'France', 45.87861, 6.88722, 'https://www.montblancnaturalresort.com', 'seed/aiguille-du-midi-1.jpg',
    'A cable car from Chamonix up to 3,842 m, with Mont Blanc right in front of you.',
    'Check the webcams before you buy: a cloudy day means paying for fog. Go up early, bring warm layers whatever the season, and take the stairs at the top slowly.',
    true, interval '298 days 1 hour'),

  -- Les Deux Alpes, France
  ('les-deux-alpes-lookout', 'Les Deux Alpes Lookout', 'excursion', array['adventure', 'skiers', 'photography', 'hiking'],
    'Route du Belvédère, Les Deux Alpes', 'Les Deux Alpes', 'France', 45.011, 6.122, null, 'seed/les-deux-alpes-lookout-2.jpg',
    'A viewpoint above the treeline. Best just after sunrise, before the lifts get busy.',
    'Everyone says the same thing: go at sunrise. The walk up takes about forty minutes and gets crowded by mid-morning.',
    true, interval '296 days 1 hour'),

  -- Geneva, Switzerland
  ('cafe-belle-rive', 'Café Belle Rive', 'cafe', array['solo', 'remote work', 'coffee'],
    '8 Quai du Mont Blanc, Geneva', 'Geneva', 'Switzerland', 46.2093, 6.149, null, 'seed/cafe-belle-rive-1.jpg',
    'Quiet in the mornings, with plug sockets at most tables.',
    'A reliable spot to work from in the morning. People mention the lake view and the plug sockets, and that it fills up at lunch.',
    true, interval '116 days 1 hour'),

  -- Florence, Italy
  ('trattoria-da-nino', 'Trattoria da Nino', 'restaurant', array['groups', 'families', 'food'],
    'Via Garibaldi 14, Florence', 'Florence', 'Italy', 43.7735, 11.244, null, 'seed/trattoria-da-nino-1.jpg',
    'Family-run, cash only, no bookings after 8pm.',
    'Reviews agree on two things: bring cash, and come before eight. The back room is quieter if you are in a group.',
    true, interval '180 days 1 hour'),
  ('giardino-bardini', 'Giardino Bardini', 'garden', array['solo', 'couples', 'photography', 'nature'],
    'Costa San Giorgio 2, Florence', 'Florence', 'Italy', 43.7637, 11.2582, null, 'seed/giardino-bardini-1.jpg',
    'Terraced garden with a view back over the river. Quietest on weekday mornings.',
    'Quieter than the gardens closer to the centre. Most people recommend a weekday morning, and say the climb up is steeper than it looks. The wisteria tunnel flowers in April and May.',
    true, interval '226 days 1 hour'),
  ('uffizi', 'Uffizi Gallery', 'museum', array['art', 'museums', 'history'],
    'Piazzale degli Uffizi 6, 50122 Firenze', 'Florence', 'Italy', 43.76779, 11.25531, 'https://www.uffizi.it', 'seed/uffizi-1.jpg',
    'Botticelli, Leonardo and Caravaggio in a long U-shaped gallery by the Arno.',
    'Book a slot. The Botticelli rooms are the busiest, and the café terrace looks over the Palazzo Vecchio.',
    true, interval '66 days 1 hour'),

  -- Berlin, Germany
  ('kaffeehaus-nord', 'Kaffeehaus Nord', 'cafe', array['solo', 'remote work', 'budget', 'coffee'],
    'Nordstraße 44, Berlin', 'Berlin', 'Germany', 52.532, 13.383, null, 'seed/kaffeehaus-nord-1.jpg',
    'Big tables, cheap filter coffee, no music.',
    'Cheap, plain and quiet. People come here to work and say the big shared tables are the whole appeal.',
    false, interval '170 days 1 hour'),
  ('tempelhofer-feld', 'Tempelhofer Feld', 'sport', array['friends', 'families', 'budget'],
    'Tempelhofer Damm, 12101 Berlin', 'Berlin', 'Germany', 52.476, 13.395, null, 'seed/tempelhofer-feld-1.jpg',
    'The old Tempelhof airport, now a park. The runways are for cycling, skating and kites.',
    'Huge and flat, so it''s windy: people kite-skate and fly kites on the runways. Rent a bike or bring skates. There is almost no shade, so take water in summer.',
    true, interval '190 days 1 hour'),

  -- Paris, France
  ('musee-de-l-orangerie', 'Musée de l''Orangerie', 'museum', array['art', 'museums', 'solo', 'couples'],
    'Jardin des Tuileries, Place de la Concorde, 75001 Paris', 'Paris', 'France', 48.86385, 2.32254, 'https://www.musee-orangerie.fr', 'seed/musee-de-l-orangerie-1.jpg',
    'Monet''s Water Lilies, in two oval rooms built for them at the edge of the Tuileries.',
    'People come for the two oval rooms of Water Lilies and say to give them time. The lower floor is quieter, and most suggest a weekday morning or the last hour before closing.',
    true, interval '1 day 7 hours'),
  ('shakespeare-and-company', 'Shakespeare and Company', 'other', array['solo', 'budget', 'history'],
    '37 Rue de la Bûcherie, 75005 Paris', 'Paris', 'France', 48.8525, 2.34694, 'https://shakespeareandcompany.com', 'seed/shakespeare-and-company-1.jpg',
    'An English-language bookshop across the river from Notre-Dame, with a reading room upstairs.',
    'The queue outside is mostly people taking photos, and it moves quickly. Upstairs is where people stay. Ask at the till and they will stamp the book you buy.',
    true, interval '241 days 1 hour'),
  ('jardin-du-luxembourg', 'Jardin du Luxembourg', 'garden', array['families', 'couples', 'budget', 'nature'],
    'Rue de Médicis, 75006 Paris', 'Paris', 'France', 48.84694, 2.33722, 'https://jardin.senat.fr', 'seed/jardin-du-luxembourg-2.jpg',
    'The Senate''s garden: green metal chairs, the Medici Fountain, and toy sailboats on the pond.',
    'Free, and big enough to find a quiet chair even on a sunny weekend. Families mention the toy boats on the Grand Bassin; everyone else mentions the Medici Fountain.',
    true, interval '201 days 1 hour'),
  ('sacre-coeur', 'Basilique du Sacré-Cœur', 'landmark', array['photography', 'couples', 'budget'],
    '35 Rue du Chevalier de la Barre, 75018 Paris', 'Paris', 'France', 48.88665, 2.34295, 'https://www.sacre-coeur-montmartre.com', 'seed/sacre-coeur-1.jpg',
    'The white basilica at the top of Montmartre, with one of the best free views over Paris.',
    'Go early: by mid-morning the steps are full. The basilica is free; the climb up the dome costs extra and is worth it on a clear day.',
    true, interval '5 days 1 hour'),
  ('cafe-de-flore', 'Café de Flore', 'cafe', array['coffee', 'couples', 'history'],
    '172 Boulevard Saint-Germain, 75006 Paris', 'Paris', 'France', 48.85413, 2.33261, 'https://cafedeflore.fr', 'seed/cafe-de-flore-1.jpg',
    'A Saint-Germain café since the 1880s, where Sartre and de Beauvoir used to write.',
    'Expensive, and everyone agrees that''s not the point: you''re paying for the terrace and the people-watching. The hot chocolate gets mentioned more than the coffee.',
    true, interval '200 days 1 hour'),
  ('louvre', 'Musée du Louvre', 'museum', array['art', 'museums', 'history'],
    'Rue de Rivoli, 75001 Paris', 'Paris', 'France', 48.86061, 2.33764, 'https://www.louvre.fr', 'seed/louvre-1.jpg',
    'The world''s most visited museum, from the Mona Lisa to the Winged Victory, under I. M. Pei''s glass pyramid.',
    'Book a time slot and pick a wing; you can''t see it all. The Mona Lisa room is a crush, so go there first or last.',
    true, interval '70 days 1 hour'),
  ('eiffel-tower', 'Eiffel Tower', 'landmark', array['photography', 'couples', 'families'],
    'Champ de Mars, 5 Avenue Anatole France, 75007 Paris', 'Paris', 'France', 48.85837, 2.29448, 'https://www.toureiffel.paris', 'seed/eiffel-tower-1.jpg',
    'Paris''s iron tower, 330 m tall, sparkling for five minutes every hour after dark.',
    'Book the summit ahead, or take the stairs to the second floor to skip the queue. The best photos are from Trocadéro.',
    true, interval '300 days 1 hour'),

  -- Boston, United States
  ('boston-public-library', 'Boston Public Library', 'landmark', array['remote work', 'solo', 'budget', 'history'],
    '700 Boylston Street, Boston, MA', 'Boston', 'United States', 42.34944, -71.07806, 'https://www.bpl.org', 'seed/boston-public-library-1.jpg',
    'The McKim Building on Copley Square: Bates Hall''s green lamps, and a courtyard with a fountain.',
    'Free, quiet and beautiful. People work in Bates Hall and take breaks in the courtyard. The good seats go by mid-morning.',
    true, interval '97 days 1 hour'),
  ('fenway-park', 'Fenway Park', 'sport', array['friends', 'groups', 'families'],
    '4 Jersey Street, Boston, MA 02215', 'Boston', 'United States', 42.34639, -71.09778, 'https://www.mlb.com/redsox/ballpark', 'seed/fenway-park-1.jpg',
    'Home of the Red Sox since 1912, and the Green Monster in left field.',
    'Even people who don''t follow baseball say to go once. The bleachers are the cheapest seats and the most fun, and tours run on days without a game.',
    true, interval '183 days 1 hour'),

  -- New York, United States
  ('the-high-line', 'The High Line', 'garden', array['solo', 'couples', 'photography', 'budget'],
    'Gansevoort Street to West 34th Street, New York, NY', 'New York', 'United States', 40.7483, -74.005, 'https://www.thehighline.org', 'seed/the-high-line-1.jpg',
    'A park on an old elevated railway, running a mile and a half up Manhattan''s West Side.',
    'Free, and best early, before the crowds. Most people walk it from Gansevoort Street north to Hudson Yards and stop in Chelsea Market on the way.',
    true, interval '228 days 1 hour'),
  ('katzs-delicatessen', 'Katz''s Delicatessen', 'restaurant', array['friends', 'groups', 'food'],
    '205 East Houston Street, New York, NY 10002', 'New York', 'United States', 40.72233, -73.98742, 'https://katzsdelicatessen.com', 'seed/katzs-delicatessen-1.jpg',
    'A Lower East Side deli, open since 1888. Pastrami on rye, cut by hand.',
    'Order the pastrami on rye and share it: it''s huge. Hold on to the ticket you get at the door, because you need it to leave. Lines are shortest mid-afternoon.',
    true, interval '260 days 1 hour'),
  ('brooklyn-bridge', 'Brooklyn Bridge', 'landmark', array['photography', 'solo', 'budget'],
    'Brooklyn Bridge Promenade, New York, NY 10038', 'New York', 'United States', 40.7057, -73.9964, null, 'seed/brooklyn-bridge-1.jpg',
    'The 1883 bridge''s raised walkway, from City Hall Park across the East River to DUMBO.',
    'Start on the Brooklyn side so the Manhattan skyline is ahead of you the whole way. Sunrise is the only quiet time; by ten it is packed.',
    true, interval '4 days 1 hour'),
  ('central-park', 'Central Park', 'garden', array['nature', 'families', 'budget', 'friends'],
    'Central Park, New York, NY', 'New York', 'United States', 40.78286, -73.96536, 'https://www.centralparknyc.org', 'seed/central-park-1.jpg',
    '843 acres in the middle of Manhattan: the Mall, Bethesda Terrace, Bow Bridge and the Reservoir.',
    'Free, and different every season. Rent a rowboat at the Loeb Boathouse, or just walk from the Mall to Bow Bridge.',
    true, interval '227 days 1 hour'),

  -- London, United Kingdom
  ('borough-market', 'Borough Market', 'other', array['food', 'street-food', 'friends', 'couples'],
    '8 Southwark Street, London SE1 1TL', 'London', 'United Kingdom', 51.50546, -0.09104, 'https://boroughmarket.org.uk', 'seed/borough-market-1.jpg',
    'London''s oldest food market, under the railway arches by London Bridge.',
    'Come hungry and graze rather than sit down. Weekday mornings are calmer; Saturdays are packed. People keep mentioning the cheese toasties and the scallops.',
    true, interval '120 days 1 hour'),
  ('tate-modern', 'Tate Modern', 'museum', array['art', 'museums', 'solo', 'budget'],
    'Bankside, London SE1 9TG', 'London', 'United Kingdom', 51.5076, -0.0994, 'https://www.tate.org.uk/visit/tate-modern', 'seed/tate-modern-1.jpg',
    'Modern art in a former power station on the Thames. The collection is free.',
    'The collection is free and big enough for a whole afternoon. Start with whatever is in the Turbine Hall, then go up: the higher floors are quieter on weekdays.',
    true, interval '171 days 1 hour'),
  ('monmouth-coffee', 'Monmouth Coffee', 'cafe', array['coffee', 'solo', 'budget'],
    '2 Park Street, London SE1 9AB', 'London', 'United Kingdom', 51.50534, -0.09141, 'https://www.monmouthcoffee.co.uk', 'seed/monmouth-coffee-1.jpg',
    'A coffee roaster with a small shop at the edge of Borough Market, and a queue out of the door most mornings.',
    'The queue moves fast. People mention the filter coffee and the bread and jam on the counter, and that there''s hardly anywhere to sit.',
    true, interval '250 days 1 hour'),
  ('british-museum', 'British Museum', 'museum', array['history', 'museums', 'budget', 'families'],
    'Great Russell Street, London WC1B 3DG', 'London', 'United Kingdom', 51.51943, -0.12696, 'https://www.britishmuseum.org', 'seed/british-museum-1.jpg',
    'Free entry to the Rosetta Stone, the Parthenon sculptures and two million years of history, around a glass-roofed court.',
    'Free, enormous and best in small doses: pick two or three rooms. The Great Court roof is worth a look on its own.',
    true, interval '150 days 1 hour'),

  -- Barcelona, Spain
  ('sagrada-familia', 'Sagrada Família', 'landmark', array['photography', 'couples', 'families', 'history'],
    'Carrer de Mallorca 401, 08013 Barcelona', 'Barcelona', 'Spain', 41.40363, 2.17436, 'https://sagradafamilia.org', 'seed/sagrada-familia-1.jpg',
    'Gaudí''s basilica, still being finished. Inside, a forest of stone columns lit by stained glass.',
    'Book a timed ticket ahead; it sells out. Most people say the inside matters more than the towers, and that late afternoon is when the stained glass is at its best.',
    true, interval '182 days 1 hour'),
  ('bunkers-del-carmel', 'Bunkers del Carmel', 'excursion', array['friends', 'photography', 'budget'],
    'Carrer de Marià Labèrnia, 08032 Barcelona', 'Barcelona', 'Spain', 41.4194, 2.16174, null, 'seed/bunkers-del-carmel-1.jpg',
    'Old anti-aircraft gun sites on the Turó de la Rovira, with a view all the way round the city.',
    'Free, and best at sunset, when it''s busy but friendly. The walk up from the bus stop is short and steep. Bring water and something to sit on.',
    true, interval '300 days 1 hour'),
  ('la-boqueria', 'Mercat de la Boqueria', 'other', array['food', 'street-food', 'friends'],
    'La Rambla 91, 08001 Barcelona', 'Barcelona', 'Spain', 41.38167, 2.17164, null, 'seed/la-boqueria-1.jpg',
    'Barcelona''s big covered market off La Rambla, with fruit stalls at the front and tapas counters further in.',
    'The front stalls are for tourists; walk to the back for the counters locals eat at. Closed on Sundays.',
    true, interval '212 days 1 hour'),

  -- Lisbon, Portugal
  ('pasteis-de-belem', 'Pastéis de Belém', 'cafe', array['food', 'budget', 'families', 'coffee'],
    'Rua de Belém 84–92, 1300-085 Lisboa', 'Lisbon', 'Portugal', 38.69752, -9.20318, 'https://pasteisdebelem.pt', 'seed/pasteis-de-belem-1.jpg',
    'The bakery that has made pastéis de nata to the same recipe since 1837.',
    'The takeaway queue outside moves fast, but the tables inside rarely have a wait. Eat them warm with cinnamon and icing sugar, and see the Jerónimos Monastery next door.',
    true, interval '170 days 1 hour'),
  ('miradouro-senhora-do-monte', 'Miradouro da Senhora do Monte', 'excursion', array['couples', 'photography', 'budget'],
    'Largo Monte, Graça, Lisboa', 'Lisbon', 'Portugal', 38.71918, -9.13277, null, 'seed/miradouro-senhora-do-monte-1.jpg',
    'Lisbon''s highest viewpoint, up in Graça, looking across to the castle, the river and the bridge.',
    'The best sunset view in the city, people say, and quieter than the viewpoints lower down. Tram 28 stops nearby, but the walk up through Graça is part of it.',
    true, interval '3 days 1 hour'),

  -- Rome, Italy
  ('pantheon-rome', 'Pantheon', 'landmark', array['history', 'solo', 'photography'],
    'Piazza della Rotonda, 00186 Roma', 'Rome', 'Italy', 41.89861, 12.47694, null, 'seed/pantheon-rome-1.jpg',
    'A temple nearly two thousand years old, now a church, with its oculus open to the sky.',
    'It''s quick to see, so people fit it in between other things. Entry has a small fee now; book ahead at weekends. If it rains, go anyway: the rain falls straight through the oculus.',
    true, interval '243 days 1 hour'),
  ('galleria-borghese', 'Galleria Borghese', 'museum', array['art', 'museums', 'couples'],
    'Piazzale Scipione Borghese 5, 00197 Roma', 'Rome', 'Italy', 41.91417, 12.49222, null, 'seed/galleria-borghese-1.jpg',
    'Bernini sculptures and Caravaggio paintings in a villa in the middle of the Borghese gardens.',
    'Entry is by timed slot and they sell out, so book ahead. Two hours goes quickly. People single out Bernini''s Apollo and Daphne, and say to walk the gardens afterwards.',
    true, interval '230 days 1 hour'),
  ('da-enzo-al-29', 'Da Enzo al 29', 'restaurant', array['food', 'couples', 'friends'],
    'Via dei Vascellari 29, 00153 Roma', 'Rome', 'Italy', 41.88837, 12.47778, null, 'seed/da-enzo-al-29-1.jpg',
    'A tiny trattoria in Trastevere, known for carbonara, cacio e pepe and the queue outside.',
    'Expect to queue, and get there before it opens if you can. The carbonara and the cacio e pepe come up again and again, and so does the tiramisù.',
    false, interval '151 days 1 hour'),
  ('colosseum', 'Colosseum', 'landmark', array['history', 'photography', 'families'],
    'Piazza del Colosseo, 00184 Roma', 'Rome', 'Italy', 41.89021, 12.49223, null, 'seed/colosseum-1.jpg',
    'Rome''s great amphitheatre, nearly two thousand years old, with tickets that include the Forum and the Palatine Hill.',
    'Book timed tickets ahead and do the Forum and Palatine afterwards. The underground tours sell out fastest.',
    true, interval '244 days 1 hour'),

  -- Tokyo, Japan
  ('tsukiji-outer-market', 'Tsukiji Outer Market', 'other', array['food', 'street-food', 'friends'],
    'Tsukiji 4-chome, Chuo City, Tokyo', 'Tokyo', 'Japan', 35.66541, 139.77066, 'https://www.tsukiji.or.jp', 'seed/tsukiji-outer-market-1.jpg',
    'Narrow lanes of stalls selling sushi, tamagoyaki and knives, by the site of the old fish market.',
    'Go for breakfast: many stalls close by early afternoon, and lots are shut on Sundays and some Wednesdays. People mention the tamagoyaki on sticks and the grilled scallops.',
    true, interval '150 days 1 hour'),
  ('senso-ji', 'Sensō-ji', 'landmark', array['history', 'photography', 'families'],
    '2-3-1 Asakusa, Taito City, Tokyo 111-0032', 'Tokyo', 'Japan', 35.71477, 139.79668, 'https://www.senso-ji.jp', 'seed/senso-ji-1.jpg',
    'Tokyo''s oldest temple, through the Kaminarimon gate and up the Nakamise shopping street.',
    'Crowded by day, calm and lit up after dark, when the grounds stay open. Nakamise''s snacks are the other reason people come.',
    true, interval '200 days 1 hour'),
  ('omoide-yokocho', 'Omoide Yokocho', 'restaurant', array['nightlife', 'food', 'friends'],
    '1-2 Nishi-Shinjuku, Shinjuku City, Tokyo', 'Tokyo', 'Japan', 35.69305, 139.69912, null, 'seed/omoide-yokocho-1.jpg',
    'A narrow alley of tiny yakitori bars next to Shinjuku Station, smoky and loud after dark.',
    'Most bars seat six to ten, so go in twos. Some charge a small cover. People love the alley itself more than any one bar.',
    true, interval '114 days 1 hour'),

  -- Kyoto, Japan
  ('fushimi-inari', 'Fushimi Inari Taisha', 'landmark', array['hiking', 'photography', 'history'],
    '68 Fukakusa Yabunouchicho, Fushimi Ward, Kyoto 612-0882', 'Kyoto', 'Japan', 34.96714, 135.77267, 'https://inari.jp', 'seed/fushimi-inari-1.jpg',
    'Thousands of vermilion torii gates up the side of Mount Inari. Free, and open day and night.',
    'The crowds stay near the bottom: climb past the Yotsutsuji crossing and the paths empty out. It is free and always open, so early morning or after dark is best.',
    true, interval '130 days 1 hour'),
  ('arashiyama-bamboo-grove', 'Arashiyama Bamboo Grove', 'garden', array['photography', 'couples', 'nature'],
    'Sagaogurayama Tabuchiyamacho, Ukyo Ward, Kyoto', 'Kyoto', 'Japan', 35.01703, 135.67135, null, 'seed/arashiyama-bamboo-grove-1.jpg',
    'A short path through towering bamboo in western Kyoto, next to Tenryū-ji.',
    'Shorter than the photos suggest and busy from 8am, so come at sunrise. Pair it with Tenryū-ji''s garden next door.',
    true, interval '129 days 1 hour'),
  ('nishiki-market', 'Nishiki Market', 'other', array['food', 'street-food', 'history'],
    'Nishikikoji-dori, Nakagyo Ward, Kyoto', 'Kyoto', 'Japan', 35.00502, 135.76487, null, 'seed/nishiki-market-1.jpg',
    'A narrow covered street of about 130 food stalls, known as Kyoto''s kitchen.',
    'Go late morning, eat by the stall rather than while walking, and try the tamagoyaki and the pickles.',
    true, interval '149 days 1 hour'),

  -- Seoul, South Korea
  ('gwangjang-market', 'Gwangjang Market', 'restaurant', array['street-food', 'food', 'budget', 'friends'],
    '88 Changgyeonggung-ro, Jongno District, Seoul', 'Seoul', 'South Korea', 37.57003, 126.99981, null, 'seed/gwangjang-market-1.jpg',
    'One of Seoul''s oldest markets. Come for mung bean pancakes, mayak gimbap and yukhoe at the counters.',
    'Sit at a stall and point. Bindaetteok (mung bean pancakes) and mayak gimbap are the classics. Cheap, and best on a weekday evening.',
    true, interval '62 days 1 hour'),
  ('gyeongbokgung', 'Gyeongbokgung Palace', 'landmark', array['history', 'photography', 'families'],
    '161 Sajik-ro, Jongno District, Seoul', 'Seoul', 'South Korea', 37.57961, 126.97704, 'https://royal.khs.go.kr', 'seed/gyeongbokgung-1.jpg',
    'The main royal palace of the Joseon dynasty, with the mountains behind it.',
    'Entry is free if you wear a hanbok, so many people rent one nearby. Catch the changing of the guard at the main gate, and save time for the pavilion on the pond.',
    true, interval '200 days 1 hour'),

  -- Bangkok, Thailand
  ('wat-arun', 'Wat Arun', 'landmark', array['photography', 'history'],
    '158 Thanon Wang Doem, Bangkok Yai, Bangkok 10600', 'Bangkok', 'Thailand', 13.74374, 100.48889, null, 'seed/wat-arun-1.jpg',
    'The Temple of Dawn, its central spire covered in porcelain, on the Thonburi bank of the river.',
    'Take the cross-river ferry from Tha Tien; it costs almost nothing. It is best seen from across the river at sunset. Cover shoulders and knees.',
    true, interval '160 days 1 hour'),
  ('jay-fai', 'Raan Jay Fai', 'restaurant', array['food', 'street-food'],
    '327 Maha Chai Road, Phra Nakhon, Bangkok', 'Bangkok', 'Thailand', 13.75266, 100.50487, null, 'seed/jay-fai-1.jpg',
    'A street-side kitchen with a Michelin star, where Jay Fai cooks crab omelettes over charcoal in ski goggles.',
    'Expect a long wait, or book ahead. The crab omelette is the dish, and it isn''t cheap for street food. Watching her cook is half the show.',
    true, interval '200 days 1 hour'),

  -- Mexico City, Mexico
  ('museo-frida-kahlo', 'Museo Frida Kahlo', 'museum', array['art', 'museums', 'history'],
    'Londres 247, Del Carmen, Coyoacán, 04100 Ciudad de México', 'Mexico City', 'Mexico', 19.35512, -99.16252, 'https://www.museofridakahlo.org.mx', 'seed/museo-frida-kahlo-1.jpg',
    'The Casa Azul in Coyoacán, where Frida Kahlo was born and died, kept much as she left it.',
    'Tickets are sold online by time slot and sell out days ahead. It is small, so an hour is enough; spend the rest of the day in Coyoacán.',
    true, interval '205 days 1 hour'),
  ('xochimilco', 'Xochimilco', 'excursion', array['groups', 'friends', 'nature'],
    'Embarcadero Nuevo Nativitas, Xochimilco, Ciudad de México', 'Mexico City', 'Mexico', 19.24758, -99.09822, null, 'seed/xochimilco-1.jpg',
    'Painted trajinera boats on the old canals, with mariachis and food boats drifting past.',
    'Best with a group: you rent the whole boat, so split it. Agree the price per hour before you get on. Weekends are a party; weekdays are calmer.',
    true, interval '175 days 1 hour'),
  ('los-cocuyos', 'Los Cocuyos', 'restaurant', array['street-food', 'food', 'budget', 'nightlife'],
    'Bolívar 56, Centro, Ciudad de México', 'Mexico City', 'Mexico', 19.43105, -99.13935, null, 'seed/los-cocuyos-1.jpg',
    'A tiny late-night taquería in the Centro Histórico, cooking suadero and campechanos in one big pan.',
    'Stand at the counter, order suadero or campechano, and eat over the pan. Open until the early hours, which is the best time to go.',
    true, interval '60 days 1 hour'),
  ('museo-de-antropologia', 'Museo Nacional de Antropología', 'museum', array['history', 'museums', 'families'],
    'Avenida Paseo de la Reforma, Chapultepec, Ciudad de México', 'Mexico City', 'Mexico', 19.426, -99.18629, null, 'seed/museo-de-antropologia-1.jpg',
    'Mexico''s ancient cultures under one roof in Chapultepec, from the Aztec Sun Stone to Maya tombs, around a courtyard with a giant umbrella fountain.',
    'Too big for one visit. Make time for the Mexica (Aztec) hall and the Maya rooms. Closed on Mondays.',
    true, interval '204 days 1 hour'),

  -- Cape Town, South Africa
  ('table-mountain', 'Table Mountain', 'excursion', array['hiking', 'adventure', 'photography', 'nature'],
    'Tafelberg Road, Cape Town 8001', 'Cape Town', 'South Africa', -33.9628, 18.4098, 'https://www.tablemountain.net', 'seed/table-mountain-1.jpg',
    'Cape Town''s flat-topped mountain. Hike up Platteklip Gorge or ride the rotating cable car.',
    'Start early and check the wind: the cable car stops when it is gusty, and the cloud can roll in fast. Platteklip is steep but direct, about two hours up.',
    true, interval '210 days 1 hour'),
  ('boulders-beach', 'Boulders Beach', 'excursion', array['families', 'beaches', 'photography', 'nature'],
    'Kleintuin Road, Simon''s Town, Cape Town 7995', 'Cape Town', 'South Africa', -34.19728, 18.45115, null, 'seed/boulders-beach-1.jpg',
    'A sheltered beach between granite boulders, home to a colony of African penguins.',
    'The boardwalks get you close to the penguins, and Boulders Beach itself lets you swim near them. Go early, and pair it with the drive to Cape Point.',
    true, interval '109 days 1 hour'),
  ('kirstenbosch', 'Kirstenbosch', 'garden', array['nature', 'families', 'hiking'],
    'Rhodes Drive, Newlands, Cape Town', 'Cape Town', 'South Africa', -33.98752, 18.43278, null, 'seed/kirstenbosch-1.jpg',
    'South Africa''s national botanical garden on the slopes of Table Mountain, with a canopy walkway called the Boomslang.',
    'Go on a weekday morning, walk the Boomslang, and bring a picnic for the summer concerts. Skeleton Gorge starts here, a steep way up Table Mountain.',
    true, interval '60 days 1 hour'),
  ('zeitz-mocaa', 'Zeitz MOCAA', 'museum', array['art', 'museums', 'photography'],
    'V&A Waterfront, Silo District, Cape Town', 'Cape Town', 'South Africa', -33.90848, 18.42272, 'https://zeitzmocaa.museum', 'seed/zeitz-mocaa-1.jpg',
    'Contemporary African art in an old grain silo at the V&A Waterfront, carved into a cathedral-like atrium.',
    'The building is as much the draw as the art. Allow two hours.',
    true, interval '100 days 1 hour'),

  -- Marrakech, Morocco
  ('jardin-majorelle', 'Jardin Majorelle', 'garden', array['photography', 'couples', 'art', 'nature'],
    'Rue Yves Saint Laurent, Marrakech 40090', 'Marrakech', 'Morocco', 31.64167, -8.00306, 'https://www.jardinmajorelle.com', 'seed/jardin-majorelle-1.jpg',
    'Cactus, bamboo and cobalt-blue walls: a garden restored by Yves Saint Laurent.',
    'Small and very photogenic, so it gets crowded. Book a timed ticket online and come at opening. The Berber Museum inside is worth the extra ticket.',
    true, interval '230 days 1 hour'),
  ('jemaa-el-fnaa', 'Jemaa el-Fnaa', 'other', array['street-food', 'nightlife', 'history'],
    'Jemaa el-Fnaa, Medina, Marrakech', 'Marrakech', 'Morocco', 31.62588, -7.98908, null, 'seed/jemaa-el-fnaa-1.jpg',
    'Marrakech''s main square: snake charmers by day, smoky food stalls and musicians by night.',
    'Come at dusk when the food stalls set up. Agree prices first, keep a hand on your bag, and watch from a rooftop café.',
    true, interval '231 days 1 hour'),

  -- Lagos, Nigeria
  ('nike-art-gallery', 'Nike Art Gallery', 'museum', array['art', 'museums', 'solo'],
    '2 Oba Yekini Elegushi Road, Lekki Phase 1, Lagos', 'Lagos', 'Nigeria', 6.4315, 3.4819, null, 'seed/nike-art-gallery-1.jpg',
    'Four floors of Nigerian art, from adire textiles to paintings, collected by Nike Davies-Okundaye.',
    'Free to walk around, and easy to spend two hours in. Staff are happy to talk you through the work. If you are buying, prices are negotiable.',
    true, interval '130 days 1 hour'),
  ('lekki-conservation-centre', 'Lekki Conservation Centre', 'excursion', array['adventure', 'nature', 'families', 'hiking'],
    'Km 19 Lekki–Epe Expressway, Lekki, Lagos', 'Lagos', 'Nigeria', 6.4364, 3.5356, null, 'seed/lekki-conservation-centre-1.jpg',
    'A nature reserve in Lekki with one of Africa''s longest canopy walkways.',
    'Come early, before the heat, and pay for the canopy walk. It is high and it sways, so not for everyone. The monkeys and the quiet are what people remember.',
    true, interval '4 days 1 hour'),
  ('terra-kulture', 'Terra Kulture', 'restaurant', array['food', 'art', 'friends'],
    '1376 Tiamiyu Savage Street, Victoria Island, Lagos', 'Lagos', 'Nigeria', 6.42958, 3.42073, null, 'seed/terra-kulture-1.jpg',
    'An arts centre in Victoria Island with a gallery, a theatre and a Nigerian restaurant.',
    'Come for lunch and stay for whatever''s on. People mention the jollof and the plays at the Terra Arena.',
    true, interval '131 days 1 hour'),

  -- Reykjavik, Iceland
  ('hallgrimskirkja', 'Hallgrímskirkja', 'landmark', array['photography', 'history', 'budget'],
    'Hallgrímstorg 1, 101 Reykjavík', 'Reykjavik', 'Iceland', 64.14194, -21.92667, 'https://www.hallgrimskirkja.is', 'seed/hallgrimskirkja-1.jpg',
    'Reykjavík''s tallest church, with a lift up the tower to a view over the coloured roofs.',
    'The church is free; the tower lift costs a little and is worth it on a clear day. It does not run during services, so check the times.',
    true, interval '200 days 1 hour'),

  -- Rio de Janeiro, Brazil
  ('sugarloaf-mountain', 'Sugarloaf Mountain', 'excursion', array['couples', 'photography', 'nature'],
    'Av. Pasteur 520, Urca, Rio de Janeiro', 'Rio de Janeiro', 'Brazil', -22.94861, -43.15722, 'https://bondinho.com.br', 'seed/sugarloaf-mountain-1.jpg',
    'Two cable cars up to the peak at the mouth of Guanabara Bay, with Christ the Redeemer across the city.',
    'Go up an hour before sunset and stay for the city lights. Queues for the way down build after dark. The first hop, to Morro da Urca, can also be walked.',
    true, interval '320 days 1 hour'),
  ('maracana', 'Maracanã', 'sport', array['friends', 'groups', 'history'],
    'Avenida Presidente Castelo Branco, Maracanã, Rio de Janeiro', 'Rio de Janeiro', 'Brazil', -22.91216, -43.23015, null, 'seed/maracana-1.jpg',
    'Rio''s giant football stadium, built for the 1950 World Cup. Flamengo and Fluminense play here.',
    'Go to a Flamengo or Fluminense game for the noise. The stadium tour runs on days without a match.',
    true, interval '240 days 1 hour'),
  ('christ-the-redeemer', 'Christ the Redeemer', 'landmark', array['photography', 'history', 'couples'],
    'Parque Nacional da Tijuca, Alto da Boa Vista, Rio de Janeiro', 'Rio de Janeiro', 'Brazil', -22.95192, -43.21049, null, 'seed/christ-the-redeemer-1.jpg',
    'The statue of Christ on top of Corcovado, 700 m above Rio, reached by a little train through the forest.',
    'Take the first train up to beat the crowds and the cloud. If the top is clouded over, come back another day.',
    true, interval '141 days 1 hour'),

  -- Sydney, Australia
  ('bondi-to-coogee-walk', 'Bondi to Coogee Walk', 'excursion', array['hiking', 'beaches', 'photography', 'solo'],
    'Notts Avenue, Bondi Beach NSW 2026', 'Sydney', 'Australia', -33.89541, 151.27476, null, 'seed/bondi-to-coogee-walk-1.jpg',
    'A six-kilometre clifftop walk south from Bondi past Tamarama, Bronte and Clovelly to Coogee.',
    'Easy, about two hours with stops. Go early in summer: there is little shade. Pack swimmers, since Bronte and Clovelly are both good for a dip.',
    true, interval '300 days 1 hour'),
  ('bondi-icebergs', 'Bondi Icebergs', 'sport', array['beaches', 'solo', 'friends', 'adventure'],
    '1 Notts Avenue, Bondi Beach NSW 2026', 'Sydney', 'Australia', -33.89496, 151.27434, 'https://icebergs.com.au', 'seed/bondi-icebergs-1.jpg',
    'The ocean pool at the south end of Bondi Beach, where waves break over the lap lanes.',
    'A swim costs a few dollars and comes with one of the best views in Sydney. The water is cold most of the year. Closed on Thursdays for cleaning.',
    true, interval '301 days 1 hour'),
  ('grounds-of-alexandria', 'The Grounds of Alexandria', 'cafe', array['coffee', 'families', 'friends'],
    '7A/2 Huntley Street, Alexandria NSW 2015', 'Sydney', 'Australia', -33.91046, 151.19402, 'https://thegrounds.com.au', 'seed/grounds-of-alexandria-1.jpg',
    'A café, bakery and garden in an old pie factory in Alexandria.',
    'Very popular at weekends, so expect a wait or come on a weekday. People like the garden and the bakery more than the main menu.',
    true, interval '299 days 1 hour'),

  -- Amsterdam, Netherlands
  ('rijksmuseum', 'Rijksmuseum', 'museum', array['art', 'museums', 'history'],
    'Museumstraat 1, 1071 XX Amsterdam', 'Amsterdam', 'Netherlands', 52.36, 4.88528, 'https://www.rijksmuseum.nl', 'seed/rijksmuseum-1.jpg',
    'The Dutch national museum: Rembrandt''s Night Watch, Vermeer, and a library worth finding.',
    'Book ahead and go straight to the Gallery of Honour before it fills up. People also recommend the Cuypers Library and the garden, which is free.',
    true, interval '190 days 1 hour'),

  -- Istanbul, Turkey
  ('grand-bazaar', 'Grand Bazaar', 'other', array['photography', 'friends', 'history'],
    'Beyazıt, Kalpakçılar Cd. No:22, 34126 Fatih/İstanbul', 'Istanbul', 'Turkey', 41.01067, 28.96806, null, 'seed/grand-bazaar-1.jpg',
    'Sixty-odd covered streets of carpets, lamps, gold and tea, trading since the 1400s.',
    'Easy to get lost in, which is half the point. Haggle, accept the tea, and walk away if the price is not right. Closed on Sundays.',
    true, interval '245 days 1 hour'),

  -- Edinburgh, United Kingdom
  ('arthurs-seat', 'Arthur''s Seat', 'excursion', array['hiking', 'photography', 'budget', 'nature'],
    'Holyrood Park, Queen''s Drive, Edinburgh EH8 8HG', 'Edinburgh', 'United Kingdom', 55.94408, -3.16181, null, 'seed/arthurs-seat-1.jpg',
    'An old volcano in the middle of Edinburgh, 251 m up, with views out to the sea.',
    'About 45 minutes up from Holyrood Palace. It is windy at the top whatever the weather looks like below. Sunrise is busy in summer but worth it.',
    true, interval '178 days 1 hour'),

  -- Vienna, Austria
  ('cafe-central-vienna', 'Café Central', 'cafe', array['coffee', 'history', 'couples'],
    'Herrengasse 14, 1010 Wien', 'Vienna', 'Austria', 48.21035, 16.36547, 'https://www.cafecentral.wien', 'seed/cafe-central-vienna-1.jpg',
    'A grand Viennese coffee house in the Palais Ferstel: vaulted ceilings, marble tables, a piano in the corner.',
    'Expect a queue at the door; it moves. Order a melange and a slice of cake and take your time, which is the custom.',
    true, interval '140 days 1 hour'),

  -- Buenos Aires, Argentina
  ('cafe-tortoni', 'Café Tortoni', 'cafe', array['coffee', 'history', 'couples'],
    'Avenida de Mayo 825, Buenos Aires', 'Buenos Aires', 'Argentina', -34.60875, -58.37872, 'https://www.cafetortoni.com.ar', 'seed/cafe-tortoni-1.jpg',
    'The oldest café in Buenos Aires, on Avenida de Mayo since 1858, with tango shows downstairs.',
    'Beautiful room, slow service, and nobody minds. People suggest churros and hot chocolate in the afternoon, and booking the tango show separately.',
    true, interval '150 days 1 hour'),

  -- Hanoi, Vietnam
  ('cafe-giang', 'Café Giảng', 'cafe', array['coffee', 'budget', 'food'],
    '39 Nguyễn Hữu Huân, Hoàn Kiếm, Hà Nội', 'Hanoi', 'Vietnam', 21.03393, 105.85402, null, 'seed/cafe-giang-1.jpg',
    'The family café down a narrow alley that says it invented Hanoi''s egg coffee in 1946.',
    'Tiny, busy and cheap. Order the egg coffee hot (it comes in a bowl of warm water) and don''t expect much room.',
    true, interval '230 days 1 hour'),

  -- New Orleans, United States
  ('cafe-du-monde', 'Café du Monde', 'cafe', array['food', 'budget', 'families', 'coffee'],
    '800 Decatur Street, New Orleans, LA', 'New Orleans', 'United States', 29.95749, -90.06183, 'https://cafedumonde.com', 'seed/cafe-du-monde-1.jpg',
    'Beignets under a heap of powdered sugar and café au lait with chicory, in the French Market since 1862.',
    'Open from early till late, and chaotic. Wear dark clothes at your peril: the sugar gets everywhere.',
    true, interval '90 days 1 hour'),

  -- Hong Kong, Hong Kong
  ('tim-ho-wan', 'Tim Ho Wan', 'restaurant', array['food', 'budget', 'friends'],
    '9–11 Fuk Wing Street, Sham Shui Po, Hong Kong', 'Hong Kong', 'Hong Kong', 22.33067, 114.16314, null, 'seed/tim-ho-wan-2.jpg',
    'Hong Kong dim sum known for being the cheapest Michelin-starred meal around. Order the baked pork buns.',
    'Fast, cheap and busy. The baked char siu buns are why people come; the rest is very good dim sum at low prices.',
    true, interval '180 days 1 hour'),

  -- Naples, Italy
  ('da-michele', 'L''Antica Pizzeria da Michele', 'restaurant', array['food', 'budget', 'friends'],
    'Via Cesare Sersale 1, 80139 Napoli', 'Naples', 'Italy', 40.84973, 14.26324, 'https://www.damichele.net', 'seed/da-michele-1.jpg',
    'Neapolitan pizza since 1870, with a menu that is mostly margherita and marinara.',
    'Take a ticket at the door and wait. Cheap and excellent. Most people say the margherita.',
    true, interval '160 days 1 hour'),

  -- Taipei, Taiwan
  ('din-tai-fung', 'Din Tai Fung (Xinyi Road)', 'restaurant', array['food', 'families', 'friends'],
    'Xinyi Road Section 2, Da’an District, Taipei', 'Taipei', 'Taiwan', 25.03349, 121.53002, 'https://www.dintaifung.com.tw', 'seed/din-tai-fung-1.jpg',
    'The original Din Tai Fung, famous for xiaolongbao folded with eighteen pleats each.',
    'Queues are long but well run: you order while you wait. Get the pork xiaolongbao and the shrimp fried rice, and watch the cooks through the window.',
    true, interval '178 days 1 hour'),

  -- Singapore, Singapore
  ('maxwell-food-centre', 'Maxwell Food Centre', 'restaurant', array['street-food', 'food', 'budget'],
    '1 Kadayanallur Street, Singapore 069184', 'Singapore', 'Singapore', 1.28039, 103.84478, null, 'seed/maxwell-food-centre-1.jpg',
    'A hawker centre in Chinatown, home of Tian Tian''s famous Hainanese chicken rice.',
    'Cheap, hot and loud. Tian Tian''s chicken rice has the longest queue; locals say several other stalls are just as good.',
    true, interval '140 days 1 hour'),
  ('gardens-by-the-bay', 'Gardens by the Bay', 'garden', array['nature', 'families', 'photography', 'couples'],
    '18 Marina Gardens Drive, Singapore 018953', 'Singapore', 'Singapore', 1.28155, 103.86361, 'https://www.gardensbythebay.com.sg', 'seed/gardens-by-the-bay-1.jpg',
    'Futuristic gardens on Marina Bay: the Supertree Grove, two giant cooled glasshouses, and a light show every night.',
    'The outdoor gardens are free. Pay for the Cloud Forest dome, and stay for the free Garden Rhapsody light show in the evening.',
    true, interval '139 days 1 hour'),

  -- Ha Long, Vietnam
  ('ha-long-bay', 'Ha Long Bay', 'excursion', array['nature', 'photography', 'couples', 'groups'],
    'Tuần Châu harbour, Hạ Long, Quảng Ninh', 'Ha Long', 'Vietnam', 20.9101, 107.1839, null, 'seed/ha-long-bay-1.jpg',
    'Limestone islands rising out of green water in the Gulf of Tonkin, best seen from a boat overnight.',
    'Day trips feel rushed; people recommend an overnight boat and kayaking into the caves. Lan Ha Bay is quieter than the main route.',
    true, interval '233 days 1 hour'),

  -- Cusco, Peru
  ('machu-picchu', 'Machu Picchu', 'excursion', array['history', 'hiking', 'adventure', 'photography'],
    'Machu Picchu, Urubamba, Cusco', 'Cusco', 'Peru', -13.1631, -72.545, 'https://www.machupicchu.gob.pe', 'seed/machu-picchu-1.jpg',
    'The Inca citadel on a ridge above the Urubamba valley, reached by train and bus, or on foot along the Inca Trail.',
    'Book tickets and the train well ahead and pick an early entry: the morning cloud lifting is the moment. Routes inside are fixed, so choose the one with the classic view.',
    true, interval '280 days 1 hour'),

  -- Banff, Canada
  ('lake-louise', 'Lake Louise', 'excursion', array['hiking', 'nature', 'photography', 'couples'],
    'Lake Louise Drive, Lake Louise, Alberta', 'Banff', 'Canada', 51.41667, -116.21667, null, 'seed/lake-louise-1.jpg',
    'A turquoise glacier lake below Victoria Glacier, with trails up to tea houses above it.',
    'Parking fills by dawn in summer, so take the shuttle. The hike to the Lake Agnes Tea House is the classic, and the canoes are pricey but memorable.',
    true, interval '130 days 1 hour'),

  -- Göreme, Turkey
  ('cappadocia-balloons', 'Cappadocia balloons', 'excursion', array['adventure', 'photography', 'couples'],
    'Göreme, Nevşehir', 'Göreme', 'Turkey', 38.64311, 34.82889, null, 'seed/cappadocia-balloons-1.jpg',
    'Hot air balloons over Göreme''s fairy chimneys at sunrise. Watching from a rooftop is free.',
    'Flights depend on the wind and are often cancelled, so plan more than one morning. If you don''t fly, the rooftops and the viewpoint above town are nearly as good.',
    true, interval '215 days 1 hour'),

  -- Merzouga, Morocco
  ('merzouga-dunes', 'Erg Chebbi dunes', 'excursion', array['adventure', 'photography', 'nature'],
    'Erg Chebbi, Merzouga', 'Merzouga', 'Morocco', 31.15, -3.96667, null, 'seed/merzouga-dunes-1.jpg',
    'Orange Sahara dunes up to 150 m high at the edge of Merzouga. Most people arrive by camel at sunset and sleep in a desert camp.',
    'The camel ride is short and uncomfortable; the sunset and the stars make up for it. Climb the big dune at dawn before the camp wakes.',
    true, interval '310 days 1 hour'),

  -- Vernazza, Italy
  ('sentiero-azzurro', 'Sentiero Azzurro', 'excursion', array['hiking', 'photography', 'couples'],
    'Vernazza, La Spezia', 'Vernazza', 'Italy', 44.13497, 9.68469, null, 'seed/sentiero-azzurro-1.jpg',
    'The coastal path linking the Cinque Terre villages, with Vernazza''s harbour as the postcard view.',
    'Parts need a Cinque Terre Card and close after heavy rain. Walk Monterosso to Vernazza early for the view down into the harbour, then take the train back.',
    true, interval '175 days 1 hour'),

  -- Puerto Iguazú, Argentina
  ('iguazu-falls', 'Iguazú Falls', 'excursion', array['nature', 'adventure', 'photography', 'families'],
    'Parque Nacional Iguazú, Misiones', 'Puerto Iguazú', 'Argentina', -25.69526, -54.43666, null, 'seed/iguazu-falls-1.jpg',
    'Nearly three kilometres of waterfalls on the Argentina–Brazil border, with walkways right up to the Devil''s Throat.',
    'Do the Argentine side for the walkways and the Devil''s Throat, and the Brazilian side for the panorama. You will get soaked; that''s the point.',
    true, interval '270 days 1 hour'),

  -- Nairobi, Kenya
  ('nairobi-national-park', 'Nairobi National Park', 'excursion', array['nature', 'photography', 'families'],
    'Langata Road, Nairobi', 'Nairobi', 'Kenya', -1.37333, 36.85889, null, 'seed/nairobi-national-park-1.jpg',
    'A national park on the edge of Nairobi, with giraffes, rhinos and lions in front of the city skyline.',
    'Go at opening for the best chance of lions. It is strange and wonderful to see giraffes with skyscrapers behind them.',
    true, interval '330 days 1 hour'),

  -- Lisse, Netherlands
  ('keukenhof', 'Keukenhof', 'garden', array['nature', 'photography', 'families', 'couples'],
    'Stationsweg 166A, 2161 AM Lisse', 'Lisse', 'Netherlands', 52.26972, 4.54694, 'https://keukenhof.nl', 'seed/keukenhof-1.jpg',
    'Seven million spring bulbs in a park near Lisse, open for about eight weeks from late March.',
    'Only open in spring, and busiest at weekends around Easter. Book ahead, go at opening, and rent a bike to see the fields around it too.',
    true, interval '236 days 1 hour'),

  -- Queenstown, New Zealand
  ('shotover-jet', 'Shotover Jet', 'sport', array['adventure', 'friends', 'groups'],
    'Gorge Road, Arthurs Point, Queenstown', 'Queenstown', 'New Zealand', -45.01994, 168.69788, 'https://www.shotoverjet.com', 'seed/shotover-jet-1.jpg',
    'Jet boats spinning through the narrow canyons of the Shotover River, inches from the rock walls.',
    'Twenty-five minutes of shrieking. You will get wet, especially in the front row. Book an early slot for the light in the canyon.',
    true, interval '300 days 1 hour'),

  -- Uluwatu, Indonesia
  ('uluwatu-surf', 'Uluwatu', 'sport', array['beaches', 'adventure', 'photography'],
    'Suluban Beach, Pecatu, Bali', 'Uluwatu', 'Indonesia', -8.81502, 115.08803, null, 'seed/uluwatu-surf-1.jpg',
    'Bali''s famous reef break below the cliffs, reached through a cave at Suluban Beach.',
    'For experienced surfers: it''s shallow and the reef bites. Everyone else watches from the clifftop cafés at sunset.',
    true, interval '250 days 1 hour'),

  -- Whistler, Canada
  ('whistler-blackcomb', 'Whistler Blackcomb', 'sport', array['skiers', 'adventure', 'friends'],
    '4545 Blackcomb Way, Whistler, BC', 'Whistler', 'Canada', 50.11497, -122.94863, 'https://www.whistlerblackcomb.com', 'seed/whistler-blackcomb-1.jpg',
    'Two huge ski mountains joined by the Peak 2 Peak gondola, two hours from Vancouver.',
    'Enormous, so ski it over a few days. Ride the Peak 2 Peak for the view. In summer it''s hiking and mountain biking.',
    true, interval '305 days 1 hour'),

  -- Wadi Musa, Jordan
  ('petra', 'Petra', 'landmark', array['history', 'hiking', 'photography', 'adventure'],
    'Petra Archaeological Park, Wadi Musa', 'Wadi Musa', 'Jordan', 30.32847, 35.44437, 'https://www.visitpetra.jo', 'seed/petra-1.jpg',
    'The rose-red city carved into the cliffs of southern Jordan, reached through the Siq to the Treasury.',
    'Arrive at opening to walk the Siq before the crowds, and climb the 800 steps to the Monastery. Two days is better than one.',
    true, interval '240 days 1 hour'),

  -- Siem Reap, Cambodia
  ('angkor-wat', 'Angkor Wat', 'landmark', array['history', 'photography', 'adventure'],
    'Angkor Archaeological Park, Siem Reap', 'Siem Reap', 'Cambodia', 13.41249, 103.86699, null, 'seed/angkor-wat-1.jpg',
    'The largest religious monument in the world, at the heart of the Angkor temples near Siem Reap.',
    'Everyone goes for sunrise at Angkor Wat; it is busy and worth it. Hire a tuk-tuk for the day and add Ta Prohm and the Bayon.',
    true, interval '192 days 1 hour'),

  -- San Francisco, United States
  ('golden-gate-bridge', 'Golden Gate Bridge', 'landmark', array['photography', 'hiking', 'budget'],
    'Golden Gate Bridge, San Francisco, CA', 'San Francisco', 'United States', 37.81993, -122.47826, null, 'seed/golden-gate-bridge-1.jpg',
    'San Francisco''s orange suspension bridge across the Golden Gate, often half hidden in fog.',
    'Walk or cycle across, and see it from Battery Spencer on the Marin side for the classic view. The fog comes and goes in minutes.',
    true, interval '190 days 1 hour'),

  -- Granada, Spain
  ('alhambra', 'Alhambra', 'landmark', array['history', 'photography', 'couples'],
    'Calle Real de la Alhambra, 18009 Granada', 'Granada', 'Spain', 37.17607, -3.58807, 'https://www.alhambra-patronato.es', 'seed/alhambra-1.jpg',
    'The Nasrid palaces and gardens on a hill above Granada, with the Sierra Nevada behind.',
    'Tickets sell out weeks ahead, and the Nasrid Palaces slot is strict. Watch sunset from the Mirador de San Nicolás across the valley.',
    true, interval '185 days 1 hour'),

  -- Prague, Czechia
  ('charles-bridge', 'Charles Bridge', 'landmark', array['photography', 'history', 'couples'],
    'Karlův most, 110 00 Praha 1', 'Prague', 'Czechia', 50.08647, 14.41144, null, 'seed/charles-bridge-1.jpg',
    'Prague''s 14th-century stone bridge, lined with statues, between the Old Town and the castle.',
    'Crowded by day with painters and buskers. Cross at sunrise for the statues and the castle view to yourself.',
    true, interval '130 days 1 hour'),

  -- Agra, India
  ('taj-mahal', 'Taj Mahal', 'landmark', array['history', 'photography', 'couples'],
    'Dharmapuri, Tajganj, Agra, Uttar Pradesh', 'Agra', 'India', 27.17509, 78.04215, 'https://www.tajmahal.gov.in', 'seed/taj-mahal-1.jpg',
    'The white marble mausoleum Shah Jahan built for Mumtaz Mahal, on the bank of the Yamuna in Agra.',
    'Go at sunrise, when it is coolest and the marble turns pink. Closed on Fridays. The view from Mehtab Bagh across the river is quieter.',
    true, interval '260 days 1 hour'),

  -- Giza, Egypt
  ('pyramids-of-giza', 'Pyramids of Giza', 'landmark', array['history', 'photography', 'adventure'],
    'Al Haram, Giza', 'Giza', 'Egypt', 29.97924, 31.13424, null, 'seed/pyramids-of-giza-1.jpg',
    'The last standing wonder of the ancient world, with the Sphinx below, on the edge of Cairo.',
    'Go at opening and walk to the panoramic viewpoint for the classic shot. Agree any camel price before you get on.',
    true, interval '260 days 1 hour'),

  -- Santorini, Greece
  ('oia-santorini', 'Oia', 'landmark', array['couples', 'photography'],
    'Oia, Santorini', 'Santorini', 'Greece', 36.46178, 25.37526, null, 'seed/oia-santorini-1.jpg',
    'The whitewashed village at the northern tip of Santorini, known for its blue domes and sunsets over the caldera.',
    'Sunset is a crush: find a spot an hour early, or watch from a quieter terrace. Mornings are when the lanes are empty.',
    true, interval '190 days 1 hour'),

  -- Chefchaouen, Morocco
  ('chefchaouen', 'Chefchaouen medina', 'other', array['photography', 'budget', 'history'],
    'Medina, Chefchaouen', 'Chefchaouen', 'Morocco', 35.17137, -5.26968, null, 'seed/chefchaouen-1.jpg',
    'The blue-washed old town in the Rif mountains, where every street seems painted a different blue.',
    'Stay the night so you see the lanes empty early in the morning. Walk up to the Spanish Mosque for sunset over the town.',
    true, interval '232 days 1 hour'),

  -- Grindavík, Iceland
  ('blue-lagoon', 'Blue Lagoon', 'other', array['couples', 'nature'],
    'Norðurljósavegur 9, 240 Grindavík', 'Grindavík', 'Iceland', 63.88043, -22.44948, 'https://www.bluelagoon.com', 'seed/blue-lagoon-1.jpg',
    'Milky-blue geothermal water in a lava field near Keflavík airport. Book a time slot.',
    'Touristy and expensive, and most people still love it. Go on the way from the airport, keep your hair out of the water, and book ahead.',
    true, interval '199 days 1 hour'),

  -- Osaka, Japan
  ('dotonbori', 'Dotonbori', 'other', array['food', 'street-food', 'nightlife'],
    'Dotonbori, Chuo Ward, Osaka', 'Osaka', 'Japan', 34.66872, 135.50131, null, 'seed/dotonbori-1.jpg',
    'Osaka''s neon canal street, lined with takoyaki stands, giant signs and the famous Glico running man.',
    'Go at night for the neon. Eat takoyaki and okonomiyaki as you go, and take the river cruise for a different view.',
    true, interval '148 days 1 hour')
) as p(key, name, type, tags, address, city, country, lat, lng, website, cover, description, summary, verified, age)
on conflict (id) do update set
  name = excluded.name,
  place_type = excluded.place_type,
  suited_for = excluded.suited_for,
  address = excluded.address,
  city_id = excluded.city_id,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  website = excluded.website,
  cover_path = excluded.cover_path,
  description = excluded.description,
  ai_summary = excluded.ai_summary,
  is_verified = excluded.is_verified,
  created_at = excluded.created_at;

-- One review per person per place. Review keys are '<username>/<place key>'.
-- A review with no words is a rating on its own (the "You" badge).
insert into public.reviews (id, place_id, author_id, rating, body, suited_for, created_at, updated_at)
select seed.id('review', r.author || '/' || r.place), seed.id('place', r.place), seed.user(r.author),
  r.rating, r.body, r.tags, now() - r.age, now() - r.age
from (values
  -- Mountain Peak Café
  ('dgonzalez', 'mountain-peak-cafe', 4, 'Good wifi, worked here all afternoon. Loud around lunch.', array[]::text[], interval '160 days'),
  ('folake', 'mountain-peak-cafe', 5, 'Got here at 8 and had the terrace to myself. The view is the whole point.', array['solo'], interval '59 days'),
  ('s.whitfield', 'mountain-peak-cafe', 5, 'Best pain au chocolat of the trip.', array[]::text[], interval '30 days'),

  -- Les Deux Alpes Lookout
  ('anneke.v', 'les-deux-alpes-lookout', 5, 'Bring layers, it is much colder at the top than at the lift station.', array[]::text[], interval '296 days'),
  ('kenji_travels', 'les-deux-alpes-lookout', 5, 'Left at 5:30 and made it for first light. Worth every step.', array[]::text[], interval '289 days'),
  ('j_okafor', 'les-deux-alpes-lookout', 4, 'Busy by 10am. Still a great view, just not a quiet one.', array[]::text[], interval '268 days'),

  -- Café Belle Rive
  ('amara', 'cafe-belle-rive', 4, 'Coffee is fine, the view is the reason to come.', array[]::text[], interval '116 days'),
  ('l.ferreira', 'cafe-belle-rive', 4, 'Took the corner table by the window and stayed three hours. Nobody minded.', array[]::text[], interval '80 days'),
  ('priya_n', 'cafe-belle-rive', 5, 'Avoid 12 to 2, it gets loud. Otherwise perfect for a work morning.', array[]::text[], interval '25 days'),

  -- Trattoria da Nino
  ('d.lindqvist', 'trattoria-da-nino', 4, 'Cash only caught us out. There is an ATM around the corner.', array[]::text[], interval '180 days'),
  ('folake', 'trattoria-da-nino', 5, 'Six of us in the back room, no booking, no problem at 7pm.', array[]::text[], interval '49 days'),
  ('samir.aziz', 'trattoria-da-nino', 5, 'Best meal of the trip and the cheapest.', array[]::text[], interval '15 days'),

  -- Giardino Bardini
  ('anneke.v', 'giardino-bardini', 5, 'Timed the whole trip around the wisteria and it was worth it. Weekday, right at opening, almost nobody else there.', array['photography'], interval '226 days'),
  ('o_mbeki', 'giardino-bardini', 4, 'Steeper than I expected. Good shoes, not sandals.', array[]::text[], interval '65 days'),
  ('folake', 'giardino-bardini', 5, 'Had the wisteria tunnel to myself on a Tuesday at nine.', array[]::text[], interval '34 days'),
  ('claire.dup', 'giardino-bardini', 4, 'The cafe at the top has the view everyone photographs.', array[]::text[], interval '20 days'),

  -- Kaffeehaus Nord
  ('yuki_t', 'kaffeehaus-nord', 3, 'Coffee is nothing special but it is two euros.', array[]::text[], interval '170 days'),
  ('folake', 'kaffeehaus-nord', 4, 'No music, no rush. I got a full day of work done here.', array[]::text[], interval '27 days'),
  ('f.adeyemi', 'kaffeehaus-nord', 4, 'Only two plug sockets for the whole room, so get there early.', array[]::text[], interval '10 days'),

  -- Musée de l'Orangerie
  ('anneke.v', 'musee-de-l-orangerie', 4, 'Rainy day and we still queued. Book a time slot. Once you are in the oval rooms it is worth it.', array[]::text[], interval '30 hours'),
  ('claire.dup', 'musee-de-l-orangerie', 5, 'My rainy-day place. Sit on the bench in the middle of the second room and give it ten minutes.', array[]::text[], interval '22 hours'),
  ('folake', 'musee-de-l-orangerie', 5, 'Went at opening and had the first oval room to myself for about five minutes. Then a school group arrived, which was its own kind of lovely.', array['solo'], interval '6 hours'),

  -- Shakespeare and Company
  ('claire.dup', 'shakespeare-and-company', 4, 'Under the cherry tree in April it is the prettiest corner of Paris. Inside, go straight upstairs to the reading room.', array[]::text[], interval '241 days'),
  ('s.whitfield', 'shakespeare-and-company', 3, 'Lovely shop, but you queue to get in and then shuffle round with everyone else. Buy something: it is what keeps it open.', array[]::text[], interval '130 days'),
  ('folake', 'shakespeare-and-company', 4, 'Rainy afternoon, so the queue was short. Found a corner upstairs and read for an hour, and they stamped my book on the way out.', array[]::text[], interval '3 days'),

  -- Jardin du Luxembourg
  ('yuki_t', 'jardin-du-luxembourg', 4, null, array[]::text[], interval '201 days'),
  ('j_okafor', 'jardin-du-luxembourg', 4, 'Rented one of the toy sailboats for the pond and my nephew did not want to leave.', array['families'], interval '160 days'),
  ('claire.dup', 'jardin-du-luxembourg', 5, 'Pull two of the green chairs into the shade, one for you and one for your feet. The best free afternoon in Paris.', array[]::text[], interval '152 days'),

  -- Basilique du Sacré-Cœur
  ('folake', 'sacre-coeur', 5, 'Up early on a clear, cold morning and had the steps nearly to myself. Paris was still waking up below.', array['photography'], interval '5 days'),
  ('samir.aziz', 'sacre-coeur', 4, null, array[]::text[], interval '4 days'),

  -- Boston Public Library
  ('priya_n', 'boston-public-library', 5, 'Came up from New York for the weekend and spent a whole morning working here. The courtyard is perfect for a coffee break.', array['remote work'], interval '97 days'),
  ('folake', 'boston-public-library', 5, 'My Sunday spot when I am home. Bates Hall at nine, a green lamp, and nothing to do but read.', array['solo'], interval '75 days'),

  -- Fenway Park
  ('s.whitfield', 'fenway-park', 4, 'Did the tour on a day without a game and got to sit up on the Green Monster. Good guides with lots of stories.', array[]::text[], interval '183 days'),
  ('folake', 'fenway-park', 5, null, array[]::text[], interval '140 days'),
  ('priya_n', 'fenway-park', 4, 'Bleacher seats were cheaper than I expected. Even if you do not care about baseball, the Green Monster and everyone singing in the eighth make it.', array['friends'], interval '98 days'),

  -- The High Line
  ('anneke.v', 'the-high-line', 4, 'Walked it end to end on a sunny spring morning. The planting is beautiful. Go early: by noon it is shoulder to shoulder.', array[]::text[], interval '228 days'),
  ('dgonzalez', 'the-high-line', 3, null, array[]::text[], interval '185 days'),
  ('priya_n', 'the-high-line', 5, 'My lunch-break walk. In late autumn the grasses go gold and the crowds thin out.', array['solo'], interval '11 days'),

  -- Katz's Delicatessen
  ('samir.aziz', 'katzs-delicatessen', 3, null, array[]::text[], interval '260 days'),
  ('s.whitfield', 'katzs-delicatessen', 5, 'One sandwich fed two of us, with leftovers. Tip the carver and he lets you taste while he slices.', array['friends'], interval '251 days'),
  ('priya_n', 'katzs-delicatessen', 4, 'Touristy, loud, and the pastrami really is that good. Do not lose your ticket.', array[]::text[], interval '36 days'),

  -- Brooklyn Bridge
  ('priya_n', 'brooklyn-bridge', 5, 'Seven on a weekday morning: joggers, a few photographers and me. By ten it is a different bridge.', array['photography'], interval '4 days'),
  ('s.whitfield', 'brooklyn-bridge', 5, null, array[]::text[], interval '2 days'),

  -- Borough Market
  ('claire.dup', 'borough-market', 4, null, array[]::text[], interval '120 days'),
  ('f.adeyemi', 'borough-market', 4, 'Too busy on a Saturday to enjoy it. Came back on a Thursday morning and it was a different place.', array[]::text[], interval '46 days'),
  ('s.whitfield', 'borough-market', 5, 'My Friday ritual: a toastie, a coffee, a walk along the river. Get the scallops if they are on.', array['food'], interval '9 days'),

  -- Tate Modern
  ('dgonzalez', 'tate-modern', 5, 'Free, huge and right on the river. I spent a whole afternoon here and saw maybe half of it.', array['art'], interval '171 days'),
  ('j_okafor', 'tate-modern', 4, null, array[]::text[], interval '90 days'),
  ('s.whitfield', 'tate-modern', 4, 'The Turbine Hall is the main event. Upstairs is quieter than you would think on a weekday.', array[]::text[], interval '41 days'),

  -- Sagrada Família
  ('claire.dup', 'sagrada-familia', 4, 'Book ahead, take the audio guide, and skip the towers if you do not like tight stairs.', array[]::text[], interval '182 days'),
  ('yuki_t', 'sagrada-familia', 5, null, array[]::text[], interval '140 days'),
  ('samir.aziz', 'sagrada-familia', 5, 'Go in the late afternoon, when the sun comes through the west windows and the whole nave turns orange and red.', array['photography'], interval '121 days'),
  ('dgonzalez', 'sagrada-familia', 5, 'I have seen a lot of churches. Nothing like this. The light inside changes every few minutes.', array[]::text[], interval '96 days'),

  -- Bunkers del Carmel
  ('anneke.v', 'bunkers-del-carmel', 4, null, array[]::text[], interval '300 days'),
  ('f.adeyemi', 'bunkers-del-carmel', 4, 'The walk up from the bus is steep but short. Go on a weekday; weekends get very crowded.', array[]::text[], interval '211 days'),
  ('l.ferreira', 'bunkers-del-carmel', 5, 'Best sunset in Barcelona, and it is free. Bring a drink and something to sit on, and be ready to share the wall with half the city.', array['friends'], interval '101 days'),

  -- Pastéis de Belém
  ('samir.aziz', 'pasteis-de-belem', 5, null, array[]::text[], interval '170 days'),
  ('yuki_t', 'pasteis-de-belem', 4, null, array[]::text[], interval '150 days'),
  ('priya_n', 'pasteis-de-belem', 4, 'Worth the trip out to Belém, and the Jerónimos is right next door. You can watch them being made through the window.', array[]::text[], interval '141 days'),
  ('l.ferreira', 'pasteis-de-belem', 5, 'Skip the queue outside and walk straight in: the tables at the back almost never have a wait. Cinnamon and sugar, two each.', array['food'], interval '6 days'),

  -- Miradouro da Senhora do Monte
  ('l.ferreira', 'miradouro-senhora-do-monte', 5, 'Stay after the sunset crowd leaves. Twenty minutes later the whole city lights up, bridge included.', array['couples'], interval '3 days'),
  ('claire.dup', 'miradouro-senhora-do-monte', 4, null, array[]::text[], interval '1 day'),

  -- Pantheon
  ('anneke.v', 'pantheon-rome', 4, 'Twenty minutes is enough, but stand in the middle and look up for at least five of them.', array[]::text[], interval '243 days'),
  ('d.lindqvist', 'pantheon-rome', 5, null, array[]::text[], interval '150 days'),
  ('samir.aziz', 'pantheon-rome', 5, 'Went twice: once in the sun, once in the rain. The rain is better. It falls straight through the oculus onto the floor.', array['history'], interval '17 days'),

  -- Galleria Borghese
  ('f.adeyemi', 'galleria-borghese', 5, null, array[]::text[], interval '230 days'),
  ('claire.dup', 'galleria-borghese', 5, 'Book weeks ahead. Apollo and Daphne stopped me in my tracks: the leaves look like they are still growing.', array['art'], interval '150 days'),

  -- Da Enzo al 29
  ('claire.dup', 'da-enzo-al-29', 4, 'Forty minutes in the queue, five minutes to decide, and the best carbonara I have had. Save room for dessert.', array[]::text[], interval '151 days'),
  ('dgonzalez', 'da-enzo-al-29', 5, null, array[]::text[], interval '125 days'),
  ('samir.aziz', 'da-enzo-al-29', 5, 'Got there twenty minutes before it opened and was fourth in line. The cacio e pepe alone was worth the trip to Rome.', array['food'], interval '16 days'),

  -- Tempelhofer Feld
  ('j_okafor', 'tempelhofer-feld', 4, null, array[]::text[], interval '190 days'),
  ('f.adeyemi', 'tempelhofer-feld', 5, 'Sunday on the old runway: skaters, kites, barbecues in the grill area. Berlin at its best, and it costs nothing.', array['friends'], interval '163 days'),
  ('anneke.v', 'tempelhofer-feld', 4, 'Rented a bike and rode the whole loop. Flat, windy, and strange in a good way when you think about what it used to be.', array[]::text[], interval '85 days'),

  -- Aiguille du Midi
  ('anneke.v', 'aiguille-du-midi', 4, 'February, clear sky, and seriously cold at the top. Spectacular and over too quickly.', array[]::text[], interval '298 days'),
  ('d.lindqvist', 'aiguille-du-midi', 5, 'First cable car of the day, not a cloud anywhere, and Mont Blanc right there. Take it slowly at the top; I felt the altitude on the stairs.', array['adventure'], interval '112 days'),

  -- Tsukiji Outer Market
  ('kenji_travels', 'tsukiji-outer-market', 5, 'My Saturday breakfast run. Tamagoyaki on a stick, a tuna bowl, then sushi at a six-seat counter. Most stalls are cash only.', array['food', 'street-food'], interval '150 days'),
  ('dgonzalez', 'tsukiji-outer-market', 4, 'Get there before nine. By eleven you are moving at the speed of the crowd.', array[]::text[], interval '115 days'),
  ('yuki_t', 'tsukiji-outer-market', 4, null, array[]::text[], interval '60 days'),

  -- Sensō-ji
  ('kenji_travels', 'senso-ji', 4, 'Packed by day. Come back after dark: the halls are closed, but the grounds stay open, lit up and almost empty. Ningyo-yaki from Nakamise on the way in.', array[]::text[], interval '200 days'),
  ('j_okafor', 'senso-ji', 5, null, array[]::text[], interval '180 days'),
  ('yuki_t', 'senso-ji', 4, 'Busy, touristy, and still worth it. Draw an omikuji fortune; if it is a bad one, tie it to the rack and leave it behind.', array[]::text[], interval '100 days'),

  -- Omoide Yokocho
  ('dgonzalez', 'omoide-yokocho', 4, 'Squeezed into a bar with six seats and a grill. The cook spoke no English, we spoke no Japanese, and it was one of the best meals of the trip.', array[]::text[], interval '114 days'),
  ('o_mbeki', 'omoide-yokocho', 3, null, array[]::text[], interval '70 days'),
  ('kenji_travels', 'omoide-yokocho', 5, 'After-work yakitori with my brother. Pick a bar with an empty seat or two and order whatever is on the grill.', array['nightlife', 'food'], interval '40 days'),

  -- Fushimi Inari Taisha
  ('kenji_travels', 'fushimi-inari', 5, 'Started at 6am and had the gates to myself for the first hour. The full loop to the summit is about two hours with stops.', array['hiking', 'photography'], interval '130 days'),
  ('d.lindqvist', 'fushimi-inari', 5, null, array[]::text[], interval '95 days'),
  ('yuki_t', 'fushimi-inari', 5, 'Local tip: everyone turns back at Yotsutsuji. Keep going and you will have the mountain nearly to yourself.', array['hiking'], interval '8 days'),

  -- Arashiyama Bamboo Grove
  ('kenji_travels', 'arashiyama-bamboo-grove', 4, 'Beautiful at 7am, a crush by nine. Walk it, then have breakfast by the river.', array['photography'], interval '129 days'),
  ('claire.dup', 'arashiyama-bamboo-grove', 3, null, array[]::text[], interval '110 days'),
  ('yuki_t', 'arashiyama-bamboo-grove', 3, 'Lovely for ten minutes at sunrise, then it fills with selfie sticks. The garden at Tenryū-ji next door is the better morning.', array[]::text[], interval '30 days'),

  -- Gwangjang Market
  ('kenji_travels', 'gwangjang-market', 5, 'Bindaetteok straight off the griddle, then yukhoe at the counter next door. Ate for an hour and spent less than lunch costs in Tokyo.', array['street-food', 'budget'], interval '62 days'),
  ('yuki_t', 'gwangjang-market', 5, null, array[]::text[], interval '45 days'),

  -- Gyeongbokgung Palace
  ('samir.aziz', 'gyeongbokgung', 4, null, array[]::text[], interval '200 days'),
  ('kenji_travels', 'gyeongbokgung', 4, 'Watched the changing of the guard, then spent an hour by the pond. Half the visitors were in rented hanbok, which gets you in free.', array['history'], interval '61 days'),

  -- Wat Arun
  ('o_mbeki', 'wat-arun', 4, null, array[]::text[], interval '160 days'),
  ('yuki_t', 'wat-arun', 5, 'Climbed the steep steps in the morning, then watched it light up from a rooftop across the river that evening. Do both.', array['photography'], interval '70 days'),

  -- Museo Frida Kahlo
  ('anneke.v', 'museo-frida-kahlo', 5, null, array[]::text[], interval '205 days'),
  ('dgonzalez', 'museo-frida-kahlo', 4, 'Book online a week ahead, the door queue is for people who did not. The garden is the best part. Then lunch at the Coyoacán market.', array['art', 'history'], interval '14 days'),

  -- Xochimilco
  ('f.adeyemi', 'xochimilco', 2, null, array[]::text[], interval '175 days'),
  ('dgonzalez', 'xochimilco', 5, 'Ten of us, two hours, one boat. Bring snacks, flag down the elote boat, and pay the mariachis for one song, not three.', array['groups', 'friends'], interval '21 days'),

  -- Table Mountain
  ('d.lindqvist', 'table-mountain', 4, null, array[]::text[], interval '210 days'),
  ('j_okafor', 'table-mountain', 5, 'Platteklip in two hours, cable car down. Take more water than you think and start before the heat.', array[]::text[], interval '110 days'),
  ('o_mbeki', 'table-mountain', 5, 'My Saturday hike. Up Platteklip before seven, coffee at the top, cable car down if the knees complain. The cloud rolled in an hour after this.', array['hiking', 'nature'], interval '7 days'),

  -- Boulders Beach
  ('j_okafor', 'boulders-beach', 4, 'Penguins everywhere and a beach you can actually swim from. Busy by eleven.', array['families'], interval '109 days'),
  ('o_mbeki', 'boulders-beach', 5, 'Took my niece on a weekday morning. Two penguins walked out of the surf right in front of us and she has talked about nothing else since.', array['families', 'beaches'], interval '19 days'),

  -- Jardin Majorelle
  ('claire.dup', 'jardin-majorelle', 5, null, array[]::text[], interval '230 days'),
  ('samir.aziz', 'jardin-majorelle', 4, 'I take every visiting friend here. Book the first slot of the day, before the tour groups, and do not skip the Berber Museum.', array['photography'], interval '11 days'),

  -- Nike Art Gallery
  ('f.adeyemi', 'nike-art-gallery', 5, null, array[]::text[], interval '130 days'),
  ('j_okafor', 'nike-art-gallery', 5, 'Took visiting friends and lost them for two hours. Every floor is floor-to-ceiling art.', array[]::text[], interval '55 days'),
  ('amara', 'nike-art-gallery', 5, 'Finally went after living here for years. Four floors and I still did not see everything. Going back for the textiles.', array['art'], interval '6 days'),

  -- Lekki Conservation Centre
  ('j_okafor', 'lekki-conservation-centre', 5, 'The canopy walkway is properly high and properly wobbly. Go at opening; by noon it is hot and busy.', array['adventure'], interval '4 days'),
  ('amara', 'lekki-conservation-centre', 4, 'Did the canopy walk with my cousins. My legs were shaking for the first section, then I did not want it to end. Saw monkeys on the boardwalk after.', array['adventure', 'nature'], interval '2 days'),

  -- Hallgrímskirkja
  ('d.lindqvist', 'hallgrimskirkja', 4, 'Plain inside, which is the point. Stay if someone is practising on the organ.', array[]::text[], interval '200 days'),
  ('anneke.v', 'hallgrimskirkja', 4, 'Went up the tower on a clear June evening. The view over the coloured roofs is the best in the city.', array['photography'], interval '160 days'),

  -- Sugarloaf Mountain
  ('dgonzalez', 'sugarloaf-mountain', 5, null, array[]::text[], interval '320 days'),
  ('l.ferreira', 'sugarloaf-mountain', 5, 'We walked up to Morro da Urca, took the second cable car to the top and stayed until the city lights came on.', array['couples'], interval '140 days'),

  -- Bondi to Coogee Walk
  ('o_mbeki', 'bondi-to-coogee-walk', 5, 'Walked it at 7am and swam at every second beach. The best morning of the trip, and it costs nothing.', array['hiking', 'beaches'], interval '300 days'),
  ('priya_n', 'bondi-to-coogee-walk', 4, null, array[]::text[], interval '255 days'),

  -- Bondi Icebergs
  ('o_mbeki', 'bondi-icebergs', 4, 'Cold, salty and a wave over the wall every few lengths. I loved it. Closed on Thursdays, so check before you go.', array['adventure'], interval '301 days'),
  ('f.adeyemi', 'bondi-icebergs', 5, null, array[]::text[], interval '250 days'),

  -- Rijksmuseum
  ('yuki_t', 'rijksmuseum', 5, 'Three hours was not enough. Find the Cuypers Library, tucked off the main galleries: nobody seems to know about it.', array[]::text[], interval '190 days'),
  ('claire.dup', 'rijksmuseum', 4, null, array[]::text[], interval '100 days'),
  ('anneke.v', 'rijksmuseum', 5, 'I have a museum card, so I go at opening. The Gallery of Honour is empty for about ten minutes, and then it is not.', array['art'], interval '15 days'),

  -- Grand Bazaar
  ('l.ferreira', 'grand-bazaar', 2, null, array[]::text[], interval '245 days'),
  ('samir.aziz', 'grand-bazaar', 4, 'Bought a lamp after three glasses of tea and twenty minutes of haggling. Get lost on purpose; the side streets are calmer.', array['photography'], interval '65 days'),

  -- Arthur's Seat
  ('yuki_t', 'arthurs-seat', 5, null, array[]::text[], interval '178 days'),
  ('s.whitfield', 'arthurs-seat', 5, 'Up the back way from Duddingston, down past Salisbury Crags. Forty-five minutes, and the whole city and the Forth laid out below.', array['hiking'], interval '60 days'),

  -- Café de Flore
  ('claire.dup', 'cafe-de-flore', 3, 'Lovely room, but a small fortune for a hot chocolate. Go once for the terrace, then find a neighbourhood café.', array[]::text[], interval '200 days'),
  ('folake', 'cafe-de-flore', 4, 'Rainy afternoon, a seat on the covered terrace, a coffee and then the famous hot chocolate. Pricey, but I could have watched the street for hours.', array['coffee'], interval '2 days'),

  -- Monmouth Coffee
  ('priya_n', 'monmouth-coffee', 4, null, array[]::text[], interval '250 days'),
  ('s.whitfield', 'monmouth-coffee', 5, 'Flat white in hand before walking into the market. The queue looks long and takes five minutes.', array[]::text[], interval '9 days 2 hours'),

  -- Café Central
  ('anneke.v', 'cafe-central-vienna', 5, null, array[]::text[], interval '140 days'),
  ('f.adeyemi', 'cafe-central-vienna', 4, 'Weekend in Vienna. Queued twenty minutes, then nobody rushed us for two hours. Apfelstrudel and a melange.', array['coffee'], interval '40 days'),

  -- Café Tortoni
  ('l.ferreira', 'cafe-tortoni', 4, null, array[]::text[], interval '150 days'),
  ('bea.santos', 'cafe-tortoni', 4, 'Churros, chocolate and a room straight out of 1900. The tango show downstairs is worth booking.', array[]::text[], interval '120 days'),

  -- Café Giảng
  ('yuki_t', 'cafe-giang', 4, null, array[]::text[], interval '230 days'),
  ('minji.k', 'cafe-giang', 5, 'Egg coffee is basically tiramisu you drink. Found it down an alley in the Old Quarter and went back the next morning.', array['coffee'], interval '75 days'),

  -- Café du Monde
  ('liam.chen', 'cafe-du-monde', 4, null, array[]::text[], interval '90 days'),
  ('priya_n', 'cafe-du-monde', 4, 'Three beignets, one café au lait, powdered sugar on everything I own. Worth it.', array[]::text[], interval '60 days'),

  -- The Grounds of Alexandria
  ('o_mbeki', 'grounds-of-alexandria', 4, 'Brunch after the coastal walk. Busy and a bit of a scene, but the coffee is excellent.', array[]::text[], interval '299 days'),
  ('bea.santos', 'grounds-of-alexandria', 4, null, array[]::text[], interval '297 days'),

  -- Raan Jay Fai
  ('arjun.m', 'jay-fai', 5, null, array[]::text[], interval '200 days'),
  ('minji.k', 'jay-fai', 4, 'Queued two hours for the crab omelette. Best thing I ate in Bangkok, but book if you can.', array['street-food'], interval '110 days'),

  -- Tim Ho Wan
  ('liam.chen', 'tim-ho-wan', 5, 'Visiting family. Baked pork buns, turnip cake and har gow, in and out in forty minutes.', array[]::text[], interval '180 days'),
  ('minji.k', 'tim-ho-wan', 4, 'Three baskets in and I understood the hype. Go before eleven to skip the queue.', array[]::text[], interval '95 days'),

  -- Los Cocuyos
  ('samir.aziz', 'los-cocuyos', 5, null, array[]::text[], interval '60 days'),
  ('dgonzalez', 'los-cocuyos', 5, 'Suadero, two salsas, eaten standing over the pan at 1am. The best tacos in the Centro.', array['street-food', 'nightlife'], interval '35 days'),

  -- L'Antica Pizzeria da Michele
  ('claire.dup', 'da-michele', 5, 'Took a number, waited forty minutes, ate a whole margherita in five. Worth every minute.', array['food'], interval '160 days'),
  ('j_okafor', 'da-michele', 5, null, array[]::text[], interval '100 days'),

  -- Din Tai Fung (Xinyi Road)
  ('liam.chen', 'din-tai-fung', 4, 'Family dinner on the same trip. The xiaolongbao live up to it, and the queue is very efficient.', array[]::text[], interval '178 days'),
  ('minji.k', 'din-tai-fung', 5, 'Took a ticket, ordered while we waited, and the dumplings arrived in minutes. You can watch them being folded.', array['food'], interval '150 days'),

  -- Maxwell Food Centre
  ('minji.k', 'maxwell-food-centre', 4, null, array[]::text[], interval '140 days'),
  ('arjun.m', 'maxwell-food-centre', 5, 'My lunch spot. Chicken rice from Tian Tian when the queue is short, otherwise anywhere with a line of office workers.', array['street-food'], interval '12 days'),

  -- Terra Kulture
  ('f.adeyemi', 'terra-kulture', 5, null, array[]::text[], interval '131 days'),
  ('j_okafor', 'terra-kulture', 5, 'Saw a play at the Terra Arena and ate at the restaurant first. A proper Lagos night out.', array[]::text[], interval '70 days'),
  ('amara', 'terra-kulture', 4, 'Jollof and plantain for lunch, then a look round the gallery. Booking a play for next month.', array['food', 'art'], interval '9 days'),

  -- Ha Long Bay
  ('yuki_t', 'ha-long-bay', 4, 'Beautiful, but busy with boats. Worth paying more for a smaller one.', array[]::text[], interval '233 days'),
  ('minji.k', 'ha-long-bay', 5, 'One night on a boat and kayaking at sunrise. Lan Ha Bay was much quieter than the main route.', array['nature', 'photography'], interval '74 days'),

  -- Machu Picchu
  ('dgonzalez', 'machu-picchu', 5, 'Early slot, cloud lifted at seven, and there it was. Book the route with the classic view.', array[]::text[], interval '280 days'),
  ('bea.santos', 'machu-picchu', 5, 'Four days on the Inca Trail and the Sun Gate at dawn. Hard, and the best thing I have ever done.', array['hiking', 'adventure'], interval '210 days'),

  -- Lake Louise
  ('liam.chen', 'lake-louise', 5, 'Hiked up to the Lake Agnes Tea House for pie and tea, then back down for a canoe. Go early; the shuttle fills up.', array['hiking', 'nature'], interval '130 days'),
  ('d.lindqvist', 'lake-louise', 5, null, array[]::text[], interval '126 days'),

  -- Cappadocia balloons
  ('f.adeyemi', 'cappadocia-balloons', 5, null, array[]::text[], interval '215 days'),
  ('samir.aziz', 'cappadocia-balloons', 5, 'Did not fly, walked up to a ridge at 5am instead. A hundred balloons drifting past. Unreal.', array['photography'], interval '100 days'),

  -- Erg Chebbi dunes
  ('anneke.v', 'merzouga-dunes', 4, 'Camels: overrated. Sunrise on the dunes: not overrated at all.', array[]::text[], interval '310 days'),
  ('samir.aziz', 'merzouga-dunes', 5, 'Sunset from the top of the big dune, dinner by the fire, more stars than I have ever seen.', array['adventure'], interval '80 days'),

  -- Sentiero Azzurro
  ('l.ferreira', 'sentiero-azzurro', 4, 'Beautiful and busy. Swim at Vernazza, then take the train to the next village.', array[]::text[], interval '175 days'),
  ('d.lindqvist', 'sentiero-azzurro', 5, 'Monterosso to Vernazza at 8am, before the day trippers. The view down into the harbour stopped me in my tracks.', array['hiking'], interval '170 days'),

  -- Iguazú Falls
  ('o_mbeki', 'iguazu-falls', 5, null, array[]::text[], interval '270 days'),
  ('bea.santos', 'iguazu-falls', 5, 'Did both sides. The walkway over the Devil''s Throat is the loudest place I have ever stood. Bring a poncho.', array['nature', 'adventure'], interval '95 days'),

  -- Nairobi National Park
  ('j_okafor', 'nairobi-national-park', 5, null, array[]::text[], interval '330 days'),
  ('wanjiru.k', 'nairobi-national-park', 5, 'Gate at six, two lions and a rhino by eight, skyline in the background. Twenty minutes from my flat.', array['nature', 'photography'], interval '16 days'),

  -- Gardens by the Bay
  ('minji.k', 'gardens-by-the-bay', 4, 'Hot outside, cold inside the domes. The Supertrees at night are the highlight.', array[]::text[], interval '139 days'),
  ('arjun.m', 'gardens-by-the-bay', 5, 'Free light show at 7:45 most nights; lie on the ground under the Supertrees. The Cloud Forest dome is worth the ticket.', array['families'], interval '30 days'),

  -- Keukenhof
  ('priya_n', 'keukenhof', 4, null, array[]::text[], interval '236 days'),
  ('anneke.v', 'keukenhof', 5, 'My spring ritual. Opening time on a weekday, then cycling home through the tulip fields.', array['nature', 'photography'], interval '233 days'),

  -- Kirstenbosch
  ('wanjiru.k', 'kirstenbosch', 5, 'Every shade of green, with the mountain right behind. The canopy walkway is short but worth it.', array[]::text[], interval '60 days'),
  ('o_mbeki', 'kirstenbosch', 5, 'Sunday picnic, then the Boomslang. The mountain looks close enough to touch from up there.', array['families'], interval '20 days'),

  -- Central Park
  ('anneke.v', 'central-park', 4, 'Rented a rowboat at the boathouse. The best hour of a hectic week.', array[]::text[], interval '227 days'),
  ('priya_n', 'central-park', 5, 'Peak autumn on the Mall. Walked to Bow Bridge and sat on a bench for an hour.', array['nature'], interval '25 days'),

  -- Shotover Jet
  ('bea.santos', 'shotover-jet', 5, null, array[]::text[], interval '300 days'),
  ('liam.chen', 'shotover-jet', 5, 'Front row, soaked, laughing the whole time. The 360° spins are mad.', array['adventure'], interval '290 days'),

  -- Uluwatu
  ('bea.santos', 'uluwatu-surf', 5, 'Paddled out through the cave at low tide. Heavy, shallow and perfect.', array['adventure'], interval '250 days'),
  ('arjun.m', 'uluwatu-surf', 4, 'Not a surfer, so I watched from the cliff cafés with a juice. Sunset over the break is spectacular.', array['beaches', 'photography'], interval '180 days'),

  -- Maracanã
  ('s.whitfield', 'maracana', 4, null, array[]::text[], interval '240 days'),
  ('bea.santos', 'maracana', 5, 'Fla-Flu derby: the whole stadium singing for ninety minutes. Nothing in football like it.', array['friends'], interval '8 days'),

  -- Whistler Blackcomb
  ('d.lindqvist', 'whistler-blackcomb', 4, 'Huge terrain and very expensive. Worth it on a powder day.', array[]::text[], interval '305 days'),
  ('liam.chen', 'whistler-blackcomb', 5, 'Fresh powder on Blackcomb, lunch at the Roundhouse, Peak 2 Peak back over. Best ski day of the season.', array['skiers'], interval '300 days'),

  -- Musée du Louvre
  ('claire.dup', 'louvre', 4, 'Skip the Mona Lisa scrum and spend the time with the Winged Victory and the Egyptian rooms.', array['art'], interval '70 days'),
  ('samir.aziz', 'louvre', 5, null, array[]::text[], interval '4 days 3 hours'),

  -- Uffizi Gallery
  ('o_mbeki', 'uffizi', 4, null, array[]::text[], interval '66 days'),
  ('claire.dup', 'uffizi', 5, 'The Birth of Venus is bigger and more beautiful than I expected. Book the first slot of the day.', array['art'], interval '21 days'),

  -- British Museum
  ('wanjiru.k', 'british-museum', 4, null, array[]::text[], interval '150 days'),
  ('s.whitfield', 'british-museum', 4, 'Popped in for an hour on a rainy Tuesday. The Great Court roof alone is worth it.', array[]::text[], interval '70 days'),

  -- Zeitz MOCAA
  ('o_mbeki', 'zeitz-mocaa', 4, 'Come for the silo atrium, stay for the top floors.', array[]::text[], interval '100 days'),
  ('wanjiru.k', 'zeitz-mocaa', 5, 'The atrium made me gasp. Then floor after floor of the best contemporary African art I have seen.', array['art'], interval '58 days'),

  -- Museo Nacional de Antropología
  ('anneke.v', 'museo-de-antropologia', 5, null, array[]::text[], interval '204 days'),
  ('dgonzalez', 'museo-de-antropologia', 5, 'I take every visitor here. Start at the Sun Stone, then the Maya rooms, then lunch in Polanco.', array['history'], interval '90 days'),

  -- Colosseum
  ('anneke.v', 'colosseum', 4, 'Hot, crowded and still incredible. Do the Palatine Hill after.', array[]::text[], interval '244 days'),
  ('samir.aziz', 'colosseum', 5, 'Booked the underground tour. Standing where the gladiators waited was the highlight of Rome.', array['history'], interval '18 days'),

  -- Eiffel Tower
  ('claire.dup', 'eiffel-tower', 4, null, array[]::text[], interval '300 days'),
  ('folake', 'eiffel-tower', 5, 'Watched it sparkle from Trocadéro at nine with a crêpe. Did not go up, did not need to.', array['photography', 'couples'], interval '4 days'),

  -- Petra
  ('samir.aziz', 'petra', 5, 'Walked the Siq at six and had the Treasury almost to myself. Then the climb to the Monastery.', array['history', 'hiking'], interval '240 days'),
  ('wanjiru.k', 'petra', 5, 'Petra by Night: candles all the way down the Siq. Do it on your first evening.', array[]::text[], interval '120 days'),

  -- Angkor Wat
  ('yuki_t', 'angkor-wat', 5, 'The Bayon''s faces at nine in the morning were my favourite part.', array[]::text[], interval '192 days'),
  ('arjun.m', 'angkor-wat', 5, 'Sunrise at Angkor Wat with a thousand others, then Ta Prohm with almost nobody. Three-day pass, no regrets.', array['history', 'photography'], interval '190 days'),

  -- Golden Gate Bridge
  ('priya_n', 'golden-gate-bridge', 4, null, array[]::text[], interval '190 days'),
  ('liam.chen', 'golden-gate-bridge', 4, 'Rented bikes, crossed to Sausalito and took the ferry back. The fog lifted halfway over.', array[]::text[], interval '60 days'),

  -- Christ the Redeemer
  ('l.ferreira', 'christ-the-redeemer', 5, 'The clouds parted for about four minutes. Enough.', array[]::text[], interval '141 days'),
  ('bea.santos', 'christ-the-redeemer', 4, 'Showed a visiting friend round. First train up, clear sky, and the whole city below.', array[]::text[], interval '40 days'),

  -- Alhambra
  ('claire.dup', 'alhambra', 5, 'The Nasrid Palaces are the most beautiful rooms I have ever walked through. Book a month ahead.', array['history'], interval '185 days'),
  ('samir.aziz', 'alhambra', 5, null, array[]::text[], interval '122 days'),

  -- Charles Bridge
  ('anneke.v', 'charles-bridge', 4, null, array[]::text[], interval '130 days'),
  ('f.adeyemi', 'charles-bridge', 5, 'Crossed at six: mist on the river, nobody but a photographer and a man walking his dog.', array['photography'], interval '100 days'),

  -- Taj Mahal
  ('minji.k', 'taj-mahal', 5, null, array[]::text[], interval '260 days'),
  ('arjun.m', 'taj-mahal', 5, 'Took my parents at sunrise. The marble really does change colour as the light comes up.', array['history'], interval '220 days'),

  -- Pyramids of Giza
  ('samir.aziz', 'pyramids-of-giza', 5, 'Saw the sound and light show the night before, then went back at opening.', array[]::text[], interval '260 days'),
  ('wanjiru.k', 'pyramids-of-giza', 4, 'Hot, hectic and absolutely worth it. Walk out to the viewpoint; the camel touts give up eventually.', array['history', 'photography'], interval '110 days'),

  -- Oia
  ('claire.dup', 'oia-santorini', 4, null, array[]::text[], interval '190 days'),
  ('j_okafor', 'oia-santorini', 5, 'Honeymoon. Up at six to walk the lanes before the cruise crowds. Worth every euro.', array['couples'], interval '150 days'),

  -- Mercat de la Boqueria
  ('f.adeyemi', 'la-boqueria', 4, null, array[]::text[], interval '212 days'),
  ('l.ferreira', 'la-boqueria', 4, 'Fried eggs with baby squid at a counter in the back. The fruit cups at the front are for tourists.', array['food'], interval '102 days'),

  -- Nishiki Market
  ('minji.k', 'nishiki-market', 5, 'Kyoto''s kitchen. I tried everything that came on a stick.', array[]::text[], interval '149 days'),
  ('yuki_t', 'nishiki-market', 4, 'My Saturday shop. Tako tamago, sesame sweets and a lot of pickles. Eat at the stall, not while walking.', array['food'], interval '5 days'),

  -- Chefchaouen medina
  ('claire.dup', 'chefchaouen', 4, null, array[]::text[], interval '232 days'),
  ('samir.aziz', 'chefchaouen', 5, 'Every corner is a photo. Stay overnight and walk the lanes before the day trips arrive.', array['photography'], interval '85 days'),

  -- Blue Lagoon
  ('d.lindqvist', 'blue-lagoon', 4, 'Expensive, but floating in warm blue water after a night flight is hard to beat.', array[]::text[], interval '199 days'),
  ('anneke.v', 'blue-lagoon', 3, null, array[]::text[], interval '161 days'),

  -- Dotonbori
  ('minji.k', 'dotonbori', 5, 'Takoyaki every ten metres, and I tried most of them.', array[]::text[], interval '148 days'),
  ('kenji_travels', 'dotonbori', 5, 'Day trip from Tokyo just to eat: takoyaki, kushikatsu, okonomiyaki, then the Glico sign at night.', array['food', 'street-food'], interval '20 days'),

  -- Jemaa el-Fnaa
  ('j_okafor', 'jemaa-el-fnaa', 4, null, array[]::text[], interval '231 days'),
  ('samir.aziz', 'jemaa-el-fnaa', 4, 'Snails from a cart, harira at a stall, then mint tea on a rooftop to watch the smoke rise. My side of town.', array['street-food', 'nightlife'], interval '3 days')
) as r(author, place, rating, body, tags, age)
on conflict do nothing;

-- Photos. Keys are '<review key>/<position>'.
insert into public.review_media (id, review_id, kind, path, caption, position)
select seed.id('photo', m.review || '/' || m.position), seed.id('review', m.review), 'photo', m.path, m.caption, m.position
from (values
  ('folake/mountain-peak-cafe', 0, 'seed/mountain-peak-cafe-1.jpg', 'Empty terrace'),
  ('s.whitfield/mountain-peak-cafe', 0, 'seed/mountain-peak-cafe-2.jpg', 'The pastry case'),
  ('kenji_travels/les-deux-alpes-lookout', 0, 'seed/les-deux-alpes-lookout-1.jpg', 'First light'),
  ('kenji_travels/les-deux-alpes-lookout', 1, 'seed/les-deux-alpes-lookout-2.jpg', 'Sunrise over the valley'),
  ('kenji_travels/les-deux-alpes-lookout', 2, 'seed/les-deux-alpes-lookout-3.jpg', null),
  ('amara/cafe-belle-rive', 0, 'seed/cafe-belle-rive-1.jpg', 'Across the road'),
  ('folake/trattoria-da-nino', 0, 'seed/trattoria-da-nino-1.jpg', 'Pappardelle for the table'),
  ('d.lindqvist/trattoria-da-nino', 0, 'seed/trattoria-da-nino-3.jpg', 'The grill room'),
  ('samir.aziz/trattoria-da-nino', 0, 'seed/trattoria-da-nino-2.jpg', 'Ribollita, on a cold night'),
  ('anneke.v/giardino-bardini', 0, 'seed/giardino-bardini-1.jpg', 'In full bloom, with the Duomo behind'),
  ('anneke.v/giardino-bardini', 1, 'seed/giardino-bardini-2.jpg', 'The tunnel in April'),
  ('folake/giardino-bardini', 0, 'seed/giardino-bardini-3.jpg', 'The wisteria tunnel, all leaves in October'),
  ('folake/kaffeehaus-nord', 0, 'seed/kaffeehaus-nord-1.jpg', 'Corner by the coffee sacks'),
  ('yuki_t/kaffeehaus-nord', 0, 'seed/kaffeehaus-nord-2.jpg', 'Two euros'),
  ('anneke.v/musee-de-l-orangerie', 0, 'seed/musee-de-l-orangerie-3.jpg', 'Downstairs is calmer'),
  ('claire.dup/musee-de-l-orangerie', 0, 'seed/musee-de-l-orangerie-2.jpg', 'From the Tuileries'),
  ('folake/musee-de-l-orangerie', 0, 'seed/musee-de-l-orangerie-1.jpg', 'The first oval room'),
  ('claire.dup/shakespeare-and-company', 0, 'seed/shakespeare-and-company-2.jpg', 'April, under the cherry tree'),
  ('folake/shakespeare-and-company', 0, 'seed/shakespeare-and-company-1.jpg', 'Out front'),
  ('j_okafor/jardin-du-luxembourg', 0, 'seed/jardin-du-luxembourg-2.jpg', 'The palace and the pond'),
  ('j_okafor/jardin-du-luxembourg', 1, 'seed/jardin-du-luxembourg-3.jpg', 'The toy boats'),
  ('claire.dup/jardin-du-luxembourg', 0, 'seed/jardin-du-luxembourg-1.jpg', 'The green chairs'),
  ('folake/sacre-coeur', 0, 'seed/sacre-coeur-1.jpg', 'Before the crowds'),
  ('priya_n/boston-public-library', 0, 'seed/boston-public-library-1.jpg', 'Bates Hall'),
  ('folake/boston-public-library', 0, 'seed/boston-public-library-2.jpg', 'My usual seat'),
  ('s.whitfield/fenway-park', 0, 'seed/fenway-park-2.jpg', 'The scoreboard'),
  ('priya_n/fenway-park', 0, 'seed/fenway-park-1.jpg', 'The Green Monster'),
  ('anneke.v/the-high-line', 0, 'seed/the-high-line-1.jpg', 'Spring planting'),
  ('priya_n/the-high-line', 0, 'seed/the-high-line-2.jpg', 'November'),
  ('priya_n/katzs-delicatessen', 0, 'seed/katzs-delicatessen-1.jpg', 'Pastrami on rye'),
  ('priya_n/katzs-delicatessen', 1, 'seed/katzs-delicatessen-2.jpg', 'Houston Street at dusk'),
  ('priya_n/brooklyn-bridge', 0, 'seed/brooklyn-bridge-2.jpg', 'Early light'),
  ('priya_n/brooklyn-bridge', 1, 'seed/brooklyn-bridge-1.jpg', 'Toward Manhattan'),
  ('f.adeyemi/borough-market', 0, 'seed/borough-market-3.jpg', 'Bread and cheese'),
  ('s.whitfield/borough-market', 0, 'seed/borough-market-1.jpg', 'The veg stalls'),
  ('s.whitfield/borough-market', 1, 'seed/borough-market-2.jpg', 'Scallops, obviously'),
  ('dgonzalez/tate-modern', 0, 'seed/tate-modern-1.jpg', 'From the river'),
  ('s.whitfield/tate-modern', 0, 'seed/tate-modern-2.jpg', 'Turbine Hall'),
  ('samir.aziz/sagrada-familia', 0, 'seed/sagrada-familia-2.jpg', 'Late afternoon'),
  ('samir.aziz/sagrada-familia', 1, 'seed/sagrada-familia-1.jpg', 'Looking up'),
  ('dgonzalez/sagrada-familia', 0, 'seed/sagrada-familia-3.jpg', 'The stained glass'),
  ('l.ferreira/bunkers-del-carmel', 0, 'seed/bunkers-del-carmel-1.jpg', 'Sunset'),
  ('l.ferreira/bunkers-del-carmel', 1, 'seed/bunkers-del-carmel-2.jpg', 'The old gun emplacement'),
  ('priya_n/pasteis-de-belem', 0, 'seed/pasteis-de-belem-4.jpg', 'The kitchen window'),
  ('l.ferreira/pasteis-de-belem', 0, 'seed/pasteis-de-belem-1.jpg', 'Fresh out of the oven'),
  ('l.ferreira/pasteis-de-belem', 1, 'seed/pasteis-de-belem-2.jpg', 'Still warm'),
  ('l.ferreira/pasteis-de-belem', 2, 'seed/pasteis-de-belem-3.jpg', 'The back rooms'),
  ('l.ferreira/miradouro-senhora-do-monte', 0, 'seed/miradouro-senhora-do-monte-1.jpg', 'After sunset'),
  ('l.ferreira/miradouro-senhora-do-monte', 1, 'seed/miradouro-senhora-do-monte-2.jpg', 'The chapel and the pines, earlier'),
  ('anneke.v/pantheon-rome', 0, 'seed/pantheon-rome-2.jpg', 'Light through the portico'),
  ('samir.aziz/pantheon-rome', 0, 'seed/pantheon-rome-1.jpg', 'The oculus'),
  ('claire.dup/galleria-borghese', 0, 'seed/galleria-borghese-1.jpg', 'Apollo and Daphne'),
  ('claire.dup/galleria-borghese', 1, 'seed/galleria-borghese-2.jpg', 'The villa'),
  ('claire.dup/da-enzo-al-29', 0, 'seed/da-enzo-al-29-2.jpg', 'Dessert, for the table'),
  ('samir.aziz/da-enzo-al-29', 0, 'seed/da-enzo-al-29-1.jpg', 'Cacio e pepe'),
  ('f.adeyemi/tempelhofer-feld', 0, 'seed/tempelhofer-feld-1.jpg', 'The runway on a Sunday'),
  ('f.adeyemi/tempelhofer-feld', 1, 'seed/tempelhofer-feld-2.jpg', 'Still has its markings'),
  ('anneke.v/aiguille-du-midi', 0, 'seed/aiguille-du-midi-1.jpg', 'The summit station'),
  ('d.lindqvist/aiguille-du-midi', 0, 'seed/aiguille-du-midi-2.jpg', 'Above the clouds'),
  ('d.lindqvist/aiguille-du-midi', 1, 'seed/aiguille-du-midi-3.jpg', 'The terrace'),
  ('dgonzalez/tsukiji-outer-market', 0, 'seed/tsukiji-outer-market-3.jpg', 'The lanes at nine'),
  ('kenji_travels/tsukiji-outer-market', 0, 'seed/tsukiji-outer-market-1.jpg', 'Tuna, ready to go'),
  ('kenji_travels/tsukiji-outer-market', 1, 'seed/tsukiji-outer-market-2.jpg', 'At the counter'),
  ('kenji_travels/senso-ji', 0, 'seed/senso-ji-1.jpg', 'Kaminarimon'),
  ('yuki_t/senso-ji', 0, 'seed/senso-ji-2.jpg', 'The gate on a quiet morning'),
  ('kenji_travels/omoide-yokocho', 0, 'seed/omoide-yokocho-1.jpg', 'Autumn in the alley'),
  ('kenji_travels/omoide-yokocho', 1, 'seed/omoide-yokocho-2.jpg', 'Six seats, one grill'),
  ('kenji_travels/fushimi-inari', 0, 'seed/fushimi-inari-1.jpg', 'Senbon torii'),
  ('kenji_travels/fushimi-inari', 1, 'seed/fushimi-inari-2.jpg', 'One of the fox guardians'),
  ('yuki_t/fushimi-inari', 0, 'seed/fushimi-inari-3.jpg', 'Halfway up, nobody around'),
  ('kenji_travels/arashiyama-bamboo-grove', 0, 'seed/arashiyama-bamboo-grove-1.jpg', 'Sunrise on the path'),
  ('kenji_travels/gwangjang-market', 0, 'seed/gwangjang-market-1.jpg', 'Bindaetteok'),
  ('kenji_travels/gwangjang-market', 1, 'seed/gwangjang-market-2.jpg', 'Yukhoe'),
  ('kenji_travels/gyeongbokgung', 0, 'seed/gyeongbokgung-1.jpg', 'Gyeonghoeru pavilion'),
  ('kenji_travels/gyeongbokgung', 1, 'seed/gyeongbokgung-2.jpg', 'The painted eaves'),
  ('yuki_t/wat-arun', 0, 'seed/wat-arun-1.jpg', 'From across the river'),
  ('yuki_t/wat-arun', 1, 'seed/wat-arun-2.jpg', 'The steps up'),
  ('dgonzalez/museo-frida-kahlo', 0, 'seed/museo-frida-kahlo-1.jpg', 'The Casa Azul'),
  ('dgonzalez/museo-frida-kahlo', 1, 'seed/museo-frida-kahlo-2.jpg', 'The courtyard'),
  ('dgonzalez/museo-frida-kahlo', 2, 'seed/museo-frida-kahlo-3.jpg', 'Frida and Diego lived in this house'),
  ('dgonzalez/xochimilco', 0, 'seed/xochimilco-1.jpg', 'Saturday at the embarcadero'),
  ('dgonzalez/xochimilco', 1, 'seed/xochimilco-2.jpg', 'Our boat'),
  ('j_okafor/table-mountain', 0, 'seed/table-mountain-3.jpg', 'Where Platteklip starts'),
  ('o_mbeki/table-mountain', 0, 'seed/table-mountain-1.jpg', 'Halfway up Platteklip'),
  ('o_mbeki/table-mountain', 1, 'seed/table-mountain-2.jpg', 'The city from near the top'),
  ('j_okafor/boulders-beach', 0, 'seed/boulders-beach-1.jpg', 'The main beach'),
  ('o_mbeki/boulders-beach', 0, 'seed/boulders-beach-2.jpg', 'Morning commute'),
  ('samir.aziz/jardin-majorelle', 0, 'seed/jardin-majorelle-1.jpg', 'Majorelle blue'),
  ('samir.aziz/jardin-majorelle', 1, 'seed/jardin-majorelle-2.jpg', 'The lily pond'),
  ('j_okafor/nike-art-gallery', 0, 'seed/nike-art-gallery-3.jpg', 'Every wall, every floor'),
  ('amara/nike-art-gallery', 0, 'seed/nike-art-gallery-1.jpg', 'Second floor'),
  ('amara/nike-art-gallery', 1, 'seed/nike-art-gallery-2.jpg', 'Out front'),
  ('j_okafor/lekki-conservation-centre', 0, 'seed/lekki-conservation-centre-3.jpg', 'Halfway across'),
  ('amara/lekki-conservation-centre', 0, 'seed/lekki-conservation-centre-1.jpg', 'The canopy walk'),
  ('amara/lekki-conservation-centre', 1, 'seed/lekki-conservation-centre-2.jpg', 'The boardwalk'),
  ('d.lindqvist/hallgrimskirkja', 0, 'seed/hallgrimskirkja-2.jpg', 'The organ'),
  ('anneke.v/hallgrimskirkja', 0, 'seed/hallgrimskirkja-1.jpg', 'Straight up'),
  ('l.ferreira/sugarloaf-mountain', 0, 'seed/sugarloaf-mountain-2.jpg', 'Sunset from the top'),
  ('l.ferreira/sugarloaf-mountain', 1, 'seed/sugarloaf-mountain-1.jpg', 'The second cable car'),
  ('o_mbeki/bondi-to-coogee-walk', 0, 'seed/bondi-to-coogee-walk-1.jpg', 'One of the bays on the way'),
  ('o_mbeki/bondi-to-coogee-walk', 1, 'seed/bondi-to-coogee-walk-2.jpg', 'Cliffs and sea all the way'),
  ('o_mbeki/bondi-icebergs', 0, 'seed/bondi-icebergs-1.jpg', 'The lap lanes'),
  ('yuki_t/rijksmuseum', 0, 'seed/rijksmuseum-2.jpg', 'The Night Watch, and its crowd'),
  ('anneke.v/rijksmuseum', 0, 'seed/rijksmuseum-1.jpg', 'The Gallery of Honour at opening'),
  ('samir.aziz/grand-bazaar', 0, 'seed/grand-bazaar-1.jpg', 'The lamp sellers'),
  ('samir.aziz/grand-bazaar', 1, 'seed/grand-bazaar-2.jpg', 'One of sixty-odd streets'),
  ('s.whitfield/arthurs-seat', 0, 'seed/arthurs-seat-2.jpg', 'From the top, out to sea'),
  ('s.whitfield/arthurs-seat', 1, 'seed/arthurs-seat-3.jpg', 'The castle from the crags'),
  ('s.whitfield/arthurs-seat', 2, 'seed/arthurs-seat-1.jpg', 'Arthur’s Seat in the evening'),
  ('folake/cafe-de-flore', 0, 'seed/cafe-de-flore-1.jpg', 'The terrace'),
  ('folake/cafe-de-flore', 1, 'seed/cafe-de-flore-2.jpg', 'Coffee first'),
  ('s.whitfield/monmouth-coffee', 0, 'seed/monmouth-coffee-1.jpg', 'The morning queue'),
  ('f.adeyemi/cafe-central-vienna', 0, 'seed/cafe-central-vienna-1.jpg', 'Under the vaults'),
  ('bea.santos/cafe-tortoni', 0, 'seed/cafe-tortoni-1.jpg', 'The main room'),
  ('bea.santos/cafe-tortoni', 1, 'seed/cafe-tortoni-2.jpg', 'Since 1858'),
  ('minji.k/cafe-giang', 0, 'seed/cafe-giang-1.jpg', 'Egg coffee'),
  ('priya_n/cafe-du-monde', 0, 'seed/cafe-du-monde-1.jpg', 'Beignets'),
  ('o_mbeki/grounds-of-alexandria', 0, 'seed/grounds-of-alexandria-1.jpg', 'Flat white and a slice of cake'),
  ('minji.k/jay-fai', 0, 'seed/jay-fai-1.jpg', 'The crab omelette, on the right'),
  ('liam.chen/tim-ho-wan', 0, 'seed/tim-ho-wan-2.jpg', 'Baked pork buns'),
  ('liam.chen/tim-ho-wan', 1, 'seed/tim-ho-wan-1.jpg', 'Sham Shui Po'),
  ('minji.k/tim-ho-wan', 0, 'seed/tim-ho-wan-3.jpg', 'Har gow'),
  ('dgonzalez/los-cocuyos', 0, 'seed/los-cocuyos-1.jpg', 'Tacos at 1am'),
  ('claire.dup/da-michele', 0, 'seed/da-michele-1.jpg', 'Margherita'),
  ('minji.k/din-tai-fung', 0, 'seed/din-tai-fung-1.jpg', 'Xiaolongbao'),
  ('minji.k/din-tai-fung', 1, 'seed/din-tai-fung-2.jpg', 'Eighteen pleats each'),
  ('arjun.m/maxwell-food-centre', 0, 'seed/maxwell-food-centre-1.jpg', 'Chicken rice'),
  ('arjun.m/maxwell-food-centre', 1, 'seed/maxwell-food-centre-2.jpg', 'Lunchtime'),
  ('amara/terra-kulture', 0, 'seed/terra-kulture-1.jpg', 'Jollof, plantain, chicken'),
  ('minji.k/ha-long-bay', 0, 'seed/ha-long-bay-1.jpg', 'Morning on the bay'),
  ('minji.k/ha-long-bay', 1, 'seed/ha-long-bay-2.jpg', 'The overnight boats'),
  ('bea.santos/machu-picchu', 0, 'seed/machu-picchu-1.jpg', 'After four days on the trail'),
  ('bea.santos/machu-picchu', 1, 'seed/machu-picchu-2.jpg', 'The cloud lifting'),
  ('liam.chen/lake-louise', 0, 'seed/lake-louise-1.jpg', 'From the trail to Lake Agnes'),
  ('liam.chen/lake-louise', 1, 'seed/lake-louise-2.jpg', 'The canoe dock'),
  ('samir.aziz/cappadocia-balloons', 0, 'seed/cappadocia-balloons-1.jpg', 'Sunrise over the valley'),
  ('samir.aziz/merzouga-dunes', 0, 'seed/merzouga-dunes-1.jpg', 'Sunset from the big dune'),
  ('samir.aziz/merzouga-dunes', 1, 'seed/merzouga-dunes-2.jpg', 'A camel, for scale'),
  ('d.lindqvist/sentiero-azzurro', 0, 'seed/sentiero-azzurro-1.jpg', 'Vernazza from the path'),
  ('bea.santos/iguazu-falls', 0, 'seed/iguazu-falls-1.jpg', 'The Devil''s Throat'),
  ('bea.santos/iguazu-falls', 1, 'seed/iguazu-falls-2.jpg', 'From the Brazilian side'),
  ('wanjiru.k/nairobi-national-park', 0, 'seed/nairobi-national-park-1.jpg', 'Morning drive'),
  ('wanjiru.k/nairobi-national-park', 1, 'seed/nairobi-national-park-2.jpg', 'Close enough'),
  ('arjun.m/gardens-by-the-bay', 0, 'seed/gardens-by-the-bay-1.jpg', 'The Supertrees'),
  ('arjun.m/gardens-by-the-bay', 1, 'seed/gardens-by-the-bay-2.jpg', 'Lit up at night'),
  ('anneke.v/keukenhof', 0, 'seed/keukenhof-1.jpg', 'Mid-April'),
  ('anneke.v/keukenhof', 1, 'seed/keukenhof-2.jpg', 'Hyacinths and tulips'),
  ('o_mbeki/kirstenbosch', 0, 'seed/kirstenbosch-1.jpg', 'The Boomslang'),
  ('o_mbeki/kirstenbosch', 1, 'seed/kirstenbosch-2.jpg', 'Table Mountain behind'),
  ('priya_n/central-park', 0, 'seed/central-park-1.jpg', 'Autumn from the Lake'),
  ('priya_n/central-park', 1, 'seed/central-park-2.jpg', 'Bow Bridge'),
  ('liam.chen/shotover-jet', 0, 'seed/shotover-jet-1.jpg', 'The 360° spin'),
  ('arjun.m/uluwatu-surf', 0, 'seed/uluwatu-surf-1.jpg', 'The cliffs above the break'),
  ('bea.santos/maracana', 0, 'seed/maracana-1.jpg', 'Derby night'),
  ('liam.chen/whistler-blackcomb', 0, 'seed/whistler-blackcomb-1.jpg', 'Powder day'),
  ('liam.chen/whistler-blackcomb', 1, 'seed/whistler-blackcomb-2.jpg', 'Across to Whistler'),
  ('claire.dup/louvre', 0, 'seed/louvre-1.jpg', 'The pyramid'),
  ('claire.dup/louvre', 1, 'seed/louvre-2.jpg', 'At dusk'),
  ('claire.dup/uffizi', 0, 'seed/uffizi-1.jpg', 'The long corridor'),
  ('s.whitfield/british-museum', 0, 'seed/british-museum-1.jpg', 'The Great Court'),
  ('wanjiru.k/zeitz-mocaa', 0, 'seed/zeitz-mocaa-1.jpg', 'The atrium'),
  ('dgonzalez/museo-de-antropologia', 0, 'seed/museo-de-antropologia-1.jpg', 'The umbrella'),
  ('samir.aziz/colosseum', 0, 'seed/colosseum-1.jpg', 'From the outside'),
  ('samir.aziz/colosseum', 1, 'seed/colosseum-2.jpg', 'Underground'),
  ('folake/eiffel-tower', 0, 'seed/eiffel-tower-1.jpg', 'From Trocadéro'),
  ('samir.aziz/petra', 0, 'seed/petra-1.jpg', 'The Treasury from the Siq'),
  ('arjun.m/angkor-wat', 0, 'seed/angkor-wat-1.jpg', 'Sunrise'),
  ('liam.chen/golden-gate-bridge', 0, 'seed/golden-gate-bridge-1.jpg', 'The fog, lifting'),
  ('bea.santos/christ-the-redeemer', 0, 'seed/christ-the-redeemer-1.jpg', 'First train up'),
  ('claire.dup/alhambra', 0, 'seed/alhambra-1.jpg', 'Court of the Lions'),
  ('claire.dup/alhambra', 1, 'seed/alhambra-2.jpg', 'After dark'),
  ('f.adeyemi/charles-bridge', 0, 'seed/charles-bridge-1.jpg', '6am'),
  ('arjun.m/taj-mahal', 0, 'seed/taj-mahal-1.jpg', 'Through the gate'),
  ('wanjiru.k/pyramids-of-giza', 0, 'seed/pyramids-of-giza-1.jpg', 'From the viewpoint'),
  ('wanjiru.k/pyramids-of-giza', 1, 'seed/pyramids-of-giza-2.jpg', 'The Sphinx'),
  ('j_okafor/oia-santorini', 0, 'seed/oia-santorini-1.jpg', 'Blue domes at 7am'),
  ('j_okafor/oia-santorini', 1, 'seed/oia-santorini-2.jpg', 'Ammoudi Bay, below Oia'),
  ('l.ferreira/la-boqueria', 0, 'seed/la-boqueria-1.jpg', 'The front stalls'),
  ('yuki_t/nishiki-market', 0, 'seed/nishiki-market-1.jpg', 'Saturday morning'),
  ('samir.aziz/chefchaouen', 0, 'seed/chefchaouen-1.jpg', 'Blue on blue'),
  ('samir.aziz/chefchaouen', 1, 'seed/chefchaouen-2.jpg', 'The steps'),
  ('d.lindqvist/blue-lagoon', 0, 'seed/blue-lagoon-1.jpg', 'Straight from the airport'),
  ('kenji_travels/dotonbori', 0, 'seed/dotonbori-1.jpg', 'The canal at night'),
  ('kenji_travels/dotonbori', 1, 'seed/dotonbori-2.jpg', 'The famous crab'),
  ('samir.aziz/jemaa-el-fnaa', 0, 'seed/jemaa-el-fnaa-1.jpg', 'At dusk')
) as m(review, position, path, caption)
on conflict do nothing;
