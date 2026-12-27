// The detective with a file on you. Most policemen have a precinct. This one has you. Nobody told him to, he isn't paid any extra
// for it, and he can't be bought, because it isn't about money: he read your name on something once and it annoyed him. He comes in
// and sits down and pays for his own coffee. It goes on for years. He can be bored, outwitted, shown somebody worse, or got to know,
// and what becomes of the file at the end depends on how thick it got (`f`) and on what the two of you came to think of each other (`r`).
import { counsel } from '../somebody';
import type { Person, Thread } from '../types';
import { yearOf } from '../calendar';
import { isAlive, isInside, remember, skill, type Ctx } from '../world';
import { He, he, him, his, nm } from '../text';
import { grantFavour } from '../favours';
import { addEvidence, addHeat, addOutfitHeat, openCase } from '../law';
import { fillSeat, vacate } from '../seats';
import { liveOutfits } from '../family';
import { suspect } from '../informants';
import { startThreadCool, threadReady } from '../force/arcs';
import { bigMatter, cap, chairSide, cost, deskAt, forceOf, holderOf, house9, lim, mine, money, note, preOf, short, spend, type Mine } from '../force/kit';
import { moveSentiment, officer } from '../force/precinct';
import { whisper } from '../force/collar';
import { close, go, me, num, openThread, per, registerArc, vary, type Arc, type TAct } from './kit';

const F = (t: Thread) => num(t, 'f'), R = (t: Thread) => num(t, 'r');
const thick = (t: Thread, n: number) => { t.vars.f = Math.max(0, Math.min(12, F(t) + n)); };
const warm = (t: Thread, n: number) => { t.vars.r = Math.max(-6, Math.min(12, R(t) + n)); };
const cop = (c: Ctx, t: Thread): Person | undefined => { const p = per(c.w, t.b); return p && isAlive(p) ? p : undefined; };
const calls = (p: Person) => `Detective ${p.last}`;
/** How thick it is, held up against something. */
const size = (t: Thread, p: Person) => (F(t) >= 8 ? 'as thick as a family Bible' : F(t) >= 5 ? 'as thick as a good sandwich' : F(t) >= 2.5 ? 'as thick as a hymn book' : `thinner than ${he(p)}'d like`);
const thinks = (t: Thread, p: Person) => (R(t) >= 6 ? `${He(p)} has got fond of you, and is annoyed about it.` : R(t) >= 3 ? `${He(p)} thinks you might have been something else.` : R(t) >= 0 ? `${He(p)} has nothing to say about you that isn't in it.` : `${He(p)} would like to be there when they read you the verdict.`);
const again = (t: Thread, c: Ctx) => { t.since = c.w.day; };

const SOFT: Record<string, { find: (p: Person) => string; use: (p: Person) => string }> = {
  wife: { find: (p) => `${He(p)} goes from the precinct to St. Vincent's every night and sits with ${p.sex === 'f' ? 'her husband' : 'his wife'} until they put the lights out. The bill is four months behind.`, use: (p) => `${p.sex === 'f' ? 'her husband' : 'his wife'}, and what St. Vincent's is owed` },
  brother: { find: (p) => `${He(p)} has a brother who bets, and has lost, and has told nobody but the man he owes. The man he owes had dinner with a friend of yours.`, use: (p) => `${his(p)} brother, and the horses` },
  clean: { find: (p) => `${He(p)} goes home. ${He(p)} waters a plant. ${He(p)} listens to a ball game with the sound down, so as not to wake the people underneath. Your man says he's never been so depressed in his life.`, use: () => 'nothing' },
};

/** Free to be sat down with. */
const about = (c: Ctx): Mine | undefined => { const m = mine(c.w); return m && !isInside(c.w, m.p) && !m.p.hiding ? m : undefined; };
const worse = (c: Ctx, m: Mine) => liveOutfits(c.w).filter((o) => o.id !== m.o.id).sort((a, b) => (m.o.grudges?.[b.id] ?? 0) - (m.o.grudges?.[a.id] ?? 0) || (b.heat ?? 0) - (a.heat ?? 0) || a.id - b.id)[0];

