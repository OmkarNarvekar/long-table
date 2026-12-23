// Finds the words. Given who is talking and what is being said, picks a line in his own voice that has not been heard
// lately, that is true of him (nobody mentions a wife he has not got), and that belongs to the year.
import type { Person, World } from '../types';
import { yearOf } from '../calendar';
import { age, closeKin, has, isAlive, kinLabel, P, type Ctx } from '../world';
import { BANKS, VOICE_RULES, type Vars } from './kit';
import './lines';

/** How long a line stays out of use after it has been said, counted in lines. */
const RING = 260;

export function voiceOf(w: World, x: Person): string {
  for (const r of VOICE_RULES) { const v = r(w, x); if (v) return v; }
  return 'plain';
}

/** How the speaker would name somebody to the player: "my brother Sal", "your Rosa", "Sal Moretti". */
export function refer(w: World, speaker: Person, y: Person): string {
  const me = P(w, w.player.charId);
  if (y.id !== speaker.id && closeKin(w, speaker).some((k) => k.id === y.id)) { const k = kinLabel(w, speaker, y); if (k) return `my ${k} ${y.first}`; }
  if (me && closeKin(w, me).some((k) => k.id === y.id)) { const k = kinLabel(w, me, y); if (k) return `your ${k} ${y.first}`; }
  return `${y.first} ${y.last}`;
}
/** The person being talked about, for a line: the name and the he, him and his. */
export const about = (w: World, speaker: Person, y: Person): Vars => ({ who: refer(w, speaker, y), h: y.sex === 'm' ? 'he' : 'she', hm: y.sex === 'm' ? 'him' : 'her', hs: y.sex === 'm' ? 'his' : 'her' });

const TAG = /^\[([^\]]+)\]\s*/;
function fits(w: World, x: Person, tags: string): boolean {
  const yr = yearOf(w.day), a = age(w, x);
  return tags.split(' ').every((t) => {
    switch (t) {
      case 'm': return x.sex === 'm';
      case 'f': return x.sex === 'f';
      case 'old': return a >= 50;
      case 'young': return a < 30;
      case 'wed': return isAlive(P(w, x.spouse));
      case 'widow': return x.spouse !== undefined && !isAlive(P(w, x.spouse));
      case 'spouse': return x.spouse === w.player.charId;
      case 'boat': return has(x, 'offtheboat');
      case 'blood': return x.kills > 0;
      default: {
        const from = /^(\d{4})\+$/.exec(t), to = /^-(\d{4})$/.exec(t);
        return from ? yr >= Number(from[1]) : to ? yr <= Number(to[1]) : true;
      }
    }
  });
}
/** Puts the words in, or says that one is missing. */
function fill(raw: string, vars: Vars): string | undefined {
  let ok = true;
  const s = raw.replace(TAG, '').replace(/\{(\w+)\}/g, (_m, k: string) => { const v = vars[k]; if (v === undefined || v === '') { ok = false; return ''; } return String(v); });
  return ok ? s.replace(/(^|[.!?]["”]?\s+)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase()) : undefined;
}

/** The lines he could say, in the order they would be tried: his own voice first. */
function poolOf(w: World, voice: string, x: Person, key: string, vars: Vars): { id: string; text: string }[] {
  const out: { id: string; text: string }[] = [];
  const list = BANKS[voice]?.[key] ?? [];
  list.forEach((raw, i) => {
    const m = TAG.exec(raw);
    if (m && !fits(w, x, m[1])) return;
    const text = fill(raw, vars);
    if (text !== undefined) out.push({ id: `${voice}.${key}.${i}`, text });
  });
  return out;
}

/** Is there anything at all that could be said for this? */
export const canSay = (w: World, x: Person, key: string, vars: Vars = {}): boolean => {
  const v = { me: P(w, w.player.charId)?.first, ...vars };
  return poolOf(w, voiceOf(w, x), x, key, v).length > 0 || poolOf(w, 'plain', x, key, v).length > 0;
};

/** What he says. Empty when nobody has written anything for it. */
export function line(c: Ctx, x: Person, key: string, vars: Vars = {}): string {
  const { w, rng } = c;
  const v: Vars = { me: P(w, w.player.charId)?.first ?? 'friend', ...vars };
  const voice = voiceOf(w, x);
  const own = poolOf(w, voice, x, key, v), all = voice === 'plain' ? own : [...own, ...poolOf(w, 'plain', x, key, v)];
  if (!all.length) return '';
  const heard = (w.player.heard ??= []);
  const at = new Map(heard.map((id, i) => [id, i]));
  const freshOwn = own.filter((q) => !at.has(q.id)), fresh = all.filter((q) => !at.has(q.id));
  // his own words, if there are any left; then the plain ones; then whichever was heard longest ago
  const pick = freshOwn.length ? rng.pick(freshOwn) : own.length && fresh.length && rng.chance(0.35) ? own.slice().sort((a, b) => at.get(a.id)! - at.get(b.id)!)[0]
    : fresh.length ? rng.pick(fresh) : all.slice().sort((a, b) => at.get(a.id)! - at.get(b.id)!)[0];
  const i = heard.indexOf(pick.id);
  if (i >= 0) heard.splice(i, 1);
  heard.push(pick.id);
  if (heard.length > RING) heard.splice(0, heard.length - RING);
  return pick.text;
}
