// The letters that are brought when something has happened to one of them: a name on a list, a precinct to choose, and two men with a ledger.
import { down, out, rise, chairFor, upOdds } from '../../placed/climb';
import { listPrice, payList, speak, voices } from '../../placed/help';
import { friendsIn, ladderOf, lim, man, money, move, nextOf, note, over, price, resting, rungOf, short, spend } from '../../placed/kit';
import { deskAt, house9 } from '../../force/kit';
import { officeName } from '../../seats';
import { addHeat, addOutrage } from '../../law';
import { chron, has } from '../../world';
import { He, he, him, His, his, nm } from '../../text';
import { dollars } from '../../directors/parts';
import type { DecisionOption, Person, Placed } from '../../types';
import { EVENT } from '../formula';
import type { Stage } from '../stage';
import { Told } from '../told';
import { Inside, placedIn } from './kit';

const pct = (n: number) => (n >= 0.8 ? 'near certain' : n >= 0.62 ? 'good odds' : n >= 0.45 ? 'even odds' : n >= 0.3 ? 'long odds' : 'a long shot');
type Tell = (p: Person, m: Placed, s: Stage) => string;
/** One of several, by who it is and how often it has come round, so that it is the same one every time the letter is opened. */
const of = (list: readonly Tell[], s: Stage): string => { const m = placedIn(s); return m ? list[(m.who + m.rung * 3 + (m.tried ?? 0)) % list.length](man(s.w, m), m, s) : 'It has been settled.'; };
const ready = (s: Stage) => { const m = placedIn(s); return m?.list !== undefined && nextOf(m) ? undefined : { said: 'The list has come out already.' }; };
const the = (m: Placed) => nextOf(m)?.is.replace(/^an? /, '') ?? 'the next thing';
const with_ = (f: (m: Placed, p: Person, s: Stage) => string | void) => (s: Stage) => { const m = placedIn(s); return m ? f(m, man(s.w, m), s) : undefined; };

// ---------------------------------------------------------------- the list

const ABOUT: Record<Placed['path'], readonly Tell[]> = {
  police: [
    (p, m) => `There's a list on the wall by the property room, behind glass, and ${nm(p)} is on it. ${He(p)} went in on ${his(p)} day off to read it. There are thirty-one names and four places. The glass is so that nobody can write on it. Somebody has written on the glass.\n\nThe man who decides is ${ladderOf(m).keeper}, who has ${he(p) === 'she' ? 'never met her' : 'met him once, and called him by another name'}.`,
    (p, m) => `${nm(p)} sat for it on Saturday with two hundred others, in a school, at desks made for children. ${He(p)} thinks it went well. There was a question about a horse. Now there's a list, and it's long, and at the end of it somebody has to choose ${the(m)}.`,
    (p) => `They're making some up in the spring. ${nm(p)} told you about it while looking at something else. ${He(p)} has an aunt who's lit a candle, and ${he(p)} wondered if there was anything besides candles.`,
  ],
  law: [
    (p, m) => `${nm(p)} has put in for it. There are nine others, and six of them went to the same school as ${ladderOf(m).keeper}'s husband. ${p.first} has had ${his(p)} good suit let out, and has started to say "with respect" at home.`,
    (p, m) => `A place has come up for ${the(m)}, because somebody has died at his desk, and wasn't found until the Monday. ${nm(p)}'s name is down for it. ${He(p)} feels badly about how quickly ${he(p)} put it down. There were four in front of ${him(p)}.`,
  ],
  politics: [
    (p, m) => `The committee meets in the back of a funeral parlour, since nobody would look for it there. ${nm(p)} would like to be ${nextOf(m)!.is}. So would a dentist, and a man who's owed it. They'll vote when they've finished talking, and they haven't ever finished talking.`,
    (p) => `${nm(p)}'s name has been put up. Somebody seconded it, and then somebody else asked who ${he(p)} was, and that's been the trouble so far. ${p.first} has had cards printed. ${He(p)} gave you eleven of them.`,
  ],
  union: [
    (p) => `There's going to be a vote, and ${nm(p)}'s name is on the paper. It's the third name down. People vote for the first name or the last, ${he(p)} says, because their thumb's in the way. ${He(p)} wonders whether anything could be done about the thumb.`,
    (p, m) => `They're choosing ${nextOf(m)!.is} at the end of the month. ${nm(p)} has carried more hooks than any of the others, and has the back to prove it. The others have brothers-in-law.`,
  ],
  press: [
    (p, m) => `${nm(p)} wants to be ${nextOf(m)!.is}. ${ladderOf(m).keeper[0].toUpperCase()}${ladderOf(m).keeper.slice(1)} has said he'll think about it, and he's thinking about it with his door shut, and there's been a man in there with him since noon who's wearing very good shoes.`,
    (p) => `There's a desk by the window, and somebody's going to get it. ${nm(p)} has been at the one by the stairs, where you can smell the soup. ${He(p)} writes better than the others, and ${he(p)} says that hardly anybody has ever been stopped by that.`,
  ],
  prison: [
    (p) => `Nobody up at the prison wants the work, but they all want the stripe. ${nm(p)}'s name is down for it with five others. One of them can't read. He's the favourite.`,
    (p, m) => `They'll be choosing ${nextOf(m)!.is} soon. ${nm(p)} says that it's decided by ${ladderOf(m).keeper}, who breeds rabbits, and talks to nobody except about those. ${p.first} has been reading about rabbits.`,
  ],
};

