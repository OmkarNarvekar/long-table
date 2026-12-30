// Small repairs for sentences assembled from parts. A template with an optional clause leaves a double space behind, and
// a name like "the Lamplighter" or a pronoun like "you" can land at the start of a sentence in lower case. Nothing here
// changes what a sentence says; it only sets the words straight before anybody reads them.

/** Spaces, and the start of every sentence. */
/** Who says it, after what was said. */
const SAYS = /^(?:you|the(?: [\w'’]+){1,3}) (?:says?|said|asks?|asked|tells?|told|wants?|wanted|shouts?|shouted)\b/;
export function tidy(s: string): string {
  return s
    .replace(/[ \t]{2,}/g, ' ').replace(/ +\n/g, '\n').trim()
    // a place that has its street in its name already: "outside a storefront on the ridge road on the ridge road"
    .replace(/( on (?:the \p{Ll}|\p{Lu})[\p{L}\d'’. ]{2,40}?)\1(?![\p{L}\d])/gu, '$1')
    // “Not yet.”. and Mr. Rossi’s..
    .replace(/([.!?][”"’])\.(?=\s|$)/g, '$1').replace(/([^.])\.\.(?=\s|$)/g, '$1.')
    // "the Reverend Amos Fell", "the Bank of the United Wards" at the head of a sentence, but not in: "Which?" you say. "Who?" the captain asked.
    .replace(/(^|[.!?]["”]?\s+|\n)(the|you)\b(?=([\w'’ ]{0,40}))/g, (m, a: string, word: string, rest: string) => (/[!?]["”]\s+$/.test(a) && SAYS.test(word + rest) ? m : `${a}${word[0].toUpperCase()}${word.slice(1)}`))
    .replace(/^[a-z]/, (m) => m.toUpperCase());
}
