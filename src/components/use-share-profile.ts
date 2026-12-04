import * as Linking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';
import { Platform, Share } from 'react-native';

// "Share profile": opens the phone's share sheet with a line about the
// profile and a link that opens it in the app. Used by ProfileHeader, on your
// own profile and on everyone else's.
//
// The link is Linking.createURL('/user/<id>'), which is the right kind of link
// for wherever the app is running (docs.expo.dev, sdk/linking, SDK 58):
//   - Expo Go:            exp://<computer>:8081/--/user/<id>  (only while the dev server runs)
//   - a build of the app: f26group4://user/<id>               (the scheme in app.json)
//   - the web:            <this site's address>/user/<id>
// /user/[id] is the same page you get by tapping someone's name, so the
// database decides what the person opening it can see, and your own id sends
// you to your own Profile tab. The id, not the username, so the link still
// works after a username change.
//
// A browser without a share sheet (most desktop ones) copies the link instead,
// and `copied` is true for a moment so the button can say so.
//
// useShareMessage underneath is the general version -- share these words, or
// copy them where there's no share sheet -- which a badge's Share button uses
// on the web too (badge-detail-card.tsx).

const COPIED_FOR_MS = 2000;

type ShareableProfile = { id: string; username: string };

export function profileLink(userId: string): string {
  return Linking.createURL(`/user/${userId}`);
}

// Shares `message` through the phone's (or the browser's) share sheet. A
// browser without one copies `copyText` instead -- the whole message unless
// something shorter is given -- and `copied` is true for a moment.
export function useShareMessage() {
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Don't flip the label back after the screen has gone.
  useEffect(
    () => () => {
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
    },
    [],
  );

  async function share(message: string, copyText: string = message) {
    if (Platform.OS === 'web' && typeof navigator.share !== 'function') {
      try {
        await navigator.clipboard.writeText(copyText);
        setCopied(true);
        if (copiedTimer.current) clearTimeout(copiedTimer.current);
        copiedTimer.current = setTimeout(() => setCopied(false), COPIED_FOR_MS);
      } catch {
        // No clipboard either (an old browser, or permission refused).
      }
      return;
    }

    try {
      await Share.share({ message });
    } catch {
      // Closed without sharing, or the share sheet couldn't open. Nothing to undo.
    }
  }

  return { share, copied };
}

export function useShareProfile() {
  const shareMessage = useShareMessage();

  function share(profile: ShareableProfile, isOwnProfile: boolean) {
    const link = profileLink(profile.id);
    // The link goes in the message itself: Android ignores Share's separate
    // `url`, so this is the one way it reaches every app. Copying takes just
    // the link.
    const message = isOwnProfile
      ? `Come find me on Oasis: @${profile.username}\n${link}`
      : `Check out @${profile.username} on Oasis\n${link}`;
    return shareMessage.share(message, link);
  }

  return { share, copied: shareMessage.copied };
}
