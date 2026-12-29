// A round table, seen from above, with faces on it. First he puts the cards out. Then the evening is a course at a time, or a question at a
// time, and everybody stays where he put them.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { dinnerView } from '../../../sim/v2/dinner/view';
import type { Page } from '../../../sim/v2/named';
import { sim } from '../../client';
import { Hover, Portrait, typo, useNav } from '../../components';
import { W } from '../bits';
import { Top } from '../books/Desk';
import { room } from '../court/sound';
import '../court/court.css';
import '../books/books.css';
import '../bigday/bigday.css';
import './dinner.css';

type V = Page<NonNullable<ReturnType<typeof dinnerView>>>;
type G = V['guests'][number];
type Go = (arg: Record<string, unknown>, noise?: string) => Promise<void>;
interface Has { v: V; go: Go; busy: boolean; snd: ReactNode }
const get = () => sim.query<V | null>({ q: 'ext', page: 'dinner' });

export function DinnerOverlay() {
  const nav = useNav(), [v, setV] = useState<V | null>(), [busy, setBusy] = useState(false), [sound, setSound] = useState(room.on), root = useRef<HTMLElement>(null), live = useRef(true);
  const fresh = async () => { const x = await get(); if (live.current) setV(x); if (!x) nav.refresh(); };
  useEffect(() => { live.current = true; void fresh().then(() => root.current?.focus({ preventScroll: true })); return () => { live.current = false; }; }, []);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) e.stopImmediatePropagation(); }; window.addEventListener('keydown', key, true); return () => window.removeEventListener('keydown', key, true); }, []);
  useEffect(() => { root.current?.querySelector('.bk-scroll')?.scrollTo({ top: 0 }); }, [v?.stage, v?.peace?.n, v?.mountain?.at]);
  if (v === undefined) return <div className="veil ct-veil" />;
  if (!v) return null;
  const go: Go = async (arg, noise = 'page') => { if (busy) return; setBusy(true); try { room.play(noise as 'page'); await sim.command<string>({ c: 'ext', act: 'dinner', arg }); await fresh(); } finally { setBusy(false); } };
  const snd = <button className="ct-snd" aria-pressed={sound} onClick={() => setSound(room.toggle())}>{sound ? 'Sound on' : 'Sound off'}</button>, all = { v, go, busy, snd };
  return <div className="veil ct-veil"><section ref={root} tabIndex={-1} className="ct bk bd dn" role="dialog" aria-modal="true" aria-label="The dinner"><div className="bk-floor">
    {v.stage === 'seats' ? <Cards {...all} /> : v.kind === 'peace' ? <Courses {...all} /> : <Questions {...all} />}
  </div></section></div>;
}

/** Everybody where they're sitting. The player has the chair at the bottom. */
function Round({ v, on, pick, mark, busy }: { v: V; on?: number; pick?: (chair: number, id?: number) => void; mark?: (id: number) => string | undefined; busy: boolean }) {
  const n = v.chairs.length + 1, at = (i: number) => { const a = Math.PI / 2 + ((i + 1) / n) * Math.PI * 2; return { left: `${50 + Math.cos(a) * 41}%`, top: `${50 + Math.sin(a) * 36}%` }; };
  return <div className="dn-table"><svg viewBox="0 0 300 220" aria-hidden><ellipse cx="150" cy="110" rx="92" ry="50" className="cloth" /><ellipse cx="150" cy="110" rx="83" ry="43" className="hem" />
    {Array.from({ length: n }, (_, i) => { const a = Math.PI / 2 + (i / n) * Math.PI * 2; return <circle key={i} cx={150 + Math.cos(a) * 70} cy={110 + Math.sin(a) * 33} r="7" className="plate" />; })}<path d="M139 104h22M144 98v12M156 98v12" className="lamp" /></svg>
    <span className="dn-seat you" style={{ left: '50%', top: '86%' }}><Portrait p={v.refs[v.self.id]} size={46} /><small>You</small></span>
    {v.chairs.map((c, i) => { const p = c && v.refs[c.id], m = c && mark?.(c.id); return <button key={i} className={`dn-seat${p ? '' : ' empty'}${c && on === c.id ? ' on' : ''}${m ? ` is-${m}` : ''}`} style={at(i) as CSSProperties} disabled={busy || !pick} onClick={() => pick?.(i, c?.id)} aria-label={p ? p.first : `Chair ${i + 1}, empty`}>{p ? <><Portrait p={p} size={46} /><small>{p.first}</small></> : <i>{i + 1}</i>}</button>; })}
  </div>;
}
const LISTEN = ({ v, g }: { v: V; g: G }) => <>{g.heeds && <p className="dn-l"><W k="dnheeds">Listens to</W> <b>{v.refs[g.heeds.id]?.first}</b>. <W k="dnnever">Would never agree with</W> <b>{g.never && v.refs[g.never.id]?.first}</b>.</p>}</>;

