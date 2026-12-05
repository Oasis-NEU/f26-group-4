-- Cities the demo places and people need that aren't in the fixed list (the
-- 14 in 20261108190649_core.sql, which every project gets).
--
-- Each one is only added if it's missing. Someone may already have posted
-- from the same city through Upload, which adds it under an id made from the
-- typed name ('kyoto-japan'), and there can only be one city per name and
-- country. So `on conflict do nothing` keeps theirs, and the other seed files
-- find whichever one exists with seed.city('Kyoto', 'Japan').

insert into public.cities (id, name, country, country_code, latitude, longitude) values
  ('kyoto-jp', 'Kyoto', 'Japan', 'JP', 35.0116, 135.7681),
  ('seoul-kr', 'Seoul', 'South Korea', 'KR', 37.5665, 126.9780),
  ('bangkok-th', 'Bangkok', 'Thailand', 'TH', 13.7563, 100.5018),
  ('mexico-city-mx', 'Mexico City', 'Mexico', 'MX', 19.4326, -99.1332),
  ('cape-town-za', 'Cape Town', 'South Africa', 'ZA', -33.9249, 18.4241),
  ('marrakech-ma', 'Marrakech', 'Morocco', 'MA', 31.6295, -7.9811),
  ('reykjavik-is', 'Reykjavik', 'Iceland', 'IS', 64.1466, -21.9426),
  ('rio-de-janeiro-br', 'Rio de Janeiro', 'Brazil', 'BR', -22.9068, -43.1729),
  ('sydney-au', 'Sydney', 'Australia', 'AU', -33.8688, 151.2093),
  ('amsterdam-nl', 'Amsterdam', 'Netherlands', 'NL', 52.3676, 4.9041),
  ('istanbul-tr', 'Istanbul', 'Turkey', 'TR', 41.0082, 28.9784),
  ('edinburgh-gb', 'Edinburgh', 'United Kingdom', 'GB', 55.9533, -3.1883),
  ('vienna-at', 'Vienna', 'Austria', 'AT', 48.2082, 16.3738),
  ('buenos-aires-ar', 'Buenos Aires', 'Argentina', 'AR', -34.6037, -58.3816),
  ('puerto-iguazu-ar', 'Puerto Iguazú', 'Argentina', 'AR', -25.5991, -54.5736),
  ('hanoi-vn', 'Hanoi', 'Vietnam', 'VN', 21.0278, 105.8342),
  ('ha-long-vn', 'Ha Long', 'Vietnam', 'VN', 20.9101, 107.1839),
  ('new-orleans-us', 'New Orleans', 'United States', 'US', 29.9511, -90.0715),
  ('san-francisco-us', 'San Francisco', 'United States', 'US', 37.7749, -122.4194),
  ('hong-kong-hk', 'Hong Kong', 'Hong Kong', 'HK', 22.3193, 114.1694),
  ('taipei-tw', 'Taipei', 'Taiwan', 'TW', 25.0330, 121.5654),
  ('singapore-sg', 'Singapore', 'Singapore', 'SG', 1.3521, 103.8198),
  ('osaka-jp', 'Osaka', 'Japan', 'JP', 34.6937, 135.5023),
  ('naples-it', 'Naples', 'Italy', 'IT', 40.8518, 14.2681),
  ('vernazza-it', 'Vernazza', 'Italy', 'IT', 44.1350, 9.6847),
  ('granada-es', 'Granada', 'Spain', 'ES', 37.1773, -3.5986),
  ('prague-cz', 'Prague', 'Czechia', 'CZ', 50.0755, 14.4378),
  ('santorini-gr', 'Santorini', 'Greece', 'GR', 36.3932, 25.4615),
  ('lisse-nl', 'Lisse', 'Netherlands', 'NL', 52.2577, 4.5578),
  ('grindavik-is', 'Grindavík', 'Iceland', 'IS', 63.8424, -22.4338),
  ('goreme-tr', 'Göreme', 'Turkey', 'TR', 38.6431, 34.8289),
  ('merzouga-ma', 'Merzouga', 'Morocco', 'MA', 31.0802, -4.0134),
  ('chefchaouen-ma', 'Chefchaouen', 'Morocco', 'MA', 35.1688, -5.2636),
  ('giza-eg', 'Giza', 'Egypt', 'EG', 29.9870, 31.2118),
  ('wadi-musa-jo', 'Wadi Musa', 'Jordan', 'JO', 30.3216, 35.4801),
  ('nairobi-ke', 'Nairobi', 'Kenya', 'KE', -1.2921, 36.8219),
  ('agra-in', 'Agra', 'India', 'IN', 27.1767, 78.0081),
  ('siem-reap-kh', 'Siem Reap', 'Cambodia', 'KH', 13.3671, 103.8448),
  ('uluwatu-id', 'Uluwatu', 'Indonesia', 'ID', -8.8291, 115.0849),
  ('cusco-pe', 'Cusco', 'Peru', 'PE', -13.5319, -71.9675),
  ('banff-ca', 'Banff', 'Canada', 'CA', 51.1784, -115.5708),
  ('whistler-ca', 'Whistler', 'Canada', 'CA', 50.1163, -122.9574),
  ('vancouver-ca', 'Vancouver', 'Canada', 'CA', 49.2827, -123.1207),
  ('queenstown-nz', 'Queenstown', 'New Zealand', 'NZ', -45.0312, 168.6626)
on conflict do nothing;
