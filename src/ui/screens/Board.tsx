import type { BoardView } from '../../sim/viewtypes';
import { Hover, Loading, Portrait, T, useNav } from '../components';
import { useQuery } from '../hooks';

const W = 1000, H = 720;
const STYLE: Record<string, { stroke: string; width: number; dash?: string; label: string }> = {
  nemesis: { stroke: 'var(--blood)', width: 3.4, label: 'Nemesis' },
  rival: { stroke: 'var(--blood)', width: 2.2, label: 'Rival' },
  grudge: { stroke: 'var(--blood)', width: 1.2, dash: '5 4', label: 'Grudge' },
  feud: { stroke: 'var(--blood)', width: 2.4, dash: '1 5', label: 'Blood feud' },
  bond: { stroke: 'var(--ink-2)', width: 1.4, label: 'Close' },
  debt: { stroke: 'var(--law)', width: 1.4, dash: '7 4', label: 'Owes a favour' },
  kin: { stroke: 'var(--rule-2)', width: 1, label: 'Family' },
};

export function BoardScreen({ id }: { id?: number }) {
  const nav = useNav();
  const b = useQuery<BoardView>({ q: 'board', id });
  if (!b) return <Loading what="Pinning up the photographs" />;
  // lay the faces out in rings around the centre
  const pos = new Map<number, { x: number; y: number }>();
  const rings = [0, 1, 2].map((r) => b.nodes.filter((n) => n.ring === r));
  const cx = W / 2, cy = H / 2 + 10;
  rings.forEach((list, r) => {
    const rx = r === 0 ? 0 : r === 1 ? 190 : 410;
    const ry = r === 0 ? 0 : r === 1 ? 140 : 280;
    list.forEach((n, i) => {
      const a = (i / Math.max(1, list.length)) * Math.PI * 2 - Math.PI / 2 + (r === 2 ? Math.PI / list.length : 0);
      pos.set(n.ref.id, { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
    });
  });
  const curve = (a: { x: number; y: number }, c: { x: number; y: number }, bend: number) => {
    const mx = (a.x + c.x) / 2, my = (a.y + c.y) / 2 + bend;
    return `M ${a.x} ${a.y} Q ${mx} ${my} ${c.x} ${c.y}`;
  };
  const seen = new Set<string>();
  return (
    <div>
      <h1>The Board</h1>
      <p className="ink2">The investigator's wall, seen from the other side: your family, the people who matter to it, and the threads between them, as far as your sources can see. Hover a thread to read it; click a face to open the file.</p>
      <div className="board-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Relationship board">
          <rect width={W} height={H} fill="url(#ht-ground)" opacity=".5" />
          {b.edges.map((e, i) => {
            const a = pos.get(e.a), c = pos.get(e.b);
            if (!a || !c) return null;
            const key = `${Math.min(e.a, e.b)}-${Math.max(e.a, e.b)}-${e.kind}`;
            if (seen.has(key) && e.kind !== 'debt') return null;
            seen.add(key);
            const st = STYLE[e.kind];
            return (
              <Hover as="g" key={i} tip={<><h5>{st.label}</h5><div className="small">{label(b, e)}</div></>}>
                <path d={curve(a, c, e.kind === 'debt' ? 30 : 14)} fill="none" stroke={st.stroke} strokeWidth={st.width} strokeDasharray={st.dash} opacity={e.kind === 'kin' ? 0.7 : 0.9} />
                <path d={curve(a, c, e.kind === 'debt' ? 30 : 14)} fill="none" stroke="transparent" strokeWidth={12} />
              </Hover>
            );
          })}
          {b.nodes.map((n) => {
            const p = pos.get(n.ref.id)!;
            const s = n.ring === 0 ? 92 : n.ring === 1 ? 62 : 56;
            const h = s * 1.2;
            return (
              <g key={n.ref.id} style={{ cursor: 'pointer' }} onClick={() => nav.go('dossier', n.ref.id)}>
                <rect x={p.x - s / 2 - 4} y={p.y - h / 2 - 4} width={s + 8} height={h + 30} fill="var(--card)" stroke="var(--rule-2)" />
                <Portrait p={n.ref} size={s} x={p.x - s / 2} y={p.y - h / 2} />
                <circle cx={p.x} cy={p.y - h / 2 - 4} r={4} fill={n.group === 'enemy' ? 'var(--blood)' : n.group === 'you' ? 'var(--ink)' : 'var(--ink-3)'} />
                <text x={p.x} y={p.y + h / 2 + 13} textAnchor="middle" fontFamily="var(--cond)" fontSize={n.ring === 0 ? 15 : 12.5} fontWeight={600} fill="var(--ink)">{n.ref.first} {n.ref.last}</text>
                <text x={p.x} y={p.y + h / 2 + 24} textAnchor="middle" fontFamily="var(--serif)" fontStyle="italic" fontSize={10.5} fill="var(--ink-3)">{n.ref.kin ?? n.ref.house}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="board-legend">
        {Object.entries(STYLE).map(([k, s]) => <span key={k}><i style={{ borderTopColor: s.stroke, borderTopStyle: s.dash ? 'dashed' : 'solid', borderTopWidth: Math.max(1, s.width) }} />{k === 'nemesis' ? <T k="nemesis">{s.label}</T> : k === 'feud' ? <T k="feud">{s.label}</T> : s.label}</span>)}
      </div>
    </div>
  );
}

function label(b: BoardView, e: BoardView['edges'][number]) {
  const a = b.nodes.find((n) => n.ref.id === e.a)?.ref, c = b.nodes.find((n) => n.ref.id === e.b)?.ref;
  const an = a ? `${a.first} ${a.last}` : 'Someone', cn = c ? `${c.first} ${c.last}` : 'someone';
  switch (e.kind) {
    case 'nemesis': return `${an} has sworn vengeance on ${cn}.`;
    case 'rival': return `${an} counts ${cn} a rival. Hatred ${Math.round(e.weight)}.`;
    case 'grudge': return `${an} holds a grudge against ${cn}.`;
    case 'feud': return `Blood between the houses, ${e.label}.`;
    case 'bond': return `${an} and ${cn} are close.`;
    case 'debt': return `${an} owes ${cn}: ${e.label}.`;
    case 'kin': return `${cn} is your ${e.label ?? 'kin'}.`;
  }
}
