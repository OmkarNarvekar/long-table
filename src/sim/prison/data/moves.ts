// The moves a man can make inside, declared as data. Each reads where he stands, who holds it and who is with him, so
// the same move does different things in different places. The resolver is play.ts; nothing here rolls a die.
import { atWar } from '../../ops';
import { beating, murder } from '../../acts';
import { enlist } from '../../family';
import { HOLD_FACTOR, holdOf, prisonCover, seatsOf } from '../../seats';
import { first, nm, he, He, him } from '../../text';
import { chron, remember, skill } from '../../world';
import { members } from '../../outfits';
import { YEAR } from '../../calendar';
import { releaseFromPrison } from '../../prison';
import { registerMove, sectionDef, sectionName, type Mv } from '../kit';
import { others, secName } from '../play';
import { postOf, meOf } from '../state';
import { worth } from '../juice';

const clamp = (n: number, lo = 0.05, hi = 0.95) => Math.max(lo, Math.min(hi, n));
const Sec = (m: Mv) => sectionName(sectionDef(m.sec)!, m.ps.key);
const heldByUs = (m: Mv) => !!m.held && m.held === m.mine;

// ---------------------------------------------------------------- holding ground

registerMove({
  key: 'yard', group: 'section', hours: 2, art: 'bars',
  home: () => 'yard',
  offers: (m) => {
    if (m.held && m.held !== m.mine) return [];
    if (m.sec === 'hole') return [];
    const mine = heldByUs(m);
    const gain = worth(m.w, m.me, mine ? `hold:${m.sec}` : `claim:${m.sec}`, mine ? 2 : 6);
    return [{
      label: mine ? `Keep ${Sec(m)} in line` : `Stake a claim in ${Sec(m)}`,
      hint: mine ? `It is yours already. Being seen to keep it adds ${gain < 0.6 ? 'next to nothing' : 'a little'}.` : 'Nobody holds it. Stand there, let it be known, and put men in the corners.',
    }];
  },
  odds: (m) => (heldByUs(m) ? 1 : clamp(0.62 + (skill(m.me, 'presence') - 8) * 0.02 + (m.mine ? Math.min(0.15, m.mine.men.length * 0.03) : 0))),
  win: (m) => heldByUs(m)
    ? [{ w: 1, text: `You made your rounds of ${secName(m)}, spoke to the right men and let the wrong ones watch you do it. Nothing changed, which is what keeping something looks like.`, fx: [{ k: 'inf', d: 2 }, { k: 'juice', act: `hold:${m.sec}`, base: 2 }] }]
    : [{ w: 1, text: `You made a point of being in ${secName(m)} every hour it was open. By the end of the week men were asking your people before they asked anyone else.`, fx: [{ k: 'inf', d: 14 }, { k: 'juice', act: `claim:${m.sec}`, base: 6 }, { k: 'scrutHere', d: 4 }] }],
  lose: (m) => [{ w: 1, text: `You stood in ${secName(m)} and nobody came to you. A claim nobody honours is a story about a man who wanted something.`, fx: [{ k: 'inf', d: 2 }, { k: 'lose', juice: 1 }] }],
});

registerMove({
  key: 'contest', group: 'section', hours: 3, art: 'alley',
  offers: (m) => {
    if (!m.held || m.held === m.mine || m.sec === 'hole') return [];
    const crewIn = (m.mine?.men.length ?? 0);
    return [{
      label: `Take ${Sec(m)} from ${m.held.name}`, hard: true,
      hint: `${first(m.held.boss ?? m.me)} runs it. You have ${crewIn} ${crewIn === 1 ? 'man' : 'men'} on the block. If it goes wrong, you are the one who gets hurt.`,
      enabled: true,
    }];
  },
  odds: (m) => {
    const a = m.mine?.power ?? m.me.inside!.juice, b = m.held?.power ?? 1;
    return clamp(0.36 + (a - b) / (a + b + 1) * 0.45 + (skill(m.me, 'nerve') - 8) * 0.015 - (m.ps.sec![m.sec].scrut / 100) * 0.1);
  },
  win: (m) => [{
    w: 1, text: `It took ten minutes and no one raised a voice. ${first(m.held?.boss ?? m.me)}'s men found other places to be, and by supper ${secName(m)} knew whose it was.`,
    fx: [{ k: 'inf', d: 24 }, { k: 'juice', act: `contest:${m.sec}`, base: 14 }, { k: 'fear', d: 5 }, { k: 'tension', d: 4 }, { k: 'scrut', d: 8 }, { k: 'scrutHere', d: 10 }],
  }],
  lose: (m) => [{
    w: 1, text: `${first(m.held?.boss ?? m.me)} was ready for you. Two men held you against the wall in ${secName(m)} while a third made the point, and then they let you walk out on your own, which was the worse part.`,
    fx: [{ k: 'hurt', who: 'me', n: 16 }, { k: 'lose', juice: 6 }, { k: 'inf', d: -3 }, { k: 'fear', d: -4 }, { k: 'tension', d: 3 }, { k: 'scrut', d: 4 }],
  }],
});

