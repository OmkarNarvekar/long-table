// The three ways in from nothing: the corner, the boat and the prison gate. Each uses the base game's own builder for the
// people and then takes him out of anybody's outfit. Every other start stays inside a family, as it always did.
import { dateOf } from '../calendar';
import { beginLife } from '../paths';
import { releaseFromPrison } from '../prison';
import { evOpt as opt, registerSpecs } from '../events';
import { bumpGen } from '../world';
import type { NewGameOpts } from '../gen';
import { addFriend, gameOf, setBlock, storyLine } from './small';
import { foundGang, nameIdeas, rename } from './gangs';
import { cap, era, isAlive, me, mine, orgOf, raise, teach, v2, type Ctx, type Part, type Person, type World } from './kit';

/** The ones he grew up with, who are still about. */
const friendsOf = (w: World, p: Person): Person[] => (p.friends ?? []).map((id) => w.people[id]).filter((q) => isAlive(q));

const warm = (w: World) => { const m = dateOf(w.day).m; return m >= 5 && m <= 8; };
const BEGIN: Record<string, (c: Ctx) => void> = {
  street: (c) => {
    const { w } = c, p = me(w), o = mine(w);
    for (const v of w.venues) if (v.manager === p.id) v.manager = undefined;
    if (o) { p.faction = undefined; p.outfitId = null; p.rank = 'none'; p.capo = undefined; p.joined = undefined; bumpGen(w); }
    const men = friendsOf(w, p).slice(0, 3); w.pending = [];
    const g = foundGang(c, { hood: p.hood, tier: 4, boss: p, men, n: men.length + 1, cash: 6, places: 0 }); orgOf(w, g).presence = 3; orgOf(w, g).word = 45;
    for (const m of men) addFriend(c, m);
    setBlock(c); gameOf(w).next = w.day + 4;
    raise(c, 'v2_begin', {}, true);
  },
  boat: (c) => { const { w } = c, p = me(w), g = gameOf(w), near = Object.values(w.people).filter((q) => isAlive(q) && q.id !== p.id && w.rels[`${p.id}>${q.id}`] && q.sex === 'm').slice(0, 2); for (const q of near) addFriend(c, q); g.rent = { due: 1, owed: era(w, 6) }; g.words = []; g.next = w.day + 24; g.chances = 4; setBlock(c); },
  inside: (c) => {
    const { w } = c, p = me(w), g = gameOf(w); w.pending = [];
    if (p.inside) releaseFromPrison(c, p, 'parole'); p.prisonUntil = undefined; w.pending = [];
    const mates = Object.values(w.people).filter((q) => isAlive(q) && w.rels[`${p.id}>${q.id}`]?.mems.some((m) => m.act === 'did_time_together'));
    const out = mates[0]; if (out?.inside) { releaseFromPrison(c, out, 'served'); out.prisonUntil = undefined; w.pending = []; }
    if (out) { out.hood = p.hood; addFriend(c, out); const b = Object.values(w.people).find((q) => q.mother !== undefined && q.mother === p.mother && q.id !== p.id && q.sex === 'm' && isAlive(q)); if (b && w.day - b.born > 15 * 365) addFriend(c, b); }
    g.rent = { due: 1, owed: 0 }; g.parole = { until: w.day + 540, missed: 0, seen: w.day }; g.next = w.day + 18; g.chances = 2; g.mates = mates.map((m) => m.id); setBlock(c);
    p.skills.nerve = Math.max(p.skills.nerve, 11); raise(c, 'v2_gate', {}, true);
  },
};

