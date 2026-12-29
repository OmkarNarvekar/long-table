// The usual sloppy-prose slips, looked for by the headless checks in anything the game writes: clippings, letters, scenes.
export const SLIPS: [string, RegExp][] = [
  // a numeral that is part of a name ("Pier 1 goes to the Fogarty crew") is not a count
  ['a count of one with a plural noun', /(?<![A-Z][a-z]+ )\b1 (?!was\b|in\b|of\b|to\b|per\b|more\b|less\b|and\b|or\b|st\b|at\b|on\b|a\b|the\b)[a-z]+s\b/],
  ['a doubled word', /\b(\w{2,}) \1\b(?<!\bhad had\b)(?<!\bthat that\b)/i],
  ['a space before punctuation', / [,.;:!?]/],
  ['doubled punctuation', /[,;:]{2,}|\.\.(?!\.)|,\./],
  ['"a" before a vowel sound', /\ba (?:eight|eleven|eighteen|hour|honest|heir|oath|agent|old|older|oldest|inquest|army|aunt|uncle|elder|undertaker|officer|inspector|inmate|alibi|angry|apology|argument|address)\b/i],
  ['"an" before a consonant', /\ban (?:[bcdfgjklmnpqrstvwxz]\w*)\b(?<!\ban (?:hour|honest|heir|honour|honor|MP|FBI|X))/],
  ['a sentence that starts in lower case', /(?<!\b(?:St|Mr|Mrs|Dr|Jr|Sr|vs|No|Mt|Ft|Co|Inc)\.)[.!?] [a-z]{3,}/],
  ['a word the machine left in', /undefined|NaN|\[object|\{[a-z]+\}|\bnull\b/],
  ['two sentences run together', /[a-z]{2}[.!?]["”]?[A-Z][a-z]/],
  ['a double space', /  +/],
  ['"the the"', /\bthe the\b|\ba the\b|\bthe a\b/i],
  ['a button written up as an answer', /You answered, “(?:Go on|Continue|Carry on|Read it)\.?”/i],
  ['a choice written up with nothing chosen', /You chose to\s*(?:$|[.,;])/],
];

export type Slips = Map<string, { n: number; ex: string[] }>;

/** Somebody else who wants to read whatever is linted (truth.ts). */
export const also: { read?: (where: string, s: string) => void } = {};

/** Looks one piece of writing over; `where` says what it is, for the examples. */
export function lint(slips: Slips, where: string, s: string) {
  also.read?.(where, s);
  const note = (name: string, at: number) => {
    const h = slips.get(name) ?? { n: 0, ex: [] };
    h.n++;
    const i = Math.max(0, at - 40);
    const ex = `[${where}] …${s.slice(i, i + 110).replace(/\n/g, ' ')}…`;
    if (h.ex.length < 6 && !h.ex.includes(ex)) h.ex.push(ex);
    slips.set(name, h);
  };
  if (/^[a-z]/.test(s)) note('a piece of writing that starts in lower case', 0);
  for (const [name, re] of SLIPS) {
    const m = s.match(re);
    if (m) note(name, m.index ?? 0);
  }
}

export function report(slips: Slips): number {
  let n = 0;
  for (const [name, h] of slips) { n++; console.log(`  SLIP ${name}: ${h.n}`); for (const x of h.ex) console.log('    ' + x); }
  return n;
}
