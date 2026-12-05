import { PostAction } from '@/components/post-action';
import { colors } from '@/theme';

// The "Save" button under a feed post. The bright butter yellow all the time
// and says "Save"; once the place is saved the bookmark fills in and it says
// "Saved". The word stays grey -- butter yellow text on a white page can't be
// read.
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
      color={colors.saved}
      labelColor={colors.textMuted}
      filled={isSaved}
      onPress={onPress}
      accessibilityLabel={isSaved ? 'Remove from saved' : 'Save place'}
    />
  );
}
