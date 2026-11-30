import { useEffect, useRef } from 'react';
import {
  FlatList,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';

import { MapPlaceCard } from '@/components/map-place-card';
import { motion, spacing } from '@/theme';
import type { Place } from '@/types/place';

// The row of place cards along the bottom of the Map. It springs up when a
// pin is tapped, with that place's card in the middle and its neighbours
// peeking in at the sides. Swiping to another card selects that place, and
// the map follows; tapping a pin scrolls its card into the middle. Tapping
// the middle card opens the place.
//
// It holds no selection of its own: the screen passes in which place is
// picked and hears back when that changes.

// How far each card sits in from the screen's edges; the neighbours show in the gap.
const SIDE = spacing.page + spacing.sm;
const GAP = spacing.sm;

type MapPlaceCarouselProps = {
  places: Place[]; // in the order the cards go
  selectedId: string;
  friendUsernames: string[];
  distances?: Map<string, number>; // metres from you, by place id
  onSelect: (placeId: string) => void; // a different card came to rest in the middle
  onOpen: (placeId: string) => void; // the middle card was tapped
  onHeight?: (height: number) => void; // so the screen can keep the map clear of the cards
};

export function MapPlaceCarousel({
  places,
  selectedId,
  friendUsernames,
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
  // Where the list last came to rest, so a swipe doesn't scroll itself again.
  const resting = useRef({ id: selectedId, index });

  // A pin or a side card was tapped, or the cards were re-ordered (e.g. nearest
  // first once your location is known): bring the selected card to the middle.
  useEffect(() => {
    if (resting.current.id === selectedId && resting.current.index === index) return;
    resting.current = { id: selectedId, index };
    listRef.current?.scrollToOffset({ offset: index * step, animated: true });
  }, [index, selectedId, step]);

  function onMomentumScrollEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const landed = Math.min(places.length - 1, Math.max(0, Math.round(event.nativeEvent.contentOffset.x / step)));
    const place = places[landed];
    if (!place) return;
    resting.current = { id: place.id, index: landed };
    if (place.id !== selectedId) onSelect(place.id);
  }

  return (
    <Animated.View
      entering={SlideInDown.springify().damping(motion.spring.soft.damping).stiffness(motion.spring.soft.stiffness)}
      exiting={SlideOutDown.duration(motion.duration.base)}
      onLayout={(event) => onHeight?.(event.nativeEvent.layout.height)}
    >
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
        onMomentumScrollEnd={onMomentumScrollEnd}
        renderItem={({ item }) => (
          <MapPlaceCard
            place={item}
            width={cardWidth}
            friendUsernames={friendUsernames}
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
