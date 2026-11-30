# 3. Map

![Map sketch](sketches/map.jpg)

| | |
| - | - |
| **Route** | `/map` |
| **File** | `src/app/(tabs)/(map)/map.tsx` |
| **Navigator** | Tab: "Map" |
| **Status** | Built: base map, pins, clusters, cards and locate (week 1 of the map plan) |

## Where it sits in navigation

- **Reached from:** the tab bar.
- **Goes to:** tapping a pin brings up a row of place cards *on this page* (not a new route). Tapping the middle card opens Place details (`router.push('/place/' + id)`).

## What's on the page

| Piece | What it does |
| ----- | ------------ |
| Map | Fills the screen, under the status bar. Apple Maps' muted look on iOS (`mapType="mutedStandard"`), the paper style from `mapStyle` in `src/theme.ts` on Android. Always light, with no shops, bus stops or compass, so the photo pins are the only loud thing on it. |
| Search | `SearchFilterBar` with `floating`, over the top of the map. Searching a city moves the map to it; searching a country fits its places; clearing zooms back out. |
| Place-type pills | A row of `FilterPill`s under the search: "All" plus every place type. They change the same filter as the ▽ sheet, one tap away. |
| Pins | `MapPin`: up to three photos stacked like polaroids, friends' photos first. A pink ring means someone you follow posted it, a blue star means a For you guess of 4.5 or more, and the corner chip is the average rating. |
| Clusters | Pins that would overlap share one, with a black count. Tapping it zooms until they separate; places on the same spot show their cards instead. |
| Cards | `MapPlaceCarousel` of `MapPlaceCard`s, springing up from the bottom when a pin is tapped. Swiping to a card selects that place and the map follows. Each card has the photo, a save button, where it is, all three ratings, and which friends posted it. |
| Locate | A round button at the bottom right. The first tap asks for location ("while using the app" only), then shows the blue dot, flies there, and orders the cards nearest first with "850 m away" on each. It rides up above the cards when they show. |

The selected pin always gets its own marker and fans its photos out. On iOS the map's centre moves so it sits above the cards; on Android `mapPadding` does that.

## Files

| File | Job |
| ---- | --- |
| `src/components/places-map.tsx` | The map: base look, markers, clustering, camera moves. Falls back to a list of cards when the native map isn't available (web). |
| `src/components/map-pin.tsx` | One pin's look, and its pop-in and fan animations (iOS). |
| `src/components/map-place-card.tsx` | The place card, shared by the carousel, the Profile map and the web list. |
| `src/components/map-place-carousel.tsx` | The swipeable row of cards. |
| `src/components/profile-map.tsx` | The Profile and user Map tabs: the same pins, zoomed to fit someone's places, with the card under the map. |
| `src/lib/map-geo.ts` | The maths: distances, clustering, camera centring. Tested in `tests/map-geo.test.cjs`. |
| `src/hooks/use-user-location.ts` | Asks for location and remembers where the phone is. |

## Map library

The app uses **react-native-maps**: Apple Maps on iOS, Google Maps on Android.

- **It's included in Expo Go**, so the map works without a development build.
- **Markers can be any React view**, which the photo stacks need. `expo-maps` only takes images as markers, so it was removed.
- **Android outside Expo Go needs a Google Maps key**, set through the `react-native-maps` config plugin (`androidGoogleMapsApiKey`), read from an environment variable in `app.config.js`. It isn't set up yet.
- **Google Maps draws Android markers as snapshots.** A marker's picture is only retaken while `tracksViewChanges` is on, so `places-map.tsx` turns it on until the photos load and briefly when a pin is selected. That's also why the pin animations only run on iOS.
- **Location** uses `expo-location`. The iOS permission text is in `app.json` (the `expo-location` plugin), so development builds need rebuilding once to pick it up.

## Data

- `usePlaces(filters)` provides the pins, the same as before.
- `Place` has `latitude` and `longitude`; a place without them stays off the map and gets no card.
- The For you star uses `forYouRating()` from `src/lib/for-you-rating.ts` and your interests (`useMyTagSlugs()`).
- Friends' photos and rings come from `useFriendUsernames()`.

## States

- **Loading:** the map shows right away and pins pop in when they arrive.
- **No matches:** a small "No places match" pill under the search.
- **Location refused:** an alert with a link to Settings. Nothing else changes.
- **Map not available (web):** the places as a list of cards.

## Next (week 2 of the map plan)

- A lens switch for Everyone, Friends and You, which replaces the "my posts" and "friends' posts" filters in the sheet.
- "Search this area" after panning, and fitting the map to search results.
- Replay your year on the You lens.
- Friends who are travelling, shown at their city.
- "View on map" from a collection.