function Cards({ v, go, busy, snd }: Has) {
  const [on, setOn] = useState<number>(), g = v.guests.find((x) => x.id === on), standing = v.guests.filter((x) => x.chair < 0), hill = v.kind === 'mountain', done = v.full;
  const pick = (chair: number, id?: number) => { if (on !== undefined && on !== id) { const next = standing.find((x) => x.id !== on); void go({ do: 'sit', id: on, chair }).then(() => setOn(id ?? next?.id)); } else if (id !== undefined) setOn(on === id ? undefined : id); };
  return <><Top title={hill ? 'The hotel dining room' : 'The seating plan'} sub={hill ? 'Six chairs, with yours. Seven families' : 'Who sits by whom'} snd={snd} />
    <Round v={v} on={on} pick={pick} busy={busy} />
    <div className="bk-scroll">
      {standing.length > 0 && <div className="dn-hand">{standing.map((x) => { const p = v.refs[x.id]; return p && <button key={x.id} className={on === x.id ? 'on' : ''} aria-pressed={on === x.id} disabled={busy} onClick={() => setOn(on === x.id ? undefined : x.id)}><Portrait p={p} size={52} /><small>{p.first}</small></button>; })}</div>}
      {g && v.refs[g.id] ? <article className="dn-card"><h2>{v.refs[g.id].first} {v.refs[g.id].last}<small>{typo(g.outfit)}</small></h2>
        {hill ? <><ul className="dn-mind">{g.mind?.map((m) => <li key={m.key} className={m.n > 0 ? 'yes' : 'no'}><span>{v.mountain?.matters.find((x) => x.key === m.key)?.name}</span><b>{m.t}</b></li>)}</ul><LISTEN v={v} g={g} /></>
        : <><p className="dn-l"><W k="dnhabit">At a table</W>: {typo(g.habit)}</p><p className="dn-l"><b>{typo(g.cant)}</b></p>
          {g.with.map((q) => <p key={q.id} className={`dn-with ${q.n > 0 ? 'no' : 'yes'}`}><b>{v.refs[q.id]?.first}</b> {typo(q.why ?? '')}</p>)}</>}
        {g.chair >= 0 && <button className="bd-auto" disabled={busy} onClick={() => void go({ do: 'stand', id: g.id })}>Take the card back</button>}
      </article> : <p className="tp-p dn-lead">{hill ? 'Press somebody, and then a chair. They\'ll speak in the order that they sit, and each of them listens to somebody and can\'t stand somebody else. Whoever is left over has to be told.' : done ? 'Press two of them to change them round. When you\'re happy, open the doors.' : 'Press somebody, and then press a chair. Everybody has somebody that they can\'t sit beside. You\'re at the bottom, and you\'re no trouble to anybody.'}</p>}
    </div>
    <div className="bk-foot bd-foot"><button className="ct-go" disabled={busy || !done} onClick={() => void go({ do: 'doors' }, 'shut')}>{done ? (hill ? 'Shut the dining room door' : 'Ask them to sit') : `${v.chairs.filter((c) => !c).length} chairs to fill`}</button>
      {!hill && <button className="bd-auto" disabled={busy} onClick={() => void go({ do: 'sense' })}><Hover tip="Somebody with sense puts the cards out so that there's as little trouble as there can be. You can still move them.">Let the cook do it</Hover></button>}</div></>;
}

