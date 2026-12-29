// The desk at night, with the lamp on: somebody's box to read, or a month to make up. The sim deals the papers and keeps the secret;
// this page only shows what has been looked at, and takes its time over telling you.
import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import type { Mood } from '../../../sim/face';
import type { eveningView } from '../../../sim/v2/books/view';
import type { Page } from '../../../sim/v2/named';
import type { PersonRef } from '../../../sim/viewtypes';
import { sim } from '../../client';
import { Hover, money, Portrait, typo, useNav } from '../../components';
import { cap, count, W } from '../bits';
import { room } from '../court/sound';
import '../court/court.css';
import './books.css';

type Any = Page<NonNullable<ReturnType<typeof eveningView>>>;
type Evening = Extract<Any, { kind: 'evening' }>;
type Forge = Extract<Any, { kind: 'forge' }>;
type Send = (arg: unknown) => Promise<unknown>;
const get = () => sim.query<Any | null>({ q: 'ext', page: 'booksdesk' });
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const Face = ({ p, mood, size, live }: { p?: PersonRef; mood?: Mood; size: number; live?: boolean }) => (p ? <Portrait p={mood && p.face ? { ...p, face: { ...p.face, mood } } : p} size={size} live={live} bare={live} /> : null);

/** Waits that a tap cuts short, and that stop when the page has gone. */
export class Pace {
  private next?: () => void; private gone = false; floor?: HTMLElement | null;
  wait(ms: number) { return new Promise<void>((done) => { if (this.gone || still()) { done(); return; } const end = () => { clearTimeout(t); this.next = undefined; done(); }, t = setTimeout(end, ms); this.next = end; }); }
  touch() { this.next?.(); }
  leave() { this.gone = true; this.next?.(); room.music(''); }
  quake() { if (!still()) this.floor?.animate(['0,0', '-6px,4px', '6px,-4px', '-4px,2px', '0,0'].map((t) => ({ transform: `translate(${t})` })), { duration: 280 }); }
}

export function DeskOverlay() {
  const nav = useNav(), [v, setV] = useState<Any | null>(), pace = useRef(new Pace()), root = useRef<HTMLElement>(null), [sound, setSound] = useState(room.on);
  useEffect(() => { let live = true; const p = pace.current = new Pace(); p.floor = root.current; void get().then((x) => { if (!live) return; setV(x); room.music('hush'); }); return () => { live = false; p.leave(); }; }, []);
  useEffect(() => { pace.current.floor = root.current; root.current?.focus({ preventScroll: true }); }, [!!v]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.metaKey || e.ctrlKey || e.altKey) return; e.stopImmediatePropagation(); }; window.addEventListener('keydown', key, true); return () => window.removeEventListener('keydown', key, true); }, []);
  const send: Send = (arg) => sim.command({ c: 'ext', act: 'books', arg }), fresh = async () => { const x = await get(); setV(x); return x; };
  const home = async () => { room.music(''); room.play('page'); await send('home'); nav.refresh(); };
  if (v === undefined) return <div className="veil ct-veil" />;
  if (!v) return null;
  const snd = <button className="ct-snd" aria-pressed={sound} onClick={() => setSound(room.toggle())}>{sound ? 'Sound on' : 'Sound off'}</button>;
  return (
    <div className="veil ct-veil"><section ref={root} tabIndex={-1} className="ct bk" role="dialog" aria-modal="true" aria-label={v.firm} onClickCapture={() => pace.current.touch()}>
      {v.kind === 'evening' ? <Box key={v.id} v={v} send={send} fresh={fresh} home={home} pace={pace} snd={snd} /> : <Lie key={v.id} v={v} send={send} fresh={fresh} home={home} leave={async () => { await send('no'); room.music(''); nav.refresh(); }} pace={pace} snd={snd} />}
    </section></div>
  );
}
interface With<V> { v: V; send: Send; fresh: () => Promise<Any | null>; home: () => Promise<void>; pace: { current: Pace }; snd: ReactNode }

// ---------------------------------------------------------------- somebody's box

type Cell = { r: number; w: number };
type Said = { how: 'same' | 'near' | 'far' | 'none' | 'out'; a: number; b: number; w: number; over?: boolean; gap?: number; again?: boolean };
const nice = (n: number) => n.toLocaleString('en-US');

