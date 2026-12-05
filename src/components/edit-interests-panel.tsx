import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { EditPanelSheet } from '@/components/edit-panel-sheet';
import { Button, SearchField, SectionHeading } from '@/components/ui';
import {
  useAddInterest,
  useInterestsByIds,
  usePopularInterests,
  useSearchInterests,
  useSuggestedInterests,
} from '@/hooks/use-interests';
import { borderWidth, colors, radius, spacing, type } from '@/theme';
import type { Interest } from '@/types/interest';
import { capitalize } from '@/utils/capitalize';
import { getTagEmoji } from '@/utils/tag-emoji';

// The interest chips look like filter pills (docs/design/components.md
// #filter-pills): white with a hairline when off, black when picked, emoji
// first. They're drawn here rather than with FilterPill because each one can
// also carry a little "New" or a popularity count after the name.
//
// Like FilterPill and Tag, a chip capitalises the name only for showing
// ("remote work" reads "Remote Work"), so it matches the interests on the
// profile. The name itself is left as it's stored.

const NO_INTERESTS: Interest[] = [];

const MAX_INTERESTS = 6;
// An interest only counts as "popular" once ~5 people have picked it; below
// that, it's still shown (e.g. your own new one), just marked New.
const POPULAR_THRESHOLD = 5;

type EditInterestsPanelProps = {
  visible: boolean;
  onClose: () => void;
  userId: string;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
};

function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function EditInterestsPanel({ visible, onClose, userId, selectedIds, onChange }: EditInterestsPanelProps) {
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  // Closing the panel forgets what was typed. Without this you close it,
  // reopen it, and you're looking at last time's search with no clue why half
  // the interests are missing. Checked while it renders rather than in an
  // effect, so the box is already empty the moment it opens.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (!visible) {
      setQuery('');
      setError('');
    }
  }

  // "Popular" and "From your posts" only load while the panel is open.
  const popular = usePopularInterests(20, visible).data ?? NO_INTERESTS;
  const suggested = useSuggestedInterests(visible).data ?? NO_INTERESTS;
  const selectedInterests = useInterestsByIds(selectedIds).data ?? NO_INTERESTS;
  const searchResults = useSearchInterests(query).data ?? NO_INTERESTS;
  const addInterest = useAddInterest();

  function toggle(interest: Interest) {
    setError('');
    const isSelected = selectedIds.includes(interest.id);
    if (isSelected) {
      onChange(selectedIds.filter((id) => id !== interest.id));
      return;
    }
    if (selectedIds.length >= MAX_INTERESTS) {
      setError('You can pick up to 6. Remove one first.');
      return;
    }
    onChange([...selectedIds, interest.id]);
  }

  async function handleAddNew() {
    const trimmed = query.trim();
    if (trimmed.length < 2 || trimmed.length > 24 || trimmed.split(/\s+/).length > 3) {
      setError('Interests can be up to 3 words');
      return;
    }
    if (selectedIds.length >= MAX_INTERESTS) {
      setError('You can pick up to 6. Remove one first.');
      return;
    }
    try {
      const created = await addInterest.mutateAsync(trimmed);
      onChange([...selectedIds, created.id]);
      setQuery('');
    } catch {
      setError("Couldn't add that interest. Try again.");
    }
  }

  const hasExactMatch = searchResults.some((interest) => interest.slug === slugify(query));
  const showAddButton = query.trim().length > 0 && !hasExactMatch;

  function renderChip(interest: Interest, isNew: boolean) {
    const isSelected = selectedIds.includes(interest.id);
    const emoji = getTagEmoji(interest.name);
    const showCount = interest.isStarter === false && interest.userCount >= POPULAR_THRESHOLD;
    return (
      <Pressable
        key={interest.id}
        style={[styles.chip, isSelected && styles.chipSelected]}
        onPress={() => toggle(interest)}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected }}
      >
        <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
          {emoji ? `${emoji} ` : ''}
          {capitalize(interest.name)}
        </Text>
        {isNew && <Text style={[styles.chipExtra, isSelected && styles.chipExtraSelected]}>New</Text>}
        {showCount && (
          <Text style={[styles.chipExtra, isSelected && styles.chipExtraSelected]}>
            {interest.userCount >= 1000 ? `${Math.round(interest.userCount / 100) / 10}k` : interest.userCount}
          </Text>
        )}
      </Pressable>
    );
  }

  return (
    // fillHeight: this one searches too, so it keeps its size as the results
    // change instead of jumping about under your finger.
    <EditPanelSheet visible={visible} title="Interests" onClose={onClose} fillHeight>
      <Text style={styles.counter}>
        {selectedIds.length} of {MAX_INTERESTS} picked
      </Text>

      {selectedInterests.length > 0 && (
        <View style={styles.chipRow}>{selectedInterests.map((interest) => renderChip(interest, false))}</View>
      )}

      <SearchField
        value={query}
        onChangeText={(text) => {
          setQuery(text);
          setError('');
        }}
        placeholder="Find or add an interest"
      />
      <Text style={styles.searchCounter}>{query.length}/24</Text>

      {!!error && <Text style={styles.error}>{error}</Text>}

      {query.length > 0 && (
        <View style={styles.chipRow}>
          {searchResults.filter((interest) => !selectedIds.includes(interest.id)).map((interest) => renderChip(interest, interest.createdBy === userId))}
          {showAddButton && <Button label={`+ Add "${query.trim()}"`} variant="secondary" onPress={handleAddNew} />}
        </View>
      )}

      {suggested.length > 0 && (
        <View style={styles.section}>
          <SectionHeading>From your posts</SectionHeading>
          <View style={styles.chipRow}>
            {suggested.filter((interest) => !selectedIds.includes(interest.id)).map((interest) => renderChip(interest, false))}
          </View>
        </View>
      )}

      <View style={styles.section}>
        <SectionHeading>Popular on the app</SectionHeading>
        <View style={styles.chipRow}>
          {popular.filter((interest) => !selectedIds.includes(interest.id)).map((interest) => renderChip(interest, false))}
        </View>
      </View>
    </EditPanelSheet>
  );
}

const styles = StyleSheet.create({
  counter: {
    fontSize: type.label,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  // Pills sit 8pt apart and wrap (docs/design/README.md, rule 10).
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  // FilterPill's own measurements: 34pt tall, 14pt either side.
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 34,
    paddingHorizontal: 14,
    borderRadius: radius.round,
    backgroundColor: colors.card,
    borderWidth: borderWidth.hairline,
    borderColor: colors.hairline,
  },
  chipSelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  chipText: {
    fontSize: type.label,
    fontWeight: '500',
    color: colors.text,
  },
  chipTextSelected: {
    fontWeight: '600',
    color: colors.textOnDark,
  },
  chipExtra: {
    fontSize: type.tiny,
    color: colors.textMuted,
  },
  // Grey on black is hard to read, so it goes see-through white instead.
  chipExtraSelected: {
    color: colors.textOnPhotoMuted,
  },
  searchCounter: {
    alignSelf: 'flex-end',
    fontSize: type.tiny,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  // There's no red in the design system; this is the darkened pink AuthInput
  // already uses for errors.
  error: {
    color: colors.roseText,
    fontSize: type.label,
    marginBottom: spacing.sm,
  },
  section: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
});
