// An evening. The room is drawn as a plan, the way a caterer would draw it, with the people standing about in it; beside it is
// what has happened so far, and what the player could do next. A beat takes the floor until he answers it. The second half of
// the file is his own list, before the doors open: who gets a chair, and which two sit next to him.
import { useEffect, useLayoutEffect, useRef, useState, type ReactElement } from 'react';
import type { RoomKind, TalkMove } from '../../sim/types';
import type { PersonRef, RoomPerson, RoomView } from '../../sim/viewtypes';
import { sim } from '../client';
import { play } from '../sound';
import { Hover, Portrait, useNav } from '../components';
import { useQuery } from '../hooks';

// ---------------------------------------------------------------- the furniture, from above

const N = (n: number) => Array.from({ length: n }, (_, i) => i);
const round = (x: number, y: number, r = 13, n = 6) => (
  <g key={`r${x}-${y}`}><circle cx={x} cy={y} r={r} />{N(n).map((i) => { const a = (i / n) * Math.PI * 2 + 0.3; return <circle key={i} cx={x + Math.cos(a) * (r + 7)} cy={y + Math.sin(a) * (r + 7)} r="3.4" />; })}</g>
);
const long = (x: number, y: number, w: number, h: number, n: number, both = true) => (
  <g key={`l${x}-${y}`}><rect x={x} y={y} width={w} height={h} />{N(n).map((i) => { const cx = x + ((i + 0.5) * w) / n; return <g key={i}>{both && <rect x={cx - 4} y={y - 11} width="8" height="7" rx="2" />}<rect x={cx - 4} y={y + h + 4} width="8" height="7" rx="2" /></g>; })}</g>
);
const steps = (x: number, y: number, w: number, h: number, n: number) => <g key={`s${x}-${y}`}><rect x={x} y={y} width={w} height={h} />{N(n - 1).map((i) => <line key={i} x1={x} x2={x + w} y1={y + ((i + 1) * h) / n} y2={y + ((i + 1) * h) / n} />)}<path d={`M${x + w / 2} ${y + h - 5} L${x + w / 2} ${y + 6} M${x + w / 2 - 4} ${y + 11} L${x + w / 2} ${y + 5} L${x + w / 2 + 4} ${y + 11}`} /></g>;
const swing = (x: number, y: number, r: number, flip = 1) => <path key={`d${x}-${y}-${flip}`} d={`M${x} ${y} L${x} ${y - r} A${r} ${r} 0 0 ${flip > 0 ? 1 : 0} ${x + r * flip} ${y}`} />;
const car = (x: number, y: number) => <g key={`c${x}-${y}`}><rect x={x} y={y} width="46" height="20" rx="6" /><path d={`M${x + 13} ${y + 3} L${x + 11} ${y + 17} M${x + 33} ${y + 3} L${x + 35} ${y + 17}`} /></g>;
const bush = (x: number, y: number, r: number) => <path key={`b${x}-${y}`} d={`${N(9).map((i) => { const a = (i / 9) * Math.PI * 2, b = ((i + 1) / 9) * Math.PI * 2; return `${i ? '' : `M${x + Math.cos(a) * r} ${y + Math.sin(a) * r}`} A${r * 0.42} ${r * 0.42} 0 0 1 ${x + Math.cos(b) * r} ${y + Math.sin(b) * r}`; }).join(' ')}`} />;
const wreath = (x: number, y: number, r: number) => <g key={`w${x}-${y}`}><circle cx={x} cy={y} r={r} /><circle cx={x} cy={y} r={r * 0.5} /></g>;

