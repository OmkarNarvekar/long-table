// The rules of a case. A witness is lying about one thing, a paper proves it, and anybody who is shown a paper looks for a way out: so the
// ways out are shut first, with questions, before he takes fright. Then he changes his story, and it has to be done again with another
// paper. Then you can say why he lied, or let him go home. Seven of the twelve will do.
//
// It is the same for every case, and knows no piece by name. What it gives back is a script (`Beat[]`) that the screen plays, line by line.
import { nm } from '../../text';
import { remember } from '../../world';
import { me, type Ctx } from '../kit';
import { CAUGHT, CALLS, AGAIN, ASKS, BULLY, DONE_HERE, JEERS, JUDGE_DONE, JUDGE_MISS, JUDGE_OUT, LAST_SLAM, LATER, MUDDLE, SHRUGS, SHY, SLAMS } from './data/words';
import { HABITS } from './data/habits';
import { SO_THEN } from './data/papers';
import { extras, motive } from './data/motives';
import { NATURES } from './data/natures';
import { TURNS } from './data/turns';
import { WRINKLES } from './data/wrinkles';
import { keep, knowsOf } from './deal';
import { fill, yearIn, type Ask, type Beat, type Claim, type Door } from './kit';
import { matterOf } from './matters';
import { report } from './paper';
import { casesNow } from './state';
import type { CaseV2, PaperV2 } from './types';

export const ENOUGH = 7;
const TWELVE = 12, FIRST = 3, SECOND = 4, WHY = 2, FAIR = 7;
type Say = (t: string, more?: Record<string, string>) => string;

/** One case, being heard. It is made again for every answer: all of it is in the save. */
export class Hearing {
  private readonly out: Beat[] = [];
  private readonly say: Say;
  constructor(private readonly c: Ctx, readonly s: CaseV2) { this.say = (t, more) => fill(c.w, s.f, t, more); }
  private get f() { return this.s.f; }
  private get nature() { return NATURES.get(this.s.nature); }
  /** It is the prosecutor who is in the chair. */
  private get his() { return this.f.w === this.f.da; }
  /** Whoever tells you off: the judge, if there is one. */
  private get bench() { return this.f.judge ?? this.f.da; }
  private one<T>(xs: readonly T[]): T { return this.c.rng.pick(xs); }
  private add(...b: Beat[]) { this.out.push(...b); }
  private witness(t: string, mood = this.nature.calm, fx?: 'beat' | 'shake' | 'sink') { this.add({ k: 'say', who: this.f.w, mood, t: this.say(t), fx }); }
  private told(t: string, more?: Record<string, string>) { this.add({ k: 'nar', t: this.say(t, more) }); }
  private you(t: string) { this.add({ k: 'you', t: this.say(t) }); }
  private judge(t: string) { this.add({ k: 'say', who: this.bench, mood: 'hard', t }); }
  private he(t: string, mood: 'sly' | 'hard' | 'angry' | 'contempt' = 'hard') { this.add({ k: 'say', who: this.f.da, mood, t: this.say(t) }); }
  private jury(n: number) { const from = this.s.jury, to = Math.max(0, Math.min(TWELVE, from + n)); this.s.jury = to; if (from !== to) this.add({ k: 'jury', from, to }); }

  // ---------------------------------------------------------------- what can be done

