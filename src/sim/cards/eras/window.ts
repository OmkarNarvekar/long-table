// The letters that are windows on a mechanic: the turn of an age, with that age's own choices, and the two that the work sends. Their words
// and answers are worked out by the mechanic, so the steps are functions.
import type { Cast } from '../../director';
import { ReasonPart, NotePart } from '../../directors/parts';
import { ERA, stanceOf } from '../../data/eras';
import { ensureEras, setStance, stanceScores } from '../../eras';
import { beatText, finishJob, jobNoun, resolveBeat } from '../../jobs';
import { members } from '../../outfits';
import { first, he, He, nm } from '../../text';
import type { DecisionOption, EraKey, Job, Outfit } from '../../types';
import { has, loyalty, P, remember, type Ctx } from '../../world';
import { evOpt as opt } from '../../events';
import { EVENT } from '../formula';
import { EraCard } from './kit';
import type { CardDef } from '../card';

const me = (c: Ctx) => c.w.people[c.w.player.charId];
const outfitOf = (c: Ctx): Outfit | undefined => { const p = me(c); return p && p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined; };
const senior = (c: Ctx) => ['underboss', 'consigliere', 'capo'].includes(me(c)?.rank ?? '');
const isBoss = (c: Ctx) => { const p = me(c); const o = outfitOf(c); return !!p && !!o && o.boss === p.id; };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const jobOf = (c: Ctx, x: Cast): Job | undefined => (c.w.jobs ?? []).find((j) => j.id === Number(x.job));

/** The window itself: what is written on the card is only what names it. */
abstract class Window extends EraCard {
  constructor(id: string, def: Pick<CardDef, 'stamp' | 'art' | 'cast' | 'domain'>, ownArt = false) { super(id, { formula: EVENT, waits: null, title: '', words: '', answers: {}, ...def }, { ownArt }); }
}

// ---------------------------------------------------------------- the turn of an age

class EraTurn extends Window {
  title(_c: Ctx, x: Cast) { return ERA[x.era as EraKey].name; }
  text(c: Ctx, x: Cast) {
    const e = ERA[x.era as EraKey];
    const p = me(c), o = outfitOf(c), boss = o ? P(c.w, o.boss) : undefined;
    const now = o ? stanceOf(e.key, ensureEras(c.w).stance[o.id]) : undefined;
    const close = !o ? 'You have nobody to ask what it means, and nobody to answer to. That is its own kind of freedom.'
      : isBoss(c) ? `${e.ask} They are waiting for you.`
        : senior(c) && boss ? `${nm(boss)} has asked the men at the table what they think. ${He(boss)} will decide, but ${he(boss)} is asking.`
          : boss && now ? `At the club they say ${nm(boss)} has already decided: ${now.short}. Nobody asked you. Nobody asks ${p.rank === 'soldier' ? 'soldiers' : 'associates'}.` : e.ask;
    return `${this.date(c)}${e.chapter}\n\n${e.changes.join(' ')}\n\n${close}`;
  }
  options(c: Ctx, x: Cast): DecisionOption[] {
    const e = ERA[x.era as EraKey]; const o = outfitOf(c);
    if (o && isBoss(c)) return e.stances.map((s) => opt(s.key, s.label, s.hint));
    if (o && senior(c)) return [...e.stances.map((s) => opt(`advise_${s.key}`, s.label, s.hint)), opt('silent', 'Say nothing. It is his decision.')];
    return [opt('ok', 'Go on')];
  }
  auto(c: Ctx, x: Cast) { const o = outfitOf(c); const st = ensureEras(c.w); return o && isBoss(c) ? (st.stance[o.id] ?? ERA[x.era as EraKey].stances[0].key) : senior(c) ? 'silent' : 'ok'; }
  resolve(c: Ctx, x: Cast, k: string) {
    if (x.me !== undefined && Number(x.me) !== c.w.player.charId) return 'It was a matter for the one who had the house before you, and it went with them.';
    const { w, rng } = c;
    const e = ERA[x.era as EraKey]; const o = outfitOf(c); const p = me(c);
    if (!o || ensureEras(w).key !== e.key) return;
    const st = ensureEras(w);
    if (isBoss(c)) {
      const s = e.stances.find((y) => y.key === k);
      if (!s) return;
      setStance(c, o, s, 'player');
      // the men who would have chosen otherwise
      const top = stanceScores(w, o)[0]?.s;
      if (top && top.key !== s.key) for (const m of members(w, o)) if ((m.rank === 'capo' || m.rank === 'underboss') && m.id !== p.id && rng.chance(0.25)) remember(w, m.id, p.id, { kind: 'slight', act: 'overruled', w: 4 });
      return `${s.news.replace('{o}', cap(o.name))}${s.misread ? ' Some of the younger men did not look up from their plates.' : ''}`;
    }
    if (k.startsWith('advise_')) {
      const s = e.stances.find((y) => y.key === k.slice(7));
      const boss = P(w, o.boss);
      if (!s || !boss) return;
      const current = st.stance[o.id];
      if (current === s.key) { p.standing += 2; remember(w, boss.id, p.id, { kind: 'esteem', act: 'listened', w: 6 }); return `${first(boss)} had already decided the same thing, and said so, and told the whole table you had a head on your shoulders. ${He(boss)} will remember that you saw it too.`; }
      const listens = 0.25 + Math.max(0, loyalty(w, boss.id, p.id)) / 150 + p.standing / 300 + (has(boss, 'proud') ? -0.15 : 0) + (has(boss, 'oldschool') && s.misread ? 0.1 : 0);
      if (rng.chance(listens)) {
        setStance(c, o, s, 'advice');
        p.standing += 4;
        remember(w, boss.id, p.id, { kind: 'esteem', act: 'listened', w: 8 });
        return `${first(boss)} listened. The next week the whole family knew: ${s.short}. ${s.news.replace('{o}', cap(o.name))}`;
      }
      const now = stanceOf(e.key, current);
      return `${first(boss)} heard you out, thanked you, and did what ${he(boss)} had already decided${now ? `: ${now.short}` : ''}. ${He(boss)} patted your arm on the way out, the way you pat a dog who has brought you the wrong stick. Nobody at the table mentioned it again.`;
    }
    return '';
  }
}
const eraTurn = new EraTurn('era_turn', { stamp: 'THE TIMES', art: 'paper', cast: { era: new ReasonPart(Object.keys(ERA)) } });