// ---------------------------------------------------------------- work

registerMove({
  key: 'job', group: 'self', hours: 2, art: 'bars',
  home: (m) => postOf(m.ps, m.me),
  offers: (m) => {
    const post = postOf(m.ps, m.me);
    const d = sectionDef(post)!;
    const worked = (m.w.player.cool?.['prison_job'] ?? 0) > m.w.day;
    const here = post === m.sec;
    return [{
      label: `Work your shift in ${sectionName(d, m.ps.key)}`,
      hint: 'A prison wage, and what you can see from behind the counter. A man is given one shift in five days.',
      enabled: here && !worked && m.me.inside!.juice >= 5,
      reason: !here ? `You work in ${sectionName(d, m.ps.key)}. Go there.` : worked ? 'You worked a shift this week. The guard on the door is not paid to look the other way twice.' : 'Nobody will give you work yet.',
    }];
  },
  win: (m) => [{
    w: 1, text: `Sugar, yeast, cigarettes and messages go through ${secName(m)}. You take a small piece of all of it, which is all there is to take. It is a prison job, and it pays like one.`,
    fx: [{ k: 'cash', d: 6 }, { k: 'do', run: (x) => {
      x.me.inside!.job = x.sec; (x.w.player.cool ??= {})['prison_job'] = x.w.day + 5;
      const o = x.mine?.oid !== undefined ? x.w.outfits[x.mine.oid] : undefined;
      if (o) o.cash += 25;
      x.ps.sec![x.sec].flow += 1;
    } }],
  }],
});

// ---------------------------------------------------------------- men

registerMove({
  key: 'recruit', group: 'men', hours: 2, art: 'bars', where: ['yard', 'block', 'mess', 'showers'],
  offers: (m) => {
    const here = others(m.w, m.me).filter((x) => x.outfitId === null && x.sex === 'm' && x.inside && !x.inside.pretrial).slice(0, 3);
    return here.map((u) => ({
      target: u.id, label: `Bring ${u.first} ${u.last} in`, hint: `Doing time for ${u.inside!.crime}. Somebody will sign him if you don't.`,
      enabled: m.me.outfitId !== null && m.me.inside!.juice >= 20, reason: 'You have nobody to bring him to, or not enough juice.',
    }));
  },
  odds: (m) => clamp(0.45 + m.me.inside!.juice / 200 + skill(m.me, 'presence') / 60),
  win: (m, t) => { const u = m.w.people[t!]; return [{ w: 1, text: `${first(u)} shook your hand in the yard where everyone could see. When ${he(u)} gets out, ${he(u)} works for ${m.w.outfits[m.me.outfitId!].name}.`, fx: [{ k: 'juice', act: 'recruit', base: 5 }, { k: 'do', run: (x) => { enlist(x.c, x.w.outfits[x.me.outfitId!], u, x.me); remember(x.w, u.id, x.me.id, { kind: 'bond', act: 'did_time_together', w: 25 }); x.w.metrics.recruitedInside++; } }] }]; },
  lose: (m, t) => [{ w: 1, text: `${first(m.w.people[t!])} said ${he(m.w.people[t!])} would think about it. ${He(m.w.people[t!])} is talking to other people too.`, fx: [] }],
});

registerMove({
  key: 'hit_inside', group: 'men', hours: 1, art: 'alley', where: ['showers', 'block', 'yard', 'laundry'],
  offers: (m) => {
    const o = m.me.outfitId;
    const crew = others(m.w, m.me).filter((x) => o !== null && x.outfitId === o);
    const foes = others(m.w, m.me).filter((x) => x.outfitId !== null && o !== null && x.outfitId !== o && (atWar(m.w, o, x.outfitId) || (m.w.outfits[o]?.grudges?.[x.outfitId] ?? 0) > 40));
    return foes.slice(0, 2).map((e) => ({
      target: e.id, label: `Have ${e.first} ${e.last} taken care of`, hard: true, hint: 'It can be done in here in ways it cannot be done outside.',
      enabled: crew.length > 0, reason: 'You need your own people in here for that.',
    }));
  },
  odds: (m) => 0.55 + prisonCover(m.w, m.me.outfitId, m.ps.key) * 0.3,
  win: (m, t) => [{ w: 1, text: `It happened in ${secName(m)}. Nobody saw anything. Everybody knows.`, fx: [{ k: 'juice', act: 'hit', base: 10 }, { k: 'fear', d: 10 }, { k: 'tension', d: 6 }, { k: 'scrutHere', d: 14 }, { k: 'do', run: (x) => {
    const e = x.w.people[t!];
    const shooter = others(x.w, x.me).filter((y) => y.outfitId === x.me.outfitId).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0];
    if (!shooter || !e) return;
    x.w.metrics.prisonKillings++;
    murder(x.c, shooter, e, { place: `in ${secName(x)}` });
  } }] }],
  lose: (m, t) => [{ w: 1, text: `Your man got to ${him(m.w.people[t!])}, but not all the way. ${first(m.w.people[t!])} is in the infirmary, and ${he(m.w.people[t!])} knows who sent it.`, fx: [{ k: 'tension', d: 4 }, { k: 'scrutHere', d: 8 }, { k: 'do', run: (x) => {
    const e = x.w.people[t!];
    const shooter = others(x.w, x.me).filter((y) => y.outfitId === x.me.outfitId)[0];
    if (shooter && e) beating(x.c, shooter, e, `in ${secName(x)}`);
  } }] }],
});

