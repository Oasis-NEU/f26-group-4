import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { EditPanelSheet } from '@/components/edit-panel-sheet';
import { RatingStars } from '@/components/rating-stars';
import { textFieldStyles } from '@/components/text-field-styles';
import { Button } from '@/components/ui';
import { useUpdateReview } from '@/hooks/use-reviews';
import { colors, spacing, type } from '@/theme';

// "Edit post": your star rating and the words you wrote, for fixing a typo or
// changing your mind. The photos, the tags and the place stay as posted; to
// change those, delete the post and post again.
//
// The same sheet and the same text box as the Edit profile panels, with the
// star picker Upload uses. Unlike those panels, Save here saves straight
// away; closing the sheet any other way leaves the post as it was.
//
// Mount it only while it's open ({isEditing && <EditPostSheet ... />}), so it
// starts from the post as it is now every time.

// The database's limit on a post's words.
const MAX_LENGTH = 2000;

type EditPostSheetProps = {
  review: { id: string; rating: number; reviewText?: string; placeName: string };
  onClose: () => void;
};

export function EditPostSheet({ review, onClose }: EditPostSheetProps) {
  const [rating, setRating] = useState(review.rating);
  const [body, setBody] = useState(review.reviewText ?? '');
  const updateReview = useUpdateReview();

  const hasChanges = rating !== review.rating || body.trim() !== (review.reviewText ?? '').trim();

  function save() {
    // Closes once the post has been saved and shows the new version.
    updateReview.mutate({ reviewId: review.id, rating, body }, { onSuccess: onClose });
  }

  return (
    <EditPanelSheet visible title="Edit post" onClose={onClose} showDone={false}>
      <Text style={styles.place}>Your post about {review.placeName}</Text>

      <RatingStars rating={rating} label="Your rating" onChange={setRating} />

      <View style={styles.words}>
        <Text style={textFieldStyles.label}>What you wrote</Text>
        <TextInput
          style={[textFieldStyles.field, textFieldStyles.multiline]}
          value={body}
          onChangeText={(text) => setBody(text.slice(0, MAX_LENGTH))}
          placeholder="Say something about this place"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="What you wrote"
          multiline
          maxLength={MAX_LENGTH}
        />
        <Text style={styles.counter}>
          {body.length}/{MAX_LENGTH}
        </Text>
      </View>

      {updateReview.isError && <Text style={textFieldStyles.error}>Couldn&apos;t save your changes. Try again.</Text>}

      <View style={styles.save}>
        <Button
          label={updateReview.isPending ? 'Saving…' : 'Save'}
          size="large"
          align="stretch"
          disabled={!hasChanges || updateReview.isPending}
          onPress={save}
        />
      </View>
    </EditPanelSheet>
  );
}

const styles = StyleSheet.create({
  place: {
    fontSize: type.body,
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
  words: {
    marginTop: spacing.lg,
  },
  counter: {
    alignSelf: 'flex-end',
    marginTop: spacing.xs,
    fontSize: type.small,
    color: colors.textMuted,
  },
  save: {
    marginTop: spacing.lg,
  },
});