const Log = ({ v }: { v: V }) => <>{v.log.map((l, i) => <p key={i} className={`dn-log${(l.n ?? 0) < 0 ? ' no' : (l.n ?? 0) > 0 ? ' yes' : ''}`} style={{ '--n': i } as CSSProperties}>{typo(l.t)}</p>)}</>;
const HOW: Record<string, string> = { yes: 'dn-yes', no: 'dn-no' };
function Courses({ v, go, busy, snd }: Has) {
  const [on, setOn] = useState<number>(), p = v.peace!, g = v.guests.find((x) => x.id === on), ref = g && v.refs[g.id], who = (id: number) => p.signs.filter((s) => s.who.some((x) => x.id === id)).length;
  const act = (what: string, noise?: string) => { setOn(undefined); void go({ do: what, id: on }, noise); };
  if (v.stage === 'over') return <><Top title="The end of the evening" sub={p.course} snd={snd} /><Round v={v} busy={busy} /><div className="bk-scroll"><Log v={v} /></div><div className="bk-foot bd-foot"><button className="ct-go" disabled={busy} onClick={() => void go({ do: 'close' }, 'shut')}>Go on</button></div></>;
  return <><Top title={p.course} sub={`${p.n} of ${p.of}. ${v.room}`} snd={snd} />
    <div className={`bd-bar thin${v.calm < 32 ? ' low' : ''}`} role="img" aria-label={v.room}><i style={{ width: `${v.calm}%` }} /></div>
    <Round v={v} on={on} pick={(_c, id) => setOn(on === id ? undefined : id)} mark={(id) => (v.guests.find((x) => x.id === id)?.cleared ? 'clear' : p.signs.length > 1 && who(id) === p.signs.length ? 'all' : undefined)} busy={busy} />
    <div className="bk-scroll">
      {g && ref ? <article className="dn-card"><h2>{ref.first} {ref.last}<small>{typo(g.outfit)}</small></h2>
        {g.cleared && <p className="dn-l">{typo(g.cleared)}</p>}{g.spoken && <p className="dn-l">You've had a word.</p>}
        <button className="ct-opt" disabled={busy} onClick={() => act('watch')}><b>Watch {ref.first} for this course</b><small><W k="dnwatch">There may be a perfectly good reason</W></small></button>
        <button className="ct-opt" disabled={busy} onClick={() => act('word')}><b>Have a word in {ref.first}'s ear</b><small><W k="dnword">Whoever is in the next chair will thank you</W></small></button>
        {p.knows && <button className="ct-opt" disabled={busy} onClick={() => act('spill', 'slam')}><b>Have the waiter trip</b><small><W k="dnspill">The coat would have to come off, in the kitchen. You'd better be right</W></small></button>}
      </article> : <><Log v={v} />
        {p.signs.length > 0 ? <section className="dn-signs"><h3><W k="dnsigns">There's a gun in the room. This is what's been seen</W></h3>{p.signs.map((s, i) => <div key={s.key} className={i === p.signs.length - 1 ? 'new' : ''}><p><b>{s.word}</b> {typo(s.seen)}</p><div className="dn-who">{s.who.map((x) => v.refs[x.id] && <span key={x.id} className={v.guests.find((q) => q.id === x.id)?.cleared ? 'out' : ''}><Portrait p={v.refs[x.id]} size={36} /><small>{v.refs[x.id].first}</small></span>)}</div></div>)}</section>
        : <p className="tp-p dn-lead">Press somebody at the table, or leave them all to eat.</p>}</>}
    </div>
    <div className="bk-foot bd-foot bd-row"><button className="bd-small" disabled={busy} onClick={() => act('toast', 'ask')}><Hover tip="Everybody drinks to something and the room gets easier. It works best the first time.">Stand up with a glass</Hover></button><button className="bd-small" disabled={busy} onClick={() => act('wait')}>{p.n >= p.of ? 'Pour the coffee' : 'The next course'}</button></div></>;
}

function Questions({ v, go, busy, snd }: Has) {
  const m = v.mountain!, x = m.matters[Math.min(m.at, m.matters.length - 1)], [first, setFirst] = useState<number>(v.self.id), [left, setLeft] = useState(true), [n, setN] = useState(0), said = x.said, name = (id: number) => (id === v.self.id ? 'You' : v.refs[id]?.first ?? '');
  useEffect(() => { if (!said) { setN(0); return; } if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(said.length); return; } setN(1); const id = setInterval(() => setN((k) => { if (k >= said.length) { clearInterval(id); return k; } room.play('blip'); return k + 1; }), 850); return () => clearInterval(id); }, [m.at, !!said]);
  if (v.stage === 'over') return <><Top title="The hotel dining room" sub="After the brandy" snd={snd} /><Round v={v} busy={busy} /><div className="bk-scroll"><ul className="dn-mind big">{m.matters.map((q) => <li key={q.key} className={q.passed ? 'yes' : 'no'}><span>{typo(q.ask)}</span><b>{q.passed ? 'Agreed' : 'No'}</b></li>)}</ul></div><div className="bk-foot bd-foot"><button className="ct-go" disabled={busy} onClick={() => void go({ do: 'close' }, 'shut')}>Open the door</button></div></>;
  const all = said && n >= said.length;
  return <><Top title={x.name} sub={`${m.at + 1} of ${m.matters.length}. You need more than half`} snd={snd} />
    <Round v={v} on={said ? undefined : first} pick={said ? undefined : (_c, id) => id !== undefined && setFirst(id)} mark={(id) => { const s = said?.slice(0, n).find((q) => q.who.id === id); return s ? (s.yes ? 'yes' : 'no') : undefined; }} busy={busy} />
    <div className="bk-scroll" onClick={() => said && setN(said.length)}>
      <h2 className="tp-h">{typo(x.ask)}</h2>
      {said ? <ol className="dn-said">{said.slice(0, n).map((s) => <li key={s.who.id} className={s.yes ? HOW.yes : HOW.no}><b>{name(s.who.id)}: {s.yes ? 'yes' : 'no'}</b> {typo(s.why)}</li>)}</ol> : <ul className="dn-mind">{v.guests.filter((g) => g.chair >= 0).sort((a, b) => a.chair - b.chair).map((g) => { const q = g.mind?.find((k) => k.key === x.key); return <li key={g.id} className={(q?.n ?? 0) > 0 ? 'yes' : 'no'}><span><b>{name(g.id)}</b> <W k="dnheeds">listens to</W> {g.heeds && name(g.heeds.id)}, <W k="dnnever">never</W> {g.never && name(g.never.id)}</span><b>{q?.t}</b></li>; })}</ul>}
      {all && <p className={`tp-came${x.passed ? '' : ' no'}`}><b>{x.passed ? 'Agreed' : 'It didn\'t carry'}</b>{typo(x.after ?? '')}</p>}
    </div>
    <div className="bk-foot bd-foot">{said ? <button className="ct-go" disabled={busy} onClick={() => { if (!all) setN(said.length); else { setFirst(v.self.id); void go({ do: 'on' }); } }}>{all ? 'Go on' : 'Hear them all'}</button> : <>
      <p className="bd-say"><W k="dnfirst">First to speak</W>: <b>{name(first)}</b>. Press a chair to change it.</p>
      <div className="bd-row"><button className="bd-small" aria-pressed={!left} onClick={() => setLeft(!left)}>{left ? 'Going round to the left' : 'Going round to the right'}</button><button className="ct-go" disabled={busy} onClick={() => void go({ do: 'put', first, left }, 'gavel')}>Ask them</button></div></>}</div></>;
}
