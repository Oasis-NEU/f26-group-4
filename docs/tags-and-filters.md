# Tags and filters

Where the tag system is, what's been decided, and what's left. Written while
working on "dynamic filters" — people should be able to tag a post with
anything, and tapping a tag should narrow what they're looking at.

## The idea

One growing list of tags. Someone posting a place picks as many as fit —
Hiking, Skating, Bachata, Beaches, Cafes, Biking, Boat Rides, Solo, Romantic,
Adventurous, Unique, Magical — and if the one they want isn't there, they add
it and it exists for everyone from then on.

## How adding a tag works (fixed Nov 22)

You can type a tag that doesn't exist yet and it sticks. Three links had to be
joined up, and the last one was the one that mattered:

1. **The picker offers it.** `SearchTagField`'s `allowNew` prop shows an
   "Add …" row. Upload's "Suited for" picker sets it.

2. **Nothing in the app creates the tag**, on purpose. The app just sends what
   was typed, so one place decides what a tag is.

3. **The database creates it.** `create_review()` used to collect tags with an
   **inner join** against `suited_for_tags`, so a tag that wasn't already a row
   was dropped — no error, the post saved looking fine, minus the tag.
   `20261121211934_growable_suited_for_tags.sql` replaces that join with
   `private.collect_suited_for()`, which adds the tag and then uses it.

Pushed to the shared project on Nov 22 ([#34]).  Two bugs were caught testing
it locally first, both worth remembering:

- **Missing `grant execute`.** `core.sql` turns off "everyone may run a new
  function", and `create_review()` isn't `security definer`, so it calls the
  new function as the person posting. Without the grant *every* post failed
  with "permission denied for function collect_suited_for" — not just posts
  with a new tag. Any new function needs its own grant.
- **Tag order changed.** The new function returned tags in the order they were
  picked; the `array_agg(distinct …)` it replaced returned them sorted. It
  sorts now.

[#34]: https://github.com/Oasis-NEU/f26-group-4/pull/34

## Decided

| Question | Decision |
| --- | --- |
| One list, or keep "what it is" separate from "how it feels"? | **One big growable list.** Cafes and Romantic live together; a post picks several. |
| Tapping a tag — new page, or filter what you're looking at? | **Filter what you're looking at.** Filters add up: the region you already had stays, and the tag you tapped joins it. An earlier note said "new page", but that's how the old Explore → city page worked and it was deleted for showing the same places as the feed. |
| Tag order | **By how much they're used**, so common tags surface and one-offs sink. |
| Region and distance filters | Region works already (`src/lib/regions.ts`). Distance is wanted but needs the phone's location. |

## Still to do

### Phase 1 — let the list grow — **done**

The migration is pushed, `src/types/database.ts` is regenerated, and Upload's
"Suited for" picker keeps what you type. Two things were left open in review:

1. **New tags sort to the front.** They're created with `sort_order` 0, so a
   tag one person invented sits above the starter ten in every picker. That's
   backwards. It's also the same problem as "order tags by how much they're
   used", which was always the plan — a count of how often each slug appears in
   `places.suited_for` is an aggregate, so it wants its own small migration (a
   view or a function) rather than counting in the app. **Do them together.**

2. **No length limit on a tag name.** Nothing stops someone pasting a
   paragraph into the "Add …" row and it becoming a tag forever. A check
   constraint on `label` is the fix, and the picker should stop it before the
   post is sent so the person gets told rather than silently trimmed.

### Phase 2 — fold place type into the same list

`places.place_type` is a **required foreign key** to `public.place_types`:
every place has exactly one, and the database rejects anything not in that
table. That's why Cafes can't grow the way Romantic can.

Merging it into the one list means changing a required column on every place,
and `place_type` is used by the feed filters, the Explore tiles
(`src/lib/suggestions.ts` builds "Cafes in France" from it), `place-rows.ts`
and the city tiles. **Worth doing, but it's a proper migration and a team
decision — not a side effect of a UI change.**

### Phase 3 — AI tag suggestions (postponed, keep for later)

> **ISSUE NOTE — suggest tags when someone posts.**
>
> When someone writes a review and adds photos, suggest tags for them rather
> than making them think of the words: read the review text and the photos,
> and offer "Hiking", "Scenic", "Dog friendly" as one-tap chips they can
> accept or ignore.
>
> Why it's worth it: the hard part of a growable tag list is that people don't
> tag things, or everyone invents a slightly different word for the same idea
> ("Cafes" vs "Coffee" vs "Coffee shops"). Suggesting from what they already
> wrote fixes both — it's less work for them, and it steers everyone towards
> the same words.
>
> What it needs: a Supabase Edge Function (the model key must never go in the
> app — see `docs/backend-plan.md`), called after a review is created, writing
> its suggestions back for the poster to confirm. Decide whether suggestions
> apply automatically or need a tap; automatic is tempting and gets wrong tags
> onto places nobody checks.
>
> A cheaper first step that needs no model: when someone types a tag that's
> close to an existing one, offer the existing one first — "did you mean
> Cafes?" — which stops most of the duplicate-word problem on its own.

### Also noted

- **Distance filter.** `expo-location` is installed. Needs the permission
  prompt, and only works for places that have coordinates — `latitude` and
  `longitude` are nullable, and a place without them "just stays off the map".
- **Two slug styles.** `suited_for_tags` has `remote work` with a space;
  `interests` has `street-food` with a dash. Anything comparing the two has to
  know that. A migration joining the tables would fix it — see
  `docs/data-layer.md`, Open decisions.
