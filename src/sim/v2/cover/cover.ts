// The umbrella: the people who keep the rain off the player. They answer when anything in the game asks the room who could do something, and
// remember what they did. Nothing here knows who asked, or why.
import { director, SubDirector, type Cast, type Word } from '../../director';
import type { Part, World } from '../kit';
import { acts, lim, mine, skill, type Ctx } from '../kit';
import { nm } from '../../text';
import type { Need } from '../room';
import { holder } from '../desks';
import { postOf } from './data/posts';
import { monthly as friendsMonthly, wireFriends } from './friends';
import * as patron from './patron';
import * as rivals from './rivals';
import { coverOf, friendOf, friends, keeps, ready, sayC, titleOf, weigh } from './state';
import * as storm from './storm';
import { coverView } from './view';
import './uses';

class Umbrella extends SubDirector {
  readonly name = 'the umbrella';
  hears(c: Ctx, word: Word): Cast | undefined {
    const { w } = c, x = word.about; if (!x || !w.v2?.cover) return undefined;
    if (word.what === 'who could') {
      const need = x.need as Need, hood = x.hood === undefined || Number(x.hood) < 0 ? undefined : Number(x.hood), f = friends(w).filter((q) => ready(w, q) && keeps(w, q, need, hood)).sort((a, b) => b.warm - b.load * 1.3 - (a.warm - a.load * 1.3))[0]; if (!f) return undefined;
      const p = w.people[f.id]; return { key: `f:${f.id}`, who: f.id, sure: lim(0.62 + f.warm / 260 - f.load / 500, 0.4, 0.97), t: need === 'raid' ? '' : sayC(w, postOf(f.post).does[need] ?? '', p), how: sayC(w, `${titleOf(w, f)}. ${f.load > 70 ? '{He}\'s carrying a great deal already.' : f.load > 35 ? '{He}\'ll feel it.' : '{He} can carry it.'}`, p) };
    }
    if (word.what !== 'was asked' || !String(x.key).startsWith('f:')) return undefined; const f = friendOf(w, Number(String(x.key).slice(2))); if (!f) return undefined;
    weigh(w, f, Number(x.size ?? 1), String(x.did)); return { t: x.need === 'raid' ? sayC(w, postOf(f.post).does.raid ?? '', w.people[f.id]) : '' };
  }
}
/** Somebody in a chair was asked for something, on another page. It's a weight on him all the same. */
export function leaned(c: Ctx, who: number, size: number, what: string) { const f = friendOf(c.w, who); if (f) weigh(c.w, f, lim(size / 45, 0.4, 2), what); }

acts('cs', {
  dig: { label: 'Find out something about whoever\'s asking', hint: 'Everybody has a drawer. If you find the right one, they\'ll go home early.', hours: 3, tip: 'If it works, they\'ll see two fewer of your people. If it doesn\'t, they\'ll know that you were looking.', can: (z) => { const s = z.w.v2?.cover?.storm; return !s ? '' : coverOf(z.w).had.dig === s.since ? 'You\'ve tried that.' : undefined; }, odds: (z) => digOdds(z.w), run: (z) => { const s = coverOf(z.w).storm!, by = z.w.people[s.by]; coverOf(z.w).had.dig = s.since; if (z.rng.chance(digOdds(z.w))) { s.of = Math.max(s.week, s.of - 2); s.doubt = Math.max(0, s.doubt - 15); return sayC(z.w, '{n} had an uncle, and the uncle had a warehouse. It isn\'t much. You sent {him} a photograph of the warehouse, with no letter in it. {He}\'s cancelled two appointments.', by); } s.doubt += 30; return sayC(z.w, `{n} has a sister who teaches the piano, and that's all that there is. {He} knows that somebody asked. {He} has bought another chart.`, by); } },
});
const digOdds = (w: World) => { const o = mine(w); return lim(0.3 + (skill(w.people[w.player.charId], 'cunning') - 9) * 0.03 + (o && holder(w, o, 'ear') ? 0.25 : 0), 0.1, 0.85); };

export const cover: Part = {
  key: 'cover', wire: () => { wireFriends(); storm.wireStorm(); patron.wirePatron(); director.hire(new Umbrella()); director.hire(new patron.Patron()); },
  week: storm.weekly, month: (c) => { friendsMonthly(c); patron.monthly(c); rivals.monthly(c); storm.monthly(c); }, leaned,
  pages: { cover: coverView }, begin: (c) => { delete c.w.v2!.cover; return false; },
  keep: (w) => { const x = w.v2?.cover; return x ? [...x.friends.map((f) => f.id), ...(x.storm ? [x.storm.by] : []), ...(x.clouds ? [x.clouds.by] : [])] : []; },
};
void nm;
