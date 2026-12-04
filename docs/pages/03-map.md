# 3. Map

![Map sketch](sketches/map.jpg)

| | |
| - | - |
| **Route** | `/map` |
| **File** | `src/app/(tabs)/(map)/map.tsx` |
| **Navigator** | Tab: "Map" |
| **Status** | Built: base map, pins, clusters, cards, place preview, Back and locate (week 1 of the map plan) |

## Where it sits in navigation

- **Reached from:** the tab bar.
- **Goes to:** nothing until you ask. Tapping a group brings up a row of place cards, and tapping a place brings up its preview, both *on this page* (not new routes). The preview's Open place button, or the preview itself, opens Place details (`router.push('/place/' + id)`).

## What's on the page

| Piece | What it does |
| ----- | ------------ |
| Map | Fills the screen, under the status bar. Apple Maps' muted look on iOS (`mapType="mutedStandard"`), the paper style from `mapStyle` in `src/theme.ts` on Android. Always light, with no shops, bus stops or compass, so the photo pins are the only loud thing on it. |
| Search | `SearchFilterBar` with `floating`, over the top of the map. The search runs once typing pauses (450 ms), so pins and the map change together rather than on every letter. A country with places fits its places. A country's full name shows the whole country even if nobody has posted there yet, with a "No places in Peru yet" note. Anything else moves the map to its first match, and the start of a country's name ("per") finds the country when nothing else matches. Clearing zooms back out. A search that finds somewhere new is a fresh start: nothing focused and nothing to go Back to. |
| Place-type pills | A row of `FilterPill`s under the search: "All" plus every place type. They change the same filter as the ▽ sheet, one tap away. |
| Pins | `MapPin`: a place's best photo (a friend's first) on a small white card, with a thin white frame and a hairline round it. A group shows two cards, one peeking out from behind the other, and a black count, so a stack always means more than one place. A pink outline means someone you follow posted it, a blue star means a For you guess of 4.5 or more, and the corner chip is the average rating. |
| Clusters | Pins that would overlap share one, with a black count. The groups for every zoom level are worked out at once, so zooming in splits a group into the groups it was made of, places never swap groups, and nothing changes until you cross a whole zoom level. Places at the same spot (closer than 30 m) share a pin however far in you go. |
| Cards | `MapPlaceCarousel` of `MapPlaceCard`s. Tapping a group zooms in until its places come apart, as far as they all still fit between the search and the cards, and brings up a card for each of its places, west to east, with the heaviest one (a friend's, then the best rated) picked. A group spread over several countries stops where they all fit, and the smaller groups left inside it open with another tap. A group in one city goes in until its places stand apart, or to the city's streets if they're apart sooner. It always goes at least as far as the group splitting up, so a tap never does nothing. Once you move the map yourself, the cards are the places on screen or just off it (a fifth of a screen past each edge), and the picked card stays in the middle while the others change around it. Swiping picks the next place as soon as your finger lifts. Each card has the photo, a save button, where it is, all three ratings, and which friends posted it. Tapping the middle card shows that place's preview. |
| Place preview | `MapPlaceSheet`. Tapping a place on its own (or the middle card) zooms the map into its city (zoom 13, `PLACE_ZOOM`, or further in, up to a few streets, if the place would still share a pin there), hides the search, fades the other pins back, and brings up a preview: the photos people posted (friends' first), where it is, all three ratings, which friends posted it, the best line people wrote (a friend's, then the summary, then the newest), and an Open place button. Tapping another pin from there swaps the preview without zooming. |
| Back | A "‹ Back" pill above the cards or preview, at the bottom left. Every zoom-in the map does for you (a group, a place, the locate button) remembers where the map was and what was showing, and Back returns there exactly: from a place to its row of cards, from the cards to where you started. Zooming out by hand past a remembered step forgets it, and a search starts the trail afresh. |
| Locate | A round button at the bottom right (`IconButton` `floating`: white with the search field's hairline). The first tap asks for location ("while using the app" only), then shows the blue dot, moves there, and adds "850 m away" to each card. It moves up with Back when the cards or the preview show. |

The picked place's pin grows a little and fans out two of its photos, the second sliding out from behind the first. If the picked place still shares a pin at this zoom (one of a group the map couldn't fit apart, or at the same spot as another), that group fans out instead, with the picked place's photo in front, so a pin never sits on top of the group it came from. Swiping between places in one group just changes the photo in front. Tapping the map itself closes the cards or the preview and leaves the map where it is; Back still knows the way out.

There are two levels of focus, one deeper than the other: a group's places as a row of cards, and one place with its preview. Every move puts its place in the middle of the part of the map the search, the cards or preview, and the keyboard leave showing, not the middle of the whole screen. A tap that puts the keyboard away aims for how the screen will look without it. Swiping the cards only moves the map if the next place is hidden or near an edge, and then brings it to the middle without changing the zoom. North stays up and the map stays flat (rotating and tilting are off), so it's always easy to tell where you are.

## Motion

Quick and calm, with nothing bouncing: a new pin fades in from slightly smaller (150 ms), a picked pin eases into its fanned-out look (200 ms), the cards and the preview fade up (200 ms), switching places crossfades the preview (150 ms), the search fades away while a place has the screen (150 ms), and the other pins fade back (200 ms). The durations are `motion` in `src/theme.ts`; the one ease-out curve and the ready-made entrances (`riseIn`, `sinkOut`, `fadeIn`, `fadeOut`) are in `src/lib/motion.ts`, so every screen moves the same way. Pins only animate on iOS, because Google Maps draws Android markers as snapshots; there they fade with the marker's own opacity. Camera moves on Android take 300 ms plus a little for each zoom level they cross (Apple Maps sets its own pace). Because groups only change at whole zoom levels, pins don't re-appear while you pan or pinch.

## Files

The screen decides; the pieces carry it out. `map.tsx` holds what's focused and what each tap means, the rules for the two levels are plain tested functions, the Back trail and camera hooks are shared with the Profile map, and `PlacesMap` only draws and moves when it's told to.

| File | Job |
| ---- | --- |
| `src/app/(tabs)/(map)/map.tsx` | The screen: the search and filters, what's focused, and what each tap does. |
| `src/lib/map-focus.ts` | The rules for the two levels of focus: what a focus shows once the filters change, opening a group (its cards west to east, the heaviest picked), where Back lands, and the cards following the map. No React, so it's tested on its own in `tests/map-focus.test.cjs`. |
| `src/components/use-map-trail.ts` | The Back trail, shared with the Profile map: remember where the map was before each zoom-in, go back, and forget the steps you've zoomed out past by hand. |
| `src/components/use-camera-change.ts` | Moves the map when a camera worked out from data really changes (where a search wants it, the fit of a profile's places), not every time the data reloads. |
| `src/components/places-map.tsx` | The map: base look, markers and groups. It reports taps on places, groups and the map, and the screen moves the camera through its handle (`showPlace`, `showGroup`, `show`, `restore`, `reveal`), which aims for the part of the map the screen's controls leave showing. Falls back to a list of cards when the native map isn't available (web). |
| `src/components/map-pin.tsx` | One pin's look, and its pop-in and fan animations (iOS). |
| `src/components/map-place-card.tsx` | The place card, shared by the carousel, the Profile map and the web list. |
| `src/components/map-place-carousel.tsx` | The swipeable row of cards. It works out where a swipe will land the moment the finger lifts, by the same rule React Native snaps by, and only draws the picked card and its neighbours. |
| `src/components/map-place-sheet.tsx` | The place preview. |
| `src/components/place-ratings.tsx`, `src/components/friends-who-posted.tsx`, `src/utils/place-meta.ts` | What the card and the preview share: the three ratings, "Maya and Theo posted here", and the "🇨🇭 Geneva · ☕ cafe · 850 m away" line. |
| `src/components/map-back-button.tsx` | The "‹ Back" pill, shared with the Profile map, as tall as the `floating` IconButton beside it. |
| `src/components/profile-map.tsx` | The Profile and user Map tabs: the same pins, zoomed to fit someone's places. It works like the Map, one level shallower: a group opens the same way, a place zooms into its city with its card under the map, and Back (top left) returns. |
| `src/lib/map-geo.ts` | The maths: distances, the groups for every zoom level and how far in their places come apart, which places are on screen, where a place is drawn, fitting places into the part of the screen left for them, aiming the camera past the screen's controls, the trail Back follows, and turning a zoom into a region so zooms mean the same thing on both platforms. Tested in `tests/map-geo.test.cjs`. |
| `src/lib/motion.ts` | The ease-out curve and the entrances built from theme.ts's durations. |
| `src/lib/countries.ts`, `src/lib/country-bounds.ts`, `src/lib/map-camera.ts` | Finding a country from the search, a box around every country (generated by `scripts/build-country-bounds.mjs`), and the camera that fits one. Tested in `tests/map-country-zoom.test.cjs`. |
| `src/hooks/use-user-location.ts` | Asks for location and remembers where the phone is. |
| `src/hooks/use-debounced-value.ts` | The search text once typing pauses. |

## Keeping it fast

- **Groups are worked out once.** The groups for every zoom level are built when the places change, not while you pan or pinch, and a level's pins are only rebuilt when you cross into another level.
- **Only nearby pins are drawn.** Pins more than a screen's width past the edges aren't mounted, so a map of a few hundred places costs about the same as one of twenty. The picked place is always drawn.
- **Markers only redraw when their own pin changes.** They're memoised and get handlers that never change, so swiping the cards doesn't redraw every pin.
- **The card row draws three cards** (the picked one and its neighbours), however many places it holds.
- **The React Compiler caches the screen.** Check with its output rather than assuming: a value it can't cache (like `shown` in `map.tsx` before it got its `useMemo`) makes it drop the caching for everything drawn from it.

## Map library

The app uses **react-native-maps**: Apple Maps on iOS, Google Maps on Android.

- **It's included in Expo Go**, so the map works without a development build.
- **Markers can be any React view**, which the photo stacks need. `expo-maps` only takes images as markers, so it was removed.
- **Android outside Expo Go needs a Google Maps key**, set through the `react-native-maps` config plugin (`androidGoogleMapsApiKey`), read from an environment variable in `app.config.js`. It isn't set up yet.
- **Google Maps draws Android markers as snapshots.** A marker's picture is only retaken while `tracksViewChanges` is on, so `places-map.tsx` turns it on until the photos load and briefly when a pin is selected. That's also why the pin animations only run on iOS. Apple Maps draws markers live and ignores the setting, so iOS skips all of this.
- **Apple Maps starts from a region, not a zoom.** Its first camera is placed by height above the ground, which doesn't line up with zoom levels: the world view used to open on Europe and Africa, and the Profile map a level too close, cutting places off. So `places-map.tsx` gives it the region that shows the starting zoom across the map, the same way every move works. On a phone Apple won't start further out than about zoom 2.5, which shows the Atlantic and the land either side of it. Google Maps takes the zoom as it is.
- **Apple Maps doesn't always say where a long move ended.** Asked to animate a long move (from one searched country to another), Apple may jump instead, and react-native-maps then drops the event that says where the map came to rest. Pins are only drawn near where the map last said it was, so they'd all stay hidden. `places-map.tsx` notes where each of its own moves is going, and if nothing is heard within 1.5 s it takes the map to be there.
- **Whose move was it?** Google reports whether a region change was a gesture, but Apple doesn't. So `places-map.tsx` counts a region change after a finger touched the map as the person's, and any other as its own. That's how the cards know to follow the map and Back knows to forget steps.
- **Apple Maps centres a region in its safe area.** On the full-screen Map that starts below the status bar, so the middle of the map is half the bar's height lower than the middle of the view. `places-map.tsx` allows for it when the screen says the map is `fullScreen`. Google Maps doesn't do this.
- **No `mapPadding`.** Google Maps moves the camera's centre with it (and would shift the map whenever the cards came and went), while Apple Maps ignores it, so the camera would aim differently on each. The camera allows for the screen's controls itself instead.
- **Google reports regions by their corners.** Its centre is the average of the top and bottom latitudes, and its width goes negative across the middle of the Pacific. `places-map.tsx` corrects both, so the zoom maths match iOS.
- **Location** uses `expo-location`. The iOS permission text is in `app.json` (the `expo-location` plugin), so development builds need rebuilding once to pick it up.

## Data

- `usePlaces(filters)` provides the pins, the same as before.
- `Place` has `latitude` and `longitude`; a place without them stays off the map and gets no card.
- The For you star uses `forYouRating()` from `src/lib/for-you-rating.ts` and your interests (`useMyTagSlugs()`).
- Friends' photos and rings come from `useFriendUsernames()`.

## States

- **Loading:** the map shows right away and pins pop in when they arrive.
- **No matches:** a small "No places match" pill under the search, or "No places in Peru yet" for a country nobody has posted in.
- **Location refused:** an alert with a link to Settings. Nothing else changes.
- **Map not available (web):** the places as a list of cards.
- **The focused place is filtered out:** its cards or preview close, and the search comes back. Back still works.

## Next (week 2 of the map plan)

- A lens switch for Everyone, Friends and You, which replaces the "my posts" and "friends' posts" filters in the sheet.
- "Search this area" after panning, and fitting the map to search results.
- Replay your year on the You lens.
- Friends who are travelling, shown at their city.
- "View on map" from a collection.