// ---------------------------------------------------------------- the world outside

registerMove({
  key: 'word_out', group: 'self', hours: 1, art: 'telephone', where: ['visiting'], home: () => 'visiting',
  offers: () => [{ label: 'Send word out', hint: 'Through the visiting room. Slow, and somebody may be listening.' }],
  odds: (m) => 1 - (m.ps.sec!.visiting.scrut / 100) * 0.12 - 0.04,
  win: (m) => {
    const o = m.me.outfitId !== null ? m.w.outfits[m.me.outfitId] : undefined;
    const acting = o ? members(m.w, o).find((x) => x.rank === 'underboss') : undefined;
    return [{ w: 1, text: `Your words went out with your sister's coat. ${acting ? `${first(acting)} will know by Sunday that you are still the boss.` : 'Your people will know by Sunday.'}`, fx: [{ k: 'scrutHere', d: 3 }, { k: 'do', run: (x) => { if (acting) remember(x.w, acting.id, x.me.id, { kind: 'esteem', act: 'kept_in_touch', w: 6 }); } }] }];
  },
  lose: (m) => [{ w: 1, text: 'You said what needed saying. Afterwards you noticed the new guard by the window, and wondered what he heard.', fx: [{ k: 'scrut', d: 6 }, { k: 'do', run: (x) => {
    const inv = (x.w.cases ?? []).find((y) => y.outfit === x.me.outfitId && y.phase !== 'closed');
    if (inv) inv.evidence.push({ kind: 'wiretap', against: x.me.id, w: x.c.rng.int(3, 7), day: x.w.day, what: 'a visiting room conversation, recorded' });
  } }] }],
});

registerMove({
  key: 'parole', group: 'self', hours: 3, art: 'court', where: ['visiting', 'library'], home: () => 'visiting',
  offers: (m) => {
    const ins = m.me.inside!;
    if (ins.parole === undefined || ins.pretrial) return [];
    const ok = m.w.day >= ins.parole;
    return [{ label: 'Work on the parole board', hint: ok ? 'A letter, a lawyer, a word from outside.' : 'Not eligible yet.', enabled: ok, reason: 'Not eligible yet.' }];
  },
  odds: (m) => {
    const board = seatsOf(m.w).find((s) => s.kind === 'parole');
    const f = board ? HOLD_FACTOR[holdOf(m.w, board, m.me.outfitId)] : 0;
    return clamp(0.15 + Math.max(0, f) * 0.5 + (m.me.inside!.juice < 40 ? 0.05 : 0) - Math.min(0.15, meOf(m.me.inside!).scrut / 400) - Math.min(0.3, (meOf(m.me.inside!).record ?? 0) * 0.08));
  },
  win: () => [{ w: 1, text: 'The board read the letters, looked at you for a long time, and signed.', fx: [{ k: 'do', run: (x) => { x.w.metrics.paroles++; releaseFromPrison(x.c, x.me, 'parole'); } }] }],
  lose: (m) => [{ w: 1, text: 'The board read the letters and denied you. Try again in the new year.', fx: [{ k: 'do', run: (x) => { x.me.inside!.parole = x.w.day + 180; } }] }],
});

registerMove({
  key: 'escape', group: 'self', hours: 6, art: 'bars', where: ['laundry', 'shop'], home: (m) => (m.ps.sec!.laundry ? 'laundry' : 'shop'),
  offers: (m) => {
    const g = prisonCover(m.w, m.me.outfitId, m.ps.key);
    return [{ label: 'Go over the wall', hard: true, hint: 'Almost nobody makes it. The ones who do are never quite free again.', enabled: m.me.inside!.juice >= 55 && g >= 0.8, reason: 'You would need a lot of juice and a guard who is yours.' }];
  },
  odds: (m) => 0.35 + skill(m.me, 'cunning') / 80,
  win: () => [{ w: 1, text: 'You went out in the laundry truck, under the sheets. You are free, and every cop in the state has your photograph.', fx: [{ k: 'do', run: (x) => {
    x.w.metrics.escapes++;
    releaseFromPrison(x.c, x.me, 'escape');
    chron(x.w, { kind: 'escape', head: `Escape`, text: `${nm(x.me)} went over the wall.`, people: [x.me.id], houses: [x.me.houseId], weight: 4, public: true });
  } }] }],
  lose: () => [{ w: 1, text: 'They caught you in the drainage tunnel. Two more years, and a month in the hole.', fx: [{ k: 'time', days: Math.round(2 * YEAR) }, { k: 'lose', juice: 20 }, { k: 'hole', days: 30 }] }],
});