const file: Arc = {
  kind: 'file', noun: 'A file with your name on it', cap: 1,
  name: (c, t) => { const p = cop(c, t); return p ? calls(p) : 'The file'; },
  line: (c, t) => { const p = cop(c, t); return p ? `${calls(p)} has a folder on you, ${size(t, p)}. ${thinks(t, p)}` : 'It has been put away.'; },
  mine: () => true,
  over: (c, t) => {
    const p = cop(c, t), m = mine(c.w), you = me(c);
    if (!p) return 'he is dead';
    if (!you || !isAlive(you) || t.a !== you.id) return 'it died with him';
    if (!m && !c.w.player.auto && !isInside(c.w, you)) return 'you are out of the life';
    return undefined;
  },
  seed: (c) => {
    const { w, rng } = c, m = about(c);
    if (!m || !threadReady(w, 'file') || bigMatter(w, m.o) || w.pending.length > 1) return;
    const hot = (m.p.heat ?? 0) * 0.6 + (m.o.heat ?? 0) * 0.35 + (m.p.kills ?? 0) * 3 + (m.top ? 8 : 0);
    if (hot < 16 || !rng.chance(0.012 + hot / 2200)) return;
    const s = deskAt(w, m.p.hood);
    if (!s) return;
    const p = officer(c, s, 'detective', rng.int(36, 51));
    p.traits = p.traits.filter((q) => q !== 'crooked' && q !== 'honest' && q !== 'climber' && q !== 'greedy'); p.traits.push('honest');
    p.skills.cunning = Math.min(20, p.skills.cunning + 4);
    startThreadCool(w, 'file', 9);
    openThread(c, 'file', { a: m.p.id, b: p.id, outfit: m.o.id, stage: 'coffee', wait: [0, 1], heat: 30, vars: { f: Math.min(4, 1 + hot / 30), r: 0, y: yearOf(w.day), soft: rng.pick(['wife', 'brother', 'clean', 'brother', 'wife']) } });
  },
  beat: (c, t) => {
    const { w } = c, p = cop(c, t), m = about(c);
    if (!p || !m) return undefined;
    const who = calls(p), y = yearOf(w.day), pres = skill(m.p, 'presence'), cun = skill(m.p, 'cunning');
    const next = (stage: string, wait: [number, number]) => { again(t, c); go(c, t, stage, wait); };

    if (t.stage === 'coffee') {
      const n = cost(w, 90), no = short(w, n);
      return {
        stamp: 'THE LAW', art: 'table', me: true, title: vary(t, 'ti', [`${who} pays for the coffee`, 'A man in a brown suit', 'Is anybody sitting here?']),
        text: vary(t, 'tx', [
          `A ${p.sex === 'f' ? 'woman' : 'man'} in a brown suit asked if anybody was sitting there. Somebody was. The somebody got up without being asked. “${p.last},” ${he(p)} said, and showed you a badge the way another man would show you a picture of his kids. “They tell me the coffee's good.” ${He(p)} put ${y < 1950 ? 'a nickel' : 'a dollar'} down for it before it came. ${He(p)} had a folder, and squared it up with the edge of the table. Your name was on it, in pencil, spelled right. Then ${he(p)} took out your report card from St. Brendan's. You'd got a B for arithmetic. ${He(p)} wanted to know what had happened with the arithmetic.`,
          `${who} has been sitting outside your house for a week in a car with a bad heater. This morning ${he(p)} came in and asked if ${he(p)} could stand by the stove. Nobody's put ${him(p)} on you, ${he(p)} said. It's more in the way of a hobby. Some fellows build boats. ${He(p)} had a folder under ${his(p)} arm, and while ${he(p)} was getting warm ${he(p)} read you a page of it. It was last Tuesday. ${He(p)}'d got the soup wrong, and you nearly said so.`,
        ]),
        opts: [
          { key: 'talk', label: '(Presence) “It was the long division”', hint: `Sit there and drink it with ${him(p)}. If you're good company, ${he(p)} will find you harder to put away. You may say more than you meant to.`, w: 2, run: (c2) => { const good = c2.rng.chance(lim(0.4 + pres * 0.03, 0.3, 0.95)); warm(t, good ? 3 : 1); thick(t, good ? 0.5 : 1.5); next('lean', [80, 170]); return good ? `You talked for an hour, mostly about middleweights. ${He(p)}'s seen the same fights you have, from the cheap seats on the other side of the ring. ${He(p)} has a boy who won't eat. ${He(p)} said ${he(p)}'d been offered a better job than this, and you asked why ${he(p)} didn't take it, and ${he(p)} looked at the folder. ${He(p)} left a tip.` : `You talked for an hour and thought it had gone very well. On the way out ${he(p)} thanked you for the name of the warehouse. You went back over it all afternoon, and you still don't know when you said it.`; } },
          { key: 'follow', label: `Have ${him(p)} followed (${money(n)})`, hint: `Somebody ought to know where ${he(p)} goes at night. If ${he(p)} spots your man, that goes in as well.`, req: no, off: !!no, w: 1, run: (c2) => { spend(w, n, `a man to follow ${who}`); if (c2.rng.chance(lim(0.46 + cun * 0.022, 0.3, 0.9))) { t.vars.known = 1; next('lean', [80, 170]); return SOFT[String(t.vars.soft)].find(p); } thick(t, 1.5); warm(t, -1); next('lean', [60, 140]); return `Your man followed ${him(p)} for six days. On the seventh ${he(p)} got on a streetcar, and your man got on after ${him(p)}, and ${he(p)}'d paid his fare. There's a page on him now too.`; } },
          { key: 'leave', label: 'Get up and leave', hint: `You've nothing to say, and you said it. ${He(p)} has all day.`, w: 1, run: () => { thick(t, 1); next('lean', [70, 150]); return `You left. ${He(p)} finished yours as well, the waitress says, and wrote something down, and asked her what you usually had.`; } },
        ],
      };
    }

    if (t.stage === 'lean') {
      const n = cost(w, 170), no = short(w, n), rv = worse(c, m), soft = t.vars.known && t.vars.soft !== 'clean' ? SOFT[String(t.vars.soft)] : undefined;
      return {
        stamp: 'THE LAW', art: 'door', me: true, title: vary(t, 'ti', [`${who} has been to see your barber`, 'Arrested for spitting', `${who} is being thorough`]),
        text: vary(t, 'tx', [
          `${who} arrested your driver on Tuesday for spitting. ${He(p)} did it again the Tuesday after. This week the driver didn't spit, and was arrested for loitering with intent to. ${He(p)}'s also called on your barber, the man who sells you hats, and your aunt's priest. ${He(p)}'s polite to all of them. ${He(p)} asks one question and then writes for ten minutes, and they lie awake trying to remember what they said. The folder is ${size(t, p)}.`,
          `There's a small hotel across from your place, and ${who} has taken the front room, with ${his(p)} own money. ${He(p)} waves. You've had four men tell you they'll be staying home for a bit, on account of their chests. Your cousin was asked who does the talking on the telephone, and said "nobody", and ${he(p)} wrote that down and underlined it. The folder is ${size(t, p)}.`,
        ]),
        opts: [
          { key: 'lawyer', label: `Send ${counsel(w)} round (${money(n)})`, hint: 'A letter, and a judge, and some pages come out.', req: no, off: !!no, w: 2, run: () => { spend(w, n, `${counsel(w)}, about a folder`); thick(t, -2); warm(t, -0.5); next('ask', [150, 320]); return `${counsel(w)} sent ${him(p)} a letter with eleven paragraphs. ${He(p)} sent it back with the commas corrected. But a judge read it as well, and some of the folder has had to be taken out and given to a clerk, who has put it somewhere safe and can't think where.`; } },
          { key: 'dull', label: 'Be dull for six months', hint: 'You keep your hands in your pockets and your money at home. It costs you earnings, and there\'s nothing to write down.', w: 2, run: () => { m.p.wealth = Math.max(0, m.p.wealth - Math.round(Math.min(m.p.wealth * 0.12, cost(w, 500)))); addHeat(m.p, -16); thick(t, -2.5); next('ask', [170, 330]); return `You took up pigeons. ${He(p)} has nine pages on the pigeons. Around the fourth month the light in the hotel started going out at ten, and in the fifth ${he(p)} sent a note across to ask about the grey one's foot.`; } },
          ...(rv ? [{ key: 'worse', label: `Show ${him(p)} somebody worse`, hint: `${cap(rv.name)}, for one. ${He(p)} can count, and would sooner have a big one. It is what an informer does, and people at your own table can count too.`, w: 1, run: (c2: Ctx) => { thick(t, -3.5); warm(t, 1); whisper(w, 13); addOutfitHeat(rv, 11); next('ask', [170, 330]); if (c2.rng.chance(0.18)) { (rv.grudges ??= {})[m.o.id] = (rv.grudges[m.o.id] ?? 0) + 18; return `You left a matchbook on the table with an address in it, and forgot it. ${He(p)} took it. ${cap(rv.name)} had a very bad month, and then they had a very quiet one, thinking about who smokes.`; } return `You left a matchbook on the table with an address in it, and forgot it. ${He(p)} read it for some time. “This doesn't make you a citizen,” ${he(p)} said. ${He(p)}'s been out at that address for six weeks, and has sent you the matchbook back.`; } }] : []),
          ...(soft ? [{ key: 'soft', label: `(Cunning) Speak to ${him(p)} about ${soft.use(p)}`, hint: `If it's done well, ${he(p)} goes home and puts the folder in a drawer. If it's done badly, there'll be a second folder.`, w: 1, run: (c2: Ctx) => { warm(t, -4); if (c2.rng.chance(lim(0.4 + cun * 0.026, 0.3, 0.88))) { thick(t, -5); next('ask', [200, 380]); return t.vars.soft === 'wife' ? `You paid the bill. You didn't say you had. ${He(p)} found out at the desk. ${He(p)} came and stood in front of you for a while with ${his(p)} hat on, and you could see that ${he(p)}'d worked out what to say on the way over, and couldn't. The light's off in the hotel.` : `The brother doesn't owe anybody any more. You mentioned it to ${who} in passing, as good news. ${He(p)} said thank you. It took ${him(p)} about a minute to say it.`; } thick(t, 2.5); next('ask', [110, 240]); return `${He(p)} heard you all the way to the end. Then ${he(p)} asked you to say it again, slower, because ${he(p)}'d only just got ${his(p)} pencil out.`; } }] : []),
        ],
      };
    }

    if (t.stage === 'ask') {
      const hood = w.hoods[m.p.hood]?.name ?? 'the neighbourhood', st = w.hoodState[m.p.hood], known = lim(0.5 + ((st?.sent[m.o.id]?.respect ?? 20) + (st?.sent[m.o.id]?.fear ?? 10)) / 260 + cun * 0.012, 0.4, 0.95);
      return {
        stamp: 'THE LAW', art: 'fire', me: true, title: vary(t, 'ti', [`${who} comes in by the back`, `${who} hasn't brought the folder`]),
        text: `${who} came in by the back, at eleven at night, without the folder, and wouldn't sit. Somebody's setting fire to tenements in ${hood}. It's eleven people since Easter, and the last one was a woman who went back up for a birdcage. The Department has forty detectives on it, and what they've got is a match. Nobody will talk to them. ${He(p)} said that part to the wall. “I can ask four hundred people,” ${he(p)} said, “and they'll all tell me they were asleep. You could ask one.” You'd never seen ${him(p)} without the folder. ${He(p)} didn't know what to do with ${his(p)} hands.`,
        opts: [
          { key: 'give', label: `Find the man, and give him to ${who}`, hint: 'Everybody who owes you a dollar looks for a fellow who smells of kerosene. He goes to the police with all his teeth.', w: 3, run: (c2) => { if (c2.rng.chance(known)) { warm(t, 4); thick(t, -3); grantFavour(c2, m.p, p, 'large', 'found a man who was burning houses'); moveSentiment(w, m.p.hood, m.o.id, 6, 0); m.p.rep.honour = Math.min(100, m.p.rep.honour + 6); next('end', [280, 620]); return `It took nine days. He was a clerk at the insurance office, with a very nice mother. Four of your men walked him to the precinct, one at each corner, like something that might spill. ${who} signed for him. ${He(p)} said ${he(p)} couldn't put your name on the report. You said you'd noticed ${he(p)} was good at leaving things out when it suited ${him(p)}.`; } warm(t, 2); next('end', [240, 520]); return `You had two hundred people looking. There was a man with kerosene on his boots, and he turned out to sell lamps. The fires stopped by themselves in June, the way they do. ${who} knows how many people you had out. ${He(p)} counted them.`; } },
          { key: 'own', label: 'Find the man, and see to it yourselves', hint: `The street will light candles for you. ${who} will know exactly what you are, which ${he(p)} only thought before.`, w: 1, run: (c2) => { if (!c2.rng.chance(known)) { warm(t, 0); next('end', [240, 520]); return 'You looked, and so did everybody who owes you anything, and he was never found. The fires stopped by themselves in June, the way they do.'; } warm(t, 1.5); thick(t, 1); moveSentiment(w, m.p.hood, m.o.id, 5, 6); m.p.rep.menace = Math.min(100, m.p.rep.menace + 4); next('end', [260, 560]); return `He was found at the foot of the last house he'd burned. He'd gone up on the roof to look at it, it seems, and come down the quick way. ${who} stood over him for a good while, looking up at the roof and down again. Then ${he(p)} wrote "accident". ${He(p)} pressed so hard that it went through to the next page.`; } },
          { key: 'price', label: '“What would it be worth?”', hint: `${He(p)}'d pay in pages. You'd have less to worry about, and ${he(p)}'d think less of you.`, w: 1, run: () => { warm(t, -3); thick(t, -4.5); next('end', [260, 560]); return `${He(p)} looked at you as if ${he(p)}'d found the birdcage. Then ${he(p)} went out to the car and got the folder, and took out a third of it, and put it on the counter. You had the man for ${him(p)} in a week. ${He(p)} hasn't been in for coffee.`; } },
          { key: 'no', label: '“That sounds like police work”', hint: 'It costs you nothing tonight.', w: 1, run: () => { warm(t, -3.5); thick(t, 1); moveSentiment(w, m.p.hood, m.o.id, -3, 0); next('end', [220, 480]); return `${He(p)} nodded a few times and put ${his(p)} hat on. There were two more before the summer. One was on your street, and everybody on it knows by now that you were asked.`; } },
        ],
      };
    }

    // the end of it
    const f = F(t), r = R(t);
    if (f >= 6.5) {
      const n = cost(w, 420), no = short(w, n);
      return {
        stamp: 'THE LAW', art: 'court', me: true, title: vary(t, 'ti', [`${who} has enough`, 'The folder is full']),
        text: `Your cousin in the clerk's office rang from a drugstore. ${who} was before a judge this morning, in a clean collar, and asked for a warrant, and read out of the folder for an hour and ten minutes. The judge had them open a window. It'll be signed tomorrow. ${r >= 4 ? `${who} asked the clerk, twice, if it was cold out, and whether you'd be likely to have your coat. The clerk thinks you were meant to hear about it tonight.` : `${who} has asked for eleven men and a photographer, at six in the morning, when people don't look their best.`}`,
        opts: [
          { key: 'burn', label: `(Cunning) Have the folder stolen tonight (${money(n)})`, hint: `${He(p)} keeps it in the kitchen at night. Without it there's a warrant and nothing to go with it. If your man is caught, it goes a great deal worse.`, req: no, off: !!no, w: 2, run: (c2) => { spend(w, n, 'a man who goes in by kitchens'); if (c2.rng.chance(lim(0.34 + cun * 0.028, 0.25, 0.85))) { close(c2, t, 'the folder went missing'); warm(t, -3); remember(w, p.id, m.p.id, { kind: 'slight', act: 'robbed_him', w: 20 }); return `Your man went in by the kitchen window and came out with the folder and, for some reason, the plant. All that work burned for about a quarter of an hour. ${who} came in the next day, and sat down, and ordered a coffee, and you both looked at the place on the table where it used to go.`; } return arrest(c2, t, m, p, 3); } },
          { key: 'walk', label: 'Be dressed when they come', hint: r >= 4 ? `${He(p)}'ll let you walk to the car. You'll be charged, and ${counsel(w)} thinks he can work with it.` : 'You\'ll be charged. It goes to the courts, and there are things to be done about courts.', w: 2, run: (c2) => arrest(c2, t, m, p, r >= 4 ? 1 : 2) },
          { key: 'run', label: 'Not be there', hint: 'Four months in somebody\'s back room, and nothing of yours gets looked after. The warrant goes cold, and so do you.', w: 1, run: (c2) => { m.p.hiding = w.day + 130; addHeat(m.p, 10); thick(t, -3); warm(t, -1); next('end', [300, 520]); return `They found the bed warm. ${who} sat down on it. ${He(p)} told the photographer to go home. You're over a stables in ${w.hoods[c2.rng.int(0, w.hoods.length - 1)].name}, and there's a horse underneath you that coughs.`; } },
        ],
      };
    }
    if (r >= 4) {
      return {
        stamp: 'THE LAW', art: 'table', me: true, title: vary(t, 'ti', [`They gave ${p.last} a clock`, `${who} comes in for the last time`]),
        text: `They've given ${who} a clock. ${He(p)} came straight from the dinner, with the clock in a box, and sat down in the usual place, and put the folder on the table, tied up with string. “There's nothing in it that'd stand up,” ${he(p)} said. “I ought to know. I've stood it up often enough.” There's a young fellow who wanted it. ${He(p)} told him ${he(p)}'d lost it. Then ${he(p)} pushed it across to your side, and it was a while before ${he(p)} took ${his(p)} hand off.`,
        opts: [
          { key: 'read', label: 'Read it', hint: `All of it, tonight. ${He(p)} wrote down who told ${him(p)} things.`, w: 2, run: (c2) => { close(c2, t, 'he gave you the file'); return reading(c2, m, p); } },
          { key: 'burn', label: 'Put it in the stove', hint: 'Whoever was in it is safe, and so are you. Nothing anybody had on you is written down any more.', w: 2, run: (c2) => { close(c2, t, 'you burned the file together'); m.p.heat = 0; addOutfitHeat(m.o, -9); return `You put it in the stove, string and all. The two of you watched it. ${He(p)} said that was the ferry business, going up now, that blue bit. ${He(p)}'d always been proud of the ferry business. ${He(p)} sends a card at Christmas, unsigned, with the name of a horse on it, and you've never known one to lose.`; } },
          { key: 'back', label: '“Keep it. You earned it”', hint: `${He(p)} still has friends downtown who tell ${him(p)} things, and now ${he(p)}'d have a reason to pass them on.`, w: 2, run: (c2) => { close(c2, t, 'he kept the file'); grantFavour(c2, m.p, p, 'large', 'gave him back his own folder'); (w.player.cool ??= {}).fsaint = w.day + 1800; const s = deskAt(w, m.p.hood); if (s) { const x = preOf(w, s); x.ring = Math.max(x.ring ?? 0, w.day + 1100); } return `${He(p)} took it home. ${He(p)}'s writing it up, ${he(p)} says, with the names changed. In it you're taller. If anybody downtown says your name for the next three years, ${he(p)} says, ${he(p)}'ll hear it, and ${he(p)}'ll be in for coffee.`; } },
        ],
      };
    }
    const s = deskAt(w, m.p.hood), old = s && holderOf(w, s), rises = !!s && !!old && old.houseId !== m.p.houseId && s.kin === undefined && chairSide(w) !== 'friday';
    return {
      stamp: 'THE LAW', art: 'paper', me: true, title: vary(t, 'ti', [`${who} has been promoted`, `${who} says goodbye`]),
      text: rises ? `${who} has been made a captain. ${He(p)} came in to tell you ${p.sex === 'f' ? 'herself' : 'himself'}, with new gold on ${his(p)} cap, and paid for the coffee. It's ${house9(s)}. It's yours. ${He(p)} asked for it. The folder's in the top drawer of the desk, ${he(p)} says, where ${he(p)} can put ${his(p)} hand on it, but ${he(p)} has nine hundred other people to be disappointed in now, and ${he(p)}'ll have to take you in turn.`
        : `They've moved ${who}, to the bridges. Somebody downtown thought it was a pity to have ${him(p)} spend all ${his(p)} time on one man. ${He(p)} came in and paid for ${his(p)} coffee. The folder's gone to a young fellow with a great many pens, ${he(p)} says, who's put it in a cabinet in alphabetical order, and that'll be the last anybody sees of it. ${He(p)} thought you'd be sorry. You were, a little.`,
      opts: [
        { key: 'cup', label: `Buy ${him(p)} one, this once`, hint: rises ? `${He(p)}'s behind the desk either way. It would be a beginning.` : 'It costs nothing, and it\'s only manners.', w: 2, run: (c2) => { rise(c2, rises ? s : undefined, p, m, 1); close(c2, t, rises ? 'he has your precinct' : 'he was moved'); return `${He(p)} looked at the coffee for some time, and then at you, and then ${he(p)} drank it. ${rises ? `${He(p)} said it didn't mean anything. You said you knew.` : `It's the only thing ${he(p)} ever took off you, and ${he(p)} looked as if ${he(p)} was wondering whether to write it down.`}`; } },
        { key: 'nod', label: 'Say goodbye, and mean it', hint: 'That\'s that.', w: 1, run: (c2) => { rise(c2, rises ? s : undefined, p, m, 0); close(c2, t, rises ? 'he has your precinct' : 'he was moved'); return `You said goodbye. ${He(p)} said ${he(p)} never could make the arithmetic come out.`; } },
      ],
    };
  },
  acts: (c, t) => {
    const { w } = c, p = cop(c, t), m = about(c), out: TAct[] = [];
    if (!p || !m) return out;
    const n = cost(w, 180), cool = (k: string) => ((w.player.cool?.[k] ?? 0) > w.day ? 'Not again so soon.' : undefined), set = (k: string, d: number) => { (w.player.cool ??= {})[k] = w.day + d; };
    out.push({ key: 'cup', label: `Send ${him(p)} out a coffee`, hint: `It's cold in the car. ${He(p)}'ll send the money in, but ${he(p)}'ll drink it.`, req: cool('ffcup'), off: !!cool('ffcup'), hours: 1, run: (c2) => { set('ffcup', 75); warm(t, 0.8); return c2.rng.pick([`The boy came back with the empty cup and ${yearOf(w.day) < 1950 ? 'a nickel' : 'a dollar'}, and said ${calls(p)} wanted to know if you always had it that strong.`, `${He(p)} drank it, and then ${he(p)} held the cup against ${his(p)} ear for a while, which the boy thought was peculiar. It was for the warmth.`]); } });
    out.push({ key: 'thin', label: `Have a page or two go missing (${money(n)})`, hint: 'There is a girl in Records. It makes the folder thinner, if she is careful.', req: cool('ffthin') ?? short(w, n), off: !!(cool('ffthin') ?? short(w, n)), hours: 2, run: (c2) => { set('ffthin', 240); spend(w, n, 'a girl in Records'); if (c2.rng.chance(lim(0.55 + skill(m.p, 'cunning') * 0.018, 0.4, 0.92))) { thick(t, -2); return 'She took them out in her lunch. One of them had mustard on it by the time you saw it, and one of them was about your mother, and shouldn\'t have been in there in the first place.'; } thick(t, 1); return `She was careful, but ${he(p)} numbers them. ${He(p)}'s written the missing ones out again from memory, and they've got longer.`; } });
    return out;
  },
};