const list = new Told('placed_list', {
  stamp: 'YOUR PEOPLE', art: 'papers', formula: EVENT, mood: 'plain', size: 0.45, waits: 45, domain: 'seats', cast: { who: new Inside() }, settled: ready,
  title: (s) => { const m = placedIn(s); return m && nextOf(m) ? `${nm(man(s.w, m))} is on a list` : 'A list'; },
  words: (s) => { const m = placedIn(s); return m && nextOf(m) ? `${of(ABOUT[m.path], s)}\n\nAs it stands, it's ${pct(upOdds(s.w, m))}.` : 'It has been settled.'; },
  faces: (s) => {
    const m = placedIn(s); if (!m || !nextOf(m)) return {} as Record<string, Partial<DecisionOption>>;
    const p = man(s.w, m), v = voices(s.w, m)[0], n = listPrice(s.w, m);
    return {
      wait: { label: `Leave it to ${his(p)} record.`, hint: `Free. It's ${pct(upOdds(s.w, m))}, and nobody can ever say anything about it.` },
      word: { label: v ? `Have ${nm(v.p)} speak for ${him(p)}.` : 'Have somebody speak up.', hint: v ? `It makes it ${pct(Math.min(0.95, upOdds(s.w, m) + 0.24))}. It costs no money. ${nm(v.p)} is ${v.as}, and can't be asked again for a year or more.` : '' },
      pay: { label: `Pay ${ladderOf(m).keeper}. (${money(n)})`, hint: `It makes it ${pct(Math.min(0.95, upOdds(s.w, m) + 0.3))}. People will talk, and there'll be something to find.` },
      stay: { label: `"Take your name off it. I like you where you are."`, hint: `${He(p)} won't be asked again for two years. ${He(p)}'ll do better work, and like you less.` },
    };
  },
  answers: {
    wait: { say: 'Leave it to the record.', tells: with_((_m, p) => `You told ${him(p)} that it would come or it wouldn't. ${He(p)} said that was what the priest had told ${him(p)}, and the priest hadn't charged for it either. They'll read it out in a couple of months.`) },
    word: { say: 'Have somebody speak up.', if: (s) => { const m = placedIn(s); return !!m && voices(s.w, m).length > 0 && !resting(s.w, m, 'spoken'); }, tells: with_((m, _p, s) => speak(s.c, m, voices(s.w, m)[0].id)) },
    pay: { say: 'Pay whoever keeps the list.', if: (s) => { const m = placedIn(s); return !!m && !resting(s.w, m, 'bought') && !(has(man(s.w, m), 'honest') && m.record >= 40); }, shut: (s) => { const m = placedIn(s); return m && short(s.w, listPrice(s.w, m)); }, tells: with_((m, _p, s) => payList(s.c, m)) },
    stay: { say: '"Take your name off it."', tells: with_((m, p, s) => { m.list = undefined; m.help = undefined; (m.cool ??= {}).list = s.w.day + 730; move(m, { record: 7, tie: -6, talk: -3 }); note(s.w, m, 'Took a name off a list, because you asked.'); return `"All right," ${he(p)} said. ${He(p)} stood there a bit longer. ${He(p)}'d told ${his(p)} people about it already. ${His(p)} brother had bought a cigar.`; }) },
  },
  auto: 'wait',
});

