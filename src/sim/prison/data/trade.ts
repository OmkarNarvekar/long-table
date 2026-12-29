// The money inside: what is moved through a section, what is lent, what is owed and what is called in. A car that
// holds a place skims everything that passes; a man without one pays, or goes on tick and owes.
import { remember, skill } from '../../world';
import { first, He, he } from '../../text';
import { price } from '../../stories/kit';
import { catchOut } from '../danger';
import { goodDef, registerMove, sectionDef, type Mv } from '../kit';
import { others } from '../play';
import { carOf, hereIn, meOf } from '../state';
import { yearOf } from '../../calendar';

const clamp = (n: number, lo = 0.05, hi = 0.95) => Math.max(lo, Math.min(hi, n));
const my = (m: Mv) => meOf(m.me.inside!);
const goodsHere = (m: Mv) => Object.entries(sectionDef(m.sec)?.goods ?? {})
  .filter(([g]) => { const d = goodDef(g); return d && (!d.since || yearOf(m.w.day) >= d.since) && (!d.has || d.has(m.ps.key, yearOf(m.w.day))); })
  .sort((a, b) => b[1] - a[1]).slice(0, 2).map(([g]) => g);
const capital = (m: Mv, g: string) => price(m.w, Math.round(goodDef(g)!.base * 6 * (m.ps.market?.[g] ?? 1)));
const ours = (m: Mv) => !!m.held && m.held === m.mine;
/** What the holder skims, as a share of what moves. */
const fee = (m: Mv) => (ours(m) ? 0 : m.held ? 0.25 : 0.1);
const margin = (m: Mv, g: string) => Math.max(0.05, (m.ps.market?.[g] ?? 1) - 0.75 + (ours(m) ? 0.25 : 0) + (m.ps.lock ? 0.15 : 0));

registerMove({
  key: 'trade', group: 'section', hours: 1, art: 'telephone',
  offers: (m) => (m.sec === 'hole' ? [] : goodsHere(m).map((g) => {
    const gd = goodDef(g)!;
    const cap = capital(m, g);
    const tick = m.me.wealth < cap;
    const idx = m.ps.market?.[g] ?? 1;
    return {
      target: GOODS_INDEX(g), label: `Move ${gd.name} through ${m.held ? (ours(m) ? 'your own' : `${m.held.name}'s`) : 'an open'} ${secLabel(m)}`,
      hint: `$${cap} of stock. Price is ${idx >= 1.8 ? 'high' : idx >= 1.25 ? 'up' : idx <= 0.8 ? 'low' : 'the usual'}. ${ours(m) ? 'It is your ground, so nobody skims it.' : m.held ? `${m.held.name} take a quarter.` : 'Nobody holds it, so a tenth goes to whoever notices.'}${tick ? ' You would be doing it on tick, and owing for it.' : ''}`,
      hard: false,
    };
  })),
  odds: (m, t) => { const g = KEY_AT(t!); return clamp(0.9 - (m.ps.sec![m.sec].scrut / 100) * (goodDef(g)?.heat ?? 1) * 0.12); },
  win: (m, t) => {
    const g = KEY_AT(t!); const cap = capital(m, g); const gd = goodDef(g)!; const tick = m.me.wealth < cap;
    const gain = Math.round(cap * margin(m, g) * 0.5);
    const cut = Math.round(cap * fee(m) * 0.4);
    return [{
      w: 1, text: `${gd.name[0].toUpperCase()}${gd.name.slice(1)} went through ${secLabel(m)} in the usual way, from a bag, to a man, to a hand. ${ours(m) ? 'Your people took their tenth.' : m.held ? `${m.held.name} took theirs and said nothing.` : 'Nobody asked for a cut, which will not last.'} You came out ${gain - cut > 0 ? `$${gain - cut} ahead` : 'even'}.`,
      fx: [{ k: 'cash', d: gain - cut }, { k: 'scrutHere', d: gd.heat * 2 }, { k: 'scrut', d: gd.heat }, { k: 'do', run: (x) => {
        x.ps.sec![x.sec].flow += 1;
        if (ours(x)) x.ps.sec![x.sec].inf[x.mine!.key] = Math.min(100, (x.ps.sec![x.sec].inf[x.mine!.key] ?? 0) + 1);
        const o = x.held?.oid !== undefined && !ours(x) ? x.w.outfits[x.held.oid] : undefined;
        if (o) o.cash += cut;
        if (tick) my(x).owes.push({ to: x.held?.key ?? 'loners', amt: Math.round(cap * 0.6), day: x.w.day });
        catchOut(x.c, x.ps, x.me, Math.min(0.5, (x.ps.sec![x.sec].scrut / 100) * gd.heat * 0.08), `It was ${gd.name}.`);
      } }],
    }];
  },
  lose: (m, t) => { const g = KEY_AT(t!); const gd = goodDef(g)!; return [{
    w: 1, text: `A guard happened to be passing as the ${gd.name} changed hands. It went into his pocket and you went on your way, lighter by the stock.`,
    fx: [{ k: 'cash', d: -Math.round(capital(m, g) * 0.5) }, { k: 'scrutHere', d: 6 }, { k: 'scrut', d: 5 }],
  }]; },
});

