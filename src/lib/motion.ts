// The app's motion, built from the durations in src/theme.ts (`motion`):
// things ease out and stop, quickly, with no bounce. Screens use these
// instead of building their own curves and entrances, so the rule lives in
// one place.
//
//   <Animated.View entering={riseIn} exiting={sinkOut}>
//   progress.value = withTiming(1, { duration: motion.duration.base, easing: EASE_OUT });
import { Easing, FadeIn, FadeInDown, FadeOut, FadeOutDown } from 'react-native-reanimated';

import { motion } from '@/theme';

// The one curve: quick to start, then it settles, and never overshoots.
export const EASE_OUT = Easing.out(Easing.cubic);

// A panel coming up from the bottom of the screen (the Map's cards, a
// place's preview), and going back down a little quicker.
export const riseIn = FadeInDown.duration(motion.duration.base).easing(EASE_OUT);
export const sinkOut = FadeOutDown.duration(motion.duration.fast);

// Something appearing or going where it stands: a button, or one place's
// details swapping for another's.
export const fadeIn = FadeIn.duration(motion.duration.fast);
export const fadeOut = FadeOut.duration(motion.duration.fast);
