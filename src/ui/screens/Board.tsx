// The Board: everybody who matters, pinned up, and the strings between them. His friends on one side, his enemies on the other, his house
// in the middle, and along the bottom the dead, turned to the wall. It is a tab of The Threads, and a page of its own in the first edition.
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { GoneView, ThreadsView } from '../../sim/threads/view';
import type { BoardView } from '../../sim/viewtypes';
import { Loading, T, typo } from '../components';
import { Nothing, PageHead, Section } from '../kit';
import { Face, Name } from '../people';
import { useQuery } from '../hooks';

type Edge = BoardView['edges'][number];
type Node = BoardView['nodes'][number];
interface Line { e: Edge; d: string }
const TIGHT: Record<Edge['kind'], number> = { nemesis: 6, feud: 8, rival: 14, grudge: 34, bond: 30, debt: 46, kin: 40 };
const ORDER: Edge['kind'][] = ['nemesis', 'feud', 'rival', 'grudge', 'debt', 'bond', 'kin'];
/** One string for each pair and kind, whichever of them it was written from. */
const strings = (edges: Edge[]) => { const seen = new Set<string>(); return edges.filter((e) => { const k = `${Math.min(e.a, e.b)}-${Math.max(e.a, e.b)}-${e.kind}${e.kind === 'debt' ? e.label : ''}`; return !seen.has(k) && !!seen.add(k); }); };

export function Wall({ gone }: { gone: GoneView[] }) {
  const b = useQuery<BoardView>({ q: 'board' });
  const box = useRef<HTMLDivElement>(null), [lines, setLines] = useState<Line[]>([]), [size, setSize] = useState({ w: 0, h: 0 });
  const [picked, setPicked] = useState<number>(), [over, setOver] = useState<number>();
  const edges = useMemo(() => strings(b?.edges ?? []), [b]);
  const draw = useCallback(() => {
    const el = box.current; if (!el) return;
    const at = el.getBoundingClientRect(), pin = new Map<number, { x: number; y: number }>();
    el.querySelectorAll<HTMLElement>('[data-who]').forEach((x) => { const r = (x.querySelector('.pic') ?? x).getBoundingClientRect(); pin.set(Number(x.dataset.who), { x: r.left - at.left + r.width / 2, y: r.top - at.top }); });
    setSize({ w: at.width, h: at.height });
    setLines(edges.flatMap((e) => { const p = pin.get(e.a), q = pin.get(e.b); if (!p || !q) return []; const long = Math.hypot(p.x - q.x, p.y - q.y); return [{ e, d: `M${p.x} ${p.y} Q${(p.x + q.x) / 2} ${(p.y + q.y) / 2 + TIGHT[e.kind] * Math.min(1.6, long / 240)} ${q.x} ${q.y}` }]; }));
  }, [edges]);
  useLayoutEffect(() => { draw(); const el = box.current; if (!el) return; const o = new ResizeObserver(draw); o.observe(el); return () => o.disconnect(); }, [draw]);
  if (!b) return <Loading what="Pinning up the photographs" />;
  const me = b.nodes.find((n) => n.ref.id === b.centre), one = (g: string) => b.nodes.filter((n) => n.group === g);
  const focus = picked ?? b.centre, lit = over ?? picked, who = (id: number) => b.nodes.find((n) => n.ref.id === id)?.ref;
  const said = edges.filter((e) => (e.a === focus || e.b === focus) && (e.kind !== 'kin' || focus !== b.centre)).sort((x, y) => ORDER.indexOf(x.kind) - ORDER.indexOf(y.kind));
  const pinned = (n: Node) => (
    <div key={n.ref.id} data-who={n.ref.id} className="pin" onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOver(n.ref.id); }} onPointerLeave={() => setOver(undefined)}>
      <Face p={n.ref} name={n.ref.id === b.centre ? 'You' : 'first'} note={n.ref.id === b.centre ? undefined : n.ref.kin ?? (n.group === 'family' ? undefined : n.ref.last)} size={n.ref.id === b.centre ? 'l' : 'm'} on={focus === n.ref.id} onPick={() => setPicked(picked === n.ref.id ? undefined : n.ref.id)} />
    </div>
  );
  const f = who(focus);
  return (
    <>
      <div className="pe-wall" ref={box}>
        <svg className="strings" width={size.w} height={size.h} aria-hidden="true">
          {lines.map(({ e, d }, i) => <path key={i} d={d} className={`${e.kind}${lit !== undefined ? (e.a === lit || e.b === lit ? ' lit-up' : ' back') : ''}`} />)}
        </svg>
        <div className="with" role="group" aria-label="With you">{one('friend').map(pinned)}</div>
        <div className="own" role="group" aria-label="Your house">{me && pinned(me)}{one('family').map(pinned)}</div>
        <div className="against" role="group" aria-label="Against you">{one('enemy').map(pinned)}</div>
      </div>
      {f && (
        <div className="pe-said" aria-live="polite">
          <h3>{focus === b.centre ? 'You' : <Name p={f} quiet />}</h3>
          <div>
            {said.length === 0 && <Nothing>{focus === b.centre ? 'Nobody has a string on you that you know of.' : `No string on ${f.sex === 'f' ? 'her' : 'him'} that you know of.`}</Nothing>}
            {said.map((e, i) => <p key={i}><Say e={e} me={b.centre} who={who} /></p>)}
          </div>
        </div>
      )}
      {gone.length > 0 && (
        <Section title="Turned to the wall">
          <div className="pe-gone">{gone.map((g) => (
            <div key={g.who.id} className={g.as}>
              <svg viewBox="0 0 20 34" aria-hidden="true"><path d={g.who.id % 2 ? 'M10 34 Q12 20 5 4' : 'M10 34 Q7 18 14 9'} /></svg>
              <Face p={g.who} turned name note={g.who.kin ?? (g.as === 'enemy' ? 'an enemy' : 'a friend')} />
            </div>
          ))}</div>
        </Section>
      )}
    </>
  );
}

/** A string, read out. */
function Say({ e, me, who }: { e: Edge; me: number; who: (id: number) => Node['ref'] | undefined }) {
  const a = who(e.a), c = who(e.b); if (!a || !c) return null;
  const mine = e.a === me, yours = e.b === me, A = mine ? 'You' : <Name p={a} quiet />, C = yours ? 'you' : <Name p={c} quiet />;
  const s = (you: string, he: string) => (mine ? you : he);
  switch (e.kind) {
    case 'nemesis': return <>{A} {s('have', 'has')} <T k="nemesis">sworn</T> to finish {C}.</>;
    case 'rival': return <>{A} {s('hate', 'hates')} {C}, and people know it.</>;
    case 'grudge': return <>{A} {s('hold', 'holds')} something against {C}.</>;
    case 'feud': return <>There’s <T k="feud">{typo(e.label ?? 'blood')}</T> between {mine || yours ? 'your house and the house of ' : 'the houses of '}{mine ? C : A}{!mine && !yours && <> and {C}</>}.</>;
    case 'bond': return yours ? <>You and {A} are close.</> : <>{A} and {C} are close.</>;
    case 'debt': return <>{A} {s('owe', 'owes')} {C}: {typo(e.label ?? '')}.</>;
    case 'kin': return <>{yours ? A : <Name p={c} quiet />} is your {e.label ?? 'own blood'}.</>;
  }
}

/** The page of its own that the first edition has. */
export function BoardScreen(_: { id?: number }) {
  const v = useQuery<ThreadsView>({ q: 'threads' });
  return <><PageHead line="Everybody who matters to you, and who’d be glad if you didn’t." /><Wall gone={v?.gone ?? []} /></>;
}
