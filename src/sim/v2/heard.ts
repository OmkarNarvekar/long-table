// Where work comes from. Every lead has somebody who told you, somebody who loses by it, and a neighbourhood that you know well or
// not at all. The jobs themselves are the base game's (jobs.ts); this gives each one a face when it is made, keeps the small
// leads beside them, and says what became of the ones you left alone. The night itself is outing.ts.
import { kindOf } from './craft';
import { NIGHT } from './data/craft';
import { jobOf } from '../connected';
import { ANY_BEATS, BEATS, JOB, ROLE_LABEL } from '../data/jobs';
import { isScore } from '../heist/build';
import { beatFits, beatText, boardOf, findWork, groundOf, labelOf, noteBeat, pickVictim, runningJobs, twistOf } from '../jobs';
import { he, He, him, his, nm } from '../text';
import type { Job } from '../types';
import { FIRM_OF, FIRMS, CROOKS_OF, GONE, GONE_NOBODY, KNOWN, LEAN, LOOKED, LOOKED_GOT, LOOKED_KNOWN, LOOKED_NONE, MAN_OF, SCOUT, TOLD, WANTS, WHOSE, type Whose } from './data/whose';
import { TIERS } from './data/tiers';
import { castOf, castScenes } from './casting';
import { pushLines, tag } from './town/questions';
import { newFind } from './night';
import type { Face, WorkV2 } from './types';
import { acts, anew, cap, free, has, isAlive, lim, me, mine, nid, noise, offers, orgOf, orgs, P, tell, v2, yearOf, type Ctx, type Part, type Person, type World, type Z } from './kit';

export const work = (w: World): WorkV2 => (v2(w).work ??= { faces: {}, finds: [], hauls: [], buyers: [], loose: [], know: {}, looking: [], gone: [], secret: [] });
export const jobAt = (w: World, id: number): Job | undefined => (w.jobs ?? []).find((j) => j.id === id);

// ------------------------------------------------------------------ the neighbourhoods

/** His own streets, and those that his outfit holds. */
export const isHome = (w: World, hood: number) => me(w).hood === hood || !!mine(w)?.turf.includes(hood);
/** How well he knows a neighbourhood, 0 to 100. */
export const knows = (w: World, hood: number) => Math.max(isHome(w, hood) ? 60 : 0, work(w).know[hood] ?? 0);
export const learn = (w: World, hood: number, n: number) => { work(w).know[hood] = lim(knows(w, hood) + n); };
export const knowWord = (n: number) => [...KNOWN].reverse().find(([at]) => n >= at)![1];
/** What knowing the streets is worth on a night, in the odds. */
export const knowOdds = (w: World, hood: number) => ((knows(w, hood) - 30) / 100) * 0.16;

// ------------------------------------------------------------------ a face for each job