  /** Goes in. */
  enter(): Beat[] {
    const { s, f, c } = this, met = (casesNow(c.w).knows[f.da]?.faced ?? 0) > 1;
    s.stage = 'court'; this.add({ k: 'sound', name: 'gavel' }, { k: 'music', name: 'court' });
    if (this.his) { this.judge('The witness will remember that this is under oath. I shouldn\'t have to say it to a prosecutor.'); this.witness('I\'ve waited a long time for this.'); }
    else { const xs = CALLS.filter((x) => !x.met || met), x = this.one(xs); this.add({ k: 'say', who: f.da, mood: x.mood, t: this.say(x.t) }); }
    this.add({ k: 'banner', t: this.his ? 'The prosecutor\'s story' : this.say('{wf}\'s story') });
    return this.out;
  }
  ask(q: Ask): Beat[] {
    const { s } = this, a = ASKS[q]; if (s.stage !== 'court' || !a || s.left < 1 || (q !== 'chat' && s.shut.includes(q))) return this.out;
    const i = this.c.rng.int(0, a.asks.length - 1), answer = q === 'chat' ? a.answers[i] : this.one(a.answers), pointed = q !== 'chat';
    s.left--; s.fright = Math.max(0, s.fright + (pointed ? this.scares(q as Door) : -1)); s.pointed = pointed;
    if (pointed) { const k = knowsOf(this.c, this.f.da); k.asked[q as Door] = (k.asked[q as Door] ?? 0) + 1; }
    this.add({ k: 'sound', name: 'ask' }); this.you(a.asks[i]);
    if (this.odd?.honest && q === 'mind') return this.thinksAgain();
    if (s.fright >= s.nerve) {
      s.fright = 1; s.shut = []; s.pointed = false;
      this.add({ k: 'sound', name: 'fall' }); this.witness(this.one(SHY), 'afraid', 'shake'); if (this.his) this.judge('Take your time.'); else this.he(BULLY);
    } else {
      if (pointed) { s.shut.push(q as Door); this.add({ k: 'sound', name: 'shut' }); }
      this.witness(answer, s.fright >= s.nerve - 1 ? 'uneasy' : pointed ? this.nature.calm : 'easy', 'beat');
    }
    if (s.left === 0 && s.round === 1) this.judge(JUDGE_OUT);
    return this.out;
  }
  /** Lays a paper down against one line of the story. */
  lay(line: number, paper: number): Beat[] {
    const { s } = this, p = s.papers[paper], l = s.lines[line]; if (s.stage !== 'court' || !p || p.gone || !l) return this.out;
    const hit = s.round === 1 ? p.use === 'first' && l.key === s.lie : p.use === 'second' && l.key === 'new', open = p.doors.filter((d) => !s.shut.includes(d)), breaks = hit && open.length <= this.nature.spare(p.doors.length);
    this.add({ k: 'music', name: '' }, { k: 'slam', word: s.round === 2 && breaks ? LAST_SLAM : this.one(SLAMS), paper: { name: p.name, text: p.text, hand: p.hand }, who: this.f.w, mood: breaks ? 'afraid' : this.nature.calm, last: s.round === 2, hit: breaks });
    if (p.use === 'why') { this.told(LATER); this.back(); return this.out; }
    if (p.use === 'fake' && l.key !== 'rel') return this.fooled(p);
    if (!hit) return this.missed();
    p.gone = true; if (p.use === 'first' && !this.his) { const k = knowsOf(this.c, this.f.da); k.used[p.key] = (k.used[p.key] ?? 0) + 1; }
    if (breaks) this.broken(l.key); else this.slips(open[0]);
    return this.out;
  }
  /** Nothing more to ask. */
  rest(): Beat[] { const { s } = this; if (s.stage === 'court') { this.you('No more questions.'); this.after(); } return this.out; }
  why(key: string): Beat[] {
    const { s, f, c } = this; if (s.stage !== 'why') return this.out;
    if (key === 'none') {
      if (this.his) return this.out;
      s.spared = true; remember(c.w, f.w, me(c.w).id, { kind: 'debt', act: 'v2_court_spared', w: 12 });
      this.you('Nothing further.'); this.add({ k: 'face', who: f.w, mood: 'respect' }); this.told('You sat down. {He} looked at you all the way to the door, and {he} went on looking after it had shut.');
      return this.verdict();
    }
    const r = s.reasons.find((x) => x.key === key); if (!r) return this.out;
    const m = motive(key), so = { ...f, o: r.o, b: r.b }; s.asked = key; this.add({ k: 'you', t: fill(c.w, so, m.says) });
    if (key !== s.motive) { this.witness('No. No, that isn\'t it at all.', 'uneasy'); this.add({ k: 'sound', name: 'fall' }); this.jury(-1); this.told('It was a guess, and the jury knew that it was a guess.'); }
    else {
      s.truth = true; const face = m.face(f), more = extras(c.w, f);
      this.add({ k: 'sound', name: 'slam' }); this.add({ k: 'say', who: f.w, mood: 'afraid', t: this.say(m.spills[0], more), fx: 'shake' }, { k: 'sound', name: 'gasp' }); this.jury(WHY);
      if (face.who !== undefined && face.who !== f.w && face.who !== me(c.w).id) this.add({ k: 'face', who: face.who, mood: 'wary' }); this.told(m.spills[1], more);
      if (!this.his) remember(c.w, f.w, me(c.w).id, { kind: 'slight', act: 'v2_court_shamed', w: 12 });
      m.told(c, f);
    }
    return this.verdict();
  }
  /** A cough from the clerk: which line it is. */
  hint(): number | undefined { const { s } = this; if (s.stage !== 'court' || s.hints < 1) return undefined; s.hints--; const i = this.odd?.honest ? -1 : s.lines.findIndex((l) => l.key === (s.round === 1 ? s.lie : 'new')); s.hinted = i; return i; }
  /** He leaves it to his lawyer, and it goes the way that such things go. */
  leave(): Beat[] { const { s, c } = this; if (s.stage !== 'before') return this.out; s.swift = true; s.jury = c.rng.chance(Math.min(0.95, matterOf(s.matter).odds(c, s.matter) + s.law.grade * 0.15)) ? ENOUGH + c.rng.int(0, 5) : c.rng.int(0, ENOUGH - 1); return this.verdict(); }