// ---------------------------------------------------------------- a precinct of his own

const post = new Told('placed_post', {
  stamp: 'YOUR PEOPLE', art: 'papers', formula: EVENT, mood: 'warm', size: 0.5, waits: 30, domain: 'seats', cast: { who: new Inside() },
  settled: (s) => { const m = placedIn(s); return m && nextOf(m)?.seat === 'captain' && chairFor(s.w, m) ? undefined : { said: 'There is no precinct going after all.' }; },
  title: (s) => { const p = s.p('who'); return p ? `Captain ${p.last}` : 'A captain'; },
  words: (s) => of([
    (p) => `They've made ${nm(p)} a captain. It was in a letter, and the letter had been opened by everybody it had passed, and they've all shaken ${his(p)} hand. ${He(p)} gets a precinct with it, and ${he(p)}'s been asked which.\n\n${He(p)} hasn't ever been asked which, about anything. "Where do you want me?" ${he(p)} says.`,
    (p) => `${nm(p)} came by after dark with the new cap in a paper bag, and wouldn't put it on until the curtains were drawn. ${He(p)}'s a captain. It sits a little low. There are two houses that want somebody, and ${he(p)}'s to say by Friday which one ${he(p)}'d like.`,
  ], s),
  faces: (s) => {
    const m = placedIn(s), home = deskAt(s.w, s.you.hood), far = m && chairFor(s.w, m, undefined, 'away'), p = m && man(s.w, m); if (!m || !p) return {} as Record<string, Partial<DecisionOption>>;
    return {
      home: { label: `"Home. ${home ? `I want you at ${house9(home)}` : 'I want you on my streets'}."`, hint: `Your own streets will be policed by your own. Everybody will have noticed by the weekend.` },
      away: { label: `"Somewhere they don't know either of us."`, hint: far ? `${officeName(far.title)[0].toUpperCase()}${officeName(far.title).slice(1)}. It's not your ground, but a captain can do you a favour from anywhere, and nobody will talk.` : `Nobody will talk.` },
    };
  },
  answers: {
    home: { say: '"Home."', if: (s) => { const d = deskAt(s.w, s.you.hood), m = placedIn(s); return !!d && !!m && chairFor(s.w, m, undefined, 'home') === d; }, tells: with_((m, p, s) => { rise(s.c, m, 'home'); move(m, { talk: 16, tie: 4 }); return `On ${his(p)} first morning ${he(p)} walked the whole of it, and said good day to people who'd known ${him(p)} when ${he(p)} stole apples. The man with the apples saluted. Then ${he(p)} came to you, and you gave ${him(p)} coffee, and for a while neither of you could think of a single thing to say.`; }) },
    away: { say: '"Somewhere they don\'t know us."', tells: with_((m, p, s) => { rise(s.c, m, 'away'); move(m, { talk: 3 }); return `It's forty minutes on the streetcar. ${He(p)} says it's very quiet, and that the sergeant there has a canary. Nobody has asked ${him(p)} where ${he(p)}'s from. ${He(p)} has told them anyway, and it wasn't here.`; }) },
  },
  auto: 'away',
});

// ---------------------------------------------------------------- two men with a ledger

