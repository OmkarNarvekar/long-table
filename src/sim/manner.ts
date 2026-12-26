// How he usually carries himself. The player says it once, and from then on an evening, a table of people waiting or a matter of
// the corner can be left to go the way that such a man would have it. It reads what is on offer, as the player would, and picks;
// it never does anything that can't be taken back, and it never does anything he couldn't have pressed himself.
import type { TalkMove, TalkTone, World } from './types';

export type Manner = 'warm' | 'open' | 'careful' | 'hard' | 'business';
export const MANNERS: Record<Manner, { label: string; hint: string; gift: 'fat' | 'fair' | 'thin'; tones: Record<TalkTone, number>; likes: RegExp; not: RegExp }> = {
  warm: { label: 'Warm', hint: 'Sees everybody, asks after their mothers, and mends what is broken between people.', gift: 'fair', tones: { soft: 5, ask: 3, give: 2, biz: 0, hard: -6, out: 0 }, likes: /say good|kiss|sit with|sit down with|listen|dance|sing|thank|help|together|go to|bring|take .* over|smile|yes/i, not: /threat|refuse|leave|warn|lean|shut|ignore|no\b/i },
  open: { label: 'Open-handed', hint: 'Pays for the table, sends the bottle, and says yes. It costs you, and people remember.', gift: 'fat', tones: { soft: 3, ask: 1, give: 6, biz: 0, hard: -5, out: 0 }, likes: /pay|give|send|bottle|buy|lend|everything|for the|food|money|yes/i, not: /refuse|small|nothing|thin|threat|warn|no\b/i },
  careful: { label: 'Careful', hint: 'Listens more than he talks, promises nothing, and goes home knowing more than he came with.', gift: 'fair', tones: { soft: 2, ask: 6, give: -1, biz: 1, hard: -4, out: 1 }, likes: /watch|listen|wait|ask|find out|quiet|later|nobody|think/i, not: /swear|promise|threat|bet|lot|big|shout/i },
  hard: { label: 'Hard', hint: 'Says it once. People do as they are told and don\'t enjoy it.', gift: 'thin', tones: { soft: -2, ask: 1, give: -4, biz: 2, hard: 6, out: 0 }, likes: /warn|tell him|tell her|no\b|refuse|stand|look at|threat|lean|make/i, not: /apolog|kiss|beg|pay|cry|dance/i },
  business: { label: 'All business', hint: 'There for the people who matter and what they want. Home by eleven.', gift: 'fair', tones: { soft: 0, ask: 3, give: 0, biz: 6, hard: 0, out: 1 }, likes: /deal|terms|business|price|offer|work|trade|money|useful|ask/i, not: /dance|sing|cry|kiss|threat/i },
};
export const MANNER_KEYS = Object.keys(MANNERS) as Manner[];
/** Nothing here is done for him, whatever he is like: nobody dies of it, and nobody is given his word, which he'd have to keep. */
const NEVER = /your word|see to it|in the ground|\bpromise\b|\bkill|\bwar\b|\bdie\b|murder|betray|marry|swear it|the police|informer|resign|give up the/i;
/** Nor these moves in a talk or a room: giving his word, a name, a secret or a thing away, or accusing somebody of something. */
const HIS_OWN: ReadonlySet<string> = new Set(['word', 'tell', 'lie', 'accuse', 'aim', 'grant', 'name', 'find']);
export const mannerOf = (w: World): Manner => w.player.manner?.k ?? 'warm';
const ODDS: [RegExp, number][] = [[/near certain/i, 2.5], [/good odds/i, 1.5], [/even odds/i, 0], [/long odds/i, -2], [/long shot/i, -4]];

/** How much a man of that manner would want to do it. */
export function taste(m: Manner, label: string, hint = '', tone?: TalkTone): number {
  const d = MANNERS[m], t = `${label} ${hint}`;
  if (NEVER.test(t)) return -99;
  let n = (tone ? d.tones[tone] : 0) + (d.likes.test(label) ? 3 : 0) - (d.not.test(label) ? 3 : 0) + (d.likes.test(hint) ? 0.5 : 0);
  for (const [r, v] of ODDS) if (r.test(hint)) n += v * (m === 'careful' ? 1.4 : m === 'hard' ? 0.6 : 1);
  const cost = /\$([\d,]+)/.exec(t); if (cost) n += m === 'open' ? 1.5 : m === 'careful' || m === 'business' ? -1.5 : 0;
  return n;
}
/** The one he would pick, and who or what for. `v` settles ties, so that it is not always the first. */
export function pickMove(m: Manner, list: TalkMove[], v = 0): { key: string; sub?: string } | undefined {
  let best: { key: string; sub?: string } | undefined, bn = -50;
  list.forEach((x, i) => {
    if (x.off || HIS_OWN.has(x.key)) return;
    const base = taste(m, x.label, x.hint, x.tone) + ((i * 7 + v * 3) % 5) * 0.15;
    if (x.subs?.length) { for (const s of x.subs) { if (s.off || s.subs?.length) continue; const n = base + taste(m, s.label, s.hint) * 0.5; if (n > bn) { bn = n; best = { key: x.key, sub: s.key }; } } } else if (base > bn) { bn = base; best = { key: x.key }; }
  });
  return best;
}
