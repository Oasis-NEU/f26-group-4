// Tags and place types are stored lower case ("cafe", "remote work"), because
// that's how people typed them in and how we match them against each other.
// They should still READ as proper words on screen, so this capitalises the
// first letter of every word just for showing.
//
//   capitalize('remote work')  ->  'Remote Work'
//   capitalize('cafe')         ->  'Cafe'
//
// Only for display. Never save what this gives back, or the same tag would
// stop matching itself.

export function capitalize(text: string): string {
  return text
    .split(' ')
    .map((word) => (word.length === 0 ? word : word[0].toUpperCase() + word.slice(1)))
    .join(' ');
}