type Plan = { areas: string; cols: string; furn: Record<string, [string, ReactElement]> };
const PLAN: Record<RoomKind, Plan> = {
  wedding: {
    cols: '1.02fr 1.25fr 1.25fr 1.02fr', areas: '"top top top top" "kitchen floor floor bar" "kitchen band band bar" "yard yard yard yard"',
    furn: {
      top: ['0 0 420 80', <>{long(50, 40, 320, 16, 12, false)}<circle cx="210" cy="48" r="5" /></>],
      floor: ['0 0 200 90', <>{N(9).map((i) => <path key={i} d={`M${20 + i * 20} 8 L${20 + i * 20} 82`} />)}{N(5).map((i) => <path key={`h${i}`} d={`M12 ${11 + i * 17} L188 ${11 + i * 17}`} />)}</>],
      band: ['0 0 200 90', <>{round(40, 48)}{round(100, 56)}{round(160, 48)}</>],
      bar: ['0 0 100 190', <><rect x="66" y="16" width="16" height="158" />{N(8).map((i) => <circle key={i} cx="52" cy={28 + i * 19} r="5" />)}</>],
      kitchen: ['0 0 100 190', <>{swing(34, 60, 22)}{swing(78, 60, 22, -1)}<rect x="16" y="120" width="30" height="22" /><circle cx="24" cy="131" r="4.5" /><circle cx="38" cy="131" r="4.5" /><rect x="54" y="120" width="30" height="22" /></>],
      yard: ['0 0 420 70', <>{bush(36, 34, 17)}{bush(388, 38, 14)}{car(250, 34)}{car(310, 38)}</>],
    },
  },
  wake: {
    cols: '1fr 1fr 1fr', areas: '"front front front" "rows rows kitchen" "back back steps"',
    furn: {
      front: ['0 0 420 80', <><path d="M150 24 L172 14 L262 20 L262 46 L172 52 L150 42 Z" />{wreath(112, 34, 15)}{wreath(302, 34, 15)}{wreath(76, 40, 10)}{wreath(338, 40, 10)}</>],
      rows: ['0 0 280 90', <>{N(3).map((r) => N(12).map((i) => <rect key={`${r}-${i}`} x={30 + i * 19} y={18 + r * 24} width="11" height="10" rx="2" />))}</>],
      back: ['0 0 280 80', <><path d="M20 14 L170 14" />{N(8).map((i) => <path key={i} d={`M${30 + i * 18} 14 l0 7 m-4 3 a4 4 0 0 0 8 0`} />)}<rect x="212" y="28" width="38" height="26" /><path d="M231 30 L231 52" /></>],
      steps: ['0 0 130 80', steps(34, 10, 62, 62, 6)],
      kitchen: ['0 0 130 90', <><rect x="24" y="34" width="82" height="24" /><circle cx="44" cy="46" r="7" /><circle cx="66" cy="46" r="5" /><circle cx="84" cy="46" r="5" /></>],
    },
  },
  feast: {
    cols: '1.1fr 1fr 1fr', areas: '"church band wheel" "tables tables tables" "corner corner corner"',
    furn: {
      church: ['0 0 140 110', <><path d="M44 8 L96 8 L96 62 L44 62 Z M58 8 A12 9 0 0 1 82 8" /><path d="M36 70 L104 70 M30 78 L110 78 M24 86 L116 86" /></>],
      band: ['0 0 140 110', <><path d="M52 14 L88 14 L112 38 L112 72 L88 96 L52 96 L28 72 L28 38 Z" /><path d="M58 28 L82 28 L98 44 L98 66 L82 82 L58 82 L42 66 L42 44 Z" /></>],
      wheel: ['0 0 140 110', <><circle cx="52" cy="54" r="32" /><circle cx="52" cy="54" r="5" />{N(12).map((i) => { const a = (i / 12) * Math.PI * 2; return <line key={i} x1={52 + Math.cos(a) * 5} y1={54 + Math.sin(a) * 5} x2={52 + Math.cos(a) * 32} y2={54 + Math.sin(a) * 32} />; })}<rect x="98" y="30" width="26" height="48" /><path d="M98 38 L124 38" /></>],
      tables: ['0 0 420 90', <>{long(24, 38, 172, 14, 9)}{long(224, 38, 172, 14, 9)}</>],
      corner: ['0 0 420 66', <><path d="M10 12 L410 12" />{car(60, 26)}{car(130, 26)}{car(270, 26)}{car(340, 26)}</>],
    },
  },
  table: {
    cols: '1fr 1fr 1fr', areas: '"long long kitchen" "long long study" "front front stairs"',
    furn: {
      long: ['0 0 280 170', <>{long(30, 70, 220, 32, 9)}<rect x="12" y="81" width="8" height="9" rx="2" /><rect x="260" y="81" width="8" height="9" rx="2" /></>],
      kitchen: ['0 0 130 90', <>{swing(24, 74, 20)}<rect x="66" y="14" width="46" height="26" />{[76, 90, 104].map((x) => <circle key={x} cx={x} cy="27" r="5" />)}<rect x="66" y="50" width="46" height="18" rx="3" /></>],
      study: ['0 0 130 90', <><path d="M20 78 L46 78" strokeWidth="2.6" /><rect x="58" y="26" width="52" height="24" /><rect x="79" y="56" width="10" height="9" rx="2" /></>],
      front: ['0 0 280 90', <>{bush(232, 44, 24)}<path d="M232 34 l3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1 Z" /><rect x="34" y="50" width="72" height="22" rx="5" /><path d="M58 50 L58 72 M82 50 L82 72" /><rect x="138" y="16" width="44" height="16" /><path d="M138 25 L182 25" /></>],
      stairs: ['0 0 130 90', steps(38, 12, 54, 68, 7)],
    },
  },
  party: {
    cols: '1fr 1fr 1fr', areas: '"bar bar piano" "tables tables piano" "cards cards stairs"',
    furn: {
      bar: ['0 0 280 80', <><rect x="20" y="14" width="240" height="14" />{N(11).map((i) => <circle key={i} cx={32 + i * 21.6} cy="40" r="5" />)}</>],
      tables: ['0 0 280 90', <>{round(46, 46)}{round(110, 54)}{round(174, 46)}{round(238, 54)}</>],
      piano: ['0 0 130 190', <><path d="M34 66 L96 66 L96 78 L34 78 Z" /><path d="M34 78 L34 134 Q36 146 48 142 Q62 136 66 118 Q70 102 84 100 Q96 98 96 90 L96 78" /><rect x="54" y="50" width="22" height="9" rx="2" /></>],
      cards: ['0 0 280 80', <>{round(140, 40, 19, 6)}</>],
      stairs: ['0 0 130 80', steps(38, 8, 54, 64, 7)],
    },
  },
};

