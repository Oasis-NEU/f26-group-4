-- Follows, follow requests and close friends.
--
-- The story: Folake is friends-only, so these are follows she accepted, and
-- Amara's follow is still waiting in her inbox. Kenji follows Folake and is
-- her close friend, so he sees her city and dates. Folake follows people who
-- post a lot, so her Explore shows "friends here" and friends' ratings.
-- Anneke is the one person who follows both Folake and Amara, which makes
-- her "1 mutual" when Folake sees Amara.

insert into public.follows (follower_id, following_id, notify_posts, created_at)
select seed.user(f.follower), seed.user(f.following), f.notify_posts, now() - f.age
from (values
  ('kenji_travels', 'folake', false, interval '80 days'),
  ('folake', 'kenji_travels', true, interval '80 days'),
  ('folake', 'claire.dup', false, interval '79 days'),
  ('folake', 'anneke.v', false, interval '78 days'),
  ('folake', 'l.ferreira', false, interval '77 days'),
  ('folake', 'priya_n', false, interval '76 days'),
  ('folake', 'yuki_t', false, interval '75 days'),
  ('kenji_travels', 'yuki_t', true, interval '74 days'),
  ('kenji_travels', 'dgonzalez', false, interval '73 days'),
  ('kenji_travels', 's.whitfield', false, interval '72 days'),
  ('kenji_travels', 'claire.dup', false, interval '71 days'),
  ('amara', 'j_okafor', false, interval '70 days'),
  ('amara', 'f.adeyemi', false, interval '69 days'),
  ('anneke.v', 'folake', false, interval '68 days'),
  ('anneke.v', 'amara', false, interval '67 days'),
  ('anneke.v', 'd.lindqvist', false, interval '66 days'),
  ('anneke.v', 'claire.dup', false, interval '65 days'),
  ('anneke.v', 'yuki_t', false, interval '64 days'),
  ('l.ferreira', 'folake', false, interval '63 days'),
  ('l.ferreira', 'priya_n', false, interval '62 days'),
  ('l.ferreira', 'samir.aziz', false, interval '61 days'),
  ('l.ferreira', 'claire.dup', false, interval '60 days'),
  ('priya_n', 'folake', false, interval '59 days'),
  ('priya_n', 'l.ferreira', false, interval '58 days'),
  ('priya_n', 'f.adeyemi', false, interval '57 days'),
  ('priya_n', 's.whitfield', false, interval '56 days'),
  ('claire.dup', 'kenji_travels', false, interval '55 days'),
  ('claire.dup', 'folake', false, interval '54 days'),
  ('claire.dup', 'anneke.v', false, interval '53 days'),
  ('claire.dup', 'samir.aziz', false, interval '52 days'),
  ('yuki_t', 'kenji_travels', false, interval '51 days'),
  ('yuki_t', 'folake', false, interval '50 days'),
  ('yuki_t', 'anneke.v', false, interval '49 days'),
  ('dgonzalez', 'kenji_travels', false, interval '48 days'),
  ('dgonzalez', 's.whitfield', false, interval '47 days'),
  ('dgonzalez', 'claire.dup', false, interval '46 days'),
  ('dgonzalez', 'samir.aziz', false, interval '45 days'),
  ('s.whitfield', 'kenji_travels', false, interval '44 days'),
  ('s.whitfield', 'dgonzalez', false, interval '43 days'),
  ('s.whitfield', 'anneke.v', false, interval '42 days'),
  ('s.whitfield', 'o_mbeki', false, interval '41 days'),
  ('j_okafor', 'amara', false, interval '40 days'),
  ('j_okafor', 'f.adeyemi', false, interval '39 days'),
  ('j_okafor', 'o_mbeki', false, interval '38 days'),
  ('j_okafor', 's.whitfield', false, interval '37 days'),
  ('d.lindqvist', 'anneke.v', false, interval '36 days'),
  ('d.lindqvist', 'o_mbeki', false, interval '35 days'),
  ('d.lindqvist', 's.whitfield', false, interval '34 days'),
  ('samir.aziz', 'l.ferreira', false, interval '33 days'),
  ('samir.aziz', 'dgonzalez', false, interval '32 days'),
  ('samir.aziz', 'claire.dup', false, interval '31 days'),
  ('o_mbeki', 'kenji_travels', false, interval '30 days'),
  ('o_mbeki', 'j_okafor', false, interval '29 days'),
  ('o_mbeki', 'd.lindqvist', false, interval '28 days'),
  ('o_mbeki', 's.whitfield', false, interval '27 days'),
  ('f.adeyemi', 'amara', false, interval '26 days'),
  ('f.adeyemi', 'j_okafor', false, interval '25 days'),
  ('f.adeyemi', 'priya_n', false, interval '24 days'),
  ('kenji_travels', 'minji.k', false, interval '23 days'),
  ('minji.k', 'kenji_travels', false, interval '22 days'),
  ('minji.k', 'yuki_t', false, interval '21 days'),
  ('minji.k', 'arjun.m', false, interval '20 days'),
  ('yuki_t', 'minji.k', false, interval '19 days'),
  ('arjun.m', 'minji.k', false, interval '18 days'),
  ('arjun.m', 'wanjiru.k', false, interval '17 days'),
  ('arjun.m', 'samir.aziz', false, interval '16 days'),
  ('wanjiru.k', 'arjun.m', false, interval '15 days'),
  ('wanjiru.k', 'o_mbeki', false, interval '14 days'),
  ('wanjiru.k', 'j_okafor', false, interval '13 days'),
  ('o_mbeki', 'wanjiru.k', false, interval '12 days'),
  ('amara', 'wanjiru.k', false, interval '11 days'),
  ('bea.santos', 'l.ferreira', false, interval '10 days'),
  ('bea.santos', 'liam.chen', false, interval '9 days'),
  ('bea.santos', 'dgonzalez', false, interval '8 days'),
  ('l.ferreira', 'bea.santos', false, interval '7 days'),
  ('dgonzalez', 'bea.santos', false, interval '6 days'),
  ('liam.chen', 'bea.santos', false, interval '5 days'),
  ('liam.chen', 'd.lindqvist', false, interval '4 days'),
  ('liam.chen', 'minji.k', false, interval '3 days'),
  ('d.lindqvist', 'liam.chen', false, interval '2 days')
) as f(follower, following, notify_posts, age)
on conflict do nothing;

insert into public.follow_requests (from_id, to_id, created_at)
select seed.user(r.from_user), seed.user(r.to_user), now() - r.age
from (values
  ('amara', 'folake', interval '3 days')
) as r(from_user, to_user, age)
on conflict do nothing;

insert into public.close_friends (owner_id, friend_id)
select seed.user(c.owner), seed.user(c.friend)
from (values
  ('folake', 'kenji_travels')
) as c(owner, friend)
on conflict do nothing;
