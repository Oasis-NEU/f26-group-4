-- Share a collection with a friend.
--
-- WHY: a collection is one person's folder today. We want "Europe Trip" to be
-- something you and the two friends you're going with all see, with their
-- faces on the tile.
--
-- WHAT THIS ADDS:
--   1. collection_members -- who else is on a collection
--   2. private.is_collection_member() -- the check the policies use
--   3. a wider read rule on collections, so a member can actually see one
--
-- >>> PLEASE READ PART 3 PROPERLY. <<<
-- It replaces the existing select policy on `collections`. That is a real
-- privacy change: until now a private collection was visible to its owner and
-- nobody else, and after this it's also visible to anyone the owner has added.
-- That's the whole point of the feature, but it's the kind of change that
-- should be a decision rather than a side effect, so it's called out here
-- rather than buried. Nothing else about who sees what changes: the public
-- rule underneath is copied across exactly as it was, blocks included.
--
-- WHAT THIS DOESN'T DO: members can look, not touch. Adding and removing
-- places stays with the owner (collection_places' policies are untouched), and
-- only the owner can add or remove members. A member can take themselves out.
-- Letting friends add places too is a bigger question -- whose saves are they,
-- what happens when the owner deletes the collection -- so it's left alone.

-- 1. The table ------------------------------------------------------------

create table if not exists public.collection_members (
  collection_id uuid not null references public.collections (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (collection_id, user_id)
);

comment on table public.collection_members is
  'People other than the owner who can see a collection. The owner is NOT a row here.';

-- Looking up "which collections am I in" is how the tiles load, so index the
-- side the primary key doesn't already cover.
create index if not exists collection_members_user_id_idx
  on public.collection_members (user_id);

alter table public.collection_members enable row level security;

-- Tables aren't open to the API on their own (backend-plan.md, "Writing
-- migrations"), so without these the app gets error 42501.
grant select, insert, delete on public.collection_members to authenticated;
grant all on public.collection_members to service_role;

-- 2. The membership check -------------------------------------------------
--
-- security definer, and it reads collection_members directly. That matters:
-- the policy on `collections` below asks "is this person a member?", and if
-- that question had to go through collection_members' OWN policy -- which asks
-- about the collection -- the two would call each other forever. A definer
-- function reads the table without policies, which breaks the loop.
--
-- It lives in `private` because it skips RLS (backend-plan.md).

create or replace function private.is_collection_member(p_collection uuid, p_user uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.collection_members m
    where m.collection_id = p_collection and m.user_id = p_user
  );
$$;

-- Postgres lets everyone run a new function; the first migration turned that
-- default off, so this needs its own grant.
grant execute on function private.is_collection_member(uuid, uuid) to authenticated, service_role;

-- 3. Who can see a collection ---------------------------------------------
--
-- The one new line is `or private.is_collection_member(...)`. Everything else
-- is the policy from core.sql, copied as it stands.

drop policy if exists "collections: yours, and others' public ones" on public.collections;

create policy "collections: yours, ones you're in, and others' public ones" on public.collections
  for select to authenticated
  using (
    owner_id = (select auth.uid())
    -- NEW: someone the owner added can see it, private or not.
    or private.is_collection_member(id, (select auth.uid()))
    or (
      not is_private
      and not private.has_blocked(owner_id, (select auth.uid()))
      and (parent_id is null or not private.collection_is_private(parent_id))
    )
  );

-- 4. Who can see, add and remove members ----------------------------------

-- You can see the members of a collection you can see. The `exists` goes
-- through the policy above, which is what makes "a collection you can see"
-- mean the right thing without repeating its rules here.
create policy "collection_members: read with its collection" on public.collection_members
  for select to authenticated
  using (exists (select 1 from public.collections c where c.id = collection_members.collection_id));

-- Only the owner adds people.
create policy "collection_members: the owner adds" on public.collection_members
  for insert to authenticated
  with check (exists (
    select 1 from public.collections c
    where c.id = collection_members.collection_id and c.owner_id = (select auth.uid())
  ));

-- The owner removes anyone; you can always remove yourself.
create policy "collection_members: the owner removes, or you leave" on public.collection_members
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.collections c
      where c.id = collection_members.collection_id and c.owner_id = (select auth.uid())
    )
  );