const SEEN: readonly Tell[] = [
  (p, m) => `Two men came to where ${nm(p)} works and asked for a room with a door. They had a ledger with them, and ${his(p)} name was on the spine. They asked ${him(p)} what ${he(p)} earned. Then they asked what ${he(p)} paid for ${his(p)} coat. They let ${him(p)} do the sum by ${him(p) === 'her' ? 'herself' : 'himself'}.\n\nThey asked if ${he(p)} knew you. ${He(p)} said ${he(p)}'d have to think. ${He(p)}'s ${rungOf(m).is}, and ${he(p)} has until Thursday to have thought.`,
  (p) => `Somebody has written a letter about ${nm(p)}. It isn't signed. It gives three dates, and an address, and the address is yours. What upset ${p.first} the most is that whoever it is can't spell ${his(p)} name.\n\nThere's to be a hearing. It's only a small one, they told ${him(p)}. There'd be four chairs.`,
  (p) => `"How do you know that man?" They'd asked it nicely. There was a photograph, and it had been taken from across a street: your door, and ${nm(p)} coming out of it with a dish under a cloth. It was your own dish. ${He(p)}'d been meaning to bring it back.\n\n${He(p)} told them it was a pie. They've written down "pie". They're coming back on Monday about the pie.`,
];
/** Who could make it go away. */
const shield = (s: Stage, m: Placed) => { const x = over(s.w, m).sort((a, b) => b.rung - a.rung)[0]; return x ? { p: man(s.w, x), m: x } : (() => { const f = friendsIn(s.w, m.path)[0]; return f && { p: f.p, m: undefined as Placed | undefined }; })(); };
const hush = (s: Stage, m: Placed) => price(s.w, 190 * (m.rung + 1));
const stand = (m: Placed) => lim(0.5 + m.record * 0.006 - m.bent * 0.009 - m.talk * 0.002, 0.06, 0.92);