  // ---------------------------------------------------------------- what comes of it

  private get odd() { return this.s.wrinkle ? WRINKLES.get(this.s.wrinkle) : undefined; }
  private scares(q: Door) { const n = this.nature.frightens(q, this.s.pointed); return n + (this.s.wary.includes(q) ? 1 : 0); }
  private back() { this.add({ k: 'music', name: this.s.round === 2 ? 'press' : 'court' }); }
  private thinksAgain(): Beat[] {
    this.add({ k: 'music', name: 'hush' }); this.witness('Usually.', 'respect'); this.told('{He} turned round, and looked at {you} again. {He} took a good deal longer over it this time.');
    this.witness('No. I thought so on the night. I\'d not like to say so now.', 'uneasy', 'beat'); this.add({ k: 'sound', name: 'gasp' }); this.jury(FAIR);
    this.he('The witness was quite certain this morning!', 'angry'); this.witness('Nobody asked me this morning. They told me.', 'respect'); return this.verdict();
  }
  private fooled(p: PaperV2): Beat[] {
    p.gone = true; const d = p.text.match(/\w+day \d+ \w+/)?.[0] ?? 'That date'; this.add({ k: 'sound', name: 'fall' });
    this.he(`${d}? It was a {wd}, all day. I was there.`, 'contempt'); this.jury(-2); this.told(`Somebody had wanted you to use that. You looked at it again. ${HABITS.get(this.f.habit).smudge}`); return this.ends() ?? (this.back(), this.out);
  }
  private missed(): Beat[] {
    const { s } = this; s.tries++; this.add({ k: 'sound', name: 'fall' }); this.witness(this.one(SHRUGS)); if (this.his || s.tries % 2) this.judge(JUDGE_MISS); else this.he(this.one(JEERS), 'contempt');
    this.jury(-1); return this.ends() ?? (this.back(), this.out);
  }
  /** All twelve have had enough. */
  private ends(): Beat[] | undefined { if (this.s.jury > 0) return undefined; this.judge(JUDGE_DONE); return this.verdict(); }
  private broken(line: string) {
    const { s } = this, t = s.turn ? (this.his ? undefined : TURNS.get(s.turn)) : undefined, h = HABITS.get(this.f.habit); s.broke++;
    if (s.round === 1) {
      this.jury(FIRST); this.add({ k: 'music', name: 'press' }); this.you(this.his ? 'Somebody did. It says so here.' : SO_THEN[line as Claim]); this.witness(this.one(CAUGHT), 'afraid', 'shake');
      this.second(true); return;
    }
    this.jury(SECOND); this.add({ k: 'music', name: 'chase' }); this.you(t ? t.you : h.you);
    this.nature.falls.forEach((x, i, all) => { const last = i === all.length - 1; if (last) this.add({ k: 'music', name: 'hush' }); if (x.t) this.witness(x.t, x.mood, last ? 'sink' : 'shake'); else { this.add({ k: 'face', who: this.f.w, mood: x.mood, fx: last ? 'sink' : 'beat' }); this.told(x.told!); } });
    this.after();
  }
  private slips(d: Door) {
    const { s } = this, n = this.nature.slips(); this.add({ k: 'sound', name: 'crowd' }); this.witness(this.one(ASKS[d].escapes), this.his ? 'contempt' : 'sly', 'beat');
    if (n) this.jury(n); else this.told('The jury laughed, and not at {him}.');
    this.told(`You'd left that way open.${n ? ' One of the jury saw it all the same.' : ''}`);
    if (s.round === 1) this.second(false); else { if (this.his) this.judge('Is there anything else?'); else this.he(DONE_HERE, 'sly'); this.after(); }
  }
  /** The story changes. Every way out is open again. */
  private second(broke: boolean) {
    const { s } = this, l = (t: string) => ({ key: 'other', t: this.say(t) }), rest = s.lines.filter((x) => x.key !== s.lie);
    s.round = 2; s.shut = []; s.fright = casesNow(this.c.w).past.length < 3 ? 0 : 1; s.pointed = false; s.left = s.per; s.hinted = undefined;
    // what doesn't stand up any more once this line has gone is left out of the second telling
    const gone: Record<string, string[]> = { place: ['see', 'why', 'time'], time: ['why'], see: [], why: [], rel: ['why'] }, kept = rest.filter((x) => !gone[s.lie!]?.includes(x.key));
    s.lines = [...kept.slice(0, 1), { key: 'new', t: s.second! }, ...(s.lie === 'place' ? [l('That\'s why I said that I\'d seen it. It seemed simpler.')] : []), ...kept.slice(1, 3)];
    if (this.his) this.judge('Do you want to think about that answer?'); else this.he(broke ? this.one(MUDDLE) : AGAIN, broke ? 'hard' : 'sly');
    this.add({ k: 'banner', t: broke ? 'The story changes' : 'Once more' }); this.back();
  }
  private after() {
    const { s } = this; if (!s.broke) { this.verdict(); return; }
    s.stage = 'why'; this.add({ k: 'music', name: 'hush' }, { k: 'face', who: this.f.w, mood: 'grief' });
    this.told(this.his ? 'It\'s very quiet. There\'s only one thing left that anybody wants to know.' : 'It\'s very quiet. Everybody knows now that it was a lie. Nobody knows why, and {he} is asking you, with {his} eyes, not to ask.');
  }
  /** The jury has made up its mind. What hangs on it is settled at once. */
  private verdict(): Beat[] {
    const { s, c, f } = this, { w } = c, x = casesNow(w), k = knowsOf(c, f.da); s.stage = 'over'; s.won = s.jury >= ENOUGH;
    const first = k.faced === 0; k.faced++; if (s.won) k.won++; k.first ??= w.day; s.news = report(w, s, x.past.length);
    if (!s.swift && this.odd?.honest && s.won) remember(w, f.w, me(w).id, { kind: 'esteem', act: 'v2_court_fair', w: 6 });
    if (!this.his) {
      const h = HABITS.get(k.habit!); if (first) keep(c, f.da, 'note', `“${s.won ? 'You were lucky today' : 'You fought well today'}. I look forward to the next one. ${h.boast} ${nm(w.people[f.da])}.” ${h.mark}`, `Note, ${yearIn(w.day)}`);
      const r = s.papers.find((p) => p.use === 'why'); if (s.motive === 'coached' && r && !s.swift) keep(c, f.da, 'slip', r.text, `Receipt, ${yearIn(w.day)}`);
    }
    x.past.push({ day: w.day, who: f.c, w: f.w, won: s.won, how: s.lie ?? '', da: f.da }); if (x.past.length > 40) x.past.shift();
    this.add({ k: 'music', name: 'hush' }, { k: 'verdict', won: s.won, judge: f.judge });
    matterOf(s.matter).settle(c, s.matter, s.won); return this.out;
  }
}
export const doorName = (d: Door) => ASKS[d].out!;
