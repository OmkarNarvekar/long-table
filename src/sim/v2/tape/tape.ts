// The microphone: a meeting where everything is kept, the Thursdays that are performed for whoever is listening, and the day in court. It
// knows no story. A set piece (scenes/data/recording.ts) opens each of them when its chapter has come, and looks at how it went.
import { bumpGen } from '../../world';
import { free, me, type Ctx, type Part } from '../kit';
import { answer, begin, plead, rise } from './hearing';
import { onAir, tapeNow, tapeOf } from './kit';
import { byItself, goHome, goOn, repeat, say } from './meeting';
import { best, give, guess, lapse, next, perform, start, tellThem } from './thursday';
import { tapeView } from './view';

type Press = { do: 'say' | 'answer' | 'guess'; key: string } | { do: 'again'; key: 'plain' | 'no' | 'look' } | { do: 'tell'; id: number } | { do: 'give'; id: number; by: number } | { do: 'on' | 'home' | 'start' | 'perform' | 'next' | 'ready' | 'rise' | 'close' | 'auto' };
function press(c: Ctx, a: Press): string {
  const t = tapeOf(c.w); if (!t) return ''; let out = '';
  if (t.meeting) { if (a.do === 'say') say(c, a.key); else if (a.do === 'again') repeat(c, a.key); else if (a.do === 'on') goOn(c); else if (a.do === 'auto') byItself(c); else if (a.do === 'home' && t.meeting.over) goHome(c); }
  else if (t.hearing) { if (a.do === 'ready') begin(c); else if (a.do === 'answer') answer(c, a.key); else if (a.do === 'auto') plead(c); else if (a.do === 'rise') out = rise(c); }
  else if (t.pages) { if (a.do === 'close') { t.pages = undefined; t.play = undefined; } }
  else if (a.do === 'tell') tellThem(c, a.id); else if (a.do === 'start') start(c); else if (a.do === 'give') give(c, a.id, a.by); else if (a.do === 'perform') perform(c); else if (a.do === 'next') next(c); else if (a.do === 'guess') guess(c, a.key); else if (a.do === 'auto') best(c);
  bumpGen(c.w); return out;
}
/** Somebody else has the player's chair, or he's inside. There's nobody to say it. */
function daily(c: Ctx) {
  const { w } = c, t = tapeOf(w); if (!t) return;
  if (w.player.auto || !free(w, me(w))) { if (t.meeting) goHome(c); if (t.play && !t.play.end && t.play.next <= w.day) lapse(w); }
}
export const tape: Part = {
  key: 'tape', day: daily, holding: onAir, pages: { tape: (z) => tapeView(z.c) }, commands: { tape: (c, a) => press(c, a as Press) },
  begin: (c) => { delete c.w.v2!.tape; return false; },
  keep: (w) => { const t = tapeOf(w); return t ? [...t.reel, ...(t.hearing?.lines ?? []), ...(t.meeting?.items ?? [])].flatMap((s) => [s.man, ...(s.who === undefined ? [] : [s.who])]).concat(t.meeting ? [...t.meeting.men] : [], t.play ? [t.play.ear, ...t.play.men, ...t.play.script.flatMap((s) => [s.by, ...(s.who === undefined ? [] : [s.who])]), ...t.play.hand.flatMap((s) => (s.who === undefined ? [] : [s.who]))] : []) : []; },
};
export { tapeNow };
