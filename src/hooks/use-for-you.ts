// The "For you" rating on a place. The sums are in src/lib/for-you-rating.ts;
// this is just the part that fetches what they need.
import { forYouRating } from '@/lib/for-you-rating';
import { useInterestsByIds } from '@/hooks/use-interests';
import { useProfile } from '@/hooks/use-profiles';
import { useSession } from '@/hooks/use-session';
import type { Place } from '@/types/place';

// The slugs of the interests on your profile, e.g. ['hiking', 'street-food'].
// Empty when you're signed out, while it loads, or if you picked none.
//
// A profile stores interest IDS, not names, so this takes two steps: the
// profile, then the interests those ids point at. Both are React Query, so
// every card in the feed asking at once makes ONE request, not one each.
export function useMyTagSlugs(): string[] {
  const { user } = useSession();
  const profile = useProfile(user?.id);
  const interests = useInterestsByIds(profile.data?.interestIds ?? []);

  const slugs: string[] = [];
  for (const interest of interests.data ?? []) {
    slugs.push(interest.slug);
  }
  return slugs;
}

// What we think you'd rate this place, or undefined to hide the badge.
//
// It's worked out on the phone rather than by the database, so it costs
// nothing extra to show and it's easy to change. The trade-off is written up
// in src/lib/for-you-rating.ts: nothing records WHY a number came out the way
// it did, and it can't use your saves or who you follow.
export function useForYouRating(place: Place): number | undefined {
  const myTagSlugs = useMyTagSlugs();
  return forYouRating(place, myTagSlugs);
}
