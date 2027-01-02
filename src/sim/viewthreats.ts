// The standing warning: every live move on a place of the player's own outfit that he has been told of, for the line that every page carries
// until it's over. It says only what the watch (watch.ts) and the Corner's own raids have already told him, and no more.
import { numberWord } from './text';
import type { Operation, World } from './types';
import type { ThreatView } from './viewtypes';
import { monthsLeft } from './watch';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Worked out with every summary, so it looks at nothing until there is something to look at. */
export function threatsOf(w: World): ThreatView[] | undefined {
  const mine = w.people[w.player.charId]?.outfitId, seen = w.watch?.seen ?? {}, raids = w.player.corner?.raids ?? [];
  if (mine === undefined || mine === null) return undefined;
  const ids = new Set<number>();
  for (const it of Object.values(seen)) if (it.against) ids.add(it.op);
  for (const r of raids) if (r.known) ids.add(r.op);
  if (!ids.size) return undefined;
  const out: { left: number; t: ThreatView }[] = [];
  for (const op of w.ops) {
    if (!ids.has(op.id) || op.done || op.venue === undefined || (op.kind !== 'takeover' && op.kind !== 'bombing')) continue;
    const v = w.venues.find((x) => x.id === op.venue);
    if (!v || v.owner !== mine) continue;
    const it = seen[op.id], known = raids.find((r) => r.op === op.id)?.known ?? 0, told = it?.stage === 'planned' || it?.stage === 'underway', sure = told || known >= 2;
    // the watch may have the wrong outfit. Once it has a name on the Corner it's the right one
    const who = known >= 2 ? w.outfits[op.outfit]?.name : told && it.culprit !== undefined ? w.outfits[it.culprit]?.name : undefined;
    const does = op.kind === 'bombing' ? 'to blow up' : 'to take';
    const text = known >= 3 ? `${cap(who ?? 'somebody')} means ${does} ${v.name}, and has picked a night.`
      : sure ? `${cap(who ?? 'somebody')} means ${does} ${v.name}. ${when(op, it?.stage, known)}`
        : it ? `There's talk of a move on ${v.name}.` : `Somebody has been looking at ${v.name}.`;
    out.push({ left: known >= 3 ? 0 : sure ? monthsLeft(op) : 99, t: { op: op.id, hood: v.hood, place: v.name, text, sure, mark: it ? `op${op.id}` : `corner${op.id}`, ...(known ? { corner: true } : {}) } });
  }
  return out.length ? out.sort((a, b) => a.left - b.left).map((x) => x.t) : undefined;
}
/** As near as he has been told: the watch counts the months of a plan, and the Corner hears roughly. */
function when(op: Operation, stage: string | undefined, known: number): string {
  if (stage === 'planned') { const n = monthsLeft(op); return n === 1 ? 'About a month.' : `About ${numberWord(n)} months.`; }
  if (known >= 2) return op.progress >= 60 ? 'Within the month.' : op.progress >= 30 ? 'In a month or two.' : 'In two or three months.';
  return 'It could come at any time.';
}
