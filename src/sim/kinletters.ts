// The letters of a marriage and of an heir: a match offered, answered or run away from, the wedding, what the in-laws want,
// what happens when somebody is killed across the aisle; and the sons who were not named. Registered at startup (see wire.ts).
import { gatherHooks } from './gather/hooks';
import { evMonth, evOpt as opt, raise, registerSpecs } from './events';
import { allowWait, personKeys } from './directors/old';
import { crewBar, giveCrew, heirState, namedHeir, walkOut } from './heirs';
import { agree, breakOff, elderOf, hold, will } from './matches';
import { startFaction } from './family';
import { first, He, he, him, his, nm } from './text';
import type { Betrothal, DecisionOption, MatchTerms, Outfit, Person, Union } from './types';
import { age, chron, has, isAlive, loyalty, P, remember, skill, type Ctx } from './world';
import { cap, comeHome, endUnion, era, liveUnions, mySide, ours, outfitOfHouse, pocket, putOut, speaker, theirHouse, wear } from './unions';

type X = Record<string, number | string>;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const who = (c: Ctx, id: number | string | undefined): Person => c.w.people[Number(id)];
const union = (c: Ctx, x: X): Union | undefined => liveUnions(c.w).find((u) => u.id === Number(x.union) && mySide(c.w, u));
const match = (c: Ctx, x: X): Betrothal | undefined => c.w.matches?.find((m) => m.id === Number(x.match));
const theirs = (c: Ctx, u: Union) => c.w.houses[theirHouse(c.w, u)].name;
const dollars = (n: number) => `$${Math.round(n).toLocaleString()}`;
const short = (c: Ctx, o: DecisionOption, n: number): DecisionOption => (n > Math.max(0, me(c).wealth) ? { ...o, off: true, req: 'You do not have it.' } : o);
const myOutfit = (c: Ctx): Outfit | undefined => { const p = me(c); return p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined; };
const terms = (x: X): MatchTerms => ({ cash: Number(x.cash), place: Number(x.place) >= 0 ? Number(x.place) : undefined, pact: !!Number(x.pact) || undefined, even: !!Number(x.even) || undefined, bury: !!Number(x.bury) || undefined });
const free = (c: Ctx, id: number | string) => { const p = who(c, id); return isAlive(p) && !isAlive(P(c.w, p.spouse)); };
const GONE = 'By the time you answered there was nothing left to answer.';
const ourWord = (c: Ctx, p: Person) => (p.id === me(c).id ? 'you' : first(p));
/** The man of ours who could be handed over: nobody of the player's blood, and nobody who sits at the table. */
export const canGive = (c: Ctx, k: Person) => isAlive(k) && k.houseId !== me(c).houseId && k.outfitId === me(c).outfitId && k.outfitId !== null && (k.rank === 'associate' || k.rank === 'soldier') && ['boss', 'underboss', 'capo'].includes(me(c).rank);

