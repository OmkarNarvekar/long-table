// Two letters about talk, whose answers never change: somebody at the table has noticed that the police never call, and somebody else has
// been asking the neighbours. They are ordinary cards, with a little of their own (`Talk`).
import type { Cast } from '../director';
import { EVENT } from '../cards/formula';
import { SceneCard } from '../cards/scene';
import type { CardDef } from '../cards/card';
import type { Stage } from '../cards/stage';
import { NotePart, PersonPart, SumPart, type AsksPerson } from '../directors/parts';
import type { DecisionOption, Investigation, Person } from '../types';
import { numberWord } from '../text';
import { isAlive, isInside, P, remember, skill, type Ctx } from '../world';
import { members } from '../outfits';
import { addHeat, addOutfitHeat } from '../law';
import { policeCover } from '../seats';
import { cost, dealOf, deskById, forceOf, lim, mine, short, spend, type Mine } from './kit';

interface TalkDef extends CardDef {
  /** It has stopped being so since it was written, and what is said to an answer then. */
  moot: (c: Ctx, x: Cast) => boolean;
  late?: string;
  /** Answers that are paid for out of the business (kit.ts, `spend`), and what each costs in the money of 1945. */
  price?: Record<string, number>;
}
class Talk extends SceneCard {
  constructor(id: string, private readonly talk: TalkDef) { super(id, talk); }
  protected date() { return ''; }
  options(c: Ctx, x: Cast): DecisionOption[] {
    return super.options(c, x).map((o) => {
      const price = this.talk.price?.[o.key];
      if (price === undefined) return o;
      const why = short(c.w, cost(c.w, price));
      return { ...o, req: why, off: !!why };
    });
  }
  resolve(c: Ctx, x: Cast, key: string): string | void {
    if ((x.me === undefined || Number(x.me) === c.w.player.charId) && this.talk.moot(c, x)) return this.talk.late;
    return super.resolve(c, x, key);
  }
}
/** Somebody who is named if he is still about when it is read, and done without if he isn't. */
class Named extends PersonPart {
  readonly sole = false;
  constructor(private readonly find: (c: Ctx, x: Cast) => Person | undefined, want: AsksPerson = {}) { super({ age: [0, 120], anywhere: true, ...want, optional: true }); }
  protected pool(c: Ctx, x: Cast): Iterable<Person> { const p = this.find(c, x); return p ? [p] : []; }
  holds() { return true; }
}

// ---------------------------------------------------------------- people have noticed

/** The one at the table who is best with figures. */
const counter = ({ w }: Ctx): Person | undefined => { const m = mine(w); return m && members(w, m.o).filter((y) => y.id !== m.p.id && !isInside(w, y) && (y.rank === 'capo' || y.rank === 'soldier' || y.rank === 'consigliere')).sort((a, b) => skill(b, 'cunning') - skill(a, 'cunning'))[0]; };
/** Whoever is over the player, if anybody is. */
const bossOver = (s: Stage, m: Mine): Person | undefined => { const b = P(s.w, m.o.boss); return b && b.id !== m.p.id && isAlive(b) ? b : undefined; };
const paysSomebody = ({ w }: Stage) => Object.keys(w.force?.pre ?? {}).some((k) => !!dealOf(w, deskById(w, k)));
const talking = ({ w }: Stage) => !!mine(w), passed = (s: Stage) => !talking(s);
const whispered = (s: Stage) => forceOf(s.w).whisper ?? 0;
const hush = (s: Stage, share: number) => { forceOf(s.w).whisper = whispered(s) * share; };
/** The boss hears of it, and remembers. */
const heard = (kind: 'slight' | 'esteem', act: string, n: number) => (s: Stage) => { const m = mine(s.w)!, boss = bossOver(s, m); if (boss) remember(s.w, boss.id, m.p.id, { kind, act, w: n }); };