// ---------------------------------------------------------------- the evening

const LEFT = ['It is late.', 'There is time for one more thing.', 'There is time for two more things.', 'There is time for three more things.', 'The night is young yet.'];
const HEAD: Record<RoomKind, string> = { wedding: 'A WEDDING', wake: 'A WAKE', feast: "THE SAINT'S STREET", table: 'AT THE TABLE', party: 'AN EVENING' };
/** How much of the story he has already read, so that what is new stands out when he comes back from a talk. */
let read = { key: '', n: 0 };

function Plate({ p, on, dim, twin, onPick }: { p: RoomPerson; on: boolean; dim: boolean; twin: boolean; onPick: () => void }) {
  return (
    <button className={`plate${on ? ' on' : ''}${dim ? ' dim' : ''}${p.been ? ' been' : ''}${p.sore ? ' sore' : ''}`} onClick={onPick} aria-pressed={on} title={p.stand}>
      <span className="pic"><Portrait p={p.who} size={42} />{p.due && <i className="due" aria-label="Expects a word before you go" />}{p.want && <i className="want" aria-label="You know what this one wants" />}</span>
      <span className="nm">{p.who.first}</span>
      <span className="ln">{p.who.last}{twin ? `, ${p.who.age}` : ''}</span>
    </button>
  );
}

