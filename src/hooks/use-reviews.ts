// Reviews: a person's reviews, likes, and posting from Upload.
import { queryOptions, skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query-keys';
import { checkBadges } from '@/services/badges';
import { createPost } from '@/services/posts';
import {
  addReviewComment,
  getLikedReviewIds,
  getMyRatings,
  getReviewById,
  getReviewComments,
  getReviewsByAuthor,
  likeReview,
  ratePlace,
  unlikeReview,
} from '@/services/reviews';

// Every review one person wrote, newest first. Waits while there's no id yet.
export function useReviewsByUser(userId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.reviews.byUser(userId ?? ''),
    queryFn: userId ? () => getReviewsByAuthor(userId) : skipToken,
  });
}

// One review (a post), for opening it directly. Waits while there's no id yet.
export function useReview(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.reviews.detail(id ?? ''),
    queryFn: id ? () => getReviewById(id) : skipToken,
  });
}

// Ids of every review the signed-in user liked, shared by every heart.
const likedIdsQuery = queryOptions({
  queryKey: queryKeys.reviews.likedIds,
  queryFn: getLikedReviewIds,
});

export function useIsLiked(reviewId: string | undefined): boolean {
  const { data } = useQuery({ ...likedIdsQuery, select: (ids) => (reviewId ? ids.includes(reviewId) : false) });
  return data ?? false;
}

type ToggleLike = { reviewId: string; like: boolean };

// The heart flips straight away, and flips back if saving fails.
export function useToggleLike() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reviewId, like }: ToggleLike) => (like ? likeReview(reviewId) : unlikeReview(reviewId)),
    onMutate: async ({ reviewId, like }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.reviews.likedIds });
      const previous = queryClient.getQueryData<string[]>(queryKeys.reviews.likedIds);
      queryClient.setQueryData<string[]>(queryKeys.reviews.likedIds, (ids = []) =>
        like ? [...ids, reviewId] : ids.filter((id) => id !== reviewId),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData(queryKeys.reviews.likedIds, context?.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reviews.likedIds });
    },
  });
}

// The signed-in user's rating of every place they've rated. Fetched once and
// shared by every "You" badge.
const myRatingsQuery = queryOptions({
  queryKey: queryKeys.reviews.myRatings,
  queryFn: getMyRatings,
});

// Your rating of one place, or undefined if you haven't rated it.
export function useMyRating(placeId: string): number | undefined {
  const { data } = useQuery({ ...myRatingsQuery, select: (ratings) => ratings[placeId] });
  return data;
}

type RatePlace = { placeId: string; rating: 1 | 2 | 3 | 4 | 5 };

// Tapping the "You" badge and picking stars. The badge changes straight away,
// on every card for that place, and goes back if saving fails.
//
// A rating is a review, so afterwards everything a review changes is
// refreshed: the place's average, your profile's places, and badges, which
// count the places you've reviewed.
export function useRatePlace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ placeId, rating }: RatePlace) => ratePlace(placeId, rating),
    onMutate: async ({ placeId, rating }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.reviews.myRatings });
      const previous = queryClient.getQueryData<Record<string, number>>(queryKeys.reviews.myRatings);
      queryClient.setQueryData<Record<string, number>>(queryKeys.reviews.myRatings, (ratings = {}) => ({
        ...ratings,
        [placeId]: rating,
      }));
      return { previous };
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData(queryKeys.reviews.myRatings, context?.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reviews.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.places.all });
      checkBadges()
        .then(() => queryClient.invalidateQueries({ queryKey: queryKeys.badges.all }))
        .catch(() => {}); // a badge check failing shouldn't look like the rating failed
    },
  });
}

// Upload's Post button. A post can add a place and a city and changes ratings,
// so everything that shows places is refreshed afterwards.
export function useCreatePost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPost,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.places.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.cities.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.reviews.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.collections.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.saves.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.interests.suggested });
      // Most badges are earned by posting -- see docs/data-layer.md ("Badges").
      checkBadges().then(() => queryClient.invalidateQueries({ queryKey: queryKeys.badges.all }));
    },
  });
}

export function useReviewComments(reviewId: string) {
  return useQuery({
    queryKey: queryKeys.reviews.comments(reviewId),
    queryFn: () => getReviewComments(reviewId),
  });
}

export function useAddReviewComment(reviewId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (text: string) => addReviewComment(reviewId, text),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.reviews.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.places.all }),
      ]);
    },
  });
}
