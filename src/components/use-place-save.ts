import { useSavePrompt } from '@/components/save-prompt';
import { useIsSaved, useToggleSave } from '@/hooks/use-saves';

// Saving a place from a card or a row: whether it's saved, and a function that
// flips it. Saving asks where it should go (the bar from save-prompt.tsx);
// un-saving says nothing.
//
// Feed cards and the Map's preview row both save, so they share this rather
// than each carrying a copy. It lives next to the components, not in
// src/hooks/, because it needs the save bar's context.
//
// Saved or not comes from the shared list of saved ids, so every bookmark for
// this place flips at once, on every screen.
//
// TODO: open the "Save to collection" sheet instead of toggling directly.

export function usePlaceSave(place: { id: string; name: string }) {
  const isSaved = useIsSaved(place.id);
  const toggleSave = useToggleSave();
  const { showSavePrompt } = useSavePrompt();

  // `savedTo` is the collections auto add put it in, which decides what the
  // message says.
  function toggle() {
    const save = !isSaved;

    toggleSave.mutate(
      { placeId: place.id, save },
      {
        onSuccess: (savedTo) => {
          if (save) {
            showSavePrompt({ id: place.id, name: place.name }, savedTo);
          }
        },
      },
    );
  }

  return { isSaved, toggle };
}