const seen = new Told('placed_seen', {
  stamp: 'YOUR PEOPLE', art: 'papers', formula: EVENT, mood: 'tense', size: 0.6, waits: 20, domain: 'seats', cast: { who: new Inside({ rung: 0 }) },
  title: (s) => { const p = s.p('who'); return p ? `They're asking about ${nm(p)}` : 'They are asking'; },
  words: (s) => of(SEEN, s),
  faces: (s) => {
    const m = placedIn(s); if (!m) return {} as Record<string, Partial<DecisionOption>>; const p = man(s.w, m), b = shield(s, m), n = hush(s, m);
    return {
      bury: { label: b ? `Have ${nm(b.p)} see to it.` : 'Have it buried.', hint: b ? `Likely to work. People will wonder why ${nm(b.p)} cared.` : '' },
      pay: { label: `Buy the ledger. (${money(n)})`, hint: `It'll work. Then there are two men who know what it was worth to you.` },
      never: { label: `"Tell them you can't stand the sight of me."`, hint: `Free, and it'll do. ${He(p)} has to say it, and go on saying it, and ${he(p)}'ll half believe it.` },
      stand: { label: `"Sit in the chair, and answer them."`, hint: `It's ${pct(stand(m))}. It goes by ${his(p)} record, and by what there is to find. If it goes badly, ${he(p)} comes down a rung, or off it.` },
      quit: { label: `"Hand in your keys before they ask for them."`, hint: `${He(p)}'s off the ladder, with ${his(p)} name clean, and ${he(p)} won't forget who thought of ${him(p)} first.` },
    };
  },
  answers: {
    bury: { say: 'Have it buried.', if: (s) => { const m = placedIn(s); return !!m && !!shield(s, m); }, goes: [
      { odds: 0.82, tells: with_((m, p, s) => { const b = shield(s, m); move(m, { talk: -26, tie: 4 }); if (b?.m) { move(b.m, { talk: 9, tie: -3, bent: 3 }); note(s.w, b.m, `Made something go away for ${nm(p)}.`); } note(s.w, m, 'Two men with a ledger were sent somewhere else.'); return `The two of them have been sent to count the lamp posts in the harbour. It's important work, they've been told, and it hasn't been done since the war. The ledger's being used to keep a window open. ${b ? `${nm(b.p)} told you about the window.` : ''}`; }) },
      { tells: with_((m, p, s) => { const b = shield(s, m); move(m, { talk: -6 }); if (b?.m) move(b.m, { talk: 16, tie: -4 }); note(s.w, m, 'Somebody tried to stop them asking.'); return `It was the wrong thing to ask. The two men wrote down who'd asked it. They've left ${nm(p)} alone for now, because they've found somebody more interesting${b ? `, and it's ${nm(b.p)}` : ''}.`; }) },
    ] },
    pay: { say: 'Buy the ledger.', shut: (s) => { const m = placedIn(s); return m && short(s.w, hush(s, m)); }, tells: with_((m, p, s) => { const n = hush(s, m); spend(s.w, n, 'a ledger, second-hand'); move(m, { talk: -22, bent: 7, tie: 5 }); note(s.w, m, `You bought a ledger for ${dollars(n)}.`); return `You have it at home. It makes dull reading. They had ${him(p)} buying a hat in March, and there's a whole page on the hat. ${p.first} asked if ${he(p)} could have it, and burned it in your sink, and had to be told about sinks.`; }) },
    never: { say: '"Tell them you can\'t stand the sight of me."', tells: with_((m, p, s) => { move(m, { talk: -30, tie: -14 }); (m.cool ??= {}).away = s.w.day + 260; m.cool.dinner = s.w.day + 260; note(s.w, m, 'Told two men that you’d never been friends.'); return `${He(p)} was very good at it. ${He(p)} told them things about you that you'd forgotten, and one or two that you'd never known anybody minded. They closed the ledger. ${He(p)} rang you afterwards to say that ${he(p)} hadn't meant it. ${He(p)} rang twice.`; }) },
    stand: { say: '"Sit in the chair, and answer them."', goes: [
      { odds: (s) => { const m = placedIn(s); return m ? stand(m) : 0.5; }, tells: with_((m, p, s) => { move(m, { talk: -18, record: 8, tie: 2 }); note(s.w, m, 'Sat in the chair, and answered them.'); return `It took an hour. ${He(p)} said yes, ${he(p)} knew you, and so did every person on the street, and if they liked, ${he(p)} could bring the street. One of them laughed. They don't usually. ${He(p)} was back at ${his(p)} desk before the coffee was cold, and told everybody that the coffee was cold.`; }) },
      { tells: with_((m, p, s) => { const bad = m.bent >= 45 || m.rung <= 1; addOutrage(s.w, 3); if (bad) { out(s.c, m, 'was shown the door'); chron(s.w, { kind: 'career', head: `${nm(p)} is dismissed`, text: `${nm(p)} was dismissed after a hearing. It was asked who ${his(p)} friends were, and it was answered.`, people: [p.id, s.you.id], houses: [p.houseId], weight: 2, public: true }); addHeat(s.you, 5); return `They let ${him(p)} finish. Then they read out four sums, and asked ${him(p)} to add them up. ${He(p)} came to you with ${his(p)} things in a box: a cup, a calendar, and a plant that belonged to somebody else. ${He(p)}'ll need something to do.`; }
        down(s.c, m, 'There was a hearing, and it went badly.'); move(m, { talk: -14, tie: -5 }); return `There wasn't enough to hang ${him(p)}, one of them said, and there was too much to leave ${him(p)} where ${he(p)} was. ${He(p)}'s ${rungOf(m).is} again. ${He(p)} had only just got the drawer to open.`; }) },
    ] },
    quit: { say: '"Hand in your keys before they ask for them."', tells: with_((m, p, s) => { out(s.c, m, 'handed in the keys before anybody asked'); note(s.w, m, 'Left with a clean name.'); return `${He(p)} wrote one line, and signed it, and they had to close the ledger, because there wasn't anybody in it any more. They gave ${him(p)} a dinner. Both of the men came to it, and one of them had the fish. ${He(p)}'d like to open a shop, ${he(p)} says, some day, with a bell on the door.`; }) },
  },
  auto: 'never',
});

export const PLACED_LETTERS = [list, post, seen];
