// Reviews by one person (the Profile page's "Places I've been", badges and
// goals), and likes. A review is a post: it's what Upload creates (posts.ts),
// and what its author can edit or delete from the post's own page.

import { currentUserId, supabase } from '@/lib/supabase';

import { deleteMedia } from './media';
import { REVIEW_SELECT, toReview, type ReviewRow } from './place-rows';

import type { Review } from '@/types/review';

export type AuthoredReview = Review & { placeName: string };

type AuthoredRow = ReviewRow & {
  place: {
    id: string;
    name: string;
    place_type: string;
    address: string;
    website: string | null;
    city: { name: string; country: string } | null;
  } | null;
};

// Every review this user wrote, newest first.
export async function getReviewsByAuthor(authorId: string): Promise<AuthoredReview[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select(`${REVIEW_SELECT}, place:places(id, name, place_type, address, website, city:cities(name, country))`)
    .eq('author_id', authorId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as unknown as AuthoredRow[]).flatMap((row) =>
    row.place ? [{ ...toReview(row, row.place), placeName: row.place.name }] : [],
  );
}

// One review by its own id, for opening a post directly (reviews/[id].tsx) --
// there's no standalone "post" table, a review already is one.
export async function getReviewById(id: string): Promise<AuthoredReview | null> {
  const { data, error } = await supabase
    .from('reviews')
    .select(`${REVIEW_SELECT}, place:places(id, name, place_type, address, website, city:cities(name, country))`)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  const row = data as unknown as AuthoredRow | null;
  return row?.place ? { ...toReview(row, row.place), placeName: row.place.name } : null;
}

// Ids of every review the signed-in user liked. Shared by every heart, the way
// getSavedPlaceIds is shared by every bookmark.
export async function getLikedReviewIds(): Promise<string[]> {
  const userId = await currentUserId();
  const { data, error } = await supabase.from('review_likes').select('review_id').eq('user_id', userId);
  if (error) throw error;
  return data.map((row) => row.review_id);
}

// The signed-in user's rating of every place they've rated, as { placeId: rating }.
// Shared by every "You" badge, the way getLikedReviewIds is shared by every
// heart (docs/data-layer.md, rule 6).
export async function getMyRatings(): Promise<Record<string, number>> {
  const userId = await currentUserId();
  const { data, error } = await supabase.from('reviews').select('place_id, rating').eq('author_id', userId);
  if (error) throw error;
  const ratings: Record<string, number> = {};
  for (const row of data) {
    ratings[row.place_id] = row.rating;
  }
  return ratings;
}

// Rates a place without writing a post: what tapping the "You" badge does.
//
// There's one review per person per place, and the rating lives on it. So if
// you've already reviewed the place this changes only the rating, and leaves
// what you wrote, your tags and your photos alone. If you haven't, it adds a
// review that's just the rating.
//
// That's why this is an upsert of the rating column and not create_review():
// that function replaces the words and tags as well, so a quick rating would
// wipe the review you'd written. The row-level security on reviews already
// lets you add and edit your own.
export async function ratePlace(placeId: string, rating: number): Promise<void> {
  const userId = await currentUserId();
  const { error } = await supabase
    .from('reviews')
    .upsert({ place_id: placeId, author_id: userId, rating }, { onConflict: 'place_id,author_id' });
  if (error) throw error;
}

// Edits your own post: its words and its star rating. The photos, the tags
// and the place stay as they were posted. Empty words leave a post that's
// just the rating, the same as one made with the "You" badge. The database
// only lets you edit your own ("reviews: edit own"), so editing anyone
// else's changes nothing, and that's reported as an error.
export async function updateReview(reviewId: string, changes: { rating: number; body: string }): Promise<void> {
  const text = changes.body.trim();
  const { data, error } = await supabase
    .from('reviews')
    .update({ rating: changes.rating, body: text || null })
    .eq('id', reviewId)
    .select('id');
  if (error) throw error;
  if (data.length === 0) throw new Error("Couldn't edit that post.");
}

// Deletes your own post for good. The database deletes its photo list, its
// likes and its comments along with it, and your rating of the place goes
// too: the rating lives on the post (see ratePlace). The place itself stays.
// The photo files are in storage, which the database can't touch, so they're
// removed here once the post is gone. A file that won't go is only wasted
// space, so that doesn't count as the delete failing.
export async function deleteReview(reviewId: string): Promise<void> {
  const { data: photos, error: photosError } = await supabase
    .from('review_media')
    .select('path')
    .eq('review_id', reviewId);
  if (photosError) throw photosError;

  // "reviews: delete own" leaves anyone else's post where it is.
  const { data: deleted, error } = await supabase.from('reviews').delete().eq('id', reviewId).select('id');
  if (error) throw error;
  if (deleted.length === 0) throw new Error("Couldn't delete that post.");

  await deleteMedia(photos.map((photo) => photo.path)).catch(() => {});
}

export async function likeReview(reviewId: string): Promise<void> {
  // user_id fills itself in from the session.
  const { error } = await supabase.from('review_likes').insert({ review_id: reviewId });
  if (error && error.code !== '23505') throw error; // 23505: already liked, which is fine
}

export async function unlikeReview(reviewId: string): Promise<void> {
  const userId = await currentUserId();
  const { error } = await supabase.from('review_likes').delete().eq('review_id', reviewId).eq('user_id', userId);
  if (error) throw error;
}

export type ReviewComment = {
  id: string;
  author: string;
  authorId: string;
  text: string;
};

export async function getReviewComments(reviewId: string): Promise<ReviewComment[]> {
  const { data, error } = await supabase
    .from('review_comments')
    .select('id, author_id, body, author:profiles!review_comments_author_id_fkey(username)')
    .eq('review_id', reviewId)
    .order('created_at')
    .order('id');
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    authorId: row.author_id,
    author: row.author?.username ?? 'someone',
    text: row.body,
  }));
}

export async function addReviewComment(reviewId: string, text: string): Promise<void> {
  const { error } = await supabase
    .from('review_comments')
    .insert({ review_id: reviewId, body: text.trim() });
  if (error) throw error;
}