function Box({ v, send, fresh, home, pace, snd }: With<Evening>) {
  const [pick, setPick] = useState<Cell>(), [said, setSaid] = useState<Said>(), [beam, setBeam] = useState<Said>(), [busy, setBusy] = useState(false), [cut, setCut] = useState<{ who?: number; word?: string; right?: boolean }>(), [sure, setSure] = useState(false);
  const order = (a: number, b: number) => { const l = v.line; return l.includes(a) && l.includes(b) ? (l.indexOf(a) < l.indexOf(b) ? [a, b] : [b, a]) : a > b ? [a, b] : [b, a]; };
  const tap = async (r: number, w: number) => {
    if (busy || v.stage !== 'desk') return; setSure(false);
    if (!pick || pick.w !== w) { room.play('ask'); setPick({ r, w }); setSaid(undefined); return; }
    if (pick.r === r) { setPick(undefined); return; }
    const [a, b] = order(pick.r, r), it: Said = { how: 'none', a, b, w }; setBusy(true); setPick(undefined); setSaid(undefined); setBeam(it);
    try {
      const q = await send({ k: 'look', a, b, w }) as Partial<Said> & { none?: boolean; out?: boolean } | undefined;
      const res: Said = { ...it, ...q, how: !q || q.none ? 'none' : q.out ? 'out' : q.how! };
      if (res.how !== 'none' && res.how !== 'out' && !res.again) { room.play('heart'); await pace.current.wait(620); }
      if (res.how === 'near' && !res.again) { room.play('slam'); pace.current.quake(); } else room.play(res.how === 'far' ? 'shut' : 'page');
      setSaid(res); setBeam(undefined); await fresh();
    } finally { setBeam(undefined); setBusy(false); }
  };
  const name = async (who: number) => {
    if (busy) return; setBusy(true); room.music('');
    try {
      setCut({ who }); for (let i = 0; i < 3; i++) { room.play('heart'); await pace.current.wait(760); }
      const r = await send({ k: 'name', who }) as { right?: boolean } | undefined, p = v.refs[who], him = p?.sex === 'f' ? 'her' : 'him', right = !!r?.right;
      room.play('slam'); pace.current.quake(); setCut({ who, right, word: who === 0 ? (right ? 'Nobody did it' : 'Somebody did') : right ? `It was ${him}` : `It wasn't ${him}` }); await pace.current.wait(600); room.play(right ? 'win' : 'lose'); await pace.current.wait(1700); await fresh(); setCut(undefined); room.music('hush');
    } finally { setBusy(false); setCut(undefined); }
  };
  const go = async (arg: unknown) => { if (busy) return; setBusy(true); try { room.play('page'); await send(arg); await fresh(); } finally { setBusy(false); } };
  const how = (r: number, w: number) => { const c: string[] = []; if (pick?.r === r && pick.w === w) c.push('pick'); if (beam && beam.w === w && (beam.a === r || beam.b === r)) c.push('beam'); for (const l of v.looks) if (l.w === w && (l.a === r || l.b === r)) c.push(l.how); return [...new Set(c)].join(' '); };
  const lit = v.left, desk = v.stage === 'desk';
  if (cut) return <div className="ct-full dark bk-cut"><div>{cut.who ? <div className="ct-judge"><Face p={v.refs[cut.who]} mood={cut.word ? (cut.right ? 'grief' : 'calm') : 'uneasy'} size={240} live /></div> : <div className="bk-lampbig" aria-hidden="true"><Lamp /></div>}{cut.word ? <div className={`ct-words bk-words${cut.right ? '' : ' bad'}`} role="status"><span>{typo(cut.word)}</span></div> : <p className="ct-ask">{cut.who ? typo(`“${v.refs[cut.who]?.first} ${v.refs[cut.who]?.last},” you said.`) : typo('“It was only a bad month,” you said.')}</p>}</div></div>;
  if (v.stage === 'name') return <Names v={v} name={name} back={v.left > 0 ? () => void go('back') : undefined} busy={busy} snd={snd} />;
  if (!desk) return <After v={v} go={go} home={home} busy={busy} snd={snd} />;
  return (
    <div className="bk-floor">
      <Top title={v.firm} sub={`${v.hood ? `${v.hood}, ` : ''}${v.year}`} snd={snd} />
      <div className="bk-scroll">
        {v.quote && <p className="bk-quote">{typo(v.quote)}</p>}
        <div className="bk-lamp"><W k="bklamp">The lamp</W><span className="pips" role="img" aria-label={`${lit} of ${v.all} looks left`}>{Array.from({ length: v.all }, (_, i) => <i key={i} className={i < lit ? 'on' : ''} />)}</span><b>{count(lit, 'look')} left</b></div>
        <table className="bk-sheet"><thead><tr><th scope="col"><W k="bkpapers">The papers</W></th>{v.weeks.map((w, i) => <th key={w} scope="col">{w.replace(' week', '')}{v.notes.some((n) => n.w === i) && <sup>*</sup>}</th>)}</tr></thead>
          <tbody>{v.rows.map((r) => <tr key={r.r} className={r.r === v.wage || r.r === Math.min(...v.hours) ? 'gap' : ''}><th scope="row"><Hover tip={<><h5>{r.label}</h5><div>{typo(r.tip)}</div></>}>{typo(r.label)}</Hover><small>{r.unit === '$' ? 'dollars' : r.unit === 'hrs' ? 'hours' : r.unit}</small></th>
            {r.figs.map((n, w) => <td key={w}><button className={how(r.r, w)} disabled={busy} aria-pressed={pick?.r === r.r && pick.w === w} aria-label={`${r.label}, ${v.weeks[w]}: ${n}`} onClick={() => void tap(r.r, w)}>{nice(n)}{r.by[w] && v.refs[r.by[w]!.id] && <i>{v.refs[r.by[w]!.id].first}</i>}</button></td>)}</tr>)}</tbody></table>
        {v.notes.map((n) => <p key={n.w} className="bk-note"><b>* {v.weeks[n.w]}.</b> {typo(n.t)}</p>)}
        <p className="bk-price">It sells at {v.price}. An hour is paid ${v.rate}. <W k="bkadds">What ought to agree</W></p>
      </div>
      <div className="bk-foot">
        <div className={`bk-said ${said?.how ?? ''}`} role="status">{said ? <Verdict v={v} s={said} /> : beam ? <p>You held them side by side, under the lamp.</p> : pick ? <p><b>{typo(v.rows[pick.r].label)}, {v.weeks[pick.w]}.</b> Now touch another figure from the same week.</p>
          : v.looks.length ? <p>{v.left ? 'Touch two figures from the same week, to see if they agree.' : 'The lamp has burned down. You\'ll have to go by what you\'ve got.'}</p> : <p>{v.first ? 'Goods come in at the top, and money goes to the bank at the bottom. Touch the top and the bottom of one week. If they don\'t agree, something happened in between.' : 'Touch two figures from the same week, to see if they agree.'}</p>}</div>
        <button className="ct-go" disabled={busy} onClick={() => void go('ready')}>Say who it was<small>{v.left ? 'You can come back to the papers, while there\'s light.' : 'It\'s late, and they\'re waiting.'}</small></button>
        <button className="bk-quit" disabled={busy} onClick={() => (sure ? void home() : setSure(true))}>{sure ? 'Take the box back, and say that you couldn\'t see it?' : 'Give up on it'}</button>
      </div>
    </div>
  );
}
function Verdict({ v, s }: { v: Evening; s: Said }) {
  const a = v.rows[s.a]?.label, b = v.rows[s.b]?.label, wk = v.weeks[s.w], by = v.rows[s.b]?.by[s.w], who = by && v.refs[by.id], gap = s.gap ? ` by about ${money(s.gap)}` : '';
  if (s.how === 'none') return <p>Those two don't say anything about each other.</p>;
  if (s.how === 'out') return <p>There's no light left to read by.</p>;
  if (s.how === 'same') return <p><b>They agree.</b> {typo(`Between “${a}” and “${b}”, nothing went wrong in the ${wk}.`)}</p>;
  return <p><b>{s.over ? 'There\'s too much' : 'It\'s short'}{gap}.</b> {typo(s.how === 'near' ? `There's nothing between “${a}” and “${b}”, so in the ${wk} it happened here.${who ? ` ${who.first} ${who.last} signed for it.` : ''}` : `In the ${wk} it happened somewhere between “${a}” and “${b}”.`)}</p>;
}
const Lamp = () => <svg viewBox="0 0 80 90"><path d="M22 34L30 10H50L58 34ZM40 34V74M22 82C22 76 30 74 40 74S58 76 58 82Z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" /><path d="M30 41L18 60M50 41L62 60M40 41" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 4" /></svg>;
export const Top = ({ title, sub, snd }: { title: string; sub: string; snd: ReactNode }) => <header className="ct-top bk-top"><div><b>{typo(cap(title))}</b><span>{typo(sub)}</span></div>{snd}</header>;

