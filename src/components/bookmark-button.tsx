import { PostAction } from '@/components/post-action';
import { colors } from '@/theme';

// The "Save" button under a feed post. Grey outline with the word "Save" when
// empty; once the place is saved it turns butter yellow and says "Saved", the
// same look the bookmark has everywhere else.
// It doesn't save anything itself; the screen decides what happens on press
// (e.g. open the "Save to collection" sheet).

type BookmarkButtonProps = {
  isSaved: boolean;
  onPress: () => void;
};

export function BookmarkButton({ isSaved, onPress }: BookmarkButtonProps) {
  return (
    <PostAction
      icon="bookmark"
      label={isSaved ? 'Saved' : 'Save'}
      color={isSaved ? colors.savedIcon : undefined}
      background={isSaved ? colors.saved : undefined}
      onPress={onPress}
      accessibilityLabel={isSaved ? 'Remove from saved' : 'Save place'}
    />
  );
}
