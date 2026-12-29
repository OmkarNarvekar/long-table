// The live cards of the century: the turn of an age, with that age's own choices, and the two that the work sends.
import type { Cast } from '../../director';
import { ReasonPart, NotePart } from '../../directors/parts';
import { ERA, stanceOf } from '../../data/eras';
import { ensureEras, setStance, stanceScores } from '../../eras';
import { beatText, finishJob, jobNoun, resolveBeat } from '../../jobs';
import { members } from '../../outfits';
import { first, he, He, nm } from '../../text';
import type { EraKey, Job, Outfit } from '../../types';
import { has, loyalty, P, remember, type Ctx } from '../../world';
import { evMonth, evOpt as opt } from '../../events';
import { Live } from '../live';
import type { Stage } from '../stage';

const me = (c: Ctx) => c.w.people[c.w.player.charId];
const outfitOf = (c: Ctx): Outfit | undefined => { const p = me(c); return p && p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined; };
const senior = (c: Ctx) => ['underboss', 'consigliere', 'capo'].includes(me(c)?.rank ?? '');
const isBoss = (c: Ctx) => { const p = me(c); const o = outfitOf(c); return !!p && !!o && o.boss === p.id; };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const jobOf = (c: Ctx, x: Cast): Job | undefined => (c.w.jobs ?? []).find((j) => j.id === Number(x.job));

// ---------------------------------------------------------------- the turn of an age

/** An age, with its own choices. */
class Age extends Live<(typeof ERA)[EraKey]> {
  protected matter(s: Stage) { return ERA[s.x.era as EraKey]; }
}
const ERA_TURN = new Age('era_turn', {
  stamp: 'THE TIMES', art: 'paper', waits: null, cast: { era: new ReasonPart(Object.keys(ERA)) },
  title: (_s, e) => e.name,
  words: ({ c }, e) => {
    const p = me(c), o = outfitOf(c), boss = o ? P(c.w, o.boss) : undefined;
    const now = o ? stanceOf(e.key, ensureEras(c.w).stance[o.id]) : undefined;
    const close = !o ? 'You have nobody to ask what it means, and nobody to answer to. That is its own kind of freedom.'
      : isBoss(c) ? `${e.ask} They are waiting for you.`
        : senior(c) && boss ? `${nm(boss)} has asked the men at the table what they think. ${He(boss)} will decide, but ${he(boss)} is asking.`
          : boss && now ? `At the club they say ${nm(boss)} has already decided: ${now.short}. Nobody asked you. Nobody asks ${p.rank === 'soldier' ? 'soldiers' : 'associates'}.` : e.ask;
    return `${evMonth(c)}. ${e.chapter}\n\n${e.changes.join(' ')}\n\n${close}`;
  },
  choices: ({ c }, e) => {
    const o = outfitOf(c);
    if (o && isBoss(c)) return e.stances.map((s) => opt(s.key, s.label, s.hint));
    if (o && senior(c)) return [...e.stances.map((s) => opt(`advise_${s.key}`, s.label, s.hint)), opt('silent', 'Say nothing. It is his decision.')];
    return [opt('ok', 'Go on')];
  },
  auto: ({ c }, e) => { const o = outfitOf(c); const st = ensureEras(c.w); return o && isBoss(c) ? (st.stance[o.id] ?? e.stances[0].key) : senior(c) ? 'silent' : 'ok'; },
  chosen: ({ c, w, rng }, e, k) => {
    const o = outfitOf(c); const p = me(c);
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
  },
});

// ---------------------------------------------------------------- the work

const jobCast = () => ({ job: new NotePart(() => -1), cat: new NotePart(() => '') });
/** A job of the player's, whoever has the house now: nothing here is stamped with whose letter it was, or a job would be left waiting for an answer for good. */
class TheWork extends Live<Job> {
  protected matter(s: Stage) { return jobOf(s.c, s.x); }
  protected get over() { return { title: 'The work', words: '', ok: 'Go on' }; }
  // its picture is its kind of job's (Decision.tsx)
  ready(c: Ctx, given: Cast) { const x = super.ready(c, given); delete x.me; delete x.art; return x; }
}
const JOB_BEAT = new TheWork('job_beat', {
  stamp: 'THE WORK', waits: null, cast: jobCast(),
  title: ({ w }, j) => (j.beat ? beatText(w, j).title : 'The work'),
  words: ({ c, w }, j) => `${evMonth(c)}.${j.beat ? ` ${beatText(w, j).text}` : ''}`,
  choices: ({ w }, j) => (!j.beat || j.done ? [opt('ok', 'Go on')] : beatText(w, j).opts.map((o) => ({ ...opt(o.key, o.label, o.hint, o.why), off: !!o.why, facts: o.facts }))),
  auto: ({ w }, j) => (j.beat ? beatText(w, j).opts.find((o) => !o.why)?.key : undefined) ?? 'ok',
  chosen: ({ c }, j, k) => {
    if (j.done) return undefined;
    if (!j.beat || k === 'ok') { j.beatOpen = undefined; return finishJob(c, j, true); }
    return resolveBeat(c, j.id, k);
  },
});
const HOW: Record<string, string> = { clean: 'clean', messy: 'done, and loud', busted: 'the police were waiting' };
const JOB_DONE = new TheWork('job_done', {
  stamp: 'THE WORK', waits: null, domain: 'notices', cast: jobCast(),
  title: (_s, j) => `${cap(jobNoun(j.def))}: ${HOW[j.result ?? ''] ?? 'nothing'}`,
  words: ({ c }, j) => `${evMonth(c)}. ${j.text ?? ''}`,
  choices: () => [opt('ok', 'Go on')],
  chosen: () => undefined,
});

export const LIVE_CARDS = [ERA_TURN, JOB_BEAT, JOB_DONE];