// goods are offered by index so the offer's target stays a number
const KEYS = ['smokes', 'hooch', 'pills', 'dope', 'blades', 'messages', 'phones'];
function GOODS_INDEX(g: string) { return KEYS.indexOf(g) + 1; }
function KEY_AT(t: number) { return KEYS[t - 1]; }
const secLabel = (m: Mv) => { const d = sectionDef(m.sec)!; return typeof d.name === 'string' ? d.name.replace(/^The /, '').toLowerCase() : (d.name[m.ps.key] ?? d.name.coldwater ?? m.sec).replace(/^The /, '').toLowerCase(); };

// ---------------------------------------------------------------- lending and collecting

registerMove({
  key: 'lend', group: 'men', hours: 1, art: 'telephone', where: ['yard', 'block', 'commissary', 'mess'],
  offers: (m) => {
    const amt = price(m.w, 25);
    const owed = my(m).owed;
    return hereIn(m.w, m.ps, m.sec).filter((x) => x.id !== m.me.id && x.inside && x.sex === 'm' && !owed.some((o) => o.from === x.id)).slice(0, 2).map((x) => ({
      target: x.id, label: `Lend ${x.first} ${x.last} $${amt}`, hint: `He is short, and pride keeps him from asking anyone who would say no. He will owe you half again, and so will his friends hear of it.`,
      enabled: m.me.wealth >= amt && owed.length < 6, reason: owed.length >= 6 ? 'You are already carrying enough men.' : `You do not have $${amt}.`,
    }));
  },
  win: (m, t) => [{ w: 1, text: `${first(m.w.people[t!])} took it with both hands. It is a small thing to lend a man money, and a large thing to be the man he owes.`, fx: [{ k: 'cash', d: -price(m.w, 25) }, { k: 'fear', d: 1 }, { k: 'do', run: (x) => { my(x).owed.push({ from: t!, amt: price(x.w, 25), day: x.w.day }); remember(x.w, t!, x.me.id, { kind: 'debt', act: 'shared_commissary', w: 5 }); } }] }],
});

registerMove({
  key: 'collect', group: 'men', hours: 1, art: 'alley',
  offers: (m) => my(m).owed.filter((o) => m.w.day - o.day >= 14 && m.w.people[o.from]?.inside).slice(0, 2).map((o) => {
    const x = m.w.people[o.from];
    return { target: o.from, label: `Call in what ${x.first} ${x.last} owes`, hard: true, hint: `$${Math.round(o.amt * 1.5)} with the interest. Nobody forgets who they paid.` };
  }),
  odds: (m, t) => clamp(0.5 + my(m).fear / 200 + (skill(m.me, 'nerve') - 8) * 0.02 - ((m.w.people[t!]?.inside?.juice ?? 0) - m.me.inside!.juice) / 200),
  win: (m, t) => { const o = my(m).owed.find((z) => z.from === t)!; return [{ w: 1, text: `${first(m.w.people[t!])} found it. ${He(m.w.people[t!])} did not argue, and ${he(m.w.people[t!])} looked at the floor while ${he(m.w.people[t!])} counted, which is how you know the whole tier is watching.`, fx: [{ k: 'cash', d: Math.round(o.amt * 1.5) }, { k: 'fear', d: 4 }, { k: 'juice', act: `collect:${t}`, base: 4 }, { k: 'do', run: (x) => { my(x).owed = my(x).owed.filter((z) => z.from !== t); } }] }]; },
  lose: (m, t) => [{ w: 1, text: `${first(m.w.people[t!])} said next week, and said it where others could hear. A debt you cannot collect is a rumour about you.`, fx: [{ k: 'fear', d: -4 }, { k: 'lose', juice: 2 }] }],
});

registerMove({
  key: 'settle_debt', group: 'self', hours: 1, art: 'telephone',
  offers: (m) => my(m).owes.slice(0, 2).map((o, i) => {
    const car = m.cars.find((c) => c.key === o.to);
    const late = m.w.day - o.day > 30;
    return { target: i + 1, label: `Pay what you owe ${car?.name ?? 'the tier'}`, hint: `$${o.amt}. ${late ? 'It is late, and they know it.' : 'It is not late yet.'}`, enabled: m.me.wealth >= o.amt, reason: `You do not have $${o.amt}.` };
  }),
  win: (m, t) => { const o = my(m).owes[t! - 1]; return [{ w: 1, text: 'The money went over, in a folded newspaper, and the man who took it gave you the look a bank gives a customer who is no longer a problem.', fx: [{ k: 'cash', d: -(o?.amt ?? 0) }, { k: 'do', run: (x) => { my(x).owes.splice(t! - 1, 1); } }] }]; },
});

void others; void carOf;