const bad = (p: Person) => has(p, 'cruel') || has(p, 'greedy') || has(p, 'crooked');
/** Somebody small who loses by it: one of your own, a stranger, or a man that nobody will be sorry for. */
export const small = (w: World, p: Person | undefined, hood: number): Whose => (p && bad(p) ? 'coming' : isHome(w, p?.hood ?? hood) ? 'own' : 'small');
/** A man to lose by it, when the job has not got one. A few are looked at, and a bad one is likelier. */
function mark(c: Ctx, hood: number): Person | undefined { const some = [0, 1, 2].map(() => pickVictim(c, hood, 'civilian')).filter((p): p is Person => !!p); return (c.rng.chance(0.55) ? some.find(bad) : undefined) ?? some[0]; }
function loses(c: Ctx, job: Job): Pick<Face, 'whose' | 'loser' | 'firm'> {
  const { w, rng } = c, def = JOB[job.def], v = job.venue !== undefined ? w.venues.find((x) => x.id === job.venue) : undefined;
  if (def.war || def.victim === 'rival' || def.victim === 'enemy' || CROOKS_OF.has(def.key)) { const o = (v?.owner !== undefined ? w.outfits[v.owner] : undefined) ?? groundOf(w, job.hood, job.outfit); return { whose: 'crooks', loser: o?.boss, firm: o?.name }; }
  // a savings bank round the corner is the neighbours' money, until the government says that it will pay them back
  if (def.key === 'bank' && isHome(w, job.hood) && yearOf(w.day) < 1934) return { whose: 'own', firm: 'the little savings bank, where the whole street keeps its money' };
  if (job.target !== undefined && def.victim !== 'boxer') return { whose: small(w, P(w, job.target), job.hood), loser: job.target };
  const kind = FIRM_OF[def.key];
  if (kind) { const y = yearOf(w.day), open = FIRMS[kind].filter((f) => (f.from ?? 0) <= y && (f.to ?? 9999) >= y); return { whose: 'firm', firm: (rng.pick(open) ?? FIRMS[kind][0]).n }; }
  if (MAN_OF.has(def.key) || def.victim === 'shop' || (v && def.cat === 'theft')) { const p = P(w, v?.proprietor) ?? mark(c, job.hood); return { whose: small(w, p, job.hood), loser: p?.id }; }
  return { whose: 'nobody' };
}
/** What he will run into on the night, settled now, so that somebody who goes and looks can find it out. */
function scenesFor(c: Ctx, job: Job): string[] {
  const { w, rng } = c, def = JOB[job.def], out: string[] = [], as = { ...job, crew: [job.leader] }, y = yearOf(w.day);
  const all = [...new Set([...def.beats, ...(twistOf(job)?.beats ?? []), ...(rng.chance(0.5) ? ANY_BEATS : [])])].filter((b) => beatFits(w, as, b) && (BEATS[b].from ?? 0) <= y && (BEATS[b].to ?? 9999) >= y);
  const n = def.danger >= 0.15 || def.pay[1] >= 4000 || rng.chance(0.45) ? 2 : 1;
  for (let i = 0; i < n && all.length; i++) {
    const left = all.filter((b) => !out.includes(b)), fresh = left.filter((b) => w.day - (w.player.beats?.[b] ?? -1e9) > 730), b = fresh.length ? rng.pick(fresh) : [...left].sort((x, z) => (w.player.beats?.[x] ?? -1e9) - (w.player.beats?.[z] ?? -1e9))[0];
    if (b) { out.push(b); noteBeat(w, b); }
  }
  return out;
}
export function jobMade(c: Ctx, job: Job) {
  const { w, rng } = c, had = work(w).faces[job.id]; if (had) return;
  // nobody told him about it, and nobody else wants it done
  if (job.source === 'own') { const lose = loses(c, job), scenes = isScore(job) ? [] : scenesFor(c, job); work(w).faces[job.id] = { ...lose, scenes, seen: 0, cast: castScenes(c, job, { scenes, loser: lose.loser }) }; return; }
  const giver = P(w, job.giver), by = giver ?? pickVictim(c, job.hood, 'civilian');
  // the family's own work needs no gossip: whoever hands it down wants what every captain wants
  const own = giver !== undefined && giver.outfitId !== null && giver.outfitId === me(w).outfitId;
  // somebody who came with a story has said what he wants, and how he knows
  const told = !!job.spin?.heard, lose = loses(c, job), scenes = isScore(job) ? [] : scenesFor(c, job);
  work(w).faces[job.id] = { ...lose, by: by?.id, ...(told ? {} : { want: own ? undefined : anew(c, 'v2:want', WANTS).key, told: rng.int(0, TOLD.length - 1) }), scenes, seen: 0, cast: castScenes(c, job, { scenes, loser: lose.loser, by: by?.id }) };
  if (!told) tag(c, job);
}
/** Nobody took it up. Somebody else may have, and then the street says who. */
export function jobLapsed(c: Ctx, job: Job) { const f = work(c.w).faces[job.id]; gone(c, `${labelOf(job)}, ${c.w.hoods[job.hood]?.name ?? ''}`, job.hood, JOB[job.def].pay[1] * 0.6, f?.whose === 'nobody'); delete work(c.w).faces[job.id]; }
export function gone(c: Ctx, what: string, hood: number, worth: number, quiet = false) {
  const { w, rng } = c, x = work(w), near = orgs(w).filter((o) => o !== mine(w) && isAlive(P(w, o.boss)));
  const o = !quiet && rng.chance(0.6) ? rng.weighted(near, (q) => (q.turf.includes(hood) ? 8 : 1)) : undefined;
  if (o) o.cash += Math.round(worth);
  x.gone.push({ d: w.day, t: `${what}. ${o ? cap(anew(c, 'v2:gone', GONE).replace('{o}', o.name)).replace(/\. ([a-z])/g, (_m, a: string) => `. ${a.toUpperCase()}`) : anew(c, 'v2:cold', GONE_NOBODY)}` });
  if (x.gone.length > 12) x.gone.shift();
}