export function wireKin() {
  registerSpecs({
    // ------------------------------------------------------------ making a match
    match_offer: {
      title: (c, x) => (Number(x.peace) ? 'A wedding to end it' : `A match for ${Number(x.kid) === me(c).id ? 'you' : first(who(c, x.kid))}`),
      text: (c, x) => {
        const k = who(c, x.kid), o = who(c, x.other), e = who(c, x.elder), cash = Number(x.cash), mine = k.id === me(c).id;
        const h = c.w.houses[o.houseId].name;
        const wl = will(c.w, k, o);
        const open = Number(x.peace) ? `The two sides had got as far as the coffee when somebody mentioned that ${nm(o)} isn't married, and ${mine ? 'neither are you' : `neither is ${first(k)}`}. Everybody looked into their cups.`
          : `${nm(e)} sent a cousin, and the cousin talked about the weather for half an hour before he got to ${e.id === o.id ? `${first(e)} ${his(e)} own self` : first(o)}. ${He(o)} is ${age(c.w, o)}. ${mine ? 'You are' : `${first(k)} is`} ${age(c.w, k)}. The ${h}s would like it known that they've noticed.`;
        const money = cash < 0 ? `They'd put ${dollars(-cash)} with it.` : cash > 0 ? `They think ${dollars(cash)} from you would show respect.` : 'Nobody has said a word about money, so somebody will.';
        return `${evMonth(c)}. ${open} ${money}${mine ? '' : `\n\nYou asked ${first(k)} what ${he(k)} thought. ${wl.n >= 10 ? `${He(k)} said ${he(k)} supposed it would be all right, and went to look in the mirror.` : wl.n >= 0 ? `${He(k)} said ${he(k)} didn't mind.` : wl.n >= -8 ? `${He(k)} said it was up to you, in a voice like a door closing.` : `${He(k)} said ${he(k)} would sooner marry the cousin.`}`}`;
      },
      options: (c, x) => {
        const cash = Number(x.cash);
        const yes = opt('yes', cash > 0 ? `“Tell them yes” (${dollars(cash)}, on the day)` : '“Tell them yes”', 'The two houses are family from the wedding on. Their trouble will know your address.');
        return [cash > 0 ? short(c, yes, cash) : yes,
          ...(Number(x.peace) ? [] : [opt('more', cash < 0 ? '“They can do better than that”' : '“And what do they bring?”', 'They might. Or they might be insulted.')]),
          opt('no', '“It can\'t be done”', Number(x.peace) ? 'The peace stands without it, for as long as it stands.' : 'They will take it as it is meant.')];
      },
      auto: () => 'yes',
      resolve: (c, x, k) => {
        const a = who(c, x.kid), o = who(c, x.other), e = elderOf(c.w, o);
        if (!free(c, a.id) || !free(c, o.id)) return GONE;
        let cash = Number(x.cash);
        if (k === 'more') {
          if (!c.rng.chance(0.3 + skill(me(c), 'presence') * 0.025 + skill(me(c), 'acumen') * 0.015)) {
            remember(c.w, e.id, me(c).id, { kind: 'slight', act: 'turned_match_down', w: 5 });
            return `The cousin went away and didn't come back. You hear ${nm(e)} has been saying that ${his(e)} grandmother was right about your family.`;
          }
          cash -= Math.max(era(c.w, 150), Math.round(Math.abs(cash) * 0.5));
          cash = Math.round(Math.max(cash, -Math.max(0, e.wealth) * 0.4) / 10) * 10;
          if (cash >= Number(x.cash)) return `They turned out their pockets, and there was nothing more in them. ${agree(c, a, o, { cash: Number(x.cash) })}`;
          return `They grumbled, and found another ${dollars(Number(x.cash) - cash)}. ${agree(c, a, o, { cash })}`;
        }
        if (k === 'yes') return agree(c, a, o, { cash, bury: !!Number(x.peace) || undefined });
        remember(c.w, e.id, me(c).id, { kind: 'slight', act: 'turned_match_down', w: Number(x.peace) ? 4 : 7 });
        return `You said you were honoured. ${nm(e)} knows what honoured means. ${He(e)} says it to people too.`;
      },
    },
    match_counter: {
      title: (c, x) => `${nm(who(c, x.elder))} writes back`,
      text: (c, x) => {
        const e = who(c, x.elder), o = who(c, x.other), k = who(c, x.kid);
        return `${evMonth(c)}. It took ${nm(e)} three pages to get to the number. The first page is about ${his(e)} health. The second is about ${first(o)}, what a cook, what a head for figures, how there was a dentist asking. The number is at the bottom of the third, very small: ${Number(x.cash) >= 0 ? `${dollars(Number(x.cash))} from you, on the day, and ${first(o)} can marry ${ourWord(c, k)}.` : `they'll give ${dollars(-Number(x.cash))} with ${him(o)}, and not a dollar over.`}${Number(x.was) > 0 ? ` You had offered ${dollars(Number(x.was))}.` : ''}`;
      },
      options: (c, x) => {
        const n = Number(x.cash), yes = opt('pay', '“Tell them it\'s done”', n > 0 ? 'You need the money on the day, not before.' : 'It is less than you wanted, and it is a yes.');
        const half = Math.round((n + Number(x.was)) / 20) * 10;
        return [n > 0 ? short(c, yes, n) : yes, short(c, opt('half', `“${half >= 0 ? dollars(half) : `${dollars(-half)} from them`}, and that's my last word”`, 'They might take it. If they do not, it is over for this season.'), half), opt('walk', 'Let it go', 'Nobody has been insulted yet.')];
      },
      auto: () => 'walk',
      resolve: (c, x, k) => {
        const a = who(c, x.kid), o = who(c, x.other), e = who(c, x.elder);
        if (!free(c, a.id) || !free(c, o.id)) return GONE;
        if (k === 'pay') return agree(c, a, o, terms(x));
        if (k === 'half') {
          if (c.rng.chance(0.35 + skill(me(c), 'presence') * 0.03)) return agree(c, a, o, { ...terms(x), cash: Math.round((Number(x.cash) + Number(x.was)) / 20) * 10 });
          remember(c.w, me(c).id, e.id, { kind: 'slight', act: 'turned_match_down', w: 5 });
          return `${nm(e)} said the dentist was still asking.`;
        }
        return `You didn't write back. In a month ${nm(e)} will tell people it was ${his(e)} idea.`;
      },
    },
    match_bolt: {
      title: (c, x) => `${first(who(c, x.kid))} won't do it`,
      text: (c, x) => {
        const k = who(c, x.kid), o = who(c, x.other);
        return `${evMonth(c)}. ${first(k)} came down at midnight in a coat, with a suitcase that turned out to have nothing in it but shoes. ${He(k)}'s not marrying ${nm(o)}. ${He(k)}'s been trying to like ${him(o)} since you told ${him(k)}, and ${he(k)} can't stand how ${he(o)} chews. The hall's paid for. The ${c.w.houses[o.houseId].name}s have ordered the fish.`;
      },
      options: (c, x) => [opt('go', '“Then you won\'t”', 'The other family will be shamed in front of everybody, and will know who did it.'), opt('talk', 'Sit up with the kid and talk', `Leans on your presence, and on what ${first(who(c, x.kid))} thinks of you.`), opt('force', '“You\'ll be there, and you\'ll smile”', 'There will be a wedding. You will hear about it for thirty years.')],
      auto: () => 'talk',
      resolve: (c, x, k) => {
        const m = match(c, x), a = who(c, x.kid), p = me(c);
        if (!m || !isAlive(a)) return GONE;
        if (k === 'go') { breakOff(c, m.id, false); remember(c.w, a.id, p.id, { kind: 'bond', act: 'let_off_match', w: 18 }); return `${first(a)} cried, and ate a whole plate of cold macaroni standing up. In the morning you drove over there yourself. They let you say all of it on the doorstep, with the neighbours out.`; }
        if (k === 'talk' && c.rng.chance(0.25 + skill(p, 'presence') * 0.03 + Math.max(0, loyalty(c.w, a.id, p.id)) / 250)) return `You told ${him(a)} about your own mother and father, who didn't speak for the first year and couldn't be got to shut up after. By four in the morning ${first(a)} was unpacking the shoes.`;
        remember(c.w, a.id, p.id, { kind: 'wound', act: 'married_off', w: k === 'force' ? 22 : 8 });
        return k === 'force' ? `${first(a)} looked at you for a while. Then ${he(a)} carried the suitcase back up, and you counted the stairs with ${him(a)}.` : `It didn't take. ${He(a)}'ll go through with it because the fish is ordered, and ${he(a)} wants you to know that's why.`;
      },
    },
    kin_wedding: {
      title: (c, x) => (Number(x.kid) === me(c).id ? 'Your wedding' : `${first(who(c, x.kid))}'s wedding`),
      text: (c, x) => {
        const k = who(c, x.kid), o = who(c, x.other), m = match(c, x), h = c.w.houses[o.houseId].name;
        const t = m?.terms;
        const due = t && t.cash > 0 ? ` There's ${dollars(t.cash)} to go across to the ${h}s before the cake.` : t && t.cash < 0 ? ` There's ${dollars(-t.cash)} coming to you from the ${h}s, and ${nm(elderOf(c.w, o))} has a new wallet for it.` : '';
        return `${evMonth(c)}. Sunday week, ${k.id === me(c).id ? 'you marry' : `${first(k)} marries`} ${nm(o)}. The aunts have been fighting about the seating since the day it was announced, and there's one table nobody will take, by the kitchen, under the fan.${due} All that's left is how many people get fed. Who comes says a good deal about what kind of marriage it is.`;
      },
      options: (c, x) => [
        short(c, opt('low', `Family only, at the house (${dollars(Number(x.low))})`, 'It is legal. People will ask why they were not asked.'), Number(x.low)),
        short(c, opt('mid', `A hall and a band (${dollars(Number(x.mid))})`, 'The two families start out as they should.'), Number(x.mid)),
        short(c, opt('high', `Everybody (${dollars(Number(x.high))})`, 'Every outfit in the city sends somebody. Men who have not spoken in years have to pass each other the bread.'), Number(x.high)),
        opt('bare', 'The priest and two witnesses', 'It costs nothing, and their family will know it cost nothing.')],
      auto: (c, x) => (me(c).wealth > Number(x.mid) * 4 ? 'mid' : 'bare'),
      resolve: (c, x, k) => {
        const { w } = c, m = match(c, x), p = me(c);
        if (!m || !free(c, m.mine) || !free(c, m.other)) return GONE;
        const other = who(c, m.other), side = w.houses[other.houseId]?.name ?? 'other';
        const n = k === 'high' ? Number(x.high) : k === 'mid' ? Number(x.mid) : k === 'low' ? Number(x.low) : 0;
        if (n > Math.max(0, p.wealth)) k = 'bare'; else pocket(w, n, `${first(who(c, m.mine))}'s wedding`);
        const said = hold(c, m, k === 'high' ? 14 : k === 'mid' ? 8 : k === 'low' ? 0 : -8);
        if (k === 'mid') p.standing = Math.min(100, p.standing + 1);
        let more = k === 'bare' ? `It took eleven minutes, and the ${side} side counted them.` : k === 'low' ? 'Your aunt did the food. There was enough left over to feed the ones who weren\'t asked, and it was sent round to them, which made it worse.' : 'The band knew nine songs and played them all four times.';
        if (k === 'high') {
          p.standing = Math.min(100, p.standing + 3);
          const o = myOutfit(c);
          if (o) for (const z of Object.values(w.outfits)) { if (z.dissolved || z === o) continue; if (z.grudges?.[o.id]) z.grudges[o.id] *= 0.85; if (o.grudges?.[z.id]) o.grudges[z.id] *= 0.85; }
          more = 'There were four hundred, and a federal man across the street writing down number plates until his pencil went. Two bosses who hadn\'t spoken since a business with a truck were put either side of a deaf aunt, and by the coffee they were shouting across her about racehorses.';
        }
        if (k === 'mid' || k === 'high') gatherHooks.own?.(c, 'wedding', k === 'high' ? 16 : 10, m.mine, m.other);
        return `${more} ${said}`;
      },
    },
    // ------------------------------------------------------------ the in-laws
    kin_asks: {
      title: (c, x) => `${nm(who(c, x.from))}, who is family`,
      text: (c, x) => {
        const u = union(c, x), t = who(c, x.from);
        const war = c.w.wars.find((y) => y.id === Number(x.war)), o = u && outfitOfHouse(c.w, theirHouse(c.w, u));
        const foe = war && o ? c.w.outfits[war.a === o.id ? war.b : war.a] : undefined;
        const open = `${evMonth(c)}. ${nm(t)} came to the house, not the club, and brought something for the children in a box with holes in it.`;
        return x.what === 'men' && foe ? `${open} It took ${him(t)} an hour to say it. They're losing men to ${foe.name}. ${He(t)} wants a few of yours to stand where they can be seen. "I wouldn't ask," ${he(t)} says, "but who do I ask?"`
          : `${open} ${He(t)}'s short. ${He(t)} told you why, and then ${he(t)} told you a different why. It's ${dollars(Number(x.cost))}, and ${he(t)} hasn't looked at you since ${he(t)} said it. The box is moving.`;
      },
      options: (c, x) => {
        const n = Number(x.cost);
        return x.what === 'men' ? [opt('yes', '“They\'ll be there tonight”', 'It helps them in their war. The other side will hold it against your outfit.'), short(c, opt('half', `“Not men. But take this” (${dollars(n)})`, 'It is something, and nobody shoots at you for it.'), n), opt('no', '“I can\'t”', 'They asked family, and family said no.')]
          : [short(c, opt('yes', `“Don't insult me with a paper” (${dollars(n)})`, 'You will not see it again. They will remember it.'), n), short(c, opt('half', `“I can do half” (${dollars(n / 2)})`, 'It gets you both out of the room.'), n / 2), opt('no', '“I can\'t”', 'They asked family, and family said no.')];
      },
      auto: (c, x) => (me(c).wealth > Number(x.cost) * 5 ? 'yes' : 'no'),
      resolve: (c, x, k) => {
        const { w } = c, u = union(c, x), t = who(c, x.from), p = me(c), n = Number(x.cost);
        if (!u || !isAlive(t)) return GONE;
        if (k === 'no') { wear(w, u, -14, 'They asked for help, and you said no.'); remember(w, t.id, p.id, { kind: 'slight', act: 'kin_refused', w: 9 }); return `${nm(t)} said of course, of course, and finished the coffee. ${He(t)} left the box. It's a rabbit. It's already eaten part of a chair.`; }
        const war = w.wars.find((y) => y.id === Number(x.war) && !y.ended), o = outfitOfHouse(w, theirHouse(w, u)), mine = myOutfit(c);
        if (x.what === 'men' && k === 'yes') {
          if (!war || !o || !mine || (war.a !== o.id && war.b !== o.id)) return `By the time your men got there it was over. ${nm(t)} fed them anyway.`;
          const side = war.a === o.id ? 1 : -1, foe = w.outfits[side === 1 ? war.b : war.a];
          for (const f of war.fronts ?? []) if (f.ended === undefined) f.push = (f.push ?? 0) + side * 20;
          (foe.grudges ??= {})[mine.id] = (foe.grudges[mine.id] ?? 0) + 18;
          wear(w, u, 18, 'You sent them men when they needed men.');
          remember(w, t.id, p.id, { kind: 'debt', act: 'kin_came', w: 18 });
          return `They stood on the corner outside ${nm(t)}'s for three weeks with their hands in their coats. ${cap(foe.name)} drove past twice, slowly, and wrote down whose they were.`;
        }
        const paid = Math.min(Math.max(0, p.wealth), k === 'half' && x.what !== 'men' ? Math.round(n / 2) : n);
        pocket(w, paid, `for ${nm(t)}, who is family`); t.wealth += paid;
        const full = k === 'yes';
        wear(w, u, full ? 14 : 4, full ? 'You helped when they were short.' : 'You helped, some.');
        remember(w, t.id, p.id, { kind: 'debt', act: 'kin_came', w: full ? 14 : 6 });
        return full ? `${nm(t)} put it away without counting it, and then you heard ${him(t)} counting it in the car.` : `${nm(t)} thanked you twice, once for each half, you suppose.`;
      },
    },
    kin_war: {
      title: (c, x) => { const u = union(c, x); return u ? `${ours(c.w, u).id === me(c).id ? 'Your' : `${first(ours(c.w, u))}'s`} in-laws` : 'The in-laws'; },
      text: (c, x) => {
        const u = union(c, x); if (!u) return `${evMonth(c)}. The marriage was over before the war was.`;
        const us = ours(c.w, u), them = theirs(c, u);
        return `${evMonth(c)}. There's a war on with the ${them}s' people, and ${us.id === me(c).id ? `you're married to one of them. ${first(P(c.w, us.spouse) ?? us)} heard it from the milkman.` : `${first(us)} is married to one of them. ${He(us)} telephoned. There was a long time when all you could hear was a tap running, and then ${he(us)} asked whether ${he(us)} was supposed to come to dinner on Sunday.`}`;
      },
      options: (c, x) => {
        const u = union(c, x), self = !u || ours(c.w, u).id === me(c).id, living = !!u && isAlive(ours(c.w, u));
        return [opt('word', 'Send word through the family', 'A back door to the other side. Better the more the marriage is worth.'), ...(!self && living ? [opt('home', `Bring ${first(ours(c.w, u))} home`, 'Safe, and the marriage is as good as over.')] : []), opt('stay', '“It has nothing to do with this”', 'You leave it alone, and hope they do.')];
      },
      auto: () => 'stay',
      resolve: (c, x, k) => {
        const { w } = c, u = union(c, x), war = w.wars.find((y) => y.id === Number(x.war));
        if (!u) return GONE;
        const us = ours(w, u);
        if (k === 'home') { comeHome(c, u); wear(w, u, -30, `${first(us)} was taken home.`); remember(w, us.id, me(c).id, { kind: loyalty(w, us.id, me(c).id) > 0 ? 'bond' : 'wound', act: 'brought_home', w: 10 }); return `You sent a car. ${first(us)} came out with two cases and a birdcage, and nobody on the step said goodbye to anybody but the bird.`; }
        if (k === 'word' && war && !war.ended) {
          if (!c.rng.chance(0.1 + (u.hold / 100) * 0.6)) { wear(w, u, -4, 'Word was sent across, and nothing came back.'); return 'The message went in with a dish of peppers. The dish came back clean, and there was nothing in it.'; }
          const boss = me(c).rank === 'boss';
          for (const o of [w.outfits[war.a], w.outfits[war.b]]) { const z = w.outfits[o.id === war.a ? war.b : war.a]; if (o.grudges?.[z.id]) o.grudges[z.id] *= 0.7; }
          if (boss) raise(c, 'sitdown', { war: war.id });
          return `The message went in with a dish of peppers. The dish came back with a cake on it, and ${boss ? 'under the cake was the name of a restaurant' : 'the word is that both sides have cooled a little'}.`;
        }
        wear(w, u, 3);
        return `Sunday came. ${us.id === me(c).id ? 'Nobody mentioned it' : `${first(us)} came too, and nobody mentioned it`}. The bread went round, and everybody listened to everybody else chew.`;
      },
    },
    kin_widow: {
      title: (c, x) => `${first(who(c, x.left))}, after the funeral`,
      text: (c, x) => {
        const l = who(c, x.left), d = who(c, x.dead), u = union(c, x);
        if (!u) return `${evMonth(c)}. ${nm(d)} is buried.`;
        const mine = l.id === ours(c.w, u).id;
        if (l.id === me(c).id) return `${evMonth(c)}. ${first(d)}'s people came back to the house after the cemetery and sat in ${his(d)} chair in turns. The ${theirs(c, u)}s want to know whether they still have a son-in-law, or a daughter-in-law, or whatever it is you are to them now.`;
        return mine ? `${evMonth(c)}. ${nm(d)} is in the ground, and ${first(l)} is in ${his(d)} family's kitchen being told by six women how to grieve. The ${theirs(c, u)}s say ${he(l)} can stay. They haven't said as what. It was your house ${he(l)} wrote to.`
          : `${evMonth(c)}. ${nm(d)} is in the ground. ${first(l)} is a ${theirs(c, u)} by birth, and ${his(l)} people have come to ask, with their hats on, what your house means to do for ${him(l)}.`;
      },
      options: (c, x) => {
        const l = who(c, x.left), u = union(c, x), n = era(c.w, 300);
        const d = who(c, x.dead), killer = d.cause === 'murder' ? P(c.w, d.killer) : undefined;
        if (!u) return [opt('ok', '“God rest him”'.replace('him', him(d)))];
        if (l.id === me(c).id) return [short(c, opt('pay', `Pay for the Masses (${dollars(n)})`, 'You are still family.'), n), opt('stay', '“Come on Sundays, the same as always”', 'It holds, a little.'), opt('cut', '“We were family. We were.”', 'It ends here.')];
        if (l.id !== ours(c.w, u).id) return [short(c, opt('pay', `See that ${he(l)} wants for nothing (${dollars(n)})`, 'The marriage is still worth something to them.'), n), opt('cut', '“We buried him. That\'s what we mean to do”'.replace('him', him(d)), 'They will not forget who said it.')];
        return [opt('home', `Bring ${him(l)} home, and the little ones`, 'It is your house again. Less holds the two of you together.'), short(c, opt('pay', `Send ${dollars(n)}, and let ${him(l)} stay`, 'Both families have a reason to go on being civil.'), n),
          ...(isAlive(killer) && killer.outfitId !== null && killer.outfitId !== me(c).outfitId && myOutfit(c) ? [opt('answer', `“Whoever did this did it to my house”`, 'Your outfit takes up their quarrel. They will not forget it.')] : []), opt('stay', 'Leave it where it is', 'They said she could stay.'.replace('she', he(l)))];
      },
      auto: () => 'stay',
      resolve: (c, x, k) => {
        const { w } = c, u = union(c, x), l = who(c, x.left), d = who(c, x.dead), p = me(c), n = era(w, 300);
        if (!u || k === 'ok') return undefined;
        if (k === 'home') { comeHome(c, u); wear(w, u, -12, `${first(l)} came home.`); remember(w, l.id, p.id, { kind: 'bond', act: 'brought_home', w: 14 }); return `${first(l)} has ${his(l)} old room back, with the same wallpaper. ${He(l)} looked at it and laughed for the first time in a month, and then had to sit down on the stairs.`; }
        if (k === 'pay') { const paid = Math.min(n, Math.max(0, p.wealth)); pocket(w, paid, `for ${nm(l)}, after the funeral`); if (l.id !== p.id) { l.wealth += paid; remember(w, l.id, p.id, { kind: 'debt', act: 'kin_came', w: 12 }); } wear(w, u, 10, `You looked after ${l.id === p.id ? 'the Masses' : first(l)}.`); return `The money went over in a missal. The ${theirs(c, u)}s returned the missal.`; }
        if (k === 'answer') {
          const by = P(w, d.killer), o = myOutfit(c);
          if (by && o && by.outfitId !== null) { (o.grudges ??= {})[by.outfitId] = (o.grudges[by.outfitId] ?? 0) + 20; wear(w, u, 20, `You took up ${first(d)}'s quarrel as your own.`); return `You said it at the graveside, where the ${theirs(c, u)}s could hear, and where somebody was bound to repeat it. Somebody has.`; }
          return GONE;
        }
        if (k === 'cut') { const s = speaker(w, theirHouse(w, u)); if (s) remember(w, s.id, p.id, { kind: 'slight', act: 'kin_refused', w: 10 }); if (l.id === p.id) endUnion(w, u, 'You let it end at the cemetery.'); else wear(w, u, -25, `Nothing was done for ${first(l)}.`); return 'They put their hats straight and went down the steps one at a time.'; }
        wear(w, u, 3);
        return `Nothing was moved, and nobody was sent for. ${first(d)}'s coat is still on the hook.`;
      },
    },
    kin_blood: {
      title: (_c, x) => (x.side === 'did' ? 'Blood in the family' : 'They killed one of ours'),
      text: (c, x) => {
        const u = union(c, x), d = who(c, x.dead), by = who(c, x.by);
        if (!u) return `${evMonth(c)}. ${nm(d)} is dead, and whatever was between the two houses is dead with ${him(d)}.`;
        const us = ours(c.w, u), h = theirs(c, u), t = speaker(c.w, theirHouse(c.w, u));
        const at = us.id === me(c).id ? `${first(P(c.w, us.spouse) ?? us)} hasn't come out of the bedroom.` : `${first(us)} is in the middle of it, with a ring on.`;
        return x.side === 'did' ? `${evMonth(c)}. ${nm(d)} is dead, and it's being put down to ${by.id === me(c).id ? 'you' : nm(by)}. The ${h}s are your family by marriage. ${at} ${t ? `${nm(t)} hasn't said anything to anybody. ${He(t)} has taken your picture off the piano.` : 'They have taken your picture off the piano.'}`
          : `${evMonth(c)}. ${nm(d)} is dead, and it's being put down to ${nm(by)}, on the ${h}s' side. They danced at your table. ${at} ${t && t.id !== by.id ? `${nm(t)} has sent to say ${he(t)} knew nothing about it. The wreath came first, though. It came very early.` : 'Nobody has sent so much as a card.'}`;
      },
      options: (c, x) => {
        const u = union(c, x), by = who(c, x.by), n = era(c.w, 700);
        if (!u) return [opt('ok', 'Let the dead be buried')];
        if (x.side === 'did') return [short(c, opt('pay', `Go yourself, with ${dollars(n)}`, 'Blood money. It buys time, and sometimes it buys more.'), n), ...(canGive(c, by) && by.id !== me(c).id ? [opt('give', `Put ${nm(by)} out`, 'He is finished with you, and they will see him walking about with nobody behind him. Your own men will see it too.'.replace('He is', `${He(by)} is`).replace('see him', `see ${him(by)}`).replace('behind him', `behind ${him(by)}`))] : []), opt('stand', by.id === me(c).id ? '“He had it coming”'.replace('He', He(who(c, x.dead))) : `“${first(by)} is mine”`, 'The marriage will not bear much more of this.')];
        const self = ours(c.w, u).id === me(c).id;
        return [opt('pay', 'Make them pay for it', 'It leans on what the marriage is worth to them, and on you.'), opt('cut', self ? '“There is no family there any more”' : `Bring ${first(ours(c.w, u))} home. It's finished`, 'The marriage is over, and your outfit has a new account to settle.'), opt('bury', '“For the sake of the children”', 'It holds the houses together. Your own people will remember that you let it go.')];
      },
      auto: (_c, x) => (x.side === 'did' ? 'stand' : 'pay'),
      resolve: (c, x, k) => {
        const { w } = c, u = union(c, x), d = who(c, x.dead), by = who(c, x.by), p = me(c), n = era(w, 700);
        if (!u || k === 'ok') return undefined;
        const s = speaker(w, theirHouse(w, u)), o = myOutfit(c), them = outfitOfHouse(w, theirHouse(w, u));
        if (x.side === 'did') {
          if (k === 'pay') { const paid = Math.min(n, Math.max(0, p.wealth)); pocket(w, paid, `to the ${theirs(c, u)}s, for ${nm(d)}`); if (s) s.wealth += paid; wear(w, u, 24, `You came with money for ${first(d)}.`); if (o && them && o !== them && them.grudges?.[o.id]) them.grudges[o.id] *= 0.7; return `You went alone. They let you stand in the hall for an hour first. Somebody's grandmother took the envelope, and weighed it in her hand, and asked if you'd eaten.`; }
          if (k === 'give' && canGive(c, by)) {
            putOut(c, by);
            remember(w, by.id, p.id, { kind: 'betrayal', act: 'given_up', w: 40 });
            if (o) for (const id in w.people) { const q = w.people[id]; if (q.outfitId === o.id && isAlive(q) && q.id !== p.id && loyalty(w, q.id, by.id) > 25) remember(w, q.id, p.id, { kind: 'slight', act: 'gave_up_friend', w: 9 }); }
            if (o && them && o !== them && them.grudges?.[o.id]) them.grudges[o.id] *= 0.45;
            wear(w, u, 38, `You put ${first(by)} out for it.`);
            chron(w, { kind: 'kin_blood', text: `${nm(by)} was told not to come to the club any more. It was for ${nm(d)}, and for the sake of a marriage. ${He(by)} had left a hat there, and a boy was sent out with it.`, people: [by.id, p.id], houses: [p.houseId], weight: 2, public: true });
            return `You told ${him(by)} in the car, so ${he(by)}'d have a ride home. The ${theirs(c, u)}s put your picture back on the piano, at the end, by the metronome.`;
          }
          wear(w, u, -30, `You stood by ${by.id === p.id ? 'what you did' : first(by)}.`);
          if (by.id !== p.id) remember(w, by.id, p.id, { kind: 'debt', act: 'stood_by', w: 16 });
          return `You said it once, and the ${theirs(c, u)}s heard it by supper. The christening they'd asked you to is going to be a small one now, they say.`;
        }
        if (k === 'pay') {
          if (!s || !c.rng.chance(0.2 + (u.hold / 100) * 0.4 + skill(p, 'presence') * 0.02)) { wear(w, u, -8, 'You asked for blood money and were not given it.'); if (s) remember(w, p.id, s.id, { kind: 'slight', act: 'kin_refused', w: 10 }); return `They said how sorry they were. They said it several ways. Nobody mentioned the money until you did, and after that nobody mentioned anything.`; }
          const paid = Math.round(Math.min(n, Math.max(era(w, 50), s.wealth * 0.4)) / 10) * 10; s.wealth -= paid; pocket(w, -paid, `from the ${theirs(c, u)}s, for ${nm(d)}`); wear(w, u, 14, `They paid for ${first(d)}.`);
          if (o && them && o !== them && o.grudges?.[them.id]) o.grudges[them.id] *= 0.6;
          return `${nm(s)} brought ${dollars(paid)} and put it in front of ${first(d)}'s people, not in front of you, which was right. Nobody touched it till ${he(s)} had gone.`;
        }
        if (k === 'cut') {
          if (ours(w, u).id !== p.id && isAlive(ours(w, u))) comeHome(c, u);
          endUnion(w, u, `It ended over ${first(d)}.`);
          if (o && them && o !== them) (o.grudges ??= {})[them.id] = (o.grudges[them.id] ?? 0) + 25;
          return `The wedding presents went back in a truck. Somebody had kept a list.`;
        }
        wear(w, u, 18, `${first(d)} was let lie.`);
        const kin = Object.values(w.people).filter((q) => q.houseId === d.houseId && q.id !== p.id && isAlive(q) && age(w, q) >= 14).slice(0, 8);
        for (const q of kin) remember(w, q.id, p.id, { kind: 'slight', act: 'let_it_go', w: 10 });
        return `You said it was finished, and it's finished. ${kin.length ? `${first(kin[0])} got up from the table and went and stood in the yard.` : 'Nobody argued.'}`;
      },
    },
    // ------------------------------------------------------------ the heir
    heir_passed: {
      title: (c, x) => `${first(who(c, x.who))} heard`,
      text: (c, x) => {
        const p = who(c, x.who), h = who(c, x.heir);
        return `${evMonth(c)}. You said it was ${first(h)}. ${first(p)} went on eating. Then ${he(p)} folded ${his(p)} napkin into a square, and the square into a smaller square, and said it was good lamb. ${He(p)}'s ${age(c.w, p)}${p.born < h.born ? `, and ${he(p)} is the elder` : ''}${p.outfitId !== null ? `, and there are men who like ${him(p)}` : ''}. ${He(p)}'s on the back step now with a cigarette ${he(p)} isn't smoking.`;
      },
      options: (c, x) => {
        const p = who(c, x.who), n = era(c.w, 500);
        const bar = crewBar(c.w, p);
        return [opt('tell', 'Go out there and say why', 'It leans on you, and on what is between you. It might make it worse.'),
          ...(p.outfitId !== null && me(c).rank === 'boss' && p.rank !== 'capo' && p.rank !== 'underboss' && p.rank !== 'consigliere' ? [opt('crew', '“You\'ll have a crew of your own”', bar ? 'You have three years to make it true. He will count them.'.replace('He', He(p)) : 'You have three years to make it true, and you could do it this month from the House page.')] : []),
          short(c, opt('money', `Set ${him(p)} up in something (${dollars(n)})`, 'He will take it. He will know what it is for.'.replace(/He/g, He(p))), n), opt('none', `Leave ${him(p)} be`, 'He will get over it, or he will not.'.replace(/He/, He(p)).replace(' he ', ` ${he(p)} `))];
      },
      auto: () => 'tell',
      resolve: (c, x, k) => {
        const { w } = c, p = who(c, x.who), m = me(c), y = heirState(w).passed.find((z) => z.id === p.id);
        if (!isAlive(p)) return GONE;
        if (k === 'tell') {
          if (c.rng.chance(0.3 + skill(m, 'presence') * 0.03 + loyalty(w, p.id, m.id) / 250 - (has(p, 'proud') ? 0.15 : 0))) { remember(w, p.id, m.id, { kind: 'bond', act: 'told_why', w: 14 }); return `You told ${him(p)} the truth, which took two cigarettes. ${He(p)} said ${he(p)}'d have picked ${first(who(c, x.heir))} too. ${He(p)} said it to the yard.`; }
          remember(w, p.id, m.id, { kind: 'slight', act: 'told_why', w: 6 }); return `You got as far as "it isn't that you're not," and heard yourself. ${first(p)} said goodnight.`;
        }
        if (k === 'crew' && y) { y.due = w.day + 3 * 365; remember(w, p.id, m.id, { kind: 'bond', act: 'promised_crew', w: 10 }); return `${first(p)} looked round then. "When?" ${he(p)} said. You said soon. ${He(p)} nodded, and you saw ${him(p)} write it down somewhere behind ${his(p)} eyes.`; }
        if (k === 'money') { const n = Math.min(era(w, 500), Math.max(0, m.wealth)); pocket(w, n, `setting up ${nm(p)}`); p.wealth += n; remember(w, p.id, m.id, { kind: 'debt', act: 'set_up', w: 8 }); return `${He(p)} bought a half share in a dry cleaner's. ${He(p)} does your shirts for nothing, and there's always one button gone.`; }
        return `The light on the back step went off about two.`;
      },
    },
    heir_lesson: {
      title: (c, x) => `How ${first(who(c, x.heir))} is doing`,
      text: (c, x) => {
        const h = who(c, x.heir), t = who(c, x.teacher);
        const v = Number(x.v);
        const it = v === 0 ? `${first(h)} was sent to collect from a widow who runs a candy store, and came back without it. ${He(h)} says she cried. ${first(t)} says she cries every month, and that she owns the building.`
          : v === 1 ? `${first(h)} lost ${dollars(era(c.w, 120))} of ${nm(t)}'s money at cards, to one of ${his(t)} own men, and tried to win it back with a watch that turned out to be ${first(t)}'s too.`
            : `Somebody in a full bar said ${first(h)} was your errand boy, out loud, and got a laugh. ${first(h)} laughed too. Then ${he(h)} went out and let the air out of all four of the man's tyres, and sat on the bonnet till he came out.`;
        return `${evMonth(c)}. ${nm(t)} stopped by about ${first(h)}. It isn't a complaint, ${he(t)} says. ${it} "I can handle it how I'd handle it," says ${first(t)}, "or I can handle it like it's your blood. You tell me which."`;
      },
      options: (c, x) => [opt('hard', '“Like anybody else”', `${first(who(c, x.heir))} will learn more, and like you less. The men will hear which you chose.`), opt('soft', '“Go easy”', 'The kid will be grateful. So will nobody else.'), short(c, opt('self', `Come and see to it yourself (${dollars(era(c.w, 120))})`, 'It takes your money and your evening, and it is you the lesson comes from.'), era(c.w, 120))],
      auto: () => 'hard',
      resolve: (c, x, k) => {
        const { w } = c, h = who(c, x.heir), t = who(c, x.teacher), m = me(c), st = heirState(w);
        if (!isAlive(h) || !isAlive(t) || namedHeir(w)?.id !== h.id) return GONE;
        const up = (key: 'nerve' | 'cunning' | 'acumen' | 'presence' | 'discretion') => { if (h.skills[key] < 18) h.skills[key]++; };
        const key = (['cunning', 'discretion', 'nerve'] as const)[Number(x.v)] ?? 'nerve';
        if (k === 'hard') { up(key); up('presence'); st.served = (st.served ?? 0) + 3; h.standing = Math.min(100, h.standing + 2); remember(w, h.id, m.id, { kind: 'slight', act: 'hard_school', w: 7 }); remember(w, t.id, h.id, { kind: 'esteem', act: 'hard_school', w: 10 }); return `${first(h)} swept out the club every morning for a month, with the men stepping over the broom. On the last day one of them lifted his feet for ${him(h)}.`; }
        if (k === 'soft') { remember(w, h.id, m.id, { kind: 'bond', act: 'went_easy', w: 8 }); remember(w, t.id, h.id, { kind: 'slight', act: 'went_easy', w: 6 }); st.served = Math.max(0, (st.served ?? 0) - 1); return `"Sure," said ${nm(t)}, and put ${his(t)} hat on. "He's a nice kid."`.replace('He\'s', `${He(h)}'s`); }
        pocket(w, Math.min(era(w, 120), Math.max(0, m.wealth)), `seeing to something for ${nm(h)}`); up(key); remember(w, h.id, m.id, { kind: 'bond', act: 'told_why', w: 12 });
        return `You took ${him(h)} back there yourself and stood by the door while ${he(h)} put it right. It took ${him(h)} three tries to get the first word out. You didn't help. You bought ${him(h)} a sandwich after.`;
      },
    },
    heir_brother: {
      title: (c, x) => `${nm(who(c, x.who))}, after the funeral`,
      text: (c, x) => {
        const p = who(c, x.who);
        return `${evMonth(c)}. The chair's yours. It squeaks. ${nm(p)} waited until the last car had gone. ${He(p)} thought it would be ${him(p)}. ${He(p)} thought so for years, and there are men who thought it with ${him(p)}. ${He(p)}'s standing where the visitors stand, with ${his(p)} coat on, and ${he(p)} wants to know what you've got for ${him(p)}.`;
      },
      options: (c, x) => {
        const p = who(c, x.who), bar = crewBar(c.w, p), n = era(c.w, 900), up = p.rank === 'capo' || p.rank === 'underboss' || p.rank === 'consigliere';
        return [...(up ? [] : [{ ...opt('crew', '“A crew. Your own”', 'He sits at the table with you, where you can see him.'.replace('He sits', `${He(p)} sits`).replace('see him', `see ${him(p)}`), bar), off: !!bar }]),
          short(c, opt('money', `“Your share” (${dollars(n)})`, 'It is less than the chair, and it is cash.'), n), opt('same', '“The same as yesterday”', 'He stays where he is. He will find people to talk to about it.'.replace(/He/g, He(p)).replace(' he ', ` ${he(p)} `)), opt('door', '“The door”', 'He goes. Whoever is his goes with him.'.replace('He', He(p)).replace('is his', `is ${his(p)}`).replace('with him', `with ${him(p)}`))];
      },
      auto: () => 'money',
      resolve: (c, x, k) => {
        const { w } = c, p = who(c, x.who), m = me(c), o = myOutfit(c);
        if (!isAlive(p) || !o || p.outfitId !== o.id) return GONE;
        if (k === 'crew' && !crewBar(w, p)) { giveCrew(c, p); remember(w, p.id, m.id, { kind: 'bond', act: 'given_crew', w: 20 }); return `${first(p)} took ${his(p)} coat off. ${He(p)} asked which end of the table, and you said whichever end wobbles, because one of them does.`; }
        if (k === 'money') { const n = Math.min(era(w, 900), Math.max(0, m.wealth)); pocket(w, n, `${nm(p)}'s share`); p.wealth += n; remember(w, p.id, m.id, { kind: 'debt', act: 'set_up', w: 12 }); return `${first(p)} said it was generous. ${He(p)} said it twice, and the second time ${he(p)} was looking at the chair.`; }
        if (k === 'door') { remember(w, p.id, m.id, { kind: 'humiliation', act: 'shown_door', w: 22 }); return walkOut(c, p); }
        remember(w, p.id, m.id, { kind: 'slight', act: 'passed_over_heir', w: 12 });
        startFaction(c, o, 'blood', p);
        return `${first(p)} said that was fine. By the weekend there were six men drinking where ${he(p)} drinks who used to drink where you drink.`;
      },
    },
  });
  allowWait('match_offer', 45); allowWait('kin_asks', 30); allowWait('heir_lesson', 45);
  personKeys('elder', 'heir', 'teacher', 'left', 'dead');
}