/** It goes to the courts, with whatever is in the folder. */
function arrest(c: Ctx, t: Thread, m: Mine, p: Person, hard: number): string {
  const { w, rng } = c;
  close(c, t, 'he took you in');
  const inv = openCase(c, 'police', m.o, `${calls(p)}'s folder`);
  if (inv) {
    inv.lead = p.id; if (!inv.targets.includes(m.p.id)) inv.targets.unshift(m.p.id);
    if (!inv.knownBy.includes(m.o.id)) inv.knownBy.push(m.o.id);
    const y = yearOf(w.day), from = Number(t.vars.y ?? y);
    addEvidence(inv, 'physical', m.p.id, 10 + hard * 3, w.day, `${calls(p)}'s own notes, ${from < y ? `${from} to ${y}` : y}`);
    if (hard >= 2) addEvidence(inv, 'witness', m.p.id, 9 + hard * 2, w.day, 'a man who sold you hats');
    if (hard >= 3) addEvidence(inv, 'physical', m.p.id, 14, w.day, 'a kitchen window, and the man who was in it');
  }
  addHeat(m.p, 10 + hard * 6);
  m.p.prisonUntil = w.day + rng.int(4, 9); w.metrics.arrests++;
  return hard === 1 ? `${calls(p)} came by ${p.sex === 'f' ? 'herself' : 'himself'}, at eight, on foot. ${He(p)} let you finish your coffee and lock up. You walked to the precinct together, and people took their hats off, and it wasn't clear which of you it was for. You'll be out by the end of the week, and then there's the trial.`
    : hard === 2 ? `They came at six, with a photographer. In the picture you've got one arm in your coat. ${calls(p)} is at the edge of it, looking at something else. You'll be out by the end of the week, and then there's the trial.`
      : `Your man was in the sink when the light went on. ${calls(p)} was sitting at the kitchen table in ${his(p)} braces, with the folder in front of ${him(p)} and two cups out. They had you by six. You'll be out by the end of the week, and then there's the trial, and it'll have a kitchen window in it.`;
}

