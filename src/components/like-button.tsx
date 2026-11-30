import { PostAction } from '@/components/post-action';
import { colors } from '@/theme';

// The heart under a feed post, with how many people liked it. The line icon
// can't be filled in, so a liked heart goes pink instead. It doesn't store
// anything itself; the parent decides.

type LikeButtonProps = {
  isLiked: boolean;
  count?: number; // left out (or 0) shows just the heart
  onPress: () => void;
};

export function LikeButton({ isLiked, count = 0, onPress }: LikeButtonProps) {
  return (
    <PostAction
      icon="heart"
      label={count > 0 ? String(count) : undefined}
      color={isLiked ? colors.roseText : undefined}
      onPress={onPress}
      accessibilityLabel={isLiked ? 'Unlike' : 'Like'}
    />
  );
}