// ---------------------------------------------------------------- the work

const jobCast = () => ({ job: new NotePart(() => -1), cat: new NotePart(() => '') });
/** The job is the job, whoever has the house now: nothing here is stamped with whose letter it was, or a job would be left waiting for an answer for good. */
class Beat extends Window {
  ready(c: Ctx, given: Cast) { const x = super.ready(c, given); delete x.me; delete x.art; return x; }   // its picture is its kind of job's (Decision.tsx)
  title(c: Ctx, x: Cast) { const j = jobOf(c, x); return j && j.beat ? beatText(c.w, j).title : 'The work'; }
  text(c: Ctx, x: Cast) { const j = jobOf(c, x); return j && j.beat ? `${this.date(c)}${beatText(c.w, j).text}` : this.date(c).trim(); }
  options(c: Ctx, x: Cast): DecisionOption[] {
    const j = jobOf(c, x);
    if (!j || !j.beat || j.done) return [opt('ok', 'Go on')];
    return beatText(c.w, j).opts.map((o) => ({ ...opt(o.key, o.label, o.hint, o.why), off: !!o.why, facts: o.facts }));
  }
  auto(c: Ctx, x: Cast) { const j = jobOf(c, x); const os = j && j.beat ? beatText(c.w, j).opts.filter((o) => !o.why) : []; return os[0]?.key ?? 'ok'; }
  resolve(c: Ctx, x: Cast, k: string) {
    const j = jobOf(c, x);
    if (!j || j.done) return;
    if (!j.beat || k === 'ok') { j.beatOpen = undefined; return finishJob(c, j, true); }
    return resolveBeat(c, j.id, k);
  }
}
class Done extends Window {
  ready(c: Ctx, given: Cast) { const x = super.ready(c, given); delete x.art; return x; }
  title(c: Ctx, x: Cast) { const j = jobOf(c, x); if (!j) return 'The work'; const n = jobNoun(j.def); return j.result === 'clean' ? `${cap(n)}: clean` : j.result === 'messy' ? `${cap(n)}: done, and loud` : j.result === 'busted' ? `${cap(n)}: the police were waiting` : `${cap(n)}: nothing`; }
  text(c: Ctx, x: Cast) { const j = jobOf(c, x); return j ? `${this.date(c)}${j.text ?? ''}` : ''; }
  options(): DecisionOption[] { return [opt('ok', 'Go on')]; }
  auto() { return 'ok'; }
  resolve() { return undefined; }
}
const jobBeat = new Beat('job_beat', { stamp: 'THE WORK', cast: jobCast() }, true);
const jobDone = new Done('job_done', { stamp: 'THE WORK', cast: jobCast(), domain: 'notices' }, true);

export const WINDOWS = [eraTurn, jobBeat, jobDone];
