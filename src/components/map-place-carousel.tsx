import { useLayoutEffect, useRef } from 'react';
import {
  FlatList,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated from 'react-native-reanimated';

import { MapPlaceCard } from '@/components/map-place-card';
import { riseIn, sinkOut } from '@/lib/motion';
import { spacing } from '@/theme';
import type { Place } from '@/types/place';

// The row of place cards along the bottom of the Map. It fades up when a group
// is opened, with the picked place's card in the middle and its neighbours
// peeking in at the sides. Swiping to another card picks that place the
// moment your finger lifts, not when the cards stop moving, so the map
// follows straight away. Tapping a side card picks it too; tapping the middle
// card opens the place.
//
// The screen decides which places get a card (a group's, or the ones on or
// near the screen, west to east) and which one is picked; this only shows
// them and reports swipes and taps.

// How far each card sits in from the screen's edges; the neighbours show in the gap.
const SIDE = spacing.page + spacing.sm;
const GAP = spacing.sm;
// A finger lifting faster than this (points per millisecond) flicks on to
// the next card; slower, the cards settle on whichever is nearest.
const FLICK = 0.1;
// Only one card shows at a time, so only it and its neighbours are drawn,
// however many places the row holds.
const CARDS_DRAWN = 3;

type MapPlaceCarouselProps = {
  places: Place[]; // in the order the cards go
  selectedId: string;
  distances?: Map<string, number>; // metres from you, by place id
  onSelect: (placeId: string) => void; // a swipe or a tap is bringing a different card to the middle
  onOpen: (placeId: string) => void; // the middle card was tapped
  onHeight?: (height: number) => void; // so the screen can keep the map clear of the cards
};

export function MapPlaceCarousel({
  places,
  selectedId,
  distances,
  onSelect,
  onOpen,
  onHeight,
}: MapPlaceCarouselProps) {
  const { width } = useWindowDimensions();
  const cardWidth = width - SIDE * 2;
  const step = cardWidth + GAP;
  const listRef = useRef<FlatList<Place>>(null);
  const index = Math.max(0, places.findIndex((place) => place.id === selectedId));
  // Where the list is coming to rest, so a swipe doesn't scroll itself again.
  const resting = useRef({ id: selectedId, index });
  const dragStart = useRef(0);

  // A side card was tapped: slide it to the middle. Or the cards changed
  // around the picked one (the map was moved): keep it in the middle without
  // scrolling, before the change is drawn, so the row doesn't move at all.
  useLayoutEffect(() => {
    if (resting.current.id === selectedId && resting.current.index === index) return;
    const sameCard = resting.current.id === selectedId;
    resting.current = { id: selectedId, index };
    listRef.current?.scrollToOffset({ offset: index * step, animated: !sameCard });
  }, [index, selectedId, step]);

  function land(position: number) {
    const landed = Math.min(places.length - 1, Math.max(0, position));
    const place = places[landed];
    if (!place) return;
    resting.current = { id: place.id, index: landed };
    if (place.id !== selectedId) onSelect(place.id);
  }

  // Where the cards will stop, known as soon as the finger lifts. It follows
  // the rule React Native snaps by: moving on a card in the direction of the
  // flick, or settling on the nearest card if there's no flick.
  function onScrollEndDrag(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const { contentOffset, velocity } = event.nativeEvent;
    const at = contentOffset.x / step;
    let direction: number;
    if (Platform.OS === 'ios') {
      direction = Math.sign(velocity?.x ?? 0);
    } else {
      // Android reports the finger's speed but not reliably its direction,
      // so the direction is the way the cards were dragged.
      direction = Math.abs(velocity?.x ?? 0) > FLICK ? Math.sign(contentOffset.x - dragStart.current) : 0;
    }
    land(direction > 0 ? Math.ceil(at) : direction < 0 ? Math.floor(at) : Math.round(at));
  }

  // Where they really stopped, in case that was somewhere else.
  function onMomentumScrollEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    land(Math.round(event.nativeEvent.contentOffset.x / step));
  }

  return (
    <Animated.View entering={riseIn} exiting={sinkOut} onLayout={(event) => onHeight?.(event.nativeEvent.layout.height)}>
      <FlatList
        ref={listRef}
        horizontal
        data={places}
        keyExtractor={(place) => place.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        disableIntervalMomentum
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={Separator}
        getItemLayout={(_, i) => ({ length: step, offset: step * i, index: i })}
        initialScrollIndex={index}
        initialNumToRender={CARDS_DRAWN}
        maxToRenderPerBatch={CARDS_DRAWN}
        windowSize={CARDS_DRAWN}
        onScrollBeginDrag={(event) => {
          dragStart.current = event.nativeEvent.contentOffset.x;
        }}
        onScrollEndDrag={onScrollEndDrag}
        onMomentumScrollEnd={onMomentumScrollEnd}
        renderItem={({ item }) => (
          <MapPlaceCard
            place={item}
            width={cardWidth}
            distance={distances?.get(item.id)}
            onPress={() => (item.id === selectedId ? onOpen(item.id) : onSelect(item.id))}
          />
        )}
      />
    </Animated.View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: SIDE,
  },
  separator: {
    width: GAP,
  },
});
