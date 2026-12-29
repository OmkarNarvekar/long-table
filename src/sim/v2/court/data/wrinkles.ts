// What isn't usual about a day in court. Each one can only happen when it is true, and tells you as much as you could know beforehand.
import { nm } from '../../../text';
import { me, P, type Ctx } from '../../kit';
import type { CaseV2 } from '../types';
import { DOORS, Table, Wrinkle, fill } from '../kit';
import { related } from '../near';
import { jobOf } from '../state';
import { HABITS } from './habits';
import { PAPERS } from './papers';

const between = (c: Ctx, id: number) => c.w.rels[`${id}>${me(c.w).id}`]?.mems.filter((m) => m.act.startsWith('v2_court')).sort((a, b) => b.day - a.day)[0];

/** He believes every word of it. It only wants one question. */
class Honest extends Wrinkle { readonly honest = true; }
class Forged extends Wrinkle {
  note() { return 'One of these papers came under the door last night, with no name on it. It may not be what it says it is.'; }
  dealt(c: Ctx, s: CaseV2) {
    const p = c.rng.pick(PAPERS.all.filter((q) => (q.breaks === 'place' || q.breaks === 'see') && q.breaks !== s.lie && q.proves.includes('{D}') && q.suits(c.w, s.f)) ); if (!p) return;
    const day = fill(c.w, s.f, '{D}'), wd = day.split(' ')[0], WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], wrong = WD[(WD.indexOf(wd) + 3) % 7];
    const at = s.papers.findIndex((q) => q.use === 'none' && q.key === p.key), i = at >= 0 ? at : s.papers.findIndex((q) => q.use === 'none'); if (i < 0) return;
    s.papers[i] = { key: p.key, name: p.name, doors: [...p.doors], use: 'fake', text: `${fill(c.w, s.f, p.proves).replace(day, day.replace(wd, wrong))} ${HABITS.get(s.f.habit).smudge}` };
  }
}
class Kin extends Wrinkle {
  readonly motive = 'other';
  weight(c: Ctx, s: CaseV2) { return P(c.w, s.f.b) && s.f.b !== me(c.w).id && !related(c.w, c.w.people[s.f.w], P(c.w, s.f.b)) ? 1.2 : 0; }
  note(c: Ctx, s: CaseV2) { return s.f.own ? `They asked you who else was there. You didn't say, and you noticed that they'd stopped asking about ${nm(c.w.people[s.f.b!])}.` : fill(c.w, s.f, '{cf} won\'t look at you when you ask who was really there.'); }
}
class Hurry extends Wrinkle {
  note() { return 'The judge has a train to catch, and has said so twice. There won\'t be time for many questions.'; }
  dealt(_c: Ctx, s: CaseV2) { s.per = s.left = 3; }
}
class Back extends Wrinkle {
  weight(c: Ctx, s: CaseV2) { return between(c, s.f.w) ? 4 : 0; }
  note(c: Ctx, s: CaseV2) {
    const p = c.w.people[s.f.w], m = between(c, p.id)!, kind = m.act === 'v2_court_spared' || m.act === 'v2_court_freed', yr = fill(c.w, s.f, '{Y}');
    return `You know this witness. It's ${nm(p)}, and you've met in this room before. ${kind ? `${p.sex === 'f' ? 'She' : 'He'} nodded to you on the stairs, and didn't look happy to be here in ${yr}.` : `${p.sex === 'f' ? 'She' : 'He'} looked straight through you on the stairs.`}`;
  }
  dealt(c: Ctx, s: CaseV2) { const m = between(c, s.f.w); if (m && (m.act === 'v2_court_spared' || m.act === 'v2_court_freed')) s.nerve += 1; }
}
class Juror extends Wrinkle {
  /** Somebody on the jury remembers him, for good or ill. */
  static find(c: Ctx, s: CaseV2) {
    const { w } = c, you = me(w).id, out: { id: number; good: boolean }[] = [];
    for (const [k, r] of Object.entries(w.rels)) { if (!k.endsWith(`>${you}`) || !r.mems.length) continue; const p = P(w, Number(k.split('>')[0])); if (!p || p.died !== undefined || p.outfitId !== null || p.houseId === w.player.houseId || [s.f.w, s.f.x, s.f.c, s.f.da, s.f.judge].includes(p.id) || ['patrolman', 'detective', 'sergeant', 'captain', 'judge', 'prosecutor', 'lawyer', 'child'].includes(p.role)) continue; const m = [...r.mems].sort((a, b) => b.w - a.w)[0]; if (m.w >= 5) out.push({ id: p.id, good: ['debt', 'esteem', 'bond'].includes(m.kind) }); }
    return out;
  }
  weight(c: Ctx, s: CaseV2) { return Juror.find(c, s).length ? 1.5 : 0; }
  dealt(c: Ctx, s: CaseV2) {
    const j = c.rng.pick(Juror.find(c, s)); s.jury = Math.max(1, s.jury + (j.good ? 1 : -1));
    s.notes.push(`One of the jury is ${nm(c.w.people[j.id])}, and you two know each other. ${j.good ? 'You got a nod.' : 'You didn\'t get a nod.'}`);
  }
}
class Coach extends Wrinkle {
  readonly motive = 'coached';
  weight(c: Ctx, s: CaseV2) { return (c.w.v2!.court?.knows[s.f.da]?.faced ?? 0) >= 2 ? 1.6 : 0; }
  note() { return 'Somebody has spent a week with this witness. There are three ways out of every paper today.'; }
  dealt(_c: Ctx, s: CaseV2) { for (const p of s.papers) if (p.doors.length) p.doors.push(DOORS.find((d) => !p.doors.includes(d))!); s.per = s.left = Math.max(6, s.per); }
}
/** Somebody else's neck, and he told you the truth about it. */
class Guilty extends Wrinkle {
  private static there(c: Ctx, s: CaseV2) { const j = jobOf(c.w, 'job' in s.matter ? s.matter.job : undefined); return !!j && [j.leader, ...j.crew].includes(me(c.w).id); }
  weight(_c: Ctx, s: CaseV2) { return s.matter.key === 'friend' ? 1 : 0; }
  note(c: Ctx, s: CaseV2) { return fill(c.w, s.f, 'On the stairs {cf} said that it was all true, in case you\'d wondered. You hadn\'t wondered. ') + (Guilty.there(c, s) ? 'You\'d been there.' : 'It was your job.'); }
}

export const WRINKLES = new Table<Wrinkle>([new Honest('honest'), new Forged('forged'), new Kin('kin'), new Hurry('hurry'), new Back('back'), new Juror('juror'), new Coach('coach'), new Guilty('guilty')]);
