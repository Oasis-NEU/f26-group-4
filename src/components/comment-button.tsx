import { PostAction } from '@/components/post-action';

// The speech bubble under a feed post, with the comment count next to it. It
// only reports the tap; the parent opens the comments popup.

type CommentButtonProps = {
  count?: number;
  onPress: () => void;
};

export function CommentButton({ count = 0, onPress }: CommentButtonProps) {
  return (
    <PostAction
      icon="comment"
      label={count > 0 ? String(count) : undefined}
      onPress={onPress}
      accessibilityLabel={`View comments (${count})`}
    />
  );
}