const WHISPER = new Talk('fp_whisper', {
  formula: EVENT,
  waits: 30,
  moot: ({ w }) => !mine(w),
  cast: { q: new Named(counter), boss: new Named(({ w }) => { const m = mine(w); return m && P(w, m.o.boss); }) },
  title: ['You have been lucky', 'Somebody has been counting'],
  words: [
    [talking, '[q?{q.full}|Somebody at the end of the table] has a head for figures, and has been using it. Since last year the police have been through this one\'s door, and that one\'s, and never yours. [q?{q.He}|He] said it over the coffee, smiling, with [q?{q.his}|his] spoon going round and round. “Some people,” [q?{q.he}|he] said, “they\'ve got a saint.” Everybody laughed. Everybody looked at you to see how you did it.'],
    [talking, 'Nobody\'s said it to you. Your cousin heard it at the barber\'s. The police always seem to know where to find other people, and a man at the barber\'s was wondering out loud who they get it from. He said your name, and then he said he was only talking. [q?{q.full}|Somebody at the end of the table] was in the next chair.'],
    [passed, 'There was some talk, and it passed.'],
  ],
  answers: {
    pinch: {
      say: 'Get arrested', hint: 'Five or six weeks in a cell, for something small. There\'s no better reference.',
      does: [(s) => { const m = mine(s.w)!; forceOf(s.w).whisper = 0; addHeat(m.p, 3); m.p.prisonUntil = s.w.day + s.rng.int(32, 46); s.w.metrics.arrests++; m.p.standing = Math.min(100, m.p.standing + 2); }],
      ends: 'You hit a policeman\'s horse with a newspaper, on purpose, in front of the policeman. It\'s five weeks on Halloran Island. The food is what you\'d think. The whole table came to see you off, and the one who can count brought a salami, and wouldn\'t look at you.',
    },
    laugh: {
      say: '(Presence) “Sure. Me and the commissioner”', hint: 'If they laugh with you, it\'s over for a while. If they don\'t, they\'ll remember you tried.',
      goes: [
        { odds: (s) => { const p = mine(s.w)!.p; return lim(0.3 + skill(p, 'presence') * 0.03 + p.standing / 300 - whispered(s) / 300, 0.15, 0.9); }, does: [(s) => hush(s, 0.3)], ends: '“Sure,” you said, “me and the commissioner. He does my ironing.” It wasn\'t much of a joke. You were lucky in who laughed first.' },
        { does: [(s) => { forceOf(s.w).whisper = whispered(s) + 6; }, heard('slight', 'talks_to_police', 9)], ends: 'Nobody laughed. Somebody asked for the sugar.[boss? {boss.full} heard about it by supper.|]' },
      ],
    },
    pay: {
      if: paysSomebody, say: '“I pay a captain. Ask him what it costs”', hint: 'It\'s true, and it answers the question. It also tells the whole table you have one.',
      does: [(s) => { const p = mine(s.w)!.p; hush(s, 0.15); p.standing = Math.min(100, p.standing + 2); }, heard('esteem', 'brought_word', 6)],
      ends: 'They were quiet, and then they all wanted to know how much. By Friday three men you hardly know had asked if your captain could do something about a parking ticket.',
    },
    quiet: {
      say: 'Say nothing', hint: 'It may die down, if you give nobody else to the police for a while.',
      goes: [
        { when: (s) => whispered(s) > 55, does: [(s) => { const p = mine(s.w)!.p; hush(s, 0.8); p.standing = Math.max(0, p.standing - 6); }, heard('slight', 'talks_to_police', 12)], ends: 'You said nothing, and they noticed that as well. There was a meeting on Thursday. You heard about it on Friday.' },
        { does: [(s) => hush(s, 0.8)], ends: 'You said nothing, and cut your meat. It\'ll be somebody else next month. There\'s always somebody.' },
      ],
    },
  },
  auto: 'quiet',
});

// ---------------------------------------------------------------- something is being written down

