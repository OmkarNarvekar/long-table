// Decisions put in front of the player. Two to four options; none obviously right; costs visible, outcomes not.
import { anew } from './again';
import { TRADE } from './data/trades';
import { specialities } from './trades';
import { directorHolds, directorPasses, directorShown, type Casting } from './director';
import { ears } from './ears';
import { fmtMonth, YEAR } from './calendar';
import type { Decision, DecisionOption, Delegation, Person, World } from './types';
import { ensureIndex, age, chron, closeKin, getRel, has, houseMembers, isAlive, kinLabel, nid, P, recompute, rel, remember, skill, type Ctx } from './world';
import { nm, he, his, him, He, His, first, numberWord, agree, yearOfDay, Cap, memoryLine, ownWords } from './text';
import { tidy } from './prose';
import { realKin } from './realkin';
import { offerMatch } from './matches';
import { heirLine } from './heirs';
import { misjudges } from './feared';

type Ctxt = Record<string, number | string>;

interface Spec extends Casting {
  title: (c: Ctx, x: Ctxt) => string;
  text: (c: Ctx, x: Ctxt) => string;
  options: (c: Ctx, x: Ctxt) => DecisionOption[];
  resolve: (c: Ctx, x: Ctxt, key: string) => string | void;
  auto?: (c: Ctx, x: Ctxt) => string;
}

const me = (c: Ctx) => c.w.people[c.w.player.charId];
const per = (c: Ctx, id: number | string | undefined) => (id === undefined ? undefined : c.w.people[Number(id)]);
/** The men who stood for a chair and did not get it, as the event was told them (a comma list of ids). */
const lostClaimants = (c: Ctx, x: Ctxt): Person[] => String(x.lost ?? '').split(',').filter((v) => v !== '').map((v) => c.w.people[Number(v)]).filter((q): q is Person => !!q && isAlive(q));

/** Which part of the business a decision belongs to, for the autopilot. */
const DOMAIN: Record<string, keyof Delegation> = {
  petition: 'table', propose_made: 'table',
  faction_demand: 'factions', faction_invite: 'factions',
  war: 'war', sitdown: 'war',
  commission_vote: 'commission',
  notice: 'notices', op_result: 'notices', racket_given: 'notices', promoted: 'notices', made: 'notices', new_boss: 'notices', test_result: 'notices', verdict_news: 'notices',
  election: 'seats', guard_offer: 'seats',
  case_known: 'law', law_trouble: 'law', witness: 'law', rat_sign: 'law', rat_found: 'law',
};
const DELEGATE_ROLE: Record<keyof Delegation, string> = { table: 'consigliere', street: 'underboss', war: 'underboss', commission: 'consigliere', factions: 'underboss', notices: '', seats: 'consigliere', law: 'consigliere' };

/** True when the player has handed this part of the business to their people (or the game is running itself). */
export function delegated(w: World, d: keyof Delegation): boolean { return !!w.player.auto || !!w.player.delegate?.[d]; }

/** Who answers for the player: the man in the seat if there is one, else the nearest thing to it. */
function standIn(c: Ctx, d: keyof Delegation): Person | undefined {
  const p = me(c);
  if (!p || p.outfitId === null) return undefined;
  const m = outfits.members(c.w, c.w.outfits[p.outfitId]).filter((x) => x.id !== p.id);
  const want = DELEGATE_ROLE[d];
  return m.find((x) => x.rank === want) ?? m.find((x) => x.rank === 'underboss') ?? m.find((x) => x.rank === 'consigliere') ?? m.filter((x) => x.rank === 'capo').sort((a, b) => b.standing - a.standing)[0];
}

/** What the player's people choose when the player is not in the room: the player's own temperament, applied sensibly. */
function delegateChoice(c: Ctx, kind: string, x: Ctxt, spec: Spec): string | undefined {
  const { w, rng } = c;
  const chooser = CHOOSERS[kind];
  if (chooser) return chooser(c, x) ?? (spec.auto ? spec.auto(c, x) : spec.options(c, x)[0]?.key);
  const p = me(c);
  const o = p?.outfitId !== null && p ? w.outfits[p.outfitId] : undefined;
  switch (kind) {
    case 'petition': {
      if (!o) return 'no';
      const pet = { kind: String(x.kind) as PetitionKind, a: Number(x.a), b: Number(x.b) >= 0 ? Number(x.b) : undefined, venue: Number(x.venue) >= 0 ? Number(x.venue) : undefined, amount: Number(x.amount) || undefined };
      return family.aiRuling(w, o, p, pet) ? 'yes' : 'no';
    }
    case 'propose_made': return booksOpenFor(c) ? 'propose' : 'wait';
    case 'faction_invite': return 'decline';
    case 'faction_demand': {
      const f = w.factions.find((y) => y.id === Number(x.faction));
      if (!f || !o) return 'refuse';
      const said = family.aiAnswer(w, p, f, family.factionStrength(w, o, f), rng.next());
      // a stand-in can give away a good deal, but not the chair
      return f.demand === 'step_aside' && said === 'concede' ? 'refuse' : said;
    }
    case 'war': {
      if (p.rank !== 'boss') return 'ok';
      const war = w.wars.find((y) => y.id === Number(x.war));
      const other = war && o ? w.outfits[war.a === o.id ? war.b : war.a] : undefined;
      if (!o || !other) return 'mattresses';
      const ratio = family.outfitStrength(w, o) / Math.max(1, family.outfitStrength(w, other));
      return ratio >= 1.1 ? 'hit' : ratio >= 0.8 ? 'mattresses' : 'talk';
    }
    case 'sitdown': {
      const war = w.wars.find((y) => y.id === Number(x.war));
      if (!war || !o) return 'peace';
      const mine = war.a === o.id ? war.losses.a : war.losses.b, theirs = war.a === o.id ? war.losses.b : war.losses.a;
      return mine > theirs || (w.day - war.started) > 365 || !has(p, 'vengeful') ? 'peace' : 'refuse';
    }
    case 'election': {
      const e = (w.elections ?? []).find((y) => y.id === Number(x.election));
      if (!e || !o) return 'none';
      const pick = seats.preferredCandidateFor(w, e, o);
      return pick === undefined ? 'none' : `back_${pick}`;
    }
    case 'case_known': return (o?.heat ?? 0) > 45 ? 'quiet' : 'ignore';
    case 'law_trouble': return o && o.cash + o.clean > 12000 ? 'best' : o && o.cash + o.clean > 3000 ? 'local' : 'alone';
    case 'witness': return has(p, 'cruel') || has(p, 'vindictive') || has(p, 'hotblooded') ? 'kill' : 'family';
    case 'rat_sign': return 'watch';
    case 'rat_found': return has(p, 'merciful') ? 'away' : 'kill';
    case 'guard_offer': return 'yes';
    case 'commission_vote': {
      if (!o) return 'abstain';
      const pref = commission.prefer(c, JSON.parse(String(x.motion)), o, p);
      return pref > 0.8 ? 'aye' : pref < -0.8 ? 'nay' : 'abstain';
    }
  }
  return spec.auto ? spec.auto(c, x) : spec.options(c, x)[0]?.key;
}

/** Raise a decision for the player. In automatic (headless) play, or for a part of the business the player
 *  has delegated, it resolves at once and the chronicle records who answered. */
const EVENINGS = new Set(['gather_wedding', 'gather_wake', 'gather_table', 'gather_feast']);
export function raise(c: Ctx, kind: string, ctx: Ctxt, force = false) {
  const { w } = c;
  const spec = SPECS[kind];
  if (!spec) return;
  const pl = me(c);
  if (!pl && kind !== 'house_ended') return;
  if (w.player.auto) {
    const opts = spec.options(c, ctx);
    const key = spec.auto ? spec.auto(c, ctx) : opts[0]?.key;
    if (key) spec.resolve(c, ctx, key);
    return;
  }
  // away at the war: the family answers everything, and the letters wait in a shoebox for the soldier to come home
  if (isAlive(pl) && pl.away && pl.away.until > w.day && kind !== 'home_from_war') {
    const opts = spec.options(c, ctx);
    const key = spec.auto ? spec.auto(c, ctx) : opts.find((o) => !o.off)?.key;
    const title = spec.title(c, ctx);
    const out = key ? spec.resolve(c, ctx, key) : undefined;
    chron(w, { kind: 'delegated', text: `${title.replace(/[.!?]$/, '')}. You were overseas; your people dealt with it.${out ? ' ' + out : ''}`, people: [pl.id], houses: [w.player.houseId], weight: 1, public: false });
    return;
  }
  const dom = DOMAIN[kind];
  if (dom && w.player.delegate?.[dom] && isAlive(pl)) {
    const title = spec.title(c, ctx);
    const text = tidy(spec.text(c, ctx));
    let key = delegateChoice(c, kind, ctx, spec);
    const who = dom === 'notices' ? undefined : standIn(c, dom);
    // how good a man he put in the chair decides how often it is answered wrong; what could cost him the chair itself is left alone
    let badly = false;
    if (who && pl.rank === 'boss' && dom !== 'factions' && c.rng.chance(misjudges(w, who, pl))) {
      const other = spec.options(c, ctx).filter((o) => !o.off && o.key !== key);
      if (other.length) { key = c.rng.pick(other).key; badly = true; }
    }
    const opt = spec.options(c, ctx).find((o) => o.key === key);
    const out = key ? spec.resolve(c, ctx, key) : undefined;
    const said = opt && opt.key !== 'ok' ? optionWords(opt.label).text : '';
    const line = dom === 'notices'
      ? `${title.replace(/[.!?]$/, '')}. ${text.replace(/^[A-Z][a-z]+ \d{4}\. /, '')}`
      : `${title.replace(/[.!?]$/, '')}. ${who ? `${nm(who)} answered for you${badly ? ', and it was not the answer you would have given' : ''}` : 'Your people answered for you'}${said ? `: “${said}”` : ''}.${out ? ' ' + out : ''}`;
    chron(w, { kind: dom === 'notices' ? 'notice' : 'delegated', text: line, people: [pl.id, ...(who ? [who.id] : [])], houses: [w.player.houseId], weight: 1, public: false });
    return;
  }
  // he has said how he likes his evenings, and to stop asking: he goes, it is played his way, and he is shown how it went
  if (w.player.manner?.on && EVENINGS.has(kind) && isAlive(pl) && spec.options(c, ctx).some((o) => o.key === 'usual')) { spec.resolve(c, ctx, 'usual'); return; }
  // don't stack the same question twice
  if (w.pending.some((d) => d.kind === kind && JSON.stringify(d.ctx) === JSON.stringify(ctx))) return;
  // the Director keeps what can wait for a quieter morning; it is never dropped, and never changed
  if (!force && directorHolds(c, kind, ctx)) return;
  const say = (s: string) => ownWords(w, realKin(w, s));   // nobody in a letter is a relative the player hasn't got
  const d: Decision = { id: nid(w), day: w.day, kind, title: tidy(say(spec.title(c, ctx))), text: tidy(say(spec.text(c, ctx))), options: spec.options(c, ctx).map((o) => ({ ...o, label: say(o.label), ...(o.hint ? { hint: say(o.hint) } : {}) })), ctx };
  if (!directorPasses(w, d, spec)) return;
  w.pending.push(d);
  ears.letter?.(w, d);
  directorShown(w, kind);
}

/** When the player hands something over, whatever was waiting on their desk for it goes with it. */
export function sweepDelegated(c: Ctx) {
  const { w } = c;
  const moving = w.pending.filter((d) => DOMAIN[d.kind] && w.player.delegate?.[DOMAIN[d.kind]]);
  if (!moving.length) return;
  w.pending = w.pending.filter((d) => !moving.includes(d));
  for (const d of moving) raise(c, d.kind, d.ctx);
}