const wantOf = (f?: Face) => WANTS.find((x) => x.key === f?.want);
export const about = (p: Person, s: string) => s.replace(/\{He\}/g, He(p)).replace(/\{himself\}/g, p.sex === 'f' ? 'herself' : 'himself').replace(/\{he\}/g, he(p)).replace(/\{him\}/g, him(p)).replace(/\{his\}/g, his(p));
export const askOf = (w: World, f?: Face) => { const p = P(w, f?.by), x = wantOf(f); return p && x && isAlive(p) ? { p, x, ask: about(p, x.ask) } : undefined; };

// ------------------------------------------------------------------ the passing of days

const RANGE = (w: World) => TIERS[mine(w) ? orgOf(w, mine(w)!).tier : 4].nights;
/** A neighbourhood that something small has turned up in: as often as not at home, and otherwise anywhere he has a reason to be. */
function somewhere(c: Ctx): number { const { w, rng } = c; return rng.chance(0.45) ? me(w).hood : rng.weighted(w.hoods, (h) => 1 + knows(w, h.id) / 12)?.id ?? me(w).hood; }
export function addFind(c: Ctx, hood = somewhere(c)) {
  const { w, rng } = c, x = work(w), n = newFind(c, hood, x.finds.map((f) => f.lead.place)); if (!n) return undefined;
  const by = pickVictim(c, hood, 'civilian'), whose: Whose = n.whose === 'small' && isHome(w, hood) ? 'own' : n.whose;
  const f = { id: nid(w), lead: { ...n.lead, tip: by ? by.first : n.lead.tip, hood }, hood, by: by?.id, whose, since: w.day, until: w.day + rng.int(20, 45) };
  x.finds.push(f); return f;
}
function daily(c: Ctx) {
  const { w, rng } = c, x = work(w), p = me(w), g = v2(w).small; if (!isAlive(p) || w.player.auto) return;
  for (const l of x.looking.filter((q) => q.due <= w.day)) {
    x.looking = x.looking.filter((q) => q !== l); if (!free(w, p)) continue;
    learn(w, l.hood, 22);
    const jobs = [findWork(c, l.hood), rng.chance(0.55) ? findWork(c, l.hood) : undefined].filter((j): j is Job => !!j), f = g ? addFind(c, l.hood) : undefined, h = w.hoods[l.hood].name;
    for (const j of jobs) j.expires = Math.max(j.expires, w.day + 60);
    const got = [...jobs.map((j) => `“${labelOf(j)}”`), ...(f ? ['something small besides'] : [])];
    const of = got.length > 1 ? `${got.slice(0, -1).join(', ')} and ${got[got.length - 1]}` : got[0];
    tell(c, anew(c, 'v2:looked:title', ['What there is in {h}', 'You\'ve been round {h}', 'A few days in {h}']).replace('{h}', h), `${anew(c, 'v2:looked', LOOKED)} ${of ? `${anew(c, 'v2:looked:got', LOOKED_GOT).replace('{g}', of)} It's all on The Work page.` : anew(c, 'v2:looked:none', LOOKED_NONE)} ${anew(c, 'v2:looked:known', LOOKED_KNOWN).replace('{h}', h)}`);
  }
  // an older game's board, and anything that came by a road that has no face yet
  if (w.day % 5 === 0) for (const j of boardOf(w)) if (!x.faces[j.id]) jobMade(c, j);
  for (const f of x.finds.filter((q) => q.until <= w.day)) { x.finds = x.finds.filter((q) => q !== f); if (rng.chance(0.4)) gone(c, cap(findPlace(w, f)), f.hood, f.lead.pay); }
  if (w.day % 30 === 0) { const live = new Set([...boardOf(w), ...runningJobs(w)].map((j) => j.id)); for (const h of x.hauls) live.add(h.job); if (x.outing) live.add(x.outing.job); for (const k of Object.keys(x.faces)) if (!live.has(Number(k))) delete x.faces[Number(k)]; }
  // a small crew always hears of small things. In somebody's family it is the captain who has the work
  if (g && !g.night && g.next <= w.day && free(w, p) && g.nights > 0 && !(mine(w) && orgOf(w, mine(w)!).tier === 1)) { addFind(c); if (rng.chance(0.6)) addFind(c); g.next = w.day + rng.int(...RANGE(w)); }
}

// ------------------------------------------------------------------ what can be pressed

const openJob = (z: Z, t: number) => { const j = jobAt(z.w, t); return j && j.started === undefined && !j.done && j.leader === z.me.id ? j : undefined; };
acts('wk', {
  look: {
    label: 'Go and look for work', hint: 'Anywhere in the city. You need no place there and nobody\'s leave, only time.', hours: 3, tip: 'You take a bed, a stool or a day\'s work there for a while. In a week or so you hear of one or two things, and you know the streets better. The better you know a place, the better a night there goes.',
    can: (z) => (z.v.work?.looking.length ? `You're still asking about in ${z.w.hoods[z.v.work.looking[0].hood].name}.` : undefined),
    subs: (z) => z.w.hoods.map((h) => { const g = groundOf(z.w, h.id, z.o?.id); return { key: String(h.id), label: h.name, hint: `${cap(knowWord(knows(z.w, h.id)))}. ${isHome(z.w, h.id) ? 'Home.' : g ? `${cap(g.name)} hold most of it.` : 'Nobody holds it.'}` }; }),
    run: (z, _t, a) => { const h = z.w.hoods[Number(a)]; if (!h) return ''; work(z.w).looking.push({ hood: h.id, due: z.w.day + z.rng.int(4, 9) }); return isHome(z.w, h.id) ? 'You told everybody that you were looking for something. On your own street that takes one conversation, with the right aunt.' : `You left your good coat at home and went over to ${h.name}. Nobody there knows you from a hole in the road. That's what you're paying for.`; },
  },
  scout: {
    label: 'Go and look at it', hint: 'Find out one thing that would have been a surprise.', hours: 3, tip: 'Each visit turns over one thing that will happen on the night. What you\'ve seen coming goes better, and you can bring the right man for it. When there are no more surprises you find out what\'s really there.',
    can: (z, t) => { const j = openJob(z, t), f = z.v.work?.faces[t]; return !j || !f || isScore(j) ? '' : f.known ? 'You could draw it with your eyes shut.' : undefined; },
    run: (z, t) => {
      const { w, c, rng } = z, j = openJob(z, t)!, f = work(w).faces[t], away = knows(w, j.hood) < 35; learn(w, j.hood, 6);
      const how = anew(c, 'v2:scout', SCOUT), eyes = away && rng.chance(0.25); if (eyes) noise(w, z.o, 'jobs', 3);
      const seen = eyes ? ' The barman asked if you were from the council. He\'ll remember you.' : '';
      if (f.seen < f.scenes.length) { const b = BEATS[f.scenes[f.seen++]], whom = castOf(w, j, b.key); return `${how} So that's one thing you know. ${helps(b.key).length ? `It'll want somebody for ${helps(b.key).slice(0, 2).join(', or ')}.` : 'It won\'t be a surprise now.'} ${whom ? `It's ${nm(whom)}, so you could go and see ${him(whom)} first.` : `You've written it down as “${b.title}”.`}${seen}`; }
      f.known = true; j.luck ??= rng.next();
      return `${how} There's nothing left to be surprised by. ${JOB[j.def].pay[1] > 0 ? j.luck > 0.66 ? 'And there\'s more in it than anybody told you.' : j.luck > 0.33 ? 'There\'s about as much in it as they said.' : 'There isn\'t as much in it as they said. There seldom is.' : 'You know what they want, and why.'}${seen}`;
    },
  },
  skip: { label: 'Let it go', hint: 'Somebody else may want it.', can: (z, t) => (z.v.work?.finds.some((f) => f.id === t) ? undefined : ''), run: (z, t) => { const x = work(z.w); x.finds = x.finds.filter((f) => f.id !== t); return ''; } },
});
/** Who would be useful when it happens. */
function helps(b: string): string[] { return [...new Set((BEATS[b]?.opts ?? []).flatMap((o) => [o.role ? ROLE_LABEL[o.role] : undefined, o.skill ? LEAN[o.skill] : undefined]))].filter((s): s is string => !!s); }

// ------------------------------------------------------------------ the page

/** Whose toes, and whose side: how the city would take it. */
function moves(w: World, job: Job, f: Face): string[] {
  const out: string[] = [], g = groundOf(w, job.hood, job.outfit), foes = (id: number) => w.wars.filter((x) => x.ended === undefined && (x.a === id || x.b === id)).map((x) => w.outfits[x.a === id ? x.b : x.a]).filter((o) => o && !o.dissolved);
  const hit = f.whose === 'crooks' ? Object.values(w.outfits).find((o) => o.boss === f.loser && !o.dissolved) : undefined;
  if (hit) { const e = foes(hit.id)[0]; out.push(e ? `${cap(hit.name)} are at war with ${e.name}, who'd be glad to hear of it.` : `${cap(hit.name)} will want to know who.`); }
  if (g && g !== hit) { const e = foes(g.id)[0]; out.push(`It's ${g.name}'s ground${e ? `, and they're busy with ${e.name}` : '. They\'d expect to be asked'}.`); }
  out.push(...pushLines(w, job, f));
  if (f.whose === 'own') out.push('If it gets about, you\'ll have to walk down that street every morning.');
  return out;
}
export function faceView(w: World, job: Job) {
  const f = work(w).faces[job.id]; if (!f) return undefined;
  const by = P(w, f.by), loser = P(w, f.loser), x = wantOf(f), home = isHome(w, job.hood);
  const k = kindOf(JOB[job.def]);
  return {
    night: k === 'quick' ? undefined : { label: NIGHT[k].label, tip: NIGHT[k].tip, line: NIGHT[k].line }, asked: f.asked && isAlive(P(w, f.asked.by)) ? f.asked.by : undefined,
    whose: f.whose, ...WHOSE[f.whose], by: isAlive(by) ? by.id : undefined, how: by && x && f.told !== undefined ? TOLD[f.told % TOLD.length].replace('{n}, {job},', jobOf(by).toLowerCase() === 'nothing' ? `${nm(by)}` : `${nm(by)}, ${jobOf(by).toLowerCase()},`) : undefined, wants: by && x ? about(by, x.line) : undefined,
    who: isAlive(loser) ? loser.id : undefined, firm: f.firm, days: Math.max(0, job.expires - w.day), home, know: Math.round(knows(w, job.hood)), knowWord: knowWord(knows(w, job.hood)), moves: moves(w, job, f),
    seen: f.scenes.slice(0, f.seen).map((k) => ({ title: BEATS[k].title, id: castOf(w, job, k)?.id, text: beatText(w, { ...job, beat: k, sure: undefined }).text.split('\n\n')[1] ?? '', helps: helps(k).slice(0, 3) })), more: f.scenes.length > f.seen, known: !!f.known,
  };
}
const findPlace = (w: World, f: WorkV2['finds'][number]) => newFind.place(w, f.lead);
export function heardView(z: Z) {
  const { w } = z, x = work(w);
  return {
    faces: Object.fromEntries(boardOf(w).flatMap((j) => { const f = faceView(w, j); return f ? [[j.id, { ...f, acts: offers(z, j.id, 'wk.scout', 'wh.see', 'out.go', 'up.send', 'up.word') }]] : []; })),
    finds: x.finds.map((f) => ({ id: f.id, ...newFind.show(w, f.lead), hood: w.hoods[f.hood].name, home: isHome(w, f.hood), knowWord: knowWord(knows(w, f.hood)), whose: f.whose, short: WHOSE[f.whose].short, tip2: WHOSE[f.whose].tip, by: isAlive(P(w, f.by)) ? f.by : undefined, days: Math.max(0, f.until - w.day), acts: offers(z, f.id, 'fd.go', 'wk.skip') })).sort((a, b) => a.days - b.days),
    look: offers(z, 0, 'wk.look'), looking: x.looking.map((l) => ({ hood: w.hoods[l.hood].name, days: Math.max(1, l.due - w.day) })), gone: [...x.gone].reverse().slice(0, 8),
    known: w.hoods.map((h) => ({ name: h.name, n: Math.round(knows(w, h.id)) })).filter((h) => h.n >= 15).sort((a, b) => b.n - a.n).slice(0, 10),
  };
}
export const heard: Part = {
  key: 'heard', day: daily,
  keep: (w) => { const x = v2(w).work; return x ? [...Object.values(x.faces).flatMap((f) => [f.by, f.loser, ...Object.values(f.cast ?? {})]), ...x.finds.map((f) => f.by)].filter((id): id is number => id !== undefined) : []; },
};