const caseOf = ({ w }: Ctx, x: Cast): Investigation | undefined => (w.cases ?? []).find((v) => v.id === Number(x.inv));
const leadOf = (c: Ctx, x: Cast): Person | undefined => P(c.w, caseOf(c, x)?.lead);
const asking = (s: Stage) => !!caseOf(s.c, s.x) && !!mine(s.w), elsewhere = (s: Stage) => !asking(s);
const afterYou = (s: Stage) => asking(s) && caseOf(s.c, s.x)!.targets.includes(mine(s.w)!.p.id);
const afterYours = (s: Stage) => asking(s) && !afterYou(s);
const sentBy = (c: Ctx, x: Cast) => { const lead = leadOf(c, x); return !lead || !isAlive(lead) ? 'nobody' : lead.role === 'detective' ? 'detective' : 'other'; };
const thick = (c: Ctx, x: Cast) => { const n = caseOf(c, x)?.evidence.length ?? 0; return n === 1 ? 'is one thing' : `are ${numberWord(n)} things`; };

const SMELL = new Talk('fp_smell', {
  formula: EVENT,
  waits: 40,
  domain: 'law',
  moot: (c, x) => { const inv = caseOf(c, x); return !inv || inv.phase === 'closed' || !mine(c.w); },
  late: 'He hasn\'t been back. The butcher\'s been asking for him.',
  price: { find: 130 },
  cast: { fee: new SumPart(({ w }) => cost(w, 130)), lead: new Named(leadOf), from: new NotePart(sentBy), things: new NotePart(thick) },
  title: 'A man has been asking the butcher',
  words: [
    [afterYou, 'A polite man with ink on his cuff has been into the butcher\'s, the bank and the church. He told the butcher he was from an insurance company. He wanted to know what you spend on veal. The butcher told him, and added a third, out of pride.'],
    [afterYours, 'A polite man with ink on his cuff has been into the butcher\'s, the bank and the church. He told the butcher he was from an insurance company. He wanted to know what {outfit} spends on veal. The butcher told him, and added a third, out of pride.'],
    [asking, 'Somebody\'s been through your dustbins and put the lids back on straight. Nobody in this street has ever put a lid back on straight.'],
    [asking, 'Your aunt had a very nice young man in for coffee. He\'s writing a book about the neighbourhood. He had two slices of the ricotta cake, and he asked who you went to school with, and he wrote it all down in a book that said PROPERTY OF THE CITY on the back.'],
    [elsewhere, 'It was somebody else he was asking about.'],
  ],
  answers: {
    find: {
      say: 'Find out whose man he is ({fee})', hint: 'If there is a file, you will know who is carrying it and how thick it is.',
      does: [(s) => { spend(s.w, cost(s.w, 130), 'finding out who is asking'); s.x.from = sentBy(s.c, s.x); s.x.things = thick(s.c, s.x); }],
      goes: [
        { odds: (s) => { const m = mine(s.w)!; return lim(0.5 + skill(m.p, 'cunning') * 0.02 + Math.max(0, policeCover(s.w, m.o.id)) * 0.2, 0.4, 0.95); },
          does: [(s) => { const inv = caseOf(s.c, s.x)!, o = mine(s.w)!.o; if (!inv.knownBy.includes(o.id)) inv.knownBy.push(o.id); }],
          ends: 'He isn\'t from an insurance company. [from:detective?Detective {lead.full} sent him.|][from:other?{lead.full} sent him.|][from:nobody?He\'s from downtown.|] There\'s a file on {outfit}, and there {things} in it. It\'s with the others now, on the Department page.' },
        { ends: 'He gave your man a card with an insurance company on it, and there\'s an insurance company at the address. They\'ve never heard of him, but they tried to sell your man a policy.' },
      ],
    },
    still: {
      say: 'Be boring for a month', hint: 'Your own name cools. If there is a file, it gets nothing new from you.',
      does: [(s) => { const m = mine(s.w)!; addHeat(m.p, -12); if (m.top) addOutfitHeat(m.o, -3); }],
      ends: 'You went to bed at ten. You bought a newspaper, and paid, and took the change. The butcher says the man looked at his notebook on Thursday and yawned.',
    },
    leave: { say: '“There\'s always somebody asking”', hint: 'There is.', ends: 'There is. You\'ve started putting the lids on crooked yourself, to be fair to the man.' },
  },
  auto: 'still',
});

export const TALK_LETTERS = [WHISPER, SMELL];