/** What an option says, for the paper: a spoken line, or (when the label is a stage direction in brackets) a thing done. */
export function optionWords(label: string): { say: boolean; text: string } {
  const unquote = (x: string) => x.trim().replace(/^["“]\s*/, '').replace(/\s*["”]$/, '');
  // a price or a note after the closing quote ("I will take the one." ($1,200)) is not part of what was said
  const s0 = label.trim().replace(/(["”])\s*\([^)]*\)$/, '$1');
  const spoken = /^["“]/.test(s0);
  const s = unquote(s0);
  const m = /^\(([^)]*)\)\s*([\s\S]*)$/.exec(s);
  if (!m) return { say: true, text: s };
  const [, tag, rest] = m;
  if (spoken || /^(Cunning|Nerve|Acumen|Presence|Discretion)\b/.test(tag)) return { say: true, text: unquote(rest) };
  return { say: false, text: unquote(rest) || tag.trim() };
}
/** How the paper writes up what the player chose. */
export function choiceLine(label: string): string {
  const { say, text } = optionWords(label), said = /[.!?…]$/.test(text) ? text : `${text}.`;
  return say ? `You answered, “${said}”` : `You chose to ${said.charAt(0).toLowerCase()}${said.slice(1)}`;
}
/** True when the paper has run these words lately, so a report is not printed twice. */
function printed(w: World, body: string): boolean {
  const key = body.slice(0, 50);
  for (let i = w.chronicle.length - 1; i >= 0 && i > w.chronicle.length - 80; i--) {
    const e = w.chronicle[i];
    if (w.day - e.day > 5) break;
    if (e.text.includes(key)) return true;
  }
  return false;
}

export function resolveDecision(c: Ctx, id: number, key: string): string | void {
  const { w } = c;
  const d = w.pending.find((x) => x.id === id);
  if (!d) return;
  w.pending = w.pending.filter((x) => x.id !== id);
  const spec = SPECS[d.kind];
  const raw0 = spec?.resolve(c, d.ctx, key);
  const out = typeof raw0 === 'string' ? tidy(ownWords(w, realKin(w, raw0))) : raw0;
  if (typeof out === 'string') ears.answer?.(w, d, out);
  const opt = d.options.find((o) => o.key === key);
  if (opt && d.kind !== 'succession') {
    const head = d.title.replace(/[.!?]$/, '');
    const who = { people: [w.player.charId], houses: [w.player.houseId], weight: 1, public: false };
    if (d.options.length > 1) {
      chron(w, { kind: 'choice', text: `${head}. ${choiceLine(opt.label)}${out ? ' ' + out : ''}`, ...who });
    } else {
      // a letter with one button asks nothing, so there is no answer to write down. News goes in the paper as news, the same
      // way it does when the player has handed notices to the family; a scene with nothing to report goes in no paper at all
      const news = DOMAIN[d.kind] === 'notices' ? d.text.replace(/^[A-Z][a-z]+ \d{4}\. /, '') : '';
      const body = [news, typeof out === 'string' ? out : ''].filter(Boolean).join(' ');
      if (body && !printed(w, body)) chron(w, { kind: 'notice', text: `${head}. ${body}`, ...who });
    }
  }
  return out;
}

// lazy imports to avoid cycles at module-evaluation time
import * as acts from './acts';
import * as family from './family';
import * as ops from './ops';
import * as outfits from './outfits';
import * as commission from './commission';
import * as table from './table';
import { RACKETS } from './data/rackets';
import type { PetitionKind } from './family';
import * as schemes from './schemes';
import * as hostility from './hostility';
import * as favours from './favours';
import * as precautions from './precautions';
import * as seats from './seats';
import * as law from './law';
import * as informants from './informants';
import { noteKilling } from './knows';
import * as prison from './prison';
import { performTelling, letStoryRest } from './memory';
import * as variety from './variety';

const months = (c: Ctx) => fmtMonth(c.w.day);
const opt = (key: string, label: string, hint?: string, req?: string): DecisionOption => ({ key, label, hint, req });

const SPECS: Record<string, Spec> = {
  kin_killed: {
    title: (c, x) => `${per(c, x.victim)!.first} is dead`,
    text: (c, x) => {
      const v = per(c, x.victim)!, b = per(c, x.believed), p = me(c);
      const kin = kinLabel(c.w, p, v);
      return `${months(c)}. They brought ${nm(v)} home ${c.rng.pick(['under a sheet from the pier', 'in the back of a florist\'s van, with the lilies', 'from the morgue on First Avenue, in a suit somebody else had picked out'])}. ${kin ? `${Cap(his(p))} ${kin}.` : ''} ${v.first} was ${age(c.w, v)}.\n\nThe wake is loud, the way wakes are. The women sit with the body and cry in shifts, an aunt keeps count of who sent flowers and who only sent a card, and the men stand in the kitchen with their hats on, eating the sandwiches. ${b && b.id !== p.id ? `In the kitchen they are saying one name, and saying it low: ${nm(b)}.` : 'In the kitchen nobody will say a name, and they talk louder about the weather to cover it.'}`;
    },
    options: (c, x) => {
      const p = me(c), b = per(c, x.believed);
      const o = [] as DecisionOption[];
      if (b && b.id !== p.id && isAlive(b)) o.push(opt('swear', `"On ${his(per(c, x.victim)!)} coffin, I swear it. ${b.first} ${b.last} pays."`, `${nm(b)} becomes your nemesis. The family will remember you said it.`));
      if (skill(p, 'cunning') >= 8) o.push(opt('find', '"Every man in that kitchen has a name. Let me find out whose is right."', 'Cunning. Takes weeks; the street is not always right.', 'Cunning 8'));
      if (b && isAlive(b)) o.push(opt('sitdown', `"Get the old men to set a table with the ${c.w.houses[b.houseId].name}s. We talk money before we talk blood."`, 'Blood money and a debt instead of more blood. Some will call it weakness.'));
      o.push(opt('bury', `"We bury ${him(per(c, x.victim)!)} Thursday. Nobody says a word."`, 'The family will notice what you did not say.'));
      return o;
    },
    auto: (c, x) => (per(c, x.believed) && has(me(c), 'forgiving') ? 'sitdown' : 'swear'),
    resolve: (c, x, k) => {
      const { w, rng } = c; const p = me(c); const b = per(c, x.believed); const v = per(c, x.victim)!;
      if (k === 'swear' && b && isAlive(b)) {
        hostility.swearVendetta(c, p, b, hostility.definingMemory(w, p.id, b.id));
        for (const m of houseMembers(w, p.houseId)) if (m.id !== p.id && age(w, m) >= 8) remember(w, m.id, b.id, { kind: 'wound', act: 'killed_kin', w: 20, victim: v.id });
        return `${p.first} swore it on the coffin lid, in front of the whole family, and one of the aunts started to wail.`;
      }
      if (k === 'find') {
        const d = w.deeds.find((dd) => dd.id === Number(x.deed));
        if (!d) return 'Nobody you asked knew anything, or nobody you asked would say.';
        const ok = rng.chance(0.3 + skill(p, 'cunning') * 0.03);
        if (!ok) return 'Weeks of questions, a lot of free drinks, and nothing you could stand up in front of a priest. The street\'s version stands.';
        d.known[p.id] = d.actor;
        const truth = w.people[d.actor];
        if (b && truth.id !== b.id) {
          const r = getRel(w, p.id, b.id);
          if (r) { r.mems = r.mems.filter((m) => m.deed !== d.id); recompute(r); }
          remember(w, p.id, truth.id, { kind: 'wound', act: 'killed_kin', w: 80, victim: v.id, deed: d.id });
          w.metrics.wrongBeliefs = Math.max(0, w.metrics.wrongBeliefs);
          return `It was ${nm(truth)}, and ${nm(b)} had nothing to do with it. The street had it wrong. So did you, at the top of your voice, in the kitchen.`;
        }
        remember(w, p.id, truth.id, { kind: 'wound', act: 'killed_kin', w: 20, victim: v.id, deed: d.id });
        return `It was ${nm(truth)}. You have the name now from a man who saw it, and you can stop guessing.`;
      }
      if (k === 'sitdown' && b && isAlive(b)) {
        const head = per(c, w.houses[b.houseId].head) ?? b;
        const accept = rng.chance(0.4 + (has(head, 'merciful') ? 0.2 : 0) + (has(head, 'proud') ? -0.2 : 0));
        if (!accept) { remember(w, p.id, head.id, { kind: 'humiliation', act: 'slapped_public', w: 20, witnesses: 4 }); return `${nm(head)} would not come to the table. The refusal came by a boy of about fourteen, who had it by heart and was chewing gum.`; }
        favours.grantFavour(c, head, p, 'large', `paid him blood money for ${nm(v)}`);
        const f = hostility.activeFeud(w, p.houseId, b.houseId);
        if (f) hostility.endFeud(c, f, 'sitdown', `${nm(p)} and ${nm(head)} sat down over ${nm(v)}'s death. Money changed hands, and a promise neither of them liked.`);
        acts.reconcile(c, p, head, 'in a priest\'s study');
        return 'You paid, and the debt is in the book now. At the next Sunday dinner two of your uncles ate with their eyes on their plates.';
      }
      for (const m of houseMembers(w, p.houseId)) if (m.id !== p.id && has(m, 'proud')) remember(w, m.id, p.id, { kind: 'slight', act: 'insulted', w: 6 });
      return `The family buried ${him(v)} on a Thursday, in the rain, and half the street came back for the lunch. You said the prayers and nothing else. An aunt told your mother you had no feelings.`;
    },
  },

  survived_attempt: {
    title: () => 'Someone tried',
    text: (c, x) => { const b = per(c, x.believed); return `${months(c)}. There is still glass from the car window in your collar, and your ears have not stopped ringing. The man at the garage says he has never seen a door look like that. ${b && b.id !== me(c).id ? `Everybody you trust says the same name, and says it before you ask: ${nm(b)}.` : 'Nobody can tell you who sent them. Everybody has a theory, and no two match.'}`; },
    options: (c, x) => {
      const b = per(c, x.believed); const o: DecisionOption[] = [];
      if (b && isAlive(b) && b.id !== me(c).id) o.push(opt('hit', `"${b.first} ${b.last}? Then ${b.first} ${b.last} goes in the ground. This week."`, 'A murder plot, already half in motion. Your men are angry enough.'));
      o.push(opt('dig', '"Somebody paid for that. I want the name and the receipt."', 'Cunning. You may learn it was not who they say.'));
      o.push(opt('brave', '"Sunday I walk to Mass, front door, good hat, like nothing happened."', 'Presence. The street respects a man who is not afraid. Or buries him.'));
      return o;
    },
    auto: (c, x) => (per(c, x.believed) ? 'hit' : 'brave'),
    resolve: (c, x, k) => {
      const { w, rng } = c; const p = me(c); const b = per(c, x.believed);
      if (k === 'hit' && b && isAlive(b)) { const s = schemes.startScheme(c, 'murder', p, b, 'answer'); s.progress = 45; return 'The boys are already asking which barber he uses, and when.'; }
      if (k === 'dig') {
        const d = w.deeds.find((dd) => dd.id === Number(x.deed));
        if (d && rng.chance(0.3 + skill(p, 'cunning') * 0.03)) { d.known[p.id] = d.actor; const t = w.people[d.actor]; remember(w, p.id, t.id, { kind: 'wound', act: 'tried_to_kill', w: 50 }); return `It was ${nm(t)}. You write the name on a matchbook, then burn the matchbook.`; }
        return 'Hired men from out of town, two brothers from Albany, who have gone back to Albany. Nobody will tell you who bought them.';
      }
      p.rep.menace += 4; p.standing = Math.min(100, p.standing + 4);
      return `${first(p)} walked to Mass in the good hat and sat in the third row with ${his(p)} back to the door. The priest, who had heard, preached on the lilies of the field and kept looking at ${him(p)}.`;
    },
  },

  beaten: {
    title: (c, x) => `${per(c, x.by)!.first} ${per(c, x.by)!.last}'s men`,
    text: (c, x) => `${months(c)}. ${variety.beatenText(c.w, me(c), per(c, x.by)!)}`,
    options: (c, x) => {
      const by = per(c, x.by)!; const p = me(c); const boss = p.outfitId !== null ? per(c, c.w.outfits[p.outfitId]?.boss) : undefined;
      const o = [opt('answer', '"We answer it. Same coin, same place."', `${by.first}'s ribs, for yours. It will not end there.`)];
      if (boss && boss.id !== by.id && isAlive(boss)) o.push(opt('boss', `"This goes to ${boss.first} ${boss.last}. That is what ${he(boss)} is for."`, 'The boss settles disputes. He also remembers who needed him to.'));
      o.push(opt('swallow', '"Nothing. I go to work Monday."', 'Nothing happens. People see that nothing happens.'));
      return o;
    },
    auto: () => 'answer',
    resolve: (c, x, k) => {
      const { w } = c; const p = me(c); const by = per(c, x.by)!;
      if (k === 'answer' && isAlive(by)) { schemes.startScheme(c, 'beating', p, by, 'answer'); return 'Your boys are already looking for him. One of them brought a tyre iron, for conversation.'; }
      if (k === 'boss') {
        const boss = per(c, w.outfits[p.outfitId!]?.boss)!;
        if (by.outfitId === p.outfitId) { remember(w, by.id, boss.id, { kind: 'humiliation', act: 'slapped_public', w: 15, witnesses: 5 }); favours.grantFavour(c, boss, p, 'small', `made ${nm(by)} apologise to him at the table`); return `${boss.first} made ${by.first} apologise at the table, in front of the soup. ${by.first} said the words like ${he(by)} was paying for each one. ${by.first} will remember who made ${him(by)}.`; }
        favours.grantFavour(c, boss, p, 'small', `got him an apology out of ${w.outfits[by.outfitId ?? -1]?.name ?? 'another outfit'}`);
        return `${boss.first} made one short phone call, and the other side sent an apology and a ham. You owe ${him(boss)} now, too.`;
      }
      p.standing = Math.max(0, p.standing - 4);
      return 'You went back to work Monday with the bruises still yellow. Everybody was very interested in their own shoes.';
    },
  },

  insulted: {
    title: (c, x) => `${per(c, x.by)!.first} ${per(c, x.by)!.last}, in public`,
    text: (c, x) => { const by = per(c, x.by)!; return `${months(c)}. ${variety.insultText(c.w, by, String(x.place), Number(x.n))}`; },
    options: (c) => {
      const p = me(c);
      const o = [
        opt('pass', '"Let it go. He is drunk."', 'Nothing will happen tonight. Everyone in the room will remember that nothing happened.'),
        opt('answer', '"Say that again. Go on. Say it again."', `Nerve ${skill(p, 'nerve')}. You may win the room, or end up on the floor.`),
        opt('remember', '"Smile. Remember the date."', 'Say nothing. Carry it. It will weigh more for being carried.'),
      ];
      if (skill(p, 'cunning') >= 10) o.push(opt('ruin', '"(Cunning) Funny man. I wonder what his wife knows."', 'Start digging. A slow answer, and a worse one.', 'Cunning 10'));
      return o;
    },
    auto: (c) => (has(me(c), 'hotblooded') ? 'answer' : 'remember'),
    resolve: (c, x, k) => {
      const { w, rng } = c; const p = me(c); const by = per(c, x.by)!;
      if (!isAlive(by)) return;
      if (k === 'answer') {
        if (rng.chance(0.35 + (skill(p, 'nerve') - skill(by, 'nerve')) * 0.04)) { acts.slap(c, p, by); p.standing += 3; return `${first(p)} hit him once, and he went down and took a chair with him. The room started talking again, all at once, every man with his own version of who swung first.`; }
        acts.beating(c, by, p); return 'It went badly. You counted the ceiling lights from the floor while somebody helped you with your coat.';
      }
      if (k === 'remember') { const r = rel(w, p.id, by.id); for (const m of r.mems) if (m.act === 'slapped_public' && m.day === w.day) { m.w *= 1.6; m.w0 = m.w; } recompute(r); return 'You smiled, and bought the next round yourself. He did not understand the smile. He will.'; }
      if (k === 'ruin') { schemes.startScheme(c, 'ruin', p, by, 'the slap', { noRecruit: true }); return 'You have started asking questions, quietly, of people who owe you a favour or a dollar.'; }
      p.standing = Math.max(0, p.standing - 3);
      for (const m of houseMembers(w, p.houseId)) if (m.id !== p.id && has(m, 'proud')) remember(w, m.id, p.id, { kind: 'slight', act: 'insulted', w: 5 });
      return 'You let it pass. Two men at the bar said you were a gentleman. Three said something else.';
    },
  },

  betrayed_spouse: {
    title: (c, x) => `${per(c, x.spouse)!.first} and ${per(c, x.lover)!.first}`,
    text: (c, x) => { const s = per(c, x.spouse)!, l = per(c, x.lover)!; return `${months(c)}. Somebody's cousin saw them. Of course somebody's cousin saw them. You know about ${nm(s)} and ${nm(l)}, you have known since yesterday, and you have not eaten since. ${s.first} does not yet know that you know.`; },
    options: (c, x) => { const l = per(c, x.lover)!; return [
      opt('kill', `"${l.first} ${l.last} doesn't see Easter."`, 'A murder plot. The neighbourhood will know why.'),
      opt('confront', '"Put them in a room together. I want to watch their faces."', 'Ugly and loud, and then it is over. Maybe.'),
      opt('silent', '"Say nothing. For the children."', 'You will carry it. They will not know you carry it.'),
    ]; },
    auto: (c) => (has(me(c), 'hotblooded') || has(me(c), 'vindictive') ? 'kill' : 'silent'),
    resolve: (c, x, k) => {
      const { w } = c; const p = me(c); const l = per(c, x.lover)!; const s = per(c, x.spouse)!;
      if (k === 'kill' && isAlive(l)) { schemes.startScheme(c, 'murder', p, l, 'the affair'); return `You have asked a friend to find out where ${he(l)} drinks.`; }
      if (k === 'confront') { if (isAlive(l)) acts.slap(c, p, l); remember(w, s.id, p.id, { kind: 'slight', act: 'insulted', w: 10 }); return 'The windows were open. The whole street heard, and by noon the baker had it in three versions, all of them worse.'; }
      return 'Supper was on the table at six, as always. You ate the veal. You tasted nothing, and said it was good.';
    },
  },

  affair_found: {
    title: () => 'Found out',
    text: (c, x) => `${months(c)}. ${nm(per(c, x.spouse))} knows. ${He(per(c, x.spouse)!)} has not said a word to you in four days. Your supper is on the table at the usual hour, and nobody sits with you while you eat it.`,
    options: () => [opt('beg', '"I was a fool. Tell me what it costs."', 'Pride, for peace at home.'), opt('deny', '"It is lies. Whoever told you, it is lies."', 'Cunning. If it works it works.'), opt('nothing', '"Say nothing and keep your head down."', '')],
    auto: () => 'beg',
    resolve: (c, x, k) => {
      const { w, rng } = c; const p = me(c); const s = per(c, x.spouse)!;
      const r = rel(w, s.id, p.id);
      if (k === 'beg') { for (const m of r.mems) if (m.act === 'affair_spouse') m.w *= 0.6; recompute(r); return 'There were flowers from a cart on the corner, then a long silence, then supper. You paid for the flowers twice, once at the cart and once at the table.'; }
      if (k === 'deny' && rng.chance(0.2 + skill(p, 'cunning') * 0.03)) { for (const m of r.mems) if (m.act === 'affair_spouse') m.w *= 0.3; recompute(r); return `${He(s)} half believes you. Half is enough.`; }
      return 'It did not blow over. It went underground, the way a bad tooth does, and it will come up at Christmas.';
    },
  },

  romance_found: {
    title: (c, x) => `${first(per(c, x.lover))} and you, found out`,
    text: (c, x) => {
      const l = per(c, x.lover)!, k = per(c, x.kin);
      return `${months(c)}. It is out. ${k ? `${nm(k)} knows` : 'The family knows'} about you and ${first(l)}${Number(x.pub) ? ', and by now so does half the neighbourhood, with improvements' : ''}. ${k ? `${He(k)} has not said a word to you, and passed you the bread all through Sunday dinner without once looking up.` : 'Your mother has started lighting candles.'}`;
    },
    options: () => [
      opt('marry', '"I will go to the father myself. Hat in my hand, shoes shined."', 'Do it properly, while it can still be made into a marriage. Standing and presence decide it.'),
      opt('end', '"It is over. I will send word by somebody who can keep their mouth shut."', 'Pride, for peace. It will cost some of both.'),
      opt('brazen', '(Nerve) "I will say it to their faces. On their own front step."', 'If you carry it they will respect the nerve. If you do not, you will carry something else home.'),
    ],
    auto: () => 'end',
    resolve: (c, x, k) => {
      const { w, rng } = c; const p = me(c); const l = per(c, x.lover)!;
      if (!isAlive(l)) return 'There is nobody left to answer for it.';
      const her = p.sex === 'f' ? p : l;
      const men = closeKin(w, her).filter((m) => isAlive(m) && m.sex === 'm' && m.id !== p.id && m.id !== l.id && age(w, m) >= 16);
      const soften = (f: number) => { for (const m of men) { const r = rel(w, m.id, p.id); for (const mem of r.mems) if (mem.act === 'courted_my_daughter') mem.w *= f; recompute(r); } };
      if (k === 'marry') {
        const e = isAlive(P(w, her.father)) ? P(w, her.father) : men[0];
        const f = e ? rel(w, e.id, p.id).f : { affection: 0, respect: 0, fear: 0, trust: 0 };
        const score = f.affection * 0.4 + f.respect * 0.4 + p.standing * 0.3 + skill(p, 'presence') + (hostility.activeFeud(w, p.houseId, her.houseId) ? -10 : 0) + (Number(x.pub) ? 6 : 0) + rng.gauss() * 10;
        const free = !isAlive(P(w, p.spouse)) && !isAlive(P(w, l.spouse));
        if (free && score > 8) {
          const [g, b] = p.sex === 'm' ? [p, l] : [l, p];
          lifeWedding(c, g, b);
          return `${e ? nm(e) : 'The family'} heard you out in the front room with the door shut and a plate of untouched biscotti between you. The answer was yes in the end, and not warmly. The banns will be read on Sunday. At the wedding nobody will say a word to you that is not a toast, and the toasts will be long.`;
        }
        if (e) remember(w, p.id, e.id, { kind: 'humiliation', act: 'refused_hand', w: 8 });
        return `${e ? nm(e) : 'The family'} heard you out, and said no, and offered you coffee on the way out. That was worse. The door is closed for now. Closed is not locked, and nobody is handing you the key.`;
      }
      if (k === 'brazen') {
        if (rng.chance(Math.max(0.1, Math.min(0.85, 0.35 + (skill(p, 'nerve') - 8) * 0.04 + p.standing / 300)))) {
          soften(0.4);
          for (const m of men) remember(w, m.id, p.id, { kind: 'esteem', act: 'stood_by_her', w: 6 });
          return `You went to the house yourself, in daylight, with your hat in your hand, and said it to their faces. Nobody offered you a chair. Nobody put a hand on you either, which you had been counting on less than you let on, and when you left the old man said to the others that at least the boy had come.`;
        }
        p.health = Math.max(10, p.health - 15);
        for (const m of men) remember(w, p.id, m.id, { kind: 'humiliation', act: 'beaten_at_door', w: 9, witnesses: 6 });
        return `You said it on their step. They heard you out. Then two of them put you on the pavement, and the whole street leaned out of its windows to watch. You will walk funny for a week, and you will remember which brother kicked.`;
      }
      soften(0.5);
      p.rep.honour = Math.max(0, p.rep.honour - 2);
      return `You sent word that it was over, by a woman they trust. It was received. Nothing was sent back, and in that family nothing sent back means yes. It will be a long time before anybody forgets, and longer before the aunts stop bringing it up.`;
    },
  },

  skim_found: {
    title: (c, x) => `${per(c, x.boss)!.first} ${per(c, x.boss)!.last} knows`,
    text: (c, x) => `${months(c)}. A man you know from the club leans in over the cards and says ${nm(per(c, x.boss))} has been counting your envelopes twice. Twice! ${He(per(c, x.boss)!)} has not said a word to you about it. You would pay a hundred dollars to be shouted at.`,
    options: (c) => { const o = [opt('repay', '"Here. What was short, and the same again on top."', 'Costs $1,500. Buys some of the trust back.'), opt('wait', '"I say nothing. Maybe he forgets."', 'Maybe he will let it go. Maybe.')]; if (skill(me(c), 'cunning') >= 11) o.push(opt('blame', '"(Cunning) Somebody on the crew has been dipping, boss. I have been meaning to say."', 'Someone else will pay for it. You will know who.', 'Cunning 11')); return o; },
    auto: () => 'repay',
    resolve: (c, x, k) => {
      const { w, rng } = c; const p = me(c); const boss = per(c, x.boss)!;
      const r = rel(w, boss.id, p.id);
      if (k === 'repay') { p.wealth -= 1500; for (const m of r.mems) if (m.act === 'skimmed') m.w *= 0.4; recompute(r); return `${boss.first} put the envelope in ${his(boss)} coat without counting it, and asked after your mother.`; }
      if (k === 'blame') {
        const cands = houseMembers(w, -1);
        void cands;
        const crew = Object.values(w.people).filter((q) => isAlive(q) && q.outfitId === p.outfitId && q.rank === 'soldier' && q.id !== p.id);
        const scape = crew.length ? rng.pick(crew) : undefined;
        if (scape && rng.chance(0.3 + skill(p, 'cunning') * 0.03)) { for (const m of r.mems) if (m.act === 'skimmed') { m.subject = scape.id; } r.mems = r.mems.filter((m) => m.act !== 'skimmed'); recompute(r); remember(w, boss.id, scape.id, { kind: 'betrayal', act: 'skimmed', w: 40 }); return `${nm(scape)} got the blame and swore on ${his(scape)} mother's grave. Nobody listened.`; }
        remember(w, boss.id, p.id, { kind: 'betrayal', act: 'skimmed', w: 25 });
        return 'It did not work. Nobody on the crew would have it, and the boss did not laugh. It made it worse.';
      }
      return 'You waited. Every time the phone rang you counted to three before you picked it up.';
    },
  },

  plot_found: {
    title: (c, x) => `${per(c, x.plotter)!.first} ${per(c, x.plotter)!.last} is asking about you`,
    text: (c, x) => { const pl = per(c, x.plotter)!; return `${months(c)}. Which barber. Which church. What time you leave the house, and by which door. ${nm(pl)} has been asking around the neighbourhood, over coffee, like it was nothing. Men who ask those questions are not planning a surprise party.`; },
    options: (c, x) => { const pl = per(c, x.plotter)!; const p = me(c); const boss = p.outfitId !== null ? per(c, c.w.outfits[p.outfitId]?.boss) : undefined;
      const o = [opt('first', `"Get to ${pl.first} first."`, 'A murder plot, already well along.'), opt('confront', '"Sit him down. Let him say it to my face."', 'Presence. It may end it. It may tell him to hurry.')];
      if (boss && isAlive(boss) && boss.id !== pl.id) o.push(opt('boss', `"I am going to see ${boss.first} ${boss.last}. Today."`, 'Protection, and a debt.'));
      o.push(opt('leave', '"I have an aunt upstate. I will visit her. A long visit."', 'Out of reach. Out of sight. Out of mind, at the table.'));
      return o; },
    auto: (c) => (skill(me(c), 'nerve') >= 9 ? 'first' : 'leave'),
    resolve: (c, x, k) => resolvePlotAgainst(c, per(c, x.plotter)!, k),
  },

  warned_of_plot: {
    title: (c, x) => `${per(c, x.informer)!.first} came to you`,
    text: (c, x) => { const pl = per(c, x.plotter)!, inf = per(c, x.informer)!; return `${months(c)}. The knock comes after midnight, soft, the way a man knocks who does not want the neighbours up. It is ${nm(inf)}, with ${his(inf)} hat in ${his(inf)} hands, wringing it like a wet towel. ${nm(pl)} means to kill you. ${inf.first} was asked to help. ${He(inf)} came to you instead.\n\nYou owe ${him(inf)} now. Make it a good one, because you will be paying on it for the rest of your life.`; },
    options: (c, x) => SPECS.plot_found.options(c, x),
    auto: (c) => (skill(me(c), 'nerve') >= 9 ? 'first' : 'boss'),
    resolve: (c, x, k) => { favours.grantFavour(c, per(c, x.informer)!, me(c), 'life', 'warned him of a plot against his life'); return resolvePlotAgainst(c, per(c, x.plotter)!, k); },
  },

  plot_betrayed: {
    title: (c, x) => `${per(c, x.informer)!.first} talked`,
    text: (c, x) => { const inf = per(c, x.informer)!, t = per(c, x.target)!; return `${months(c)}. ${nm(t)} knows what you were planning. ${He(t)} even knows the day. Only one man could have told ${him(t)}, and it was ${nm(inf)}, who shook your hand at the club last week and asked after your mother.`; },
    options: (c, x) => { const inf = per(c, x.informer)!; return [opt('kill', `"${inf.first} first. Then the rest."`, 'A murder plot against the man who sold you.'), opt('peace', `"I am going to ${per(c, x.target)!.first} with my hat in my hand, before it is too late."`, 'Swallow it. Maybe live.'), opt('low', '"I am sick. I am in bed. Tell them I am very sick."', 'Go quiet and wait to see who comes.')]; },
    auto: () => 'kill',
    resolve: (c, x, k) => {
      const p = me(c); const inf = per(c, x.informer)!; const t = per(c, x.target)!;
      if (k === 'kill' && isAlive(inf)) { schemes.startScheme(c, 'murder', p, inf, 'he talked'); return `Next time you will be more careful who you ask. ${inf.first} will not be around to see it.`; }
      if (k === 'peace' && isAlive(t)) { const back = c.rng.chance(0.4); if (back) { acts.reconcile(c, p, t, 'at a christening'); return 'It held, for now. You shook hands in front of the priest, and both of you smiled with your teeth.'; } return `${t.first} was out, said the boy at the door, and the boy was sweating.`; }
      return 'You lay low. You did not shave for three days and you slept with the lamp on.';
    },
  },

  asked_to_join: {
    title: (c, x) => `${per(c, x.owner)!.first} ${per(c, x.owner)!.last} needs a man`,
    text: (c, x) => { const o = per(c, x.owner)!, t = per(c, x.target)!; const fav = Number(x.favour) >= 0; return `${months(c)}. ${nm(o)} walks you twice around the block with a hand on your elbow before ${he(o)} says it. ${nm(t)}. ${He(o)} needs one more man ${c.rng.pick(['he can trust, which is a short list', 'who can drive and keep the radio off', 'who knows the street and the street\'s dogs'])}.${fav ? `\n\n${He(o)} reminds you, gently, of what your family owes ${him(o)}.` : ''}`; },
    options: (c, x) => { const t = per(c, x.target)!; return [opt('join', '"I\'m in. Say when."', 'You will be part of it, and of what follows.'), opt('refuse', '"Not this. Not me."', Number(x.favour) >= 0 ? 'Refusing a debt is a betrayal. It will be remembered.' : 'He will remember you said no.'), opt('warn', `"(Quietly) Warn ${t.first} ${t.last}."`, `${t.first} will owe you a life. ${per(c, x.owner)!.first} may find out.`)]; },
    auto: () => 'join',
    resolve: (c, x, k) => {
      const { w } = c; const p = me(c); const o = per(c, x.owner)!; const t = per(c, x.target)!;
      const s = w.schemes.find((ss) => ss.id === Number(x.scheme));
      const fav = w.favours.find((f) => f.id === Number(x.favour));
      if (k === 'join') { if (s && !s.done) s.accomplices.push(p.id); if (fav) favours.settleFavour(c, fav, true, p, o); remember(w, o.id, p.id, { kind: 'bond', act: 'friends', w: 12 }); return `You are in it now. ${o.first} squeezed your shoulder, and it hurt more than it needed to.`; }
      if (k === 'refuse') { if (fav) favours.settleFavour(c, fav, false, p, o); else remember(w, o.id, p.id, { kind: 'slight', act: 'refused_favour', w: 8 }); return `${o.first} said ${he(o)} understood, and bought you a drink to prove it. ${He(o)} did not.`; }
      if (s && isAlive(t)) { s.done = true; s.exposed = true; acts.warn(c, p, t, o); favours.grantFavour(c, p, t, 'life', 'warned him of a plot against his life'); if (c.rng.chance(0.35)) { remember(w, o.id, p.id, { kind: 'betrayal', act: 'gave_up_plot', w: 55 }); return `${t.first} knows, and ${o.first} has worked out how. ${He(o)} has stopped saying hello.`; } }
      return `${t.first} knows. ${o.first} does not know how, and is looking hard at everybody else.`;
    },
  },

  scheme_ready: {
    title: (c, x) => { const s = c.w.schemes.find((ss) => ss.id === Number(x.scheme)); return s ? schemes.describeScheme(c.w, s) : 'A plan'; },
    text: (c, x) => { const s = c.w.schemes.find((ss) => ss.id === Number(x.scheme)); const t = s ? per(c, s.target) : undefined; return `${months(c)}. ${variety.readyLine(c.w, Number(x.scheme))} ${t ? `You know where ${nm(t)} will be, and when.` : ''} ${s && s.accomplices.length ? `${s.accomplices.map((id) => c.w.people[id]?.first).filter(Boolean).join(' and ')} ${s.accomplices.length > 1 ? 'are' : 'is'} waiting for your word, and the coffee has gone cold.` : 'Nobody else knows. Not the priest, not your mother.'}`; },
    options: () => [opt('go', '"Do it."', 'It happens. What follows, follows.'), opt('wait', '"Not yet."', 'Every month you wait is a month it can leak.'), opt('cancel', '"Call it off."', 'Those who were ready will wonder why.')],
    auto: () => 'go',
    resolve: (c, x, k) => {
      const s = c.w.schemes.find((ss) => ss.id === Number(x.scheme));
      if (!s || s.done) return 'Too late.';
      if (k === 'go') { return schemes.executeScheme(c, s) || undefined; }
      if (k === 'cancel') { s.done = true; return 'It is off. The men put their coats back on and nobody looks at anybody.'; }
      s.progress = 90; return 'Not yet. You said it twice, the second time to yourself.';
    },
  },

  peace_offered: {
    title: (c, x) => `${per(c, x.from)!.first} ${per(c, x.from)!.last} wants to talk`,
    text: (c, x) => { const f = per(c, x.from)!; const m = hostility.definingMemory(c.w, me(c).id, f.id); return `${months(c)}. ${variety.peaceText(c.w, f)}${m ? `\n\nYou have not forgotten. ${memoryLine(c.w, me(c), m, true)}` : ''}`; },
    options: () => [opt('accept', '"Tell him I will come. Tell him I will bring the wine."', 'Grievances lighten. Not all of them.'), opt('refuse', '"Tell him I remember."', 'He will remember being refused.')],
    auto: () => 'accept',
    resolve: (c, x, k) => { const f = per(c, x.from)!; if (k === 'accept' && isAlive(f)) { acts.reconcile(c, me(c), f, 'in a priest\'s study'); return; } remember(c.w, f.id, me(c).id, { kind: 'slight', act: 'refused_favour', w: 10 }); return 'The priest took the message back, crossed himself, and went to find a drink.'; },
  },

  new_boss: {
    title: (c, x) => (Number(x.boss) === me(c).id ? 'The chair is yours' : `${per(c, x.boss)!.first} ${per(c, x.boss)!.last} takes the chair`),
    text: (c, x) => {
      const b = per(c, x.boss)!, d = per(c, x.dead)!;
      // the chair came to the player: nobody kisses anybody's ring but theirs
      if (b.id === me(c).id) {
        const lost = lostClaimants(c, x);
        const names = lost.map((l) => nm(l));
        const who = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
        return `${months(c)}. ${nm(d)} is in the ground, the lunch is eaten, and the table has given the chair to you. ${lost.length ? `${who} stood for it and lost, and shook your hand at the funeral with the right face on and a cold palm. ` : ''}Every man in the outfit is doing his arithmetic, and some of them are doing it out loud. You have the head of the table now, and everything that goes with it, including a chair that wobbles.`;
      }
      return `${months(c)}. ${nm(d)} is in the ground and ${nm(b)} sits at the head of the table, already complaining about the chair. Every man in the outfit is doing his arithmetic. So are you.`;
    },
    options: (c, x) => {
      if (Number(x.boss) === me(c).id) {
        const lost = lostClaimants(c, x);
        return [
          opt('mercy', '"Every man keeps his seat."', lost.length ? 'The men who stood against you will remember it. Some will call it weakness.' : 'The table will remember that you began with a quiet hand.'),
          opt('iron', '"Let them see who sits here."', 'They will think twice. They will also remember it.'),
          opt('quiet', '"Say nothing. Let the chair speak."', 'Nothing gained, nothing given.'),
        ];
      }
      return [opt('kiss', '"Kiss his ring."', 'A bond with the new boss. Some will call it fast.'), opt('distance', '"I will see which way the wind blows."', 'Nothing gained, nothing given.'), ...(c.rng.chance(1) && skill(me(c), 'presence') >= 12 ? [opt('speak', '"(Presence) Speak for him at the table."', 'He will remember who spoke first.', 'Presence 12')] : [])];
    },
    auto: (c, x) => (Number(x.boss) === me(c).id ? 'mercy' : 'kiss'),
    resolve: (c, x, k) => {
      const b = per(c, x.boss)!; const p = me(c);
      if (b.id === p.id) {
        const lost = lostClaimants(c, x);
        if (k === 'mercy') for (const l of lost) remember(c.w, l.id, p.id, { kind: 'esteem', act: 'kept_his_seat', w: 8 });
        if (k === 'iron') for (const l of lost) remember(c.w, l.id, p.id, { kind: 'dread', act: 'laid_down_the_law', w: 10 });
        return;
      }
      if (k === 'kiss') { remember(c.w, b.id, p.id, { kind: 'esteem', act: 'spoke_for', w: 8 }); remember(c.w, p.id, b.id, { kind: 'bond', act: 'friends', w: 6 }); }
      if (k === 'speak') { remember(c.w, b.id, p.id, { kind: 'debt', act: 'spoke_for', w: 18 }); p.standing += 5; }
    },
  },

  promoted: {
    title: (_c, x) => `Made ${x.seat}`,
    text: (c, x) => `${months(c)}. They told you at the table, in front of everybody, between the pasta and the fruit. ${Cap(String(x.seat))}. Men who would not look at you last year are buying you coffee, and one of them wants to ask about his cousin.`,
    options: () => [opt('ok', '"Thank him, and mean it."')],
    resolve: () => undefined,
  },
  made: {
    title: () => 'The oath',
    text: (c, x) => {
      const p = me(c), spoke = per(c, x.spoke);
      const n = p.joined !== undefined ? (c.w.day - p.joined) / 365 : 0;
      const took = n >= 1.5 ? `It took you ${numberWord(Math.round(n))} years.` : n > 0 ? 'It took you a year, give or take.' : '';
      const deed = p.kills >= 1 ? 'There was the night nobody speaks about, and the old men had not forgotten it.' : (p.scores ?? 0) >= 3 ? 'There were the jobs, and the way they had been done.' : '';
      const sponsor = spoke ? `${nm(spoke)} had put your name up, and stood behind you while it was done.` : '';
      return `${months(c)}. A back room over a bakery, a card with a saint on it, a pin for your finger. ${nm(per(c, x.boss))} said the words and you said them back, and your voice came out higher than you wanted. ${sponsor} ${took} ${deed} You are a made man. Nobody can touch you now without asking first. Your hands are still shaking, and everybody is pretending not to notice.`.replace(/\s+/g, ' ');
    },
    options: () => [opt('ok', '"Burn the card in your palm and do not flinch."')],
    resolve: (c) => { const p = me(c); const o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined; if ((!o || o.kind === 'family') && !p.traits.includes('made')) p.traits.push('made'); if (p.rank === 'associate') p.rank = 'soldier'; },
  },
  passed_over: {
    title: () => 'Passed over',
    text: (c, x) => `${months(c)}. ${nm(per(c, x.chosen))} got it. ${x.seat === 'made' ? 'The oath, the card, the pin.' : `The ${x.seat}'s seat.`} You waited longer. Everybody at the table knows you waited longer, and a couple of them are being very kind about it, which is worse.`,
    options: (c, x) => [opt('congratulate', `"Congratulations, ${per(c, x.chosen)!.first}. Well deserved."`, 'Grace. It costs nothing you can see.'), opt('nothing', '"Say nothing."', 'It goes into the book in your head.')],
    auto: () => 'nothing',
    resolve: (c, x, k) => { const ch = per(c, x.chosen)!; if (k === 'congratulate') { remember(c.w, ch.id, me(c).id, { kind: 'esteem', act: 'spoke_for', w: 8 }); const r = rel(c.w, me(c).id, ch.id); for (const m of r.mems) if (m.act === 'passed_over') m.w *= 0.6; recompute(r); } },
  },

  succession: {
    title: (c, x) => `${per(c, x.dead)!.first} ${per(c, x.dead)!.last} is gone`,
    text: (c, x) => { const d = per(c, x.dead)!, h = per(c, x.heir)!; const kin = kinLabel(c.w, h, d); return `${fmtMonth(d.died ?? c.w.day)}. ${nm(d)} is dead${d.cause === 'murder' ? ', killed' : ''} at ${age(c.w, d)}. The house goes on.\n\nYou are ${nm(h)}${kin ? `, ${his(d)} ${kinLabel(c.w, d, h) ?? 'heir'}` : ''}. You are ${age(c.w, h)}. Everything ${d.first} owed, everything ${he(d)} was owed, every grudge ${he(d)} carried, is yours now.${heirLine(c.w, h, d, !!Number(x.named))}`; },
    options: (c, x) => {
      const h = per(c, x.heir)!;
      const o = [opt('ok', `"Go on as ${h.first}."`)];
      // a child at the head of the house: the family can keep it, the way it would have, until the child is grown
      if (age(c.w, h) < 16) o.push(opt('regency', `"Let the family keep the house until ${h.first} is sixteen."`, `The years pass with your people deciding as you would have. You take it up again when ${h.first} is grown.`));
      return o;
    },
    resolve: (c, x, k) => {
      if (k !== 'regency') return undefined;
      const h = per(c, x.heir)!;
      c.w.player.auto = true;
      c.w.player.regencyUntil = h.born + Math.round(16 * YEAR);
      return `The uncles and the old men kept the books and the envelopes and the feuds. ${h.first} went to school.`;
    },
  },

  came_of_age: {
    title: (c) => `${me(c).first} comes of age`,
    text: (c) => { const p = me(c); return `${months(c)}. ${nm(p)} is ${age(c.w, p)}. The family kept the house the way you would have kept it, or close. The envelopes went out. The old debts were remembered, and the old grudges got dusted off every Sunday after Mass. Nobody on the street forgot whose house it was.\n\nNow it is ${his(p)} to run.`; },
    options: () => [opt('ok', '"Take it up."')],
    resolve: () => undefined,
  },

  house_ended: {
    title: () => 'The end of the house',
    text: (c, x) => `${months(c)}. ${nm(per(c, x.dead))} is dead, and there is nobody left of the house to carry the name. The phone stops ringing. The book is closed.`,
    options: () => [opt('ok', '"Turn to the last page."')],
    resolve: () => undefined,
  },

  telling: {
    title: (_c, x) => `${x.occasion}`,
    text: (c, x) => String(x.text),
    options: () => [opt('tell', '"Tell it again. They must never forget."', 'The young will carry the grievance further.'), opt('rest', '"Enough. Let it rest this year. Pass the ham."', 'The young will forget some of it. Some of the old ones will not forgive you for it.')],
    auto: () => 'tell',
    resolve: (c, _x, k) => {
      const { w } = c;
      if (k === 'tell') { const t = performTelling(c, w.player.houseId, 'holiday'); return t ? `${t.elder.first} told it standing up, with the hands, and more detail than last year. The children listened with their mouths open.` : 'There was nobody old enough to tell it.'; }
      letStoryRest(w, w.player.houseId);
      for (const m of houseMembers(w, w.player.houseId)) if (age(w, m) >= 55 && has(m, 'vindictive')) remember(w, m.id, w.player.charId, { kind: 'slight', act: 'insulted', w: 8 });
      return 'The children talked about baseball. The old ones said nothing, and ate twice as much as usual to have something to do with their mouths.';
    },
  },

  upbringing: {
    title: (c, x) => `${per(c, x.child)!.first}'s schooling`,
    text: (c, x) => { const k = per(c, x.child)!; return `${months(c)}. ${k.first} is ${age(c.w, k)}. ${He(k)} ${c.rng.pick(['asks questions about where the money comes from', 'has started running errands for men on the corner, and comes home with quarters', 'reads everything in the house twice, the almanac and the gas bills included', 'fights in the schoolyard and wins, and then explains why to the nun'])}. Where ${he(k)} grows up will decide what ${he(k)} becomes.`; },
    options: (c) => { const p = me(c); return [opt('home', '"Home. Under my roof, at my table."', 'Family first. A balanced child.'), opt('street', '"The street will teach what I cannot."', 'Nerve and presence. And the life.'), opt('trade', '"Beside me. He will learn what I do."', `He grows up at your elbow and starts out able in your best trade${p.id && specialities(p, 1)[0] ? `, ${TRADE[specialities(p, 1)[0]].name.toLowerCase()}` : ''}.`), opt('seminary', '"Send him to the fathers. A priest in the family never hurt anybody."', 'Discretion, faith. Out of the life, maybe.'), opt('college', `"College. Whatever it costs."`, `$2,000. Acumen, law, the legitimate branch.${p.wealth < 2000 ? ' You cannot afford it yet.' : ''}`)]; },
    auto: (c) => (c.rng.chance(0.2) ? 'college' : 'street'),
    resolve: (c, x, k) => { const kid = per(c, x.child)!; if (k === 'college') { if (me(c).wealth < 2000 && !c.w.player.auto) return 'There is not the money. He stays home, and does not speak to you at supper.'; me(c).wealth -= 2000; } kid.upbringing = k; },
  },

  marriage_offer: {
    title: (c, x) => `A match for ${per(c, x.groom)!.first}`,
    text: (c, x) => { const g = per(c, x.groom)!, b = per(c, x.bride)!; const bf = per(c, b.father); const h = c.w.houses[b.houseId]; return `${months(c)}. It reaches you through a barber, a nun and a man who sells ice, so it is official by now: ${bf ? nm(bf) : 'the ' + h.name + ' family'} has let it be known that ${his(bf ?? b)} daughter ${b.first} is ${age(c.w, b)} and not yet promised. ${g.id === me(c).id ? 'You are' : `${g.first} is`} ${age(c.w, g)}.${hostility.activeFeud(c.w, g.houseId, b.houseId) ? `\n\nThere is blood between your families, and a wedding could end it. The mothers are already circling.` : ''}`; },
    options: () => [opt('accept', '"Set the date."', 'Two families become one, with everything each of them owes.'), opt('decline', '"Tell her father I am honoured, and it cannot be done."', 'Her father will take it as it is meant.')],
    auto: () => 'accept',
    resolve: (c, x, k) => {
      const { w } = c; const g = per(c, x.groom)!, b = per(c, x.bride)!;
      if (k === 'accept' && isAlive(g) && isAlive(b) && !isAlive(P(w, b.spouse)) && !isAlive(P(w, g.spouse))) { lifeWedding(c, g, b); return; }
      const bf = per(c, b.father); if (bf && isAlive(bf)) remember(w, bf.id, me(c).id, { kind: 'slight', act: 'insulted', w: 10 });
      return 'The answer went back with the priest, and a tray of pastries, so nobody could say you were rude.';
    },
  },

  notice: {
    title: (_c, x) => String(x.title),
    text: (_c, x) => String(x.text),
    options: () => [opt('ok', 'Continue')],
    resolve: () => undefined,
  },

  // ---------------------------------------------------------------- layer 2: the Family and the street

  petition: {
    title: (c, x) => ({ dispute: 'Two men, one racket', sanction: 'A request for permission', marry_out: 'A soldier in love', widow: 'A widow at the table', made: 'A man who wants the oath', loan: 'A loan from the stash', complaint: 'A complaint about a capo' } as Record<string, string>)[String(x.kind)] ?? 'The Sunday table',
    text: (c, x) => {
      const a = per(c, x.a)!, b = per(c, Number(x.b) >= 0 ? x.b : undefined);
      const v = c.w.venues.find((y) => y.id === Number(x.venue));
      const why = (p: Person | undefined) => { if (!p) return ''; const r = getRel(c.w, me(c).id, p.id); const m = r?.mems.slice().sort((m1, m2) => m2.w - m1.w)[0]; return m ? ` You remember: ${memoryLine(c.w, me(c), m, true)}` : ''; };
      switch (String(x.kind)) {
        case 'dispute': return `${months(c)}, the first Sunday. ${nm(a)} wants ${v?.name ?? 'a venue'} on ${v?.street ?? 'the avenue'}. ${b ? nm(b) : 'Another man'} runs it now, and has for ${v ? (Math.round((c.w.day - v.since) / 365) <= 1 ? 'a year' : `${numberWord(Math.round((c.w.day - v.since) / 365))} years`) : 'some years'}. Both of them are looking at you. So is the rest of the table, and nobody is chewing.${why(a)}`;
        case 'sanction': return `${months(c)}. ${nm(a)} waits until the plates are cleared and the women have gone to the kitchen. ${He(a)} wants your permission to settle things with ${b ? nm(b) : 'a man outside the family'}. ${b && b.traits.includes('made') ? `${b.first} is a made man, and you do not touch a made man without a yes from the table. Do it without one and the whole table comes for you.` : ''}${why(b)}`;
        case 'marry_out': return `${months(c)}. ${nm(a)} has met ${a.sex === 'm' ? 'a girl' : 'a man'} from outside the neighbourhood, and outside the old country, and maybe outside the Church. ${He(a)} asks your blessing, ${a.sex === 'm' ? 'hat in hand' : 'hands folded'}, because ${he(a)} knows the old men will talk. They are already talking. They have been talking since Tuesday.`;
        case 'widow': return `${months(c)}. ${nm(a)} sits at the end of the table in black. Her husband ${b ? b.first : ''} died in the life, for this family. Nothing has come to her since the funeral but sympathy, which does not pay the rent. Her children are at home, counting.`;
        case 'made': return `${months(c)}. ${nm(a)} has been earning for years, and ${he(a)} is tired of being told ${he(a)} is a good kid. ${He(a)} asks to be made. ${booksOpenFor(c) ? '' : `The books are closed. ${He(a)} knows it. ${He(a)} is asking anyway.`}`;
        case 'loan': return `${months(c)}. ${nm(a)} needs $${Number(x.amount).toLocaleString()}. ${He(a)} does not say what for, which tells you what for.`;
        case 'complaint': return `${months(c)}. ${nm(a)} says ${his(a)} capo, ${b ? nm(b) : ''}, takes more than his share and treats his men like dogs. ${b ? b.first : 'The capo'} is sitting three chairs down, listening, with a mouthful of bread.`;
      }
      return '';
    },
    options: (c, x) => {
      const k = String(x.kind);
      const L: Record<string, [string, string, string, string]> = {
        dispute: ['"All right, he gets it."', 'The man who runs it now will remember losing it in front of everyone.', '"It stays right where it is. Pass the bread."', 'The man who asked will remember being refused.'],
        sanction: ['"Do what you have to do. I never heard it."', 'A killing with your blessing. Its consequences are yours too.', '"Not now. Not at my table."', 'He may wait. He may not.'],
        marry_out: ['"Marry, with my blessing."', 'A happy man is a loyal one. The old men will talk.', '"Find someone from the neighbourhood."', 'It will be obeyed, or seem to be.'],
        widow: ['"She gets an envelope every month."', 'Costs $1,500 and more. Her children will remember who fed them.', '"Times are hard for everyone."', 'Her children will remember that too.'],
        made: ['"Next Thursday, then."', 'The oath, the card, the pin.', '"Not yet."', 'He will keep asking. Or he will stop asking you.'],
        loan: ['"Take it from the stash. Sign the book."', 'The family is his bank. He owes the family.', '"Go to the shylock like everyone else."', 'The table will laugh. He will not.'],
        complaint: ['"Your capo will do better."', 'The capo will be humiliated in front of his men.', '"Your capo is your capo."', 'The soldier goes back to a crew that knows he complained.'],
      };
      const o = c.w.outfits[Number(x.outfit)], p = me(c), a = per(c, x.a), amount = Number(x.amount) || 0;
      const l0 = L[k] ?? ['"Yes."', '', '"No."', ''];
      const l = (k === 'marry_out' || k === 'loan' || k === 'made') ? l0.map((t) => agree(t, a)) as typeof l0 : l0;
      const why = o ? family.petitionBar(c.w, o, { kind: k as PetitionKind, a: Number(x.a), amount: amount || undefined }) : undefined;
      const out = [why ? { ...opt('yes', l[0], l[1], why), off: true } : opt('yes', l[0], l[1])];
      // what the stash can't do, he can do himself, or do less of; and what nobody can do this year he can give his word on
      if (k === 'loan') out.push(p.wealth >= amount ? opt('mine', '"Not from the stash. From me."', `$${amount.toLocaleString()} out of your own pocket. ${a ? He(a) : 'He'} will owe you, and nobody else.`) : { ...opt('mine', '"Not from the stash. From me."', undefined, 'You have not got it either.'), off: true });
      if (k === 'widow') out.push(opt('less', '"Something every month. What there is."', '$500 or so. She will know what a full one looks like.'));
      if (k === 'made' && why && a && family.tableHooks.mayPromise?.(c.w, p, a)) out.push(opt('first', '"When they open, yours is the first name I say."', `Your word, in front of the table, for three years. The Commission votes on the books every year, and you have a chair there.`));
      out.push(k === 'made' && why ? opt('no', '"Not while the books are shut."', `${a ? He(a) : 'He'} knew that. ${a ? He(a) : 'He'} wanted to see your face when you said it.`) : opt('no', l[2], l[3]));
      return out;
    },
    auto: () => 'yes',
    resolve: (c, x, k) => {
      const o = c.w.outfits[Number(x.outfit)];
      if (!o) return;
      const pet = { kind: String(x.kind) as PetitionKind, a: Number(x.a), b: Number(x.b) >= 0 ? Number(x.b) : undefined, venue: Number(x.venue) >= 0 ? Number(x.venue) : undefined, amount: Number(x.amount) || undefined };
      return family.rulePetition(c, o, me(c), pet, k !== 'no', k === 'mine' || k === 'less' || k === 'first' ? k : undefined);
    },
  },

  racket_given: {
    title: () => 'Something to run',
    text: (c, x) => { const v = c.w.venues.find((y) => y.id === Number(x.venue)); const k = per(c, x.capo); return `${months(c)}. ${k ? nm(k) : 'Your capo'} gives you ${v?.name ?? 'a place'} on ${v?.street ?? 'the avenue'}${v?.racket ? `, where ${RACKETS[v.racket].label} runs` : ''}. Ten cents of every dollar is yours. The rest goes up the stairs, and everybody upstairs will be counting.`; },
    options: () => [opt('thank', '"Thank him, and mean it."', 'A bond with your capo.'), opt('count', '"What did it take last year? Exactly?"', 'Cunning. You will know if the last man skimmed.', 'Cunning 8')],
    auto: () => 'thank',
    resolve: (c, x, k) => { const capo = per(c, x.capo); if (capo && k === 'thank') remember(c.w, capo.id, me(c).id, { kind: 'esteem', act: 'kicked_up', w: 5 }); if (k === 'count') return 'The numbers did not add up. Someone has been eating before the family.'; },
  },

  faction_invite: {
    title: () => 'A drink after the wake',
    text: (c, x) => { const f = c.w.factions.find((y) => y.id === Number(x.faction)); const l = per(c, f?.leader); return `${months(c)}. ${l ? nm(l) : 'A man you know'} buys you a drink after the wake, then another, and talks for an hour about how the family is run, and who is eating, and who is only being fed. He never says what he wants. He does not have to: ${f ? family.demandText(f) : 'change'}. There are ${f?.members.length ?? 'several'} of them already.`; },
    options: (c, x) => { const f = c.w.factions.find((y) => y.id === Number(x.faction)); const l = per(c, f?.leader); return [opt('join', '"Count me in."', 'You stand with them. When they move, you move.'), opt('decline', '"I didn\'t hear any of this."', 'Nothing gained. They will wonder about you.'), opt('report', `"Tell the boss what ${l ? l.first : 'he'} said."`, 'The boss will owe you. If they find out, they will want you dead.')]; },
    auto: () => 'decline',
    resolve: (c, x, k) => {
      const f = c.w.factions.find((y) => y.id === Number(x.faction));
      if (!f || f.ended) return 'It has already blown over.';
      const p = me(c); const l = per(c, f.leader)!; const o = c.w.outfits[f.outfit]; const boss = per(c, o?.boss);
      if (k === 'join') { p.faction = f.id; f.members.push(p.id); remember(c.w, l.id, p.id, { kind: 'bond', act: 'friends', w: 10 }); return 'You are one of them now. You shook on it in the cloakroom, the only room in the hall without ears.'; }
      if (k === 'report' && boss) { remember(c.w, boss.id, p.id, { kind: 'debt', act: 'warned', w: 22 }); if (c.rng.chance(0.35)) remember(c.w, l.id, p.id, { kind: 'betrayal', act: 'gave_up_plot', w: 40 }); return `${boss.first} listened without interrupting and thanked you without smiling.`; }
      return undefined;
    },
  },

  faction_demand: {
    title: (c, x) => { const f = c.w.factions.find((y) => y.id === Number(x.faction)); return `${f ? nm(per(c, f.leader)) : 'They'} wants a word`; },
    text: (c, x) => { const f = c.w.factions.find((y) => y.id === Number(x.faction)); if (!f) return ''; const l = per(c, f.leader)!; const n = f.members.length - 1; return `${months(c)}. ${nm(l)} comes to the table ${n < 1 ? 'alone' : n === 1 ? `with one man behind ${him(l)}` : `with ${numberWord(n)} men behind ${him(l)}`}. ${He(l)} is respectful, and takes off ${his(l)} hat to say it.${n < 1 ? '' : n === 1 ? ` The man behind ${him(l)} keeps his on.` : ` The men behind ${him(l)} keep theirs on.`} ${He(l)} wants you to ${family.demandText(f, c.w)}. Nobody says what happens if you will not.`; },
    options: (c, x) => { const f = c.w.factions.find((y) => y.id === Number(x.faction)), l = f ? per(c, f.leader) : undefined; return [f?.demand === 'step_aside' && l ? opt('concede', '"Then come round here and sit in it."', `You give up the chair, and there is no taking it back. ${nm(l)} is boss from tonight. You keep a seat at the table and the title of counsellor.`) : opt('concede', '"Fine. You will have it."', 'They get what they want. Some will call it wisdom, some weakness.'), opt('refuse', '"No. And you can tell your friends I said it."', 'They will remember being refused. If they are strong enough, they will come back.'), opt('crush', `"Break ${l ? him(l) : 'him'} in front of ${l ? his(l) : 'his'} friends."`, `Demote the leader. The others will be afraid. ${l ? He(l) : 'He'} will be something worse.`)]; },
    auto: () => 'refuse',
    resolve: (c, x, k) => { const f = c.w.factions.find((y) => y.id === Number(x.faction)); const o = f ? c.w.outfits[f.outfit] : undefined; if (!f || !o || f.ended) return; return family.answerDemand(c, o, f, k); },
  },

  war: {
    title: (c, x) => { const war = c.w.wars.find((y) => y.id === Number(x.war)); if (!war) return 'War'; const other = c.w.outfits[war.a === me(c).outfitId ? war.b : war.a]; return `War with ${other?.name ?? 'them'}`; },
    text: (c, x) => { const war = c.w.wars.find((y) => y.id === Number(x.war)); if (!war) return ''; const mine = c.w.outfits[me(c).outfitId ?? -1]; const other = c.w.outfits[war.a === mine?.id ? war.b : war.a]; const p = me(c); return `${months(c)}. ${Cap(mine?.name ?? 'Your family')} and ${other?.name ?? 'them'} are at war over ${war.cause}. ${p.rank === 'boss' ? 'It is your war. The men are waiting to hear how you mean to fight it. Somebody has already sent the wives to the shore.' : 'Your capo has told everyone to stop sitting with their backs to doors. Nobody has had a haircut in a week.'}`; },
    options: (c) => me(c).rank === 'boss' ? [opt('hit', '"Hit them first, and hard."', 'Your men go out tonight. More of theirs will die; more of yours too.'), opt('mattresses', '"Go to the mattresses."', 'Safe houses. Fewer losses; less money.'), opt('talk', '"Send the consigliere to talk."', 'A sit-down, sooner.')] : [opt('ok', '"Keep your head down."'), opt('volunteer', '"(Nerve) Tell your capo you want work."', 'Standing, if you live.', 'Nerve 10')],
    auto: () => 'hit',
    resolve: (c, x, k) => {
      const war = c.w.wars.find((y) => y.id === Number(x.war)); if (!war || war.ended) return;
      const mine = c.w.outfits[me(c).outfitId ?? -1]; const other = c.w.outfits[war.a === mine?.id ? war.b : war.a]; if (!mine || !other) return;
      if (k === 'hit') { const targets = outfits.members(c.w, other).filter((p) => p.rank !== 'boss'); const shooters = outfits.members(c.w, mine).filter((p) => p.rank === 'soldier' && p.id !== me(c).id); for (let i = 0; i < 2 && targets.length && shooters.length; i++) ops.startOp(c, mine, 'hit', c.rng.pick(shooters), { target: c.rng.pick(targets).id, war: war.id }); return 'Two cars went out after midnight with the lights off.'; }
      if (k === 'mattresses') { mine.mattresses = c.w.day + 120; return 'The men are sleeping over a laundry on the avenue, six to a room, and the whole block smells of starch and salami.'; }
      if (k === 'talk') { ops.sitDown(c, war); return 'They sat down sooner than anyone expected.'; }
      if (k === 'volunteer') { me(c).standing += 4; return 'Your capo looked at you, took the cigar out of his mouth, and said he would remember it.'; }
    },
  },

  sitdown: {
    title: () => 'The sit-down',
    text: (c, x) => { const war = c.w.wars.find((y) => y.id === Number(x.war)); if (!war) return ''; const a = c.w.outfits[war.a], b = c.w.outfits[war.b]; return `${months(c)}. A neutral table: a restaurant with the shutters down and the chairs still up on every table but two. ${war.losses.a + war.losses.b} men are dead between ${a?.name} and ${b?.name}. The other side's consigliere has terms in his breast pocket. He has not taken them out yet. He is eating the bread.`; },
    options: () => [opt('peace', '"Hear the terms. End it."', 'Venues, money or a man may change hands. The killing stops.'), opt('refuse', '"We are not finished."', 'The war goes on.')],
    auto: () => 'peace',
    resolve: (c, x, k) => { const war = c.w.wars.find((y) => y.id === Number(x.war)); if (!war || war.ended) return; if (k === 'peace') { const t = ops.sitDown(c, war); return `The terms: ${t}.`; } return 'You stood up first and left your napkin on the chair. That was the answer.'; },
  },

  commission_vote: {
    title: () => 'The Commission',
    text: (c, x) => { const m = JSON.parse(String(x.motion)) as { text: string }; const ayes = (JSON.parse(String(x.ayes)) as number[]).length, nays = (JSON.parse(String(x.nays)) as number[]).length; return `${months(c)}. A hotel in the mountains, the curtains drawn, the ashtrays full, and nobody has taken off his overcoat. The motion is to ${m.text}. Around the table, ${ayes} for and ${nays} against so far. They are waiting for you.`; },
    options: () => [opt('aye', '"Aye."'), opt('nay', '"No."'), opt('abstain', '"I abstain. Write down that I abstained."', 'Nobody will thank you; nobody can blame you.')],
    auto: () => 'abstain',
    resolve: (c, x, k) => commission.castPlayerVote(c, String(x.motion), String(x.ayes), String(x.nays), k),
  },

  op_result: {
    title: (_c, x) => String(x.title),
    text: (c, x) => `${months(c)}. ${String(x.text)}`,
    options: () => [opt('ok', 'Continue')],
    resolve: () => undefined,
  },

  // ---------------------------------------------------------------- layer 3: power and the law

  election: {
    title: (c, x) => { const e = (c.w.elections ?? []).find((y) => y.id === Number(x.election)); return e ? `Election season: ${e.office.replace(/^President, /, '')}` : 'Election season'; },
    text: (c, x) => {
      const e = (c.w.elections ?? []).find((y) => y.id === Number(x.election));
      if (!e) return '';
      const s = seats.seatsOf(c.w).find((y) => y.id === e.seat);
      const p = me(c);
      const lines = e.candidates.map((cd) => { const q = c.w.people[cd.id]; const hold = s && s.holder === cd.id && p.outfitId !== null ? seats.holdOf(c.w, s, p.outfitId) : undefined; return `${nm(q)}${s?.holder === cd.id ? ', the incumbent' : ''}${cd.reformer ? ', running as a reformer' : ''}${hold && hold !== 'neutral' ? ` (${seats.HOLD_LABEL[hold].toLowerCase()} to you)` : ''}`; });
      return `${months(c)}. The race for ${seats.officeName(e.office)} is between ${lines.join(' and ')}. Sound trucks cost money. So do ward captains and poll watchers, and so do the men who remind the right people to vote, with a hand on the shoulder.`;
    },
    options: (c, x) => {
      const e = (c.w.elections ?? []).find((y) => y.id === Number(x.election));
      const o = me(c).outfitId !== null ? c.w.outfits[me(c).outfitId!] : undefined;
      const cost = seats.electionCost(c.w, e);
      const out = (e?.candidates ?? []).map((cd) => opt(`back_${cd.id}`, `"Put our money behind ${c.w.people[cd.id].last}."`, `$${cost} from the family. Ward bosses, unions and papers you hold will push the same way.`, o && o.cash + o.clean < cost ? `$${cost}` : undefined));
      out.push(opt('none', '"We stay out of it."', 'Whoever wins will not owe you anything.'));
      return out;
    },
    auto: () => 'none',
    resolve: (c, x, k) => {
      const e = (c.w.elections ?? []).find((y) => y.id === Number(x.election));
      const p = me(c);
      const o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined;
      if (!e || !o || !k.startsWith('back_') || e.winner !== -1) return 'The family kept its money in the drawer.';
      const id = Number(k.slice(5));
      const cd = e.candidates.find((y) => y.id === id);
      if (!cd) return;
      const cost = seats.electionCost(c.w, e);
      if (o.cash >= cost) o.cash -= cost; else o.clean -= cost - Math.max(0, o.cash), o.cash = Math.min(o.cash, 0);
      cd.backers.push(o.id);
      cd.share += Math.min(0.09, cost / 22000);
      const q = c.w.people[id];
      if (q) remember(c.w, q.id, p.id, { kind: 'debt', act: 'paid_for_campaign', w: 18 });
      return `The money went out in envelopes to the district clubs, and by Friday every precinct captain had a new hat. ${q ? `${q.first} ${q.last} knows where it came from.` : ''}`;
    },
  },

  case_known: {
    title: () => 'Word from downtown',
    text: (c, x) => {
      const inv = law.caseFor(c.w, Number(x.inv));
      if (!inv) return '';
      const lead = c.w.people[inv.lead];
      return `${months(c)}. A friend who should not be telling you this tells you anyway, over a shave: ${law.AGENCY_LABEL[inv.agency]} has opened a file on ${c.w.outfits[inv.outfit]?.name ?? 'the family'}. ${lead ? `${nm(lead)} is running it${has(lead, 'honest') ? ', and people say there is no envelope thick enough' : ''}.` : ''}`;
    },
    options: (c) => [
      opt('quiet', '"Everybody takes a vacation. Close the card games, close your mouths."', 'Less money for a season. Less for them to watch.'),
      opt('reach', '"Find out what the man running it wants."', 'Some men want money. Some want your head on their wall.'),
      opt('ignore', '"Let them dig."', 'Nothing changes.'),
    ].filter((o) => o.key !== 'reach' || me(c).outfitId !== null),
    auto: () => 'ignore',
    resolve: (c, x, k) => {
      const inv = law.caseFor(c.w, Number(x.inv));
      const p = me(c);
      const o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined;
      if (!inv || !o) return;
      if (k === 'quiet') { o.goal = { kind: 'quiet', since: c.w.day }; o.heat = Math.max(0, (o.heat ?? 0) - 12); for (const m of outfits.members(c.w, o)) if (m.heat) m.heat *= 0.7; return 'The card games closed for a month. The men took their wives to the shore.'; }
      if (k === 'reach') {
        const lead = c.w.people[inv.lead];
        if (!lead || !isAlive(lead)) return;
        if (has(lead, 'crooked') && c.rng.chance(0.6)) { o.cash -= 2500; inv.phaseSince = c.w.day; inv.evidence = inv.evidence.slice(0, Math.floor(inv.evidence.length / 2)); return `${lead.first} ${lead.last} took $2,500 and a promise. Half of what they had went into the wrong file.`; }
        if (has(lead, 'honest')) { const seat = seats.seatsOf(c.w).find((s) => s.holder === lead.id); if (seat) seats.startCrusade(c, seat, o, 'an offer made through a friend'); remember(c.w, lead.id, p.id, { kind: 'wound', act: 'offered_bribe', w: 25 }); return `${lead.first} ${lead.last} did not take the meeting. ${He(lead)} took notes on who asked for it.`; }
        return `${lead.first} ${lead.last} listened, said nothing, and paid for ${his(lead)} own coffee.`;
      }
    },
  },

  indicted: {
    title: () => 'Indicted',
    text: (c, x) => {
      const inv = law.caseFor(c.w, Number(x.inv));
      const p = me(c);
      const d = inv ? law.defendantOf(inv, p.id) : undefined;
      if (!inv || !d) return '';
      const s = law.caseStrength(c.w, inv, p.id);
      return `${months(c)}. They came at six, before the coffee, with a photographer who asked you to turn your good side. The charge is ${d.charge}. ${d.bail ? 'You made bail before lunch.' : 'The judge denied bail. You are on Halloran Island until the trial.'}

Your lawyer has seen the papers. ${s >= 40 ? 'He says they have a great deal, and he says it twice.' : s >= 25 ? 'He says they have enough to be going on with.' : 'He says it is thinner than it looks, and he looks happy for the first time all week.'} The prosecutor has let it be known that a plea would be welcome, and a conversation more welcome still.`;
    },
    options: (c, x) => {
      const inv = law.caseFor(c.w, Number(x.inv));
      const s = inv ? law.caseStrength(c.w, inv, me(c).id) : 0;
      return [
        opt('fight', '"We fight it."', 'A trial. Lawyers, witnesses, a jury of strangers.'),
        ...(s >= 18 ? [opt('plea', '"Take the plea."', 'Less than half the time, for certain. The men will understand. Some of them.')] : []),
        opt('talk', '"Tell them I want to talk."', 'The charges go away. You become something else.'),
      ];
    },
    auto: () => 'fight',
    resolve: (c, x, k) => {
      const inv = law.caseFor(c.w, Number(x.inv));
      const p = me(c);
      const d = inv ? law.defendantOf(inv, p.id) : undefined;
      if (!inv || !d) return;
      if (k === 'plea') { d.plea = true; return 'Your lawyer went downtown with a number. They took it.'; }
      if (k === 'talk') {
        d.cooperating = true;
        informants.flip(c, p, inv);
        if (p.inside?.pretrial) prison.releaseFromPrison(c, p, 'bail');
        return 'A room with no windows and a tape recorder. You talked for six hours. When you came out the charges were gone, and so was something else.';
      }
      raise(c, 'trial_lawyer', { inv: inv.id });
      return 'Then it goes to a jury of twelve strangers, and one of them has a cold.';
    },
  },

  trial_lawyer: {
    title: () => 'Your lawyer',
    text: (c) => `${months(c)}. The trial is set for the first Monday. A good lawyer can make a jury hear a doubt where there was a story. ${law.bestLawyer(c.w)} has not lost in years, and sends a bill to match.`,
    options: (c) => {
      const p = me(c);
      const o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined;
      const purse = p.wealth + (o && (p.rank === 'boss' || p.rank === 'underboss') ? o.cash + o.clean : 0);
      return [
        opt('court', '"The court can give me one."', 'Free. He will have read the file in the hallway.'),
        precautions.lawyerKept(c.w) ? opt('local', '"Call my man."', 'Your lawyer, on retainer. Already paid for. He knows the judges by their first names.') : opt('local', '"Get the lawyer from the neighbourhood."', '$800. He knows the judges by their first names.', purse < 800 ? '$800' : undefined),
        opt('best', `"Get ${law.bestLawyer(c.w)}."`, '$4,000. The best there is.', purse < 4000 ? '$4,000' : undefined),
        ...(skill(p, 'cunning') >= 11 || seats.cover(c.w, p.outfitId, ['clerk']) > 0.4 ? [opt('juror', '"The best lawyer, and somebody talks to a juror."', '$6,000. If it comes out, it is a second charge.', purse < 6000 ? '$6,000' : undefined)] : []),
      ];
    },
    auto: () => 'local',
    resolve: (c, x, k) => {
      const inv = law.caseFor(c.w, Number(x.inv));
      const p = me(c);
      const d = inv ? law.defendantOf(inv, p.id) : undefined;
      if (!inv || !d) return;
      const cost = { court: 0, local: precautions.lawyerPrice(c.w, 800), best: 4000, juror: 6000 }[k] ?? 0;
      payFromPurse(c, p, cost);
      d.lawyer = k === 'court' ? 0 : k === 'local' ? 1 : 2;
      if (k === 'juror') { if (c.rng.chance(0.2)) { d.tamper = -0.12; addHeatTo(p, 20); return 'Somebody talked to the juror. The juror talked to the judge.'; } d.tamper = (d.tamper ?? 0) + 0.12; }
      const rat = inv.sources.map((id) => c.w.people[id]).find((q) => isAlive(q) && (c.w.informants ?? []).some((i) => i.person === q.id && i.kind === 'flipped'));
      if (rat) raise(c, 'trial_witness', { inv: inv.id, rat: rat.id });
      return k === 'court' ? 'He was very young.' : k === 'local' ? 'He shook your hand and called the judge by his first name.' : `${law.bestLawyer(c.w)} took your hand in both of his and said, "Now, from the beginning."`;
    },
  },

  trial_witness: {
    title: (c, x) => `${per(c, x.rat)?.first ?? 'A man'} is going to testify`,
    text: (c, x) => { const r = per(c, x.rat)!; return `${months(c)}. The witness list came this morning. ${nm(r)} is on it. You have eaten at ${his(r)} mother's table, twice, and she sent you home with the leftovers. ${He(r)} has been talking for a long time, and ${he(r)} is going to say it all again in a courtroom.`; },
    options: (c, x) => {
      const r = per(c, x.rat)!;
      return [
        opt('let', `"Let ${him(r)} talk."`, 'The jury hears it.'),
        opt('discredit', '"Tell the lawyer to take him apart."', 'Every lie he ever told, read back to him. Depends on the lawyer.'),
        opt('buy', `"Make ${him(r)} an offer."`, '$3,000. A man who talks once can stop talking.', me(c).wealth < 3000 && !(me(c).rank === 'boss') ? '$3,000' : undefined),
        opt('kill', `"Make sure ${he(r)} never gets there."`, 'Heat, and blood that will be remembered. If it works, the case loses its witness.'),
      ];
    },
    auto: () => 'discredit',
    resolve: (c, x, k) => {
      const inv = law.caseFor(c.w, Number(x.inv));
      const p = me(c);
      const d = inv ? law.defendantOf(inv, p.id) : undefined;
      const r = per(c, x.rat);
      if (!inv || !d || !r || !isAlive(r)) return;
      if (k === 'discredit') { const t = [0.02, 0.05, 0.1][d.lawyer ?? 0]; d.tamper = (d.tamper ?? 0) + t; return 'Your lawyer spent a week with a private detective and a stack of old arrest reports.'; }
      if (k === 'buy') { payFromPurse(c, p, 3000); if (c.rng.chance(0.45)) { for (const e of inv.evidence) if (e.source === r.id) e.lost = true; return `${r.first} took the money and remembered nothing on the stand. Asked ${his(r)} own address, ${he(r)} wanted to check.`; } d.tamper = (d.tamper ?? 0) - 0.05; addHeatTo(p, 10); return `${r.first} took the money to the prosecutor. It is evidence now.`; }
      if (k === 'kill') {
        const o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined;
        const shooter = o ? outfits.members(c.w, o).filter((m) => (m.rank === 'soldier' || m.rank === 'capo') && !m.inside && m.id !== p.id && m.id !== r.id).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0] : undefined;
        if (!shooter) return 'There was nobody to send.';
        if (r.inside || (inv.agency === 'federal' && yearOfDay(c.w.day) >= 1970 && c.rng.chance(0.6))) { addHeatTo(p, 15); return `The marshals had ${r.first} in a hotel with no name. Your man came back without getting near ${him(r)}.`; }
        acts.murder(c, shooter, r, {}); noteKilling(c.w, p, shooter, r);
        return `${r.first} did not make it to the courthouse.`;
      }
      return 'You let him talk.';
    },
  },

  verdict: {
    title: (c, x) => String(x.verdict) === 'acquitted' ? 'Not guilty' : String(x.verdict) === 'dropped' ? 'The charges are dropped' : 'Guilty',
    text: (c, x) => {
      const v = String(x.verdict), y = Number(x.years);
      if (v === 'acquitted') return `${months(c)}. The foreman stood up, unfolded a piece of paper, and said two words. Your mother fainted into the arms of a very surprised bailiff. You walked out into a crowd of photographers and did not smile until you were in the car.`;
      if (v === 'dropped') return `${months(c)}. The charges went away quietly, the way they do for men who have talked. Nobody at the table asks how. Some of them are wondering.`;
      return `${months(c)}. ${v === 'plea' ? 'You stood up and said the word your lawyer had told you to say.' : 'The foreman did not look at you.'} The judge gave you ${numberWord(y)} ${y === 1 ? 'year' : 'years'}. ${y >= 5 ? 'Coldwater, or worse.' : 'It could have been worse. Your lawyer says so, and he is still smiling.'} Your people will have to look after things now. Some of them will look after them too well.`;
    },
    options: () => [opt('ok', 'Continue')],
    resolve: () => undefined,
  },

  law_trouble: {
    title: (c, x) => `${per(c, x.man)?.first ?? 'One of yours'} is indicted`,
    text: (c, x) => { const m = per(c, x.man)!; const inv = law.caseFor(c.w, Number(x.inv)); const d = inv ? law.defendantOf(inv, m.id) : undefined; return `${months(c)}. ${nm(m)} was picked up this morning, charged with ${d?.charge ?? 'something'}. ${d?.bail === false ? `${He(m)} is on Halloran Island until the trial.` : `${He(m)} made bail.`} A man who is looked after keeps his mouth shut. A man who is not starts doing arithmetic.`; },
    options: (c) => [
      opt('best', `"Get ${'him'} ${law.bestLawyer(c.w)}."`, '$2,500 from the family.'),
      opt('local', '"Get him the lawyer from the neighbourhood."', '$600.'),
      opt('lean', '"Lean on the witnesses."', 'Heat. Witnesses who are leaned on sometimes forget, and sometimes go to the newspapers.'),
      opt('alone', '"He is on his own."', 'Nothing spent. He will remember it.'),
    ],
    auto: () => 'local',
    resolve: (c, x, k) => {
      const inv = law.caseFor(c.w, Number(x.inv));
      const m = per(c, x.man);
      const p = me(c);
      const o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined;
      const d = inv && m ? law.defendantOf(inv, m.id) : undefined;
      if (!inv || !m || !d) return;
      if (k === 'best') { if (o) o.cash -= 2500; d.lawyer = 2; remember(c.w, m.id, p.id, { kind: 'debt', act: 'looked_after_me', w: 18 }); return `${law.bestLawyer(c.w)} took the case.`; }
      if (k === 'local') { if (o) o.cash -= 600; d.lawyer = 1; remember(c.w, m.id, p.id, { kind: 'bond', act: 'looked_after_me', w: 6 }); return 'It is something. The lawyer has a gravy stain on his tie and a very warm handshake.'; }
      if (k === 'lean') { d.tamper = (d.tamper ?? 0) + 0.08; addHeatTo(p, 12); if (o) law.addOutfitHeat(o, 6); return 'Two men stood outside a witness\'s building for a week. Nobody said anything to anybody.'; }
      remember(c.w, m.id, p.id, { kind: 'betrayal', act: 'left_me_inside', w: 20 });
      return `${m.first} got the lawyer the court gave ${him(m)}.`;
    },
  },

  witness: {
    title: (c, x) => `${per(c, x.rat)?.last ?? 'A man'} on the witness list`,
    text: (c, x) => { const r = per(c, x.rat)!; return `${months(c)}. The prosecution's witness list has a name on it that nobody at your table expected: ${nm(r)}. ${He(r)} sat at your table. ${He(r)} has been talking since ${yearOfDay(c.w.informants?.find((i) => i.person === r.id)?.since ?? c.w.day)}.`; },
    options: (c, x) => { const r = per(c, x.rat)!; return [opt('kill', `"${r.first} does not get to the courthouse."`, 'Blood and heat. If it works, the case loses its witness.'), opt('family', `"Talk to ${his(r)} family."`, 'Sometimes a man recants for his mother.'), opt('let', '"Let it be."', 'The jury hears it.')]; },
    auto: () => 'family',
    resolve: (c, x, k) => {
      const r = per(c, x.rat);
      const inv = law.caseFor(c.w, Number(x.inv));
      const p = me(c);
      const o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined;
      if (!r || !isAlive(r) || !inv || !o) return;
      if (k === 'kill') {
        const shooter = outfits.members(c.w, o).filter((m) => (m.rank === 'soldier' || m.rank === 'capo') && !m.inside && m.id !== p.id && m.id !== r.id).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0];
        if (!shooter) return 'There was nobody to send.';
        if (r.inside || (inv.agency === 'federal' && yearOfDay(c.w.day) >= 1970 && c.rng.chance(0.6))) return `The marshals had ${r.first} somewhere nobody could find.`;
        acts.murder(c, shooter, r, {}); noteKilling(c.w, p, shooter, r);
        return `${r.first} did not make it to the courthouse.`;
      }
      if (k === 'family') { if (c.rng.chance(0.35)) { for (const e of inv.evidence) if (e.source === r.id) e.lost = true; return `${r.first}'s mother went to see the prosecutor. ${r.first} recanted on the stand.`; } return `${r.first}'s family closed the door.`; }
    },
  },

  rat_sign: {
    title: () => 'Somebody is talking',
    text: (c, x) => { const ids = JSON.parse(String(x.names)) as number[]; return `${months(c)}. ${String(x.text)} ${ids.slice(0, 5).map((id) => nm(c.w.people[id])).join(', ')}. One of them, or none of them.`; },
    options: (c, x) => { const ids = (JSON.parse(String(x.names)) as number[]).filter((id) => id !== me(c).id); return [opt('watch', '"Keep your eyes open."', 'Nothing yet.'), ...(ids.length ? [opt('test', '"Feed each of them a different story."', 'Takes a month or two. Can be noticed.'), opt('kill', `"It was ${c.w.people[ids[0]]?.first ?? 'him'}. Take care of it."`, 'If you are wrong, you have killed a loyal man, and the real one is still talking.')] : [])]; },
    auto: () => 'watch',
    resolve: (c, x, k) => {
      const ids = (JSON.parse(String(x.names)) as number[]).filter((id) => id !== me(c).id && isAlive(c.w.people[id]));
      const p = me(c);
      if (k === 'test' && ids.length) { c.w.player.ap = Math.max(0, (c.w.player.ap ?? 0) - 2); return informants.startTest(c, p, ids.slice(0, 3)); }
      if (k === 'kill' && ids.length) {
        const r = c.w.people[ids[0]];
        const o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined;
        const shooter = o ? outfits.members(c.w, o).filter((m) => (m.rank === 'soldier' || m.rank === 'capo') && !m.inside && !ids.includes(m.id) && m.id !== p.id)[0] : undefined;
        if (!shooter || !r) return 'There was nobody to send.';
        informants.killedAsRat(c, o!.id, r);
        acts.murder(c, shooter, r, {}); noteKilling(c.w, p, shooter, r);
        return `${r.first} went for a drive with ${shooter.first}.`;
      }
    },
  },

  rat_found: {
    title: (c, x) => `${per(c, x.rat)?.first ?? 'He'} was talking`,
    text: (c, x) => { const r = per(c, x.rat)!; return `${months(c)}. It is certain now. ${nm(r)} has been talking to the law. Every man at the table is going back over everything he ever said in front of ${him(r)}. They are looking at you.`; },
    options: (c, x) => { const r = per(c, x.rat)!; return [opt('kill', `"${r.first} goes for a drive."`, 'The old answer.'), opt('away', `"Send ${him(r)} away. Never say ${his(r)} name again."`, 'Merciful, and some will call it weak.'), opt('feed', `"Keep ${him(r)} close, and feed ${him(r)} lies."`, 'What he passes on now is worthless to them. Dangerous if he notices.')]; },
    auto: () => 'kill',
    resolve: (c, x, k) => {
      const r = per(c, x.rat);
      const p = me(c);
      const o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined;
      if (!r || !isAlive(r) || !o) return;
      const inf = informants.activeInformant(c.w, r.id) ?? (c.w.informants ?? []).find((i) => i.person === r.id);
      if (k === 'kill') { const shooter = outfits.members(c.w, o).filter((m) => (m.rank === 'soldier' || m.rank === 'capo') && !m.inside && m.id !== r.id && m.id !== p.id)[0]; if (!shooter) return 'There was nobody to send.'; informants.killedAsRat(c, o.id, r); acts.murder(c, shooter, r, {}); noteKilling(c.w, p, shooter, r); return `${r.first} went for a drive with ${shooter.first}.`; }
      if (k === 'away') { r.outfitId = null; r.rank = 'none'; r.capo = undefined; bumpGen(c.w); if (inf) inf.burned = c.w.day; return `${r.first} left for Florida with one suitcase.`; }
      if (k === 'feed') { if (inf) { inf.burned = c.w.day; for (const cs of c.w.cases ?? []) for (const e of cs.evidence) if (e.source === r.id) e.lost = true; } if (c.rng.chance(Math.max(0.1, skill(r, 'cunning') / 25))) { law.witnessProtection(c, r); return `${r.first} noticed. ${He(r)} was gone before the week was out, with two marshals.`; } return `${r.first} is still at the table, and everything ${he(r)} hears is a story.`; }
    },
  },

  test_result: {
    title: () => 'The stories',
    text: (c, x) => `${months(c)}. ${String(x.text)}`,
    options: () => [opt('ok', 'Continue')],
    resolve: () => undefined,
  },

  flip_offer: {
    title: () => 'An offer in a parked car',
    text: (c, x) => { const inv = law.caseFor(c.w, Number(x.inv)); const lead = inv ? c.w.people[inv.lead] : undefined; return `${months(c)}. A car pulled up beside you on the avenue and the back door opened. ${lead ? nm(lead) : 'A man in a grey suit'} said you could get in or not, but that you should hear what ${lead ? he(lead) : 'he'} had to say. They have more on you than you thought. They want the men above you. Or beside you.`; },
    options: () => [opt('no', '"I have nothing to say. Ever."', 'The car drives away. The case goes on.'), opt('yes', '"Keep talking."', 'You become an informant. Your own case goes quiet. Every day after this, you could be found out.')],
    auto: () => 'no',
    resolve: (c, x, k) => {
      const inv = law.caseFor(c.w, Number(x.inv));
      if (!inv || k !== 'yes') return 'You got out at the next corner.';
      informants.flip(c, me(c), inv);
      return 'You stayed in the car for an hour. Now there is a phone number you have memorised, and a man who calls you by your first name.';
    },
  },

  exposed: {
    title: () => 'They know',
    text: (c) => `${months(c)}. Your name is in the paper this morning, on the wrong page, under a picture of a man who is not you. At the club the card game stopped when you came in, and a man you have known since school found something interesting on the ceiling. Nobody has called. The phone is very quiet.`,
    options: (c) => [opt('witsec', '"Call the marshals."', 'Witness protection. A new name, a new city. This story ends for you; your house goes on without you.'), opt('deny', '"(Presence) Walk into the club and deny it."', 'If they believe you, they believe you. If not.', skill(me(c), 'presence') < 9 ? 'Presence 9' : undefined), opt('run', '"Run."', 'Out of the family, out of the borough. Hunted.')],
    auto: () => 'witsec',
    resolve: (c, x, k) => {
      const p = me(c);
      if (k === 'witsec') { law.witnessProtection(c, p); return; }
      const o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined;
      if (k === 'deny' && o && c.rng.chance(0.25 + skill(p, 'presence') * 0.03)) { const lw = law.ensureLaw(c.w); if (lw.suspicion[o.id]) lw.suspicion[o.id][p.id] = 30; return 'You looked every man in the eye. By the end of the night some of them were apologising.'; }
      if (o) { const boss = P(c.w, o.boss); if (boss && boss.id !== p.id && isAlive(boss)) { const shooter = outfits.members(c.w, o).filter((m) => m.rank === 'soldier' && m.id !== p.id)[0] ?? boss; schemes.startScheme(c, 'murder', shooter, p, 'a rat'); } }
      if (k === 'run') { p.outfitId = null; p.rank = 'none'; p.capo = undefined; bumpGen(c.w); addHeatTo(p, 30); return 'You left with what was in the safe and the clothes you had on.'; }
      return 'Nobody believed you. Nobody said so, and two of them shook your hand a second too long.';
    },
  },

  yard_test: {
    title: () => 'In the yard',
    text: (c, x) => { const o = per(c, x.other)!; return `${months(c)}. ${nm(o)} has been watching you for a week. Today ${he(o)} walked across the yard, took your place on the bench and put ${his(o)} feet up on it. Everyone in the yard is pretending not to look.`; },
    options: (c) => [opt('fight', '"(Nerve) Take your place back."', 'Juice if you win. The infirmary if you lose.'), opt('pay', '"Buy him a carton and let it go."', 'Cheap. People will remember that it was cheap.'), ...(prison.inmates(c.w, me(c).inside?.prison).some((m) => m.outfitId !== null && m.outfitId === me(c).outfitId && m.id !== me(c).id) ? [opt('crew', '"Let your people handle it."', 'They will. Everyone will know you sent them.')] : [])],
    auto: () => 'pay',
    resolve: (c, x, k) => {
      const p = me(c); const o = per(c, x.other); if (!p.inside || !o) return;
      if (k === 'fight') { if (c.rng.chance(0.35 + (skill(p, 'nerve') - skill(o, 'nerve')) * 0.04)) { earnJuice(c.w, p, 'face_down', 14); remember(c.w, o.id, p.id, { kind: 'dread', act: 'beat_me', w: 20 }); return `${o.first} went down and stayed down. The bench is yours.`; } p.health = Math.max(5, p.health - 20); p.inside.juice = Math.max(0, p.inside.juice - 10); return 'You woke up in the infirmary.'; }
      if (k === 'pay') { p.wealth -= 60; p.inside.juice = Math.max(0, p.inside.juice - 5); return 'A carton of cigarettes changed hands.'; }
      const crew = prison.inmates(c.w, p.inside.prison).filter((m) => m.outfitId === p.outfitId && m.id !== p.id);
      if (crew.length) acts.beating(c, crew[0], o, 'in the yard');
      earnJuice(c.w, p, 'crew_cover', 2);
      return `${o.first} learned who your friends are.`;
    },
  },

  guard_offer: {
    title: () => 'A guard with an offer',
    text: (c, x) => `${months(c)}. ${(() => { const g = P(c.w, seats.seatsOf(c.w).find((y) => y.id === Number(x.guard))?.holder); return g ? `${nm(g)}, who has the guards on the late shift,` : 'A guard on the late shift'; })()} says he can carry letters, look the other way, and see that your people inside are left alone. For a consideration.`,
    options: () => [opt('yes', '"Fine. Every month."', '$150 a month from the family. Your men inside are safer.'), opt('no', '"Not interested."')],
    auto: () => 'yes',
    resolve: (c, x, k) => {
      const s = seats.seatsOf(c.w).find((y) => y.id === Number(x.guard));
      const p = me(c);
      if (!s || k !== 'yes' || p.outfitId === null) return;
      s.payroll[p.outfitId] = 150; seats.touchHolds(); if (P(c.w, s.holder)) remember(c.w, s.holder!, p.id, { kind: 'debt', act: 'offered_bribe', w: 8 });
      return 'He started the next week.';
    },
  },

  propose_made: {
    title: (c, x) => anew(c, 't:made', ['One of your men', `About ${first(per(c, x.man)!)}`, 'By the door, with his hat', 'He hasn\'t asked', 'Your name behind his']),
    text: (c, x) => {
      const m = per(c, x.man)!, F = first(m);
      return `${months(c)}. ${anew(c, 'made', [
        `${nm(m)} has earned for your crew for years and never once come up short. ${He(m)} has not asked. ${He(m)} has stood by the door at every meeting with ${his(m)} hat ready, waiting for you to.`,
        `${nm(m)}'s mother stopped you outside the church. She didn't say what it was about. She said that ${F} was a good boy, and that ${he(m)} wasn't getting any younger, and neither was she.`,
        `Somebody left ${nm(m)} off the list for the dinner, because ${he(m)} isn't made, and ${he(m)} drove the rest of you there. You could see ${him(m)} through the window, in the car, eating out of a paper bag.`,
        `A man in another crew has been made, and he's four years younger than ${nm(m)}. ${F} sent ${him(m)} a bottle. ${He(m)} asked the price of it twice.`,
        `You looked for somebody to send, and it was ${nm(m)} again. It has been ${F} every time since the spring. A man can be useful for so long that nobody thinks to thank him.`,
        `${nm(m)} was asked who ${he(m)} was with, by a man with a right to ask, and ${he(m)} said your name. The man said, “With, or of?” ${F} told you about it as a funny story.`,
      ])}`;
    },
    options: () => [opt('propose', '"Put his name up."', 'If the boss says yes, he will owe you his button.'), opt('wait', '"Not yet."', 'He will keep waiting. For a while.')],
    auto: () => 'propose',
    resolve: (c, x, k) => { const m = per(c, x.man); const o = c.w.outfits[Number(x.outfit)]; if (!m || !o || k !== 'propose') return; return table.performPersonBusiness(c, 'propose_made', m); },
  },
};

function payFromPurse(c: Ctx, p: Person, cost: number) {
  if (cost <= 0) return;
  const o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined;
  if (o && (p.rank === 'boss' || p.rank === 'underboss') && o.cash + o.clean >= cost) { if (o.cash >= cost) o.cash -= cost; else { o.clean -= cost - Math.max(0, o.cash); o.cash = Math.min(0, o.cash); } }
  else p.wealth -= cost;
}
function addHeatTo(p: Person, n: number) { p.heat = Math.min(100, (p.heat ?? 0) + n); }
import { bumpGen } from './world';
import { earnJuice } from './prison/juice';

function booksOpenFor(c: Ctx): boolean { const p = me(c); const o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined; return !o || family.booksOpen(c.w, o); }

function resolvePlotAgainst(c: Ctx, plotter: Person, k: string): string | void {
  const { w, rng } = c; const p = me(c);
  for (const s of w.schemes) if (!s.done && s.owner === plotter.id && s.target === p.id) { s.done = true; s.exposed = true; }
  if (!isAlive(plotter)) return;
  if (k === 'first') { const s = schemes.startScheme(c, 'murder', p, plotter, 'self-defence'); s.progress = 55; return 'Your men are already moving, and one of them has gone out to buy new gloves.'; }
  if (k === 'confront') {
    if (rng.chance(0.3 + skill(p, 'presence') * 0.025)) { acts.reconcile(c, p, plotter, 'in the back of a restaurant'); return `${plotter.first} looked at the tablecloth for a long time, and then put out ${his(plotter)} hand. It was damp.`; }
    return `${plotter.first} denied everything, politely, and asked after your health twice. ${He(plotter)} will hurry now.`;
  }
  if (k === 'boss') {
    const boss = per(c, w.outfits[p.outfitId ?? -1]?.boss);
    if (boss && isAlive(boss)) {
      favours.grantFavour(c, boss, p, 'large', `called ${nm(plotter)} off him`);
      remember(w, plotter.id, boss.id, { kind: 'dread', act: 'threatened', w: 25 });
      return `${boss.first} sent for ${plotter.first}. Nobody knows what was said. ${plotter.first} came out sweating through a clean shirt and has stopped asking about your barber.`;
    }
  }
  p.standing = Math.max(0, p.standing - 6);
  p.prisonUntil = undefined;
  return 'You took the train upstate to a cousin\'s farm and stayed until the leaves turned. You learned to milk a cow, badly.';
}

import { wedding as lifeWedding } from './life';

/** Fathers bring their daughters to a man the street has heard of: some standing in the outfit, and a reputation to go with it.
 *  A son is weighed by his father's name. */
export const hasAName = (p: Person) => p.standing >= 26 && p.rep.honour + p.rep.menace + p.rep.generosity + p.rep.cunning >= 8;

/** Seasonal player events: the Telling at Easter and Christmas, schooling, matches. */
export function seasonalPlayerEvents(c: Ctx) {
  const { w, rng } = c;
  const p = me(c);
  if (!isAlive(p)) return;
  const m = new Date(Date.UTC(1920, 0, 1) + w.day * 86400000).getUTCMonth();
  const house = w.houses[w.player.houseId];
  if ((m === 3 || m === 11) && house) {
    const elders = houseMembers(w, house.id).filter((x) => age(w, x) >= 45);
    const elder = elders.sort((a, b) => a.born - b.born)[0];
    if (elder) {
      const g = elderGrievance(c, elder);
      if (g) {
        const occasion = `${variety.tellingOccasion(house.heritage, m === 3)}, ${yearOfDay(w.day)}`;
        const text = `${occasion.charAt(0).toUpperCase()}${occasion.slice(1)}. ${variety.tellingOpening(w, elder, house.heritage, occasion, yearOfDay(g.day))}\n\n${memoryLine(w, elder, g, false)}\n\nThe youngest ones have heard it before. They listen anyway.`;
        raise(c, 'telling', { occasion, text, elder: elder.id });
      }
    }
  }
  // schooling: each child at eight
  for (const k of p.children.map((id) => w.people[id])) {
    if (!isAlive(k)) continue;
    if (age(w, k) === 8 && !k.upbringing && rng.chance(0.25)) raise(c, 'upbringing', { child: k.id });
  }
  // a match, now and then, for the player or the player's sons: but a father does not bring his daughter to a nobody
  if (rng.chance(0.05) && hasAName(p)) {
    // a house in the life with somebody to marry; and only if there is none, a girl from the wider city
    if (offerMatch(c)) return;
    const grooms = [p, ...p.children.map((id) => w.people[id])].filter((g) => isAlive(g) && g.sex === 'm' && age(w, g) >= 19 && age(w, g) <= 40 && !isAlive(P(w, g.spouse)));
    const groom = grooms[0];
    if (groom) {
      const brides = Object.values(w.houses).filter((h) => !h.civilian && h.id !== house.id).flatMap((h) => houseMembers(w, h.id))
        .filter((b) => b.sex === 'f' && b.birthHouse === b.houseId && age(w, b) >= 17 && age(w, b) <= 30 && !isAlive(P(w, b.spouse)) && b.tier === 'full');
      if (brides.length) raise(c, 'marriage_offer', { groom: groom.id, bride: rng.pick(brides).id });
      else {
        const any = Object.values(w.people).filter((b) => isAlive(b) && b.sex === 'f' && b.heritage === groom.heritage && age(w, b) >= 17 && age(w, b) <= 30 && !isAlive(P(w, b.spouse)) && b.houseId !== house.id);
        if (any.length) raise(c, 'marriage_offer', { groom: groom.id, bride: rng.pick(any).id });
      }
    }
  }
}

function elderGrievance(c: Ctx, elder: Person) {
  const { w } = c;
  let best: import('./types').Memory | undefined;
  for (const b of ensureIndex(w).relsBy.get(elder.id) ?? []) {
    const r = getRel(w, elder.id, b);
    if (!r) continue;
    for (const m of r.mems) if ((m.kind === 'wound' || m.kind === 'humiliation' || m.kind === 'betrayal') && m.w0 >= 25 && (!best || m.w > best.w)) best = m;
  }
  return best;
}

export function pendingFor(w: World): Decision[] { return w.pending; }

// ---------------------------------------------------------------- letters written by other modules
// Jobs, the deniables and the evenings register their own letters at startup (see wire.ts), so this file does not
// have to import them and module evaluation stays cycle-safe.
export type EventSpec = Spec;
export type EventCtx = Ctxt;
/** Letters of events.ts that a later file rewrites on purpose. Any other name used twice is one letter written over another, which is how a gang
 *  leader came to be told about nobody at all: `npm run check:letters` fails on it. */
const REWRITTEN = new Set(['war', 'asked_to_join']);
export const clashes: string[] = [];
/** Every letter there is, by name. */
export const letterKinds = () => Object.keys(SPECS);
const CHOOSERS: Record<string, (c: Ctx, x: Ctxt) => string | undefined> = {};
export function registerSpecs(extra: Record<string, Spec>, domains: Record<string, keyof Delegation> = {}, choosers: Record<string, (c: Ctx, x: Ctxt) => string | undefined> = {}) {
  for (const k of Object.keys(extra)) if (SPECS[k] && SPECS[k] !== extra[k] && !REWRITTEN.has(k)) clashes.push(k);
  Object.assign(SPECS, extra);
  Object.assign(DOMAIN, domains);
  Object.assign(CHOOSERS, choosers);
}
export const evOpt = (key: string, label: string, hint?: string, req?: string): DecisionOption => ({ key, label, hint, req });
export const evMonth = (c: Ctx) => fmtMonth(c.w.day);
export { closeKin, His, YEAR };
