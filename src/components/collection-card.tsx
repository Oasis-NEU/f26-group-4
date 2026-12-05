import { CollectionTile } from '@/components/ui';
import { useCollectionMemberIds } from '@/hooks/use-collections';
import { useProfilesByIds } from '@/hooks/use-profiles';
import { everyPlaceIn } from '@/lib/collection-tree';
import { Collection } from '@/types/collection';
import { getCountryFlag } from '@/utils/country-flags';

// One collection shown as a card, e.g. "Europe Trip".
// The look of the tile lives in src/components/ui/collection-tile.tsx -- this
// file just works out WHAT to show on it from a Collection.

type CollectionCardProps = {
  collection: Collection;
  index?: number; // position in the list, so each tile gets a different gradient
  compact?: boolean; // a shorter tile, for a screen showing many collections at once
  onPress?: () => void;
};

// Turns an id into a number, by adding up its letters. Always the same number
// for the same id, which is the point -- it's how each collection gets its own
// photo out of the list without that photo changing as you scroll.
function idNumber(id: string): number {
  let total = 0;
  for (let i = 0; i < id.length; i++) {
    total = total + id.charCodeAt(i);
  }
  return total;
}

export function CollectionCard({ collection, index = 0, compact = false, onPress }: CollectionCardProps) {
  // Count the places in this collection plus any inside its sub-collections,
  // all the way down, so "Europe Trip" shows 4 rather than 0. A place in both
  // France and Paris counts once.
  const placeCount = everyPlaceIn(collection).length;

  // The friends it's shared with, as faces. Two steps: the ids are on the
  // collection, the names and photos are on their profiles.
  const memberIds = useCollectionMemberIds(collection.id).data ?? [];
  const members = useProfilesByIds(memberIds).data ?? [];

  // "4 places", and the country after it when we know one.
  let details = placeCount + (placeCount === 1 ? ' place' : ' places');

  if (collection.country !== undefined) {
    details = details + ' · ' + collection.country;
  }

  // TODO: collections should store their own emoji that the person picks when
  // they make one -- a "Coffee Shops" collection wants ☕, and there's no way
  // to work that out from the name. Using the country flag for now because
  // that's the one thing we actually know.
  const emoji = collection.country !== undefined ? getCountryFlag(collection.country) : '';

  // The picture on the tile. Collections don't have a cover of their own yet,
  // so when there isn't one we borrow one of the places inside. Which one is
  // picked from the collection's id rather than at random, so neighbouring
  // tiles show different photos but a tile doesn't flicker through them every
  // time the screen redraws. A collection with nothing in it has no picture,
  // and the tile just shows its gradient.
  const places = everyPlaceIn(collection);
  const pickedPlace = places.length > 0 ? places[idNumber(collection.id) % places.length] : undefined;
  const image = collection.coverImage ?? pickedPlace?.coverImage;

  return (
    <CollectionTile
      name={collection.name}
      details={details}
      index={index}
      emoji={emoji !== '' ? emoji : undefined}
      // The country if they're all in one, otherwise how many places -- a real
      // stamp always has something written under the picture.
      stampCaption={collection.country ?? details}
      members={members}
      image={image}
      compact={compact}
      onPress={onPress}
    />
  );
}