export function RoomCard() {
  const nav = useNav();
  const [v, setV] = useState<RoomView | null>();
  const [sel, setSel] = useState<number>();
  const [picking, setPicking] = useState<TalkMove>();
  const [from, setFrom] = useState(0);
  const [busy, setBusy] = useState(false);
  const said = useRef<HTMLDivElement>(null);
  const usual = useQuery<{ label: string; hint: string } | null>({ q: 'manner' });
  const take = (r: RoomView | null, before: number) => { setFrom(before); setV(r); if (r) read = { key: r.title + r.at, n: r.lines.length }; };
  useEffect(() => { sim.query<RoomView | null>({ q: 'room' }).then((r) => take(r, r && read.key === r.title + r.at ? Math.min(read.n, r.lines.length) : 0)); }, []);
  useLayoutEffect(() => {
    const el = said.current;
    if (!el) return;
    // the first new line at the top when there is more than a screenful of them, the bottom otherwise
    const first = el.children[from] as HTMLElement | undefined;
    el.scrollTop = first && from > 0 ? Math.min(first.offsetTop - el.offsetTop - 8, el.scrollHeight) : from === 0 ? 0 : el.scrollHeight;
  }, [v?.lines.length]);
  if (!v) return null;
  if (v.plan) return <ListCard v={v} reload={async () => { take(await sim.query<RoomView | null>({ q: 'room' }), 0); }} />;

  /** The rest of the evening goes the way that he usually is, and he reads what was said. */
  const leave = async () => {
    if (busy) return;
    setBusy(true);
    const before = v.lines.length;
    try { const r = await sim.command<{ ok: boolean; text: string }>({ c: 'room', op: 'auto' }); if (!r.ok && r.text) nav.toast(r.text); take(await sim.query<RoomView | null>({ q: 'room' }), before); nav.refresh(); } finally { setBusy(false); }
  };
  const run = async (op: 'do' | 'answer', key: string, who?: number, sub?: string) => {
    if (busy) return;
    setBusy(true);
    play('choose');
    const before = v.lines.length;
    try {
      const r = await sim.command<{ ok: boolean; text: string }>({ c: 'room', op, key, who, sub });
      if (!r.ok && r.text) nav.toast(r.text);
      const next = await sim.query<RoomView | null>({ q: 'room' });
      take(next, before);
      if (key !== 'send' && key !== 'bring') setSel(undefined);
    } finally { setPicking(undefined); setBusy(false); }
  };
  const people = v.spots.flatMap((s) => s.people), who = people.find((p) => p.who.id === sel), beat = v.beat;
  const twin = (p: RoomPerson) => people.some((q) => q !== p && q.who.first === p.who.first && q.who.last === p.who.last);
  const inBeat = (id: number) => !!beat && (beat.who?.id === id || beat.other?.id === id);
  const watch = v.moves.find((m) => m.key === 'watch'), moves = v.moves.filter((m) => m.key !== 'watch');
  const close = async () => { await sim.command({ c: 'room', op: 'close' }); read = { key: '', n: 0 }; nav.refresh(); };
  const plan = PLAN[v.kind];
  const pick = (m: TalkMove, op: 'do' | 'answer', id?: number) => { if (m.subs?.length) setPicking(m); else run(op, m.key, id); };
  const Opt = ({ m, go }: { m: TalkMove; go: () => void }) => (
    <button className="opt" disabled={m.off || busy} onClick={go}><span>{m.label}{m.req && <span className="req">{m.req}</span>}</span>{m.hint && <span className="hint">{m.hint}</span>}</button>
  );
  return (
    <div className="veil" role="dialog" aria-modal="true" aria-labelledby="room-title">
      <div className={`letter room ${v.kind}`}>
        <div className="stamp"><span>{HEAD[v.kind]}</span><span>{sim.latest?.dateLong}</span></div>
        <div className="room-head"><h2 id="room-title">{v.title}</h2><span className="muted">{v.at}</span></div>
        <div className="room-grid">
          <div className={`floor${beat ? ' held' : ''}${v.done ? ' over' : ''}`} style={{ gridTemplateAreas: plan.areas, gridTemplateColumns: plan.cols }}>
            {v.spots.map((s) => {
              const f = plan.furn[s.key], w = watch?.subs?.find((q) => q.key === s.key);
              return (
                <section key={s.key} className={`spot${s.here ? ' here' : ''}`} style={{ gridArea: s.key }}>
                  {f && <svg className="furn" viewBox={f[0]} preserveAspectRatio="xMidYMid meet" aria-hidden="true">{f[1]}</svg>}
                  <h4><span>{s.label}</span>{w && !beat && !v.done && <button className="plink" title="You see more when you're not talking." disabled={busy} onClick={() => run('do', 'watch', undefined, s.key)}>watch</button>}</h4>
                  <div className="plates">
                    {s.here && <span className="plate me"><span className="pic"><Portrait p={v.me} size={42} /></span><span className="nm">You</span></span>}
                    {s.people.map((p) => <Plate key={p.who.id} p={p} on={inBeat(p.who.id) || (!beat && sel === p.who.id)} dim={!!beat && !inBeat(p.who.id)} twin={twin(p)} onPick={() => { if (!beat && !v.done) { setPicking(undefined); setSel(sel === p.who.id ? undefined : p.who.id); } }} />)}
                  </div>
                  {s.line && <p className="glance">{s.line}</p>}
                </section>
              );
            })}
          </div>
          <div className="room-side">
            <div className="room-said" ref={said} aria-live="polite">
              {v.lines.map((l, i) => (
                <p key={i} className={`${l.by}${i >= from ? ' new' : ''}`}>{l.who && l.by === 'him' ? <><span className="by">{l.who}</span> “{l.text}”</> : l.text}</p>
              ))}
            </div>
            {v.done ? (
              <div className="room-end">
                {v.got.length > 0 && <><h4 className="who-h">What you came away with</h4><ul>{v.got.map((g, i) => <li key={i}>{g}</li>)}</ul></>}
                <div className="talk-foot"><span /><button className="btn primary" autoFocus onClick={close}>Go home</button></div>
              </div>
            ) : picking ? (
              <div className="room-do">
                <div className="talk-ask"><b>{picking.label}.</b> <button className="plink small" onClick={() => setPicking(undefined)}>Something else</button></div>
                <div className="room-opts">{picking.subs!.map((s) => <Opt key={s.key} m={s} go={() => run(beat ? 'answer' : 'do', picking.key, beat ? undefined : who?.who.id, s.key)} />)}</div>
              </div>
            ) : beat ? (
              <div className="room-do"><div className="room-opts">{beat.answers.map((m) => <Opt key={m.key} m={m} go={() => pick(m, 'answer')} />)}</div></div>
            ) : who ? (
              <div className="room-do">
                <div className="room-who">
                  <Portrait p={who.who} size={58} />
                  <div><b>{who.who.first} {who.who.last}</b>{who.as && <span className="muted">, {who.as}</span>}<p className="small ink2">{who.stand}{who.want ? ` ${who.want}` : ''}{who.due ? ` ${who.who.sex === 'f' ? 'She' : 'He'}'ll mind if you go home without a word.` : ''}</p></div>
                </div>
                <div className="room-opts">{who.acts.map((m) => <Opt key={m.key} m={m} go={() => pick(m, 'do', who.who.id)} />)}</div>
              </div>
            ) : (
              <div className="room-do">
                <p className="small muted room-tip">Pick somebody out in the room{moves.length ? ', or:' : '.'}</p>
                <div className="room-opts">{moves.map((m) => <Opt key={m.key} m={m} go={() => pick(m, 'do')} />)}</div>
              </div>
            )}
          </div>
        </div>
        {!v.done && (
          <div className="talk-foot room-foot">
            <span className="small muted">{LEFT[Math.min(LEFT.length - 1, v.left)]}<span className="key"><i className="due" /> expects a word before you go</span><span className="key"><i className="want" /> you know what this one wants</span><span className="key blood">in red, has something against you</span></span>
            {usual && !beat && <span className="room-usual"><button className="btn" disabled={busy} onClick={leave}>Let it go the usual way</button><Hover tip={<><h5>{usual.label}</h5><div>{usual.hint} Whoever wants a word is seen first, then the people who matter, and you're told afterwards what was said. Nothing is done that can't be taken back. You can change how you usually are on the Corner.</div></>}><span className="small">{usual.label.toLowerCase()}</span></Hover></span>}
            <button className="btn" disabled={busy || !!beat} onClick={() => run('do', 'coat')}>{v.mine ? 'See them out' : 'Get your coat'}</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- his own list

function ListCard({ v, reload }: { v: RoomView; reload: () => Promise<void> }) {
  const nav = useNav(), p = v.plan!;
  const order = useRef(p.pool.map((x) => x.who.id));
  const [busy, setBusy] = useState(false);
  const run = async (key: string, who?: number) => {
    if (busy) return;
    setBusy(true);
    play('choose');
    try { const r = await sim.command<{ ok: boolean; text: string }>({ c: 'room', op: 'plan', key, who }); if (!r.ok) nav.toast(r.text); await reload(); } finally { setBusy(false); }
  };
  const rows = order.current.map((id) => p.pool.find((x) => x.who.id === id)).filter((x): x is (typeof p.pool)[number] => !!x);
  const off = rows.filter((x) => !x.asked && x.minds > 0), left = p.chairs - p.asked;
  const chair = (x: PersonRef | undefined, side: string) => (
    <div className={`chair${x ? '' : ' empty'}`}>
      {x ? <button className="plate" onClick={() => run('beside', x.id)} title="Move somebody else up"><span className="pic"><Portrait p={x} size={76} /></span><span className="nm">{x.first} {x.last}</span></button> : <><span className="seat" /><span className="small muted">{side}</span></>}
    </div>
  );
  return (
    <div className="veil" role="dialog" aria-modal="true" aria-labelledby="room-title">
      <div className="letter room list">
        <div className="stamp"><span>THE LIST</span><span>{sim.latest?.dateLong}</span></div>
        <div className="room-head"><h2 id="room-title">{v.title}</h2><span className="muted">{v.at}</span></div>
        <div className="room-grid">
          <div className="names">
            {rows.map((x) => (
              <div key={x.who.id} className={`name${x.asked ? ' asked' : ''}`}>
                <button className="tick" role="checkbox" aria-checked={x.asked} disabled={busy} onClick={() => run('ask', x.who.id)}>
                  <span className="box" aria-hidden="true">{x.asked ? '✓' : ''}</span><Portrait p={x.who} size={38} />
                  <span className="t"><b>{x.who.first} {x.who.last}</b>{x.as && <span className="muted">, {x.as}</span>}{x.notes.map((n, i) => <span key={i} className={`note ${n.tone}`}>{n.text}</span>)}</span>
                </button>
                {x.asked && <button className="plink small" disabled={busy} onClick={() => run('beside', x.who.id)}>{x.beside ? 'move down' : 'next to me'}</button>}
              </div>
            ))}
          </div>
          <div className="room-side">
            <p className="left"><b>{left || 'No'}</b> {left === 1 ? 'chair' : 'chairs'} left, of {p.chairs}</p>
            <div className="head-table">{chair(p.beside[0], 'On your left')}<div className="chair"><span className="plate me"><span className="pic"><Portrait p={v.me} size={76} /></span><span className="nm">You</span></span></div>{chair(p.beside[1], 'On your right')}</div>
            <p className="small ink2">Everybody will look to see who has the two chairs next to yours.</p>
            {off.length > 0 && <>
              <h4 className="who-h">Not on it, and will hear of it</h4>
              <p className="small">{off.map((x) => `${x.who.first} ${x.who.last}`).join(', ')}.</p>
            </>}
            <div className="talk-foot"><span className="small muted">Your own house doesn't need asking.</span><button className="btn primary" disabled={busy || p.asked === 0} onClick={() => run('doors')}>Open the doors</button></div>
          </div>
        </div>
      </div>
    </div>
  );
}