function wire() {
  registerSpecs({
    v2_begin: {
      title: () => 'Four of you and a step',
      text: (c) => { const w = c.w, f = gameOf(w).friends.map((x) => w.people[x.id].first), h = w.hoods[me(w).hood].name; return `${warm(w) ? 'It\'s hot' : 'It\'s cold, and the step is colder'}, and there's nothing to do. ${f[0] ?? 'Tony'} has found a hat. ${f[1] ?? 'Sal'} is telling everybody what he would do with a thousand dollars, and it is mostly ham. Between the four of you there's six dollars and a penknife. Nobody in ${h} is afraid of you, and nobody in ${h} works for you, and as far as the police know there's nobody sitting here at all. Then ${f[2] ?? 'Joe'} says: "We should be called something."`; },
      options: (c) => { const o = mine(c.w); return [...(o ? nameIdeas(c.w, orgOf(c.w, o).hood, me(c.w)).slice(0, 4).map((n, i) => opt(`n${i}`, `"${cap(n)}."`, 'You can change it whenever you like, to anything you like.')) : []), opt('later', '"I\'ll think of something."', 'Name it yourself on The Corner page, in your own words.')]; },
      auto: () => 'later',
      resolve: (c, _x, k) => { const w = c.w, o = mine(w); if (!o) return; const names = nameIdeas(w, orgOf(w, o).hood, me(w)); const i = Number(k.slice(1)); if (k !== 'later' && names[i]) { rename(c, names[i]); storyLine(w, `You called yourselves ${names[i]}.`); return `${cap(names[i])}. ${gameOf(w).friends[0] ? w.people[gameOf(w).friends[0].id].first : 'Somebody'} said it twice, to see how it sat. Then a tram went by, and somebody's mother shouted that it was time to come in.`; } storyLine(w, 'Four of you, on a step.'); return `You said that you'd think of something. For now you are ${o.name}, because somebody has to call you something. Then a mother shouted out of a window, and that was the first meeting over.`; },
    },
    v2_gate: {
      title: () => 'They give you your own shoes back',
      text: (c) => { const w = c.w, g = gameOf(w), m = g.friends[0] && w.people[g.friends[0].id]; return `Four years at Coldwater, and they give you eleven dollars, a leaflet and your own shoes, which don't fit. The gate makes less noise than you had thought it would. ${m ? `${m.first} got out a week before you and is waiting by the bus stop with a bag of oranges.` : 'Nobody is waiting.'} There are men on the inside who would vouch for you. Out here nobody has heard of you, there's a room at eleven dollars a month, and an officer wants to see your face every few weeks. You know how to open things. Somebody will pay for that.`; },
      options: () => [opt('free', '"I\'ll work for whoever pays, and go home after."', 'Nobody owns you. The Work page has jobs on it already.'), opt('family', 'Go to a family, and say who can vouch for you', 'A door you could knock at. You will be somebody\'s man.'), opt('own', '"I had four years to think. I want something of my own."', 'It starts with two or three people and a step.')],
      auto: () => 'own',
      resolve: (c, _x, k) => {
        const { w } = c, p = me(w), g = gameOf(w); storyLine(w, 'You walked out of Coldwater in your own shoes.');
        if (k === 'family') { const mate = (g.mates ?? []).map((id) => w.people[id]).find((q) => q.outfitId !== null && w.outfits[q.outfitId!] && !w.outfits[q.outfitId!].small), to = mate?.outfitId ?? Object.values(w.outfits).filter((o) => !o.small && !o.dissolved && v2(w).orgs[o.id]?.tier === 1).sort((a, b) => Number(b.heritage === p.heritage) - Number(a.heritage === p.heritage))[0]?.id; if (to !== undefined) { g.asking = { to, day: w.day + 9 }; return `${mate ? `You gave them ${mate.first} ${mate.last}'s name.` : 'You gave them the name of the yard and what you did in it.'} A man wrote something on his cuff. "Come back in a week," he said. "Wear different shoes."`; } }
        if (k === 'free') { p.skills.discretion = Math.min(18, p.skills.discretion + 1); return 'You left your name in three bars and at a locksmith\'s. By the time you had found the room there was already a note under the door.'; }
        p.skills.presence = Math.min(18, p.skills.presence + 1); return 'You ate an orange on the bus and looked at every corner it went past. Most of them had somebody standing on them. Not all.';
      },
    },
    v2_taken: {
      title: () => 'Different shoes',
      text: (c, x) => { const o = c.w.outfits[Number(x.to)]; return `The man with the cuff was there, and two others who looked at your hands. They had asked about you, and somebody inside had said that you were all right, and that you never borrowed anything. ${cap(o.name)} could use a man who can open things. You would be an associate. It isn't much. You'd carry what you are given, and split what you earn, and nobody would touch you without asking them.`; },
      options: () => [opt('yes', '"When do I start?"', 'You are theirs, at the bottom, with a name behind you.'), opt('job', '"I\'d sooner be paid by the job."', 'You stay your own man. They know where you live.')], auto: () => 'job',
      resolve: (c, x, k) => { const { w } = c, p = me(w), o = w.outfits[Number(x.to)]; if (k === 'yes' && o && !o.dissolved) { const capo = Object.values(w.people).find((q) => q.outfitId === o.id && q.rank === 'capo' && isAlive(q)); p.outfitId = o.id; p.rank = 'associate'; p.capo = capo?.id; p.joined = w.day; bumpGen(w); return `You start on Monday${capo ? `, with ${capo.first} ${capo.last}` : ''}. Monday was a funeral, so you started by carrying a wreath.`; } return 'They respected that, they said. One of them gave you a card with a telephone number on it and no name.'; },
    },
  });
}

export const starts: Part = {
  key: 'starts', wire,
  begin: (c, o: NewGameOpts, year) => { const path = o.path ?? 'soldier'; if (!BEGIN[path]) return false; beginLife(c, { path, heritage: o.heritage ?? 'italian', firstName: o.firstName, houseName: o.houseName }, year); v2(c.w).start = path; BEGIN[path](c); return true; },
  day: (c) => { const g = v2(c.w).small, a = g?.asking; if (g && a && a.day <= c.w.day && !c.w.pending.length) { g.asking = undefined; if (me(c.w).outfitId === null) raise(c, 'v2_taken', { to: a.to }); } if (g && c.w.day === (c.w.player.started ?? 0) + 3) teach(c, 'corner', 'How this works, more or less', 'Your friend who reads everything explains it to the others with a stick in the dirt. By day you\'ve got six hours, and the calendar goes on. Some nights somebody comes by with an idea, and then the clock stops until you\'ve decided. Everything about your street is on The Corner page: your friends, what they want, the policeman, the kids across the road. Nobody goes up in the world because a bar has filled. It happens when people start to treat you differently.'); },
};