function Names({ v, name, back, busy, snd }: { v: Evening; name: (n: number) => Promise<void>; back?: () => void; busy: boolean; snd: ReactNode }) {
  const [on, setOn] = useState<number>();
  return (
    <div className="bk-floor"><Top title="Who was it?" sub={v.firm} snd={snd} />
      <div className="bk-scroll"><p className="bk-lead">They'll believe you, whatever you say. <W k="bkagainst">What you've got against each of them</W> is under their name.</p>
        {v.people.map((x) => { const p = v.refs[x.id]; return p && <button key={x.id} className="ct-opt" aria-pressed={on === x.id} onClick={() => { room.play('ask'); setOn(x.id); }}><Face p={p} mood={on === x.id ? 'uneasy' : undefined} size={62} /><span>{p.first} {p.last}<small>{typo(x.job)}</small>{x.against.map((t) => <small key={t} className="bk-ag">{typo(t)}</small>)}</span></button>; })}
        <button className="ct-opt" aria-pressed={on === 0} onClick={() => { room.play('ask'); setOn(0); }}><i className="ct-nobody" aria-hidden="true">?</i><span>Nobody did it<small>It was only a bad month, and there's a note for all of it.</small></span></button>
      </div>
      <div className="bk-foot"><button className={`ct-go${on === undefined ? ' off' : ''}`} disabled={busy || on === undefined} onClick={() => on !== undefined && void name(on)}>{on === undefined ? 'Choose somebody' : on === 0 ? 'Say that it was nobody' : `Say that it was ${v.refs[on]?.first}`}<small>If you're wrong, somebody pays for it.</small></button>{back && <button className="bk-quit" disabled={busy} onClick={back}>Back to the papers</button>}</div></div>
  );
}
function After({ v, go, home, busy, snd }: { v: Evening; go: (a: unknown) => Promise<void>; home: () => Promise<void>; busy: boolean; snd: ReactNode }) {
  const over = v.stage === 'over', [n, setN] = useState(over && v.right ? v.says.length : 1), all = n >= v.says.length, who = v.culprit?.id ?? (v.named || undefined);
  return (
    <div className="bk-floor"><Top title={v.firm} sub={v.right ? (v.run > 1 ? `${count(v.run, 'box', 'boxes')} read right, one after another` : 'You were right') : 'You were wrong'} snd={snd} />
      <div className="bk-scroll bk-after">{who !== undefined && v.refs[who] && <div className="bk-face"><Face p={v.refs[who]} mood={v.right ? 'grief' : 'calm'} size={150} /><span>{v.refs[who].first} {v.refs[who].last}</span></div>}
        {v.says.slice(0, n).map((t, i) => <p key={i} className="bk-say">{typo(t)}</p>)}
        {!all && <button className="ct-go" onClick={() => { room.play('page'); setN(n + 1); }}>Go on</button>}
        {all && !over && <><h2>What will you do with it?</h2>{v.uses.map((u) => <button key={u.key} className={`ct-opt no${u.hard ? ' bk-hard' : ''}`} disabled={busy} onClick={() => void go({ k: 'use', use: u.key })}><span>{typo(u.label)}<small>{typo(u.hint)}</small></span></button>)}</>}
        {all && over && <>{v.ends && v.ends.split('\n\n').map((t, i) => <p key={i} className="bk-say up1">{typo(t)}</p>)}{v.gains.length > 0 && <ul className="bk-gains">{v.gains.map((g) => <li key={g}>{typo(g)}</li>)}</ul>}<button className="ct-go" disabled={busy} onClick={() => void home()}>Put out the lamp</button></>}
      </div></div>
  );
}

