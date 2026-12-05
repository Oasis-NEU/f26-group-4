// The Website box on the new post form: tidying up what someone typed, and
// saying what's wrong with it.
//
// It's OPTIONAL. An empty box is fine and never shows an error.

// What kind of link it is. Stored lower case, like our other tags, and
// capitalised by the pill that shows it.
export const WEBSITE_LABELS = ['booking', 'reservations', 'general website', 'other'];

// Adds https:// when it isn't there, so typing "mycafe.com" still works.
//
//   tidyWebsite('mycafe.com')          -> 'https://mycafe.com'
//   tidyWebsite('https://mycafe.com')  -> 'https://mycafe.com'
//   tidyWebsite('  ')                  -> ''
export function tidyWebsite(text: string): string {
  const trimmed = text.trim();

  if (trimmed === '') {
    return '';
  }

  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }

  return 'https://' + trimmed;
}

// What a web address looks like: https://, then something, a dot, then
// something, and no spaces anywhere.
const WEBSITE_PATTERN = /^https:\/\/[^\s/?#]+\.[^\s/?#]{2,}(\/[^\s]*)?$/i;

// The message to show under the box, or '' when it's fine.
//
// "Secure" here means it has to be an https:// address. That's as far as the
// app can check on its own -- actually knowing a site is safe to visit means
// asking something like Google Safe Browsing from a server, which is a
// separate job (see docs/backend-plan.md).
export function websiteError(text: string): string {
  const tidied = tidyWebsite(text);

  if (tidied === '') {
    return '';
  }

  if (tidied.startsWith('http://')) {
    return 'Use an https:// address, so the link is secure.';
  }

  if (!WEBSITE_PATTERN.test(tidied)) {
    return "That doesn't look like a web address.";
  }

  return '';
}