/** What he wrote down, and who told him. */
function reading(c: Ctx, m: Mine, p: Person): string {
  const { w } = c, inf = (w.informants ?? []).find((x) => x.outfit === m.o.id && x.burned === undefined && x.person !== m.p.id && isAlive(w.people[x.person]));
  m.p.heat = (m.p.heat ?? 0) * 0.3;
  if (inf) {
    const q = w.people[inf.person];
    suspect(c, m.o.id, q.id, 100, 'a page in a folder');
    note(w, `It was in the folder: ${nm(q)} has been talking to the police. ${calls(p)} wrote the dates down.`);
    return `You read it all night. It's a good piece of work. There are things in it about you that you'd forgotten, and some you'd have liked to. And there's a name that comes up on Thursdays, with a time and a bench. It's ${nm(q)}. ${calls(p)} must have known you'd find it, and must have thought about that for a long time.`;
  }
  return `You read it all night. It's a good piece of work. Nobody at your table ever told ${him(p)} anything. ${He(p)} got it all by sitting in a car. On the last page there's a list of the evenings you went home early, with nothing written beside them.`;
}

/** He has the desk. */
function rise(c: Ctx, s: ReturnType<typeof deskAt>, p: Person, m: Mine, kind: number) {
  const { w } = c;
  if (!s || !holderOf(w, s)) return;
  vacate(c, s, 'rotated'); fillSeat(c, s, 'appointed', true, p);
  const x = preOf(w, s); x.met = true; x.need = 30;
  if (kind) remember(w, p.id, m.p.id, { kind: 'esteem', act: 'did_business', w: 12 });
  if (forceOf(w).gone) delete forceOf(w).gone![s.id];
}
registerArc(file);
