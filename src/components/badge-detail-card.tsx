import * as Sharing from 'expo-sharing';
import { useRef } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { BadgeStamp } from '@/components/badge-stamp';
import { ConfettiBurst } from '@/components/confetti-burst';
import { Button, Tag } from '@/components/ui';
import { profileLink, useShareMessage } from '@/components/use-share-profile';
import { useUserId } from '@/hooks/use-session';
import { colors, letterSpacing, lineHeight, radius, spacing, type } from '@/theme';

// The shared modal body for a badge, used both by BadgeCelebrationHost (a
// brand new badge, with confetti) and by tapping any badge on the Badges
// tab grid (a plain look at one you already have, or a hint for one you
// don't) -- see profile-badges.tsx. Same stamp, same layout, same Share.
//
// The card is the warm canvas with 22pt corners, the white stamp sits on it,
// and the buttons are the shared 48pt ones. "New badge" is a tag in sentence
// case rather than shouted capitals (docs/design/README.md, rule 8).
//
// Share: on a phone it takes a picture of the badge card and opens the share
// sheet with it. A browser can't take that picture -- react-native-view-shot
// needs an extra library there (html2canvas-pro) -- so the web shares the
// badge in words instead, with a link to the profile it's on, through the
// browser's share sheet; a browser without one copies the words, and the
// button says "Copied" for a moment.

type BadgeDetailCardProps = {
  visible: boolean;
  onRequestClose: () => void;
  icon: string;
  name: string;
  description: string;
  level?: number;
  levels?: number[];
  locked: boolean;
  revealed: boolean; // false shows "???" instead of name/description (an unearned secret badge)
  kindLabel?: string; // "New badge" / "Level up" / "Secret badge found" -- the celebration flow only
  kindMuted?: boolean;
  confetti?: 'full' | 'small' | null;
  primaryLabel: string;
  onPrimaryPress: () => void;
  shareable: boolean; // shows Share and captures/shares this same card -- only for earned badges
  ownerId?: string; // whose badge it is, for the profile link the web shares
  onSeeAllPress?: () => void;
};

export function BadgeDetailCard({
  visible,
  onRequestClose,
  icon,
  name,
  description,
  level,
  levels,
  locked,
  revealed,
  kindLabel,
  kindMuted,
  confetti,
  primaryLabel,
  onPrimaryPress,
  shareable,
  ownerId,
  onSeeAllPress,
}: BadgeDetailCardProps) {
  // react-native-view-shot's captureRef predates the new View ref type, so
  // this stays untyped rather than fighting that mismatch.
  const shareCardRef = useRef<any>(null);
  const myUserId = useUserId();
  const shareMessage = useShareMessage();

  async function share() {
    if (Platform.OS === 'web') {
      const badge = level && level > 1 ? `${name} badge (level ${level})` : `${name} badge`;
      const line = ownerId && ownerId === myUserId ? `I earned the ${badge} on Oasis ${icon}` : `The ${badge} on Oasis ${icon}`;
      await shareMessage.share(ownerId ? `${line}\n${profileLink(ownerId)}` : line);
      return;
    }
    try {
      const uri = await captureRef(shareCardRef, { format: 'png', quality: 1 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri);
      }
    } catch {
      // No share sheet available (e.g. some web browsers) -- nothing to do.
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onRequestClose}>
      <Pressable style={styles.backdrop} onPress={onRequestClose} />
      <View style={styles.card}>
        {!!confetti && <ConfettiBurst size={confetti} />}

        {/* Tag lines itself up on the left of its row, so it sits in a View of
            its own size, which the card centres. */}
        {!!kindLabel &&
          (kindMuted ? (
            <Text style={styles.kindMuted}>{kindLabel}</Text>
          ) : (
            <View>
              <Tag label={kindLabel} size="small" />
            </View>
          ))}

        <View style={styles.stampWrap}>
          <BadgeStamp icon={icon} level={level} locked={locked} revealed={revealed} tilted size={96} />
        </View>

        <Text style={[styles.name, locked && styles.textLocked]}>{revealed ? name : '???'}</Text>
        {revealed && <Text style={[styles.description, locked && styles.textLocked]}>{description}</Text>}

        {!!levels && levels.length > 1 && (
          <View style={styles.dots}>
            {levels.map((_, index) => (
              <View key={index} style={[styles.dot, !!level && index < level && styles.dotFilled]} />
            ))}
          </View>
        )}

        <View style={styles.actions}>
          <View style={styles.action}>
            <Button label={primaryLabel} size="large" align="stretch" onPress={onPrimaryPress} />
          </View>
          {shareable && (
            <View style={styles.action}>
              <Button
                label={shareMessage.copied ? 'Copied' : 'Share'}
                variant="secondary"
                size="large"
                align="stretch"
                onPress={share}
              />
            </View>
          )}
        </View>

        {!!onSeeAllPress && (
          <View style={styles.seeAll}>
            <Button label="See all badges" variant="link" onPress={onSeeAllPress} />
          </View>
        )}
      </View>

      {/* Off-screen: what Share actually captures on a phone, so the card
          doesn't have to be laid out identically to the on-screen pop-up.
          The web shares words instead, so it isn't drawn there. */}
      {shareable && Platform.OS !== 'web' && (
        <View ref={shareCardRef} collapsable={false} style={styles.shareCard}>
          <BadgeStamp icon={icon} level={level} revealed size={110} tilted />
          <Text style={styles.shareName}>{name}</Text>
          <Text style={styles.shareLine}>{description}</Text>
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  card: {
    position: 'absolute',
    left: spacing.xl,
    right: spacing.xl,
    top: '22%',
    backgroundColor: colors.canvas,
    borderRadius: radius.photoCard,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  // "Level up" is quieter than a brand new badge: grey words, no tag.
  kindMuted: {
    fontSize: type.label,
    fontWeight: '600',
    color: colors.textMuted,
  },
  stampWrap: {
    marginVertical: spacing.sm,
  },
  name: {
    fontSize: type.title,
    fontWeight: '800',
    letterSpacing: letterSpacing.title,
    color: colors.text,
    textAlign: 'center',
  },
  description: {
    fontSize: type.body,
    lineHeight: lineHeight.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  textLocked: {
    color: colors.textMuted,
  },
  dots: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.round,
    backgroundColor: colors.hairline,
  },
  dotFilled: {
    backgroundColor: colors.ink,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    alignSelf: 'stretch',
  },
  action: {
    flex: 1,
  },
  seeAll: {
    marginTop: spacing.xs,
  },
  // What Share captures. The canvas colour, so the picture looks like the app.
  shareCard: {
    position: 'absolute',
    top: -2000,
    left: 0,
    width: 280,
    padding: spacing.xl,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    gap: spacing.sm,
  },
  shareName: {
    fontSize: type.title,
    fontWeight: '800',
    letterSpacing: letterSpacing.title,
    color: colors.text,
    textAlign: 'center',
  },
  shareLine: {
    fontSize: type.label,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