// ---------------------------------------------------------------- a month that never happened

function Lie({ v, send, fresh, home, leave, pace, snd }: With<Forge> & { leave: () => Promise<void> }) {
  const [busy, setBusy] = useState(false), [shown, setShown] = useState(v.stage === 'desk' ? 0 : 99), [sure, setSure] = useState(false), queue = useRef(Promise.resolve()), eye = v.refs[v.eye.id], [, draw] = useReducer((n: number) => n + 1, 0);
  // taps on the levers follow one another, and none of them is lost
  const turn = (arg: unknown) => { setSure(false); room.play('blip', 240); queue.current = queue.current.then(async () => { await send(arg); await fresh(); }); };
  const go = async (arg: unknown) => { if (busy) return; setBusy(true); try { await queue.current; room.play('page'); await send(arg); await fresh(); } finally { setBusy(false); } };
  const sign = async () => {
    if (busy) return; setBusy(true);
    try { await queue.current; room.play('shut'); setShown(0); await send('sign'); const x = await fresh(); if (x?.kind !== 'forge' || x.stage === 'desk') return; room.music('');
      for (let i = 0; i < x.found.length; i++) { await pace.current.wait(500); setShown(i + 0.5); room.play('heart'); await pace.current.wait(900); setShown(i + 1); if (x.found[i].ok) room.play('page'); else { room.play('slam'); pace.current.quake(); } await pace.current.wait(1100); }
      setShown(99); room.play(x.found.every((q) => q.ok) ? 'win' : 'lose'); } finally { setBusy(false); draw(); }
  };
  if (v.stage !== 'desk') return (
    <div className="bk-floor"><Top title={eye ? `${eye.first} ${eye.last} reads it` : 'Somebody reads it'} sub={v.firm} snd={snd} />
      <div className="bk-scroll bk-after">{eye && <div className="bk-reader"><Face p={eye} mood={shown < 99 ? 'calm' : v.found.every((x) => x.ok) ? 'respect' : 'hard'} size={96} /><p className="bk-say">{typo(`${eye.sex === 'f' ? 'She' : 'He'} moved your lamp a little nearer, and began at the top of the page.`)}</p></div>}
        <ol className="bk-found">{v.found.map((x, i) => shown > i && <li key={x.key} className={shown < i + 1 ? 'wait' : x.ok ? 'ok' : 'no'}><b>{typo(`“${x.key}”`)}</b>{shown >= i + 1 && <><span className="stamp">{x.ok ? 'Passed' : 'Caught'}</span><p>{typo(x.t)}</p></>}</li>)}</ol>
        {shown >= 99 && <>{v.ends?.split('\n\n').map((t, i) => <p key={i} className="bk-say up1">{typo(t)}</p>)}<button className="ct-go" disabled={busy} onClick={() => void home()}>Put on your coat</button></>}</div></div>
  );
  const short = v.want - v.made;
  return (
    <div className="bk-floor"><Top title="A month to make up" sub={`${cap(v.firm)}, ${v.year}`} snd={snd} />
      <div className="bk-scroll">
        <div className="bk-want"><span><W k="bkwant">You've made up</W> <b>{money(v.made)}</b> of <b>{money(v.want)}</b></span><span className="op-bar"><i style={{ width: `${Math.min(100, (v.made / v.want) * 100)}%` }} /></span></div>
        <dl className="bk-nums">{v.sheet.map((x) => <div key={x.k} className={x.up ? 'up' : ''}><dt>{x.k}</dt><dd>{x.v}</dd></div>)}</dl>
        {v.levers.map((l) => <div key={l.key} className="bk-lever"><div><b>{typo(l.label)}</b><small>{typo(l.hint)}</small></div><div className="n"><button aria-label={`Less: ${l.label}`} disabled={busy || l.zero} onClick={() => turn({ k: 'turn', key: l.key, n: -1 })}>−</button><span>{l.n}<small>{l.zero ? '' : typo(l.worth)}</small></span><button aria-label={`More: ${l.label}`} disabled={busy} onClick={() => turn({ k: 'turn', key: l.key, n: 1 })}>+</button></div></div>)}
        {v.covers.map((x) => <label key={x.key} className="bk-cover"><input type="checkbox" checked={x.on} disabled={busy} onChange={() => turn({ k: 'cover', key: x.key })} /><span><b>{typo(x.label)}</b>, {money(x.price)}<small>{typo(x.hint)}</small></span></label>)}
        <div className="bk-eye">{eye && <Face p={eye} size={62} />}<div><b><W k="bkasks">What {eye ? eye.last : 'he'} will ask</W></b><ul>{v.asks.map((t) => <li key={t}>{typo(t)}</li>)}</ul></div></div>
        <p className="bk-price"><W k="bkwaste">What it costs to be believed</W>: {money(v.waste)}. You'd be paid {money(v.fee)}.</p>
      </div>
      <div className="bk-foot">
        {v.hint && <div className="bk-said" role="status"><p>{typo(v.hint)}</p></div>}
        <button className={`ct-go alt${v.tries < 1 ? ' off' : ''}`} disabled={busy || v.tries < 1} onClick={() => void go('try')}>Read it the way that {eye?.sex === 'f' ? 'she' : 'he'} would<small>{v.tries ? `${cap(count(v.tries, 'more time', 'more times'))}. You'll see the first thing that's wrong.` : 'You\'ve read it so often that you believe it.'}</small></button>
        <button className={`ct-go${short > 0 ? ' off' : ''}`} disabled={busy || short > 0} onClick={() => void sign()}>Sign it<small>{short > 0 ? `It's still ${money(Math.ceil(short))} short.` : 'Your name stays on it for as long as the paper lasts.'}</small></button>
        <button className="bk-quit" disabled={busy} onClick={() => (sure ? void leave() : setSure(true))}>{sure ? 'Tell them that it can\'t be done?' : 'Put the pencil down'}</button>
      </div></div>
  );
}
