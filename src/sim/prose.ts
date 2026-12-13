// Small repairs for sentences assembled from parts. A template with an optional clause leaves a double space behind, and
// a name like "the Lamplighter" or a pronoun like "you" can land at the start of a sentence in lower case. Nothing here
// changes what a sentence says; it only sets the words straight before anybody reads them.

/** Spaces, and the start of every sentence. */
export function tidy(s: string): string {
  return s
    .replace(/[ \t]{2,}/g, ' ').replace(/ +\n/g, '\n').trim()
    // "the Reverend Amos Fell", "the Bank of the United Wards" at the head of a sentence
    .replace(/(^|[.!?]["”]?\s+|\n)the (?=[A-Z0-9])/g, (_m, a: string) => `${a}The `)
    .replace(/(^|[.!?]["”]?\s+|\n)you\b/g, (_m, a: string) => `${a}You`)
    .replace(/^[a-z]/, (m) => m.toUpperCase());
}
