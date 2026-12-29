// Small repairs for sentences assembled from parts. A template with an optional clause leaves a double space behind, and
// a name like "the Lamplighter" or a pronoun like "you" can land at the start of a sentence in lower case. Nothing here
// changes what a sentence says; it only sets the words straight before anybody reads them.

/** Spaces, and the start of every sentence. */
export function tidy(s: string): string {
  return s
    .replace(/[ \t]{2,}/g, ' ').replace(/ +\n/g, '\n').trim()
    // a place that has its street in its name already: "outside a storefront on the ridge road on the ridge road"
    .replace(/( on (?:the \p{Ll}|\p{Lu})[\p{L}\d'’. ]{2,40}?)\1(?![\p{L}\d])/gu, '$1')
    // “Not yet.”. and Mr. Rossi’s..
    .replace(/([.!?][”"’])\.(?=\s|$)/g, '$1').replace(/([^.])\.\.(?=\s|$)/g, '$1.')
    // "the Reverend Amos Fell", "the Bank of the United Wards" at the head of a sentence
    .replace(/(^|[.!?]["”]?\s+|\n)the (?=\w)/g, (_m, a: string) => `${a}The `)
    .replace(/(^|[.!?]["”]?\s+|\n)you\b/g, (_m, a: string) => `${a}You`)
    .replace(/^[a-z]/, (m) => m.toUpperCase());
}
