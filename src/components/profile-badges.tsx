import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BadgeDetailCard } from '@/components/badge-detail-card';
import { BadgeStamp } from '@/components/badge-stamp';
import { SectionHeading } from '@/components/ui';
// THEME CODE -- design system. See profile-header.tsx for the convention.
import { colors, radius, spacing, type } from '@/theme';
import { BADGE_DEFINITIONS, useBadgesForProfile } from '@/hooks/use-badges';
import { categoryFor } from '@/utils/place-category';

import type { AuthoredReview } from '@/services/reviews';
import type { TravelGoal } from '@/types/profile';
import type { BadgeDefinition, UserBadge } from '@/types/badge';

// The Badges tab: yearly travel goal progress, a "traveler type" split (e.g.
// Food 55% / Outdoors 25% / Culture 20%), and the real badges from
// src/services/badges.ts (see BadgesSection below). Traveler type and goal
// progress are calculated here each time; nothing about them is stored.
//
// The badges sit straight on the canvas; the goal and the traveler type are
// white cards under section headings, each split drawn as a bar so the
// percentages read at a glance.

function uniqueCountries(reviews: AuthoredReview[]): number {
  return new Set(reviews.map((review) => review.country)).size;
}

function uniqueCities(reviews: AuthoredReview[]): number {
  return new Set(reviews.map((review) => review.city)).size;
}

export function getTravelerType(reviews: AuthoredReview[]): { category: string; percent: number }[] {
  if (reviews.length === 0) return [];

  const counts = new Map<string, number>();
  for (const review of reviews) {
    const category = categoryFor(review.placeType);
    counts.set(category, (counts.get(category) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([category, count]) => ({ category, percent: Math.round((count / reviews.length) * 100) }))
    .sort((a, b) => b.percent - a.percent);
}

function progressForGoal(goal: TravelGoal, reviews: AuthoredReview[]): number {
  const reviewsThisYear = reviews.filter((review) => review.createdAt?.startsWith(String(goal.year)));
  if (goal.metric === 'places') return reviewsThisYear.length;
  if (goal.metric === 'countries') return uniqueCountries(reviewsThisYear);
  return uniqueCities(reviewsThisYear);
}

// The real badge grid, from src/services/badges.ts. Everyone's earned
// badges are visible to everyone (except people they've blocked -- the
// table's RLS). On your own profile this also shows what you haven't
// earned yet, greyed out, like a checklist of what's next; on someone
// else's it's just their trophy case -- a wall of "???" and locked icons
// for a stranger's unearned badges isn't useful the way it is for your own.
function EarnedBadges({ profileId, showLocked }: { profileId: string; showLocked: boolean }) {
  const badges = useBadgesForProfile(profileId);
  const [tapped, setTapped] = useState<{ badge: BadgeDefinition; earned?: UserBadge } | null>(null);

  if (badges.isPending) return null;

  const byBadge = new Map((badges.data ?? []).map((row) => [row.badgeId, row]));
  const definitions = showLocked ? BADGE_DEFINITIONS : BADGE_DEFINITIONS.filter((badge) => byBadge.has(badge.id));

  if (definitions.length === 0) {
    return <Text style={styles.empty}>No badges yet.</Text>;
  }

  // (The grid has no heading of its own: the Badges pill right above it is one.)

  return (
    <View style={styles.badgeGrid}>
      {definitions.map((badge) => {
        const earned: UserBadge | undefined = byBadge.get(badge.id);
        const locked = !earned;
        const revealed = !badge.secret || !!earned;
        // An unearned secret badge stays a total mystery -- nothing to tap.
        const tappable = revealed;
        return (
          <Pressable
            key={badge.id}
            style={styles.badgeItem}
            disabled={!tappable}
            onPress={() => setTapped({ badge, earned })}
          >
            <BadgeStamp icon={badge.icon} level={earned?.level} locked={locked} revealed={revealed} size={56} />
            <Text style={[styles.badgeLabel, locked && styles.badgeLabelLocked]} numberOfLines={2}>
              {revealed ? badge.name : '???'}
            </Text>
          </Pressable>
        );
      })}

      {!!tapped && (
        <BadgeDetailCard
          visible
          onRequestClose={() => setTapped(null)}
          icon={tapped.badge.icon}
          name={tapped.badge.name}
          description={tapped.badge.description}
          level={tapped.earned?.level}
          levels={tapped.badge.levels}
          locked={!tapped.earned}
          revealed
          confetti={null}
          primaryLabel="Close"
          onPrimaryPress={() => setTapped(null)}
          shareable={!!tapped.earned}
          ownerId={profileId}
        />
      )}
    </View>
  );
}

type ProfileBadgesProps = {
  reviews: AuthoredReview[];
  goals?: TravelGoal[];
  profileId: string;
  isOwnProfile: boolean;
};

export function ProfileBadges({ reviews, goals, profileId, isOwnProfile }: ProfileBadgesProps) {
  const travelerType = getTravelerType(reviews);

  return (
    <View style={styles.container}>
      <EarnedBadges profileId={profileId} showLocked={isOwnProfile} />

      {reviews.length === 0 ? (
        <Text style={styles.empty}>Post a review to start earning badges.</Text>
      ) : (
        <>
          {goals?.map((goal) => {
            const progress = progressForGoal(goal, reviews);
            const percent = Math.min(100, Math.round((progress / goal.target) * 100));
            return (
              <View key={goal.year} style={styles.section}>
                <SectionHeading>{`${goal.year} goal`}</SectionHeading>
                <View style={styles.card}>
                  <Bar label={`${progress} of ${goal.target} ${goal.metric}`} percent={percent} />
                </View>
              </View>
            );
          })}

          {travelerType.length > 0 && (
            <View style={styles.section}>
              <SectionHeading>Traveler type</SectionHeading>
              <View style={styles.card}>
                {travelerType.map(({ category, percent }) => (
                  <Bar key={category} label={category} percent={percent} />
                ))}
              </View>
            </View>
          )}
        </>
      )}
    </View>
  );
}

// One labelled bar: the label on the left, the percentage on the right, and a
// thin black bar under them -- black, because it's how far you've got, not
// which thing it is (docs/design/README.md, rules 2 and 3).
function Bar({ label, percent }: { label: string; percent: number }) {
  return (
    <View style={styles.bar} accessible accessibilityLabel={`${label}, ${percent}%`}>
      <View style={styles.barText}>
        <Text style={styles.barLabel}>{label}</Text>
        <Text style={styles.barPercent}>{percent}%</Text>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${percent}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // 24pt between sections, 12pt from a heading to its card.
  container: {
    gap: spacing.xl,
  },
  section: {
    gap: spacing.md,
  },
  empty: {
    fontSize: type.body,
    color: colors.textMuted,
    textAlign: 'center',
    padding: spacing.xl,
  },
  card: {
    padding: spacing.lg,
    gap: spacing.md,
    borderRadius: radius.photoCard,
    backgroundColor: colors.card,
  },
  bar: {
    gap: spacing.sm,
  },
  barText: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  barLabel: {
    flexShrink: 1,
    fontSize: type.body,
    fontWeight: '600',
    color: colors.text,
  },
  barPercent: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  progressTrack: {
    height: 6,
    borderRadius: radius.round,
    backgroundColor: colors.fill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.ink,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  badgeItem: {
    width: 72,
    alignItems: 'center',
    gap: spacing.xs,
  },
  badgeLabel: {
    fontSize: type.tiny,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
  },
  badgeLabelLocked: {
    fontWeight: '400',
    color: colors.textMuted,
  },
});
