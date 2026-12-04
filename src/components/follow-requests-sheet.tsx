import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { EditPanelSheet } from '@/components/edit-panel-sheet';
import { Button } from '@/components/ui';
import { colors, spacing, type } from '@/theme';

// The "Follow requests" inbox, opened from the inbox button on your own
// profile's cover. Only you ever see this sheet. Each row can be accepted
// (creates the follow, removes the request) or declined (just removes the
// request).
//
// Built on the same sheet as the Edit profile panels so every sheet looks
// alike. The rows are a plain list rather than a FlatList: the sheet already
// scrolls, and the inbox is short.

export type FollowRequestItem = {
  fromId: string;
  name: string;
  username: string;
  photoUrl?: string;
  avatarHue?: number;
  reason?: string; // e.g. "Followed by Jordan"
};

type FollowRequestsSheetProps = {
  visible: boolean;
  onClose: () => void;
  requests: FollowRequestItem[];
  onAccept: (fromId: string) => void;
  onDecline: (fromId: string) => void;
  onPressRequester?: (fromId: string) => void; // opens their profile
};

export function FollowRequestsSheet({
  visible,
  onClose,
  requests,
  onAccept,
  onDecline,
  onPressRequester,
}: FollowRequestsSheetProps) {
  // Tracks rows that were just accepted, so they can show "Now follows you"
  // for a moment instead of disappearing the instant the parent's data updates.
  const [justAcceptedIds, setJustAcceptedIds] = useState<string[]>([]);

  function handleAccept(fromId: string) {
    setJustAcceptedIds((current) => [...current, fromId]);
    onAccept(fromId);
  }

  return (
    <EditPanelSheet visible={visible} title="Follow requests" onClose={onClose}>
      {requests.length === 0 ? (
        <Text style={styles.empty}>No follow requests right now.</Text>
      ) : (
        requests.map((item) => {
          const justAccepted = justAcceptedIds.includes(item.fromId);
          return (
            <View key={item.fromId} style={styles.row}>
              <Pressable
                style={styles.rowTap}
                onPress={() => onPressRequester?.(item.fromId)}
                accessibilityRole="button"
                accessibilityLabel={`${item.name}'s profile`}
              >
                <Avatar
                  name={item.name}
                  username={item.username}
                  uri={item.photoUrl}
                  userId={item.fromId}
                  avatarHue={item.avatarHue}
                  size={44}
                />
                <View style={styles.rowText}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.username} numberOfLines={1}>
                    @{item.username}
                  </Text>
                  {!!item.reason && <Text style={styles.reason}>{item.reason}</Text>}
                </View>
              </Pressable>

              {justAccepted ? (
                <Text style={styles.nowFollows}>Now follows you</Text>
              ) : (
                <View style={styles.actions}>
                  <Button label="Decline" variant="secondary" onPress={() => onDecline(item.fromId)} />
                  <Button label="Accept" onPress={() => handleAccept(item.fromId)} />
                </View>
              )}
            </View>
          );
        })
      )}

      <Text style={styles.note}>
        Requests come in when your account is Friends-only (Settings › Privacy). Only you see this.
      </Text>
    </EditPanelSheet>
  );
}

const styles = StyleSheet.create({
  empty: {
    fontSize: type.body,
    color: colors.textMuted,
    paddingVertical: spacing.xl,
    textAlign: 'center',
  },
  // No lines between people: 12pt above and below each row keeps them apart.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowTap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowText: {
    flex: 1,
  },
  name: {
    fontSize: type.body,
    fontWeight: '700',
    color: colors.text,
  },
  username: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  reason: {
    fontSize: type.small,
    color: colors.textMuted,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  nowFollows: {
    fontSize: type.label,
    fontWeight: '600',
    color: colors.text,
  },
  note: {
    marginTop: spacing.md,
    fontSize: type.small,
    color: colors.textMuted,
  },
});
