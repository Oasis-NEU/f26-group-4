import { PostAction } from '@/components/post-action';
import { colors } from '@/theme';

// The speech bubble under a feed post, with the comment count next to it if
// one is given. Blue all the time, like the other two are always coloured.
// There's nothing to switch on here, so it's never filled in -- it opens the
// comments rather than marking anything. It only reports the tap; the parent
// opens the comments popup.

type CommentButtonProps = {
  count?: number; // left out (or 0) shows just the bubble
  onPress: () => void;
};

export function CommentButton({ count = 0, onPress }: CommentButtonProps) {
  return (
    <PostAction
      icon="comment"
      label={count > 0 ? String(count) : undefined}
      color={colors.periwinkleText}
      onPress={onPress}
      // Only says a number when one is shown, so a hidden count isn't read out as "0".
      accessibilityLabel={count > 0 ? `View comments (${count})` : 'View comments'}
    />
  );
}
