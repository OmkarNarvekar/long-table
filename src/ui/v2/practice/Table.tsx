// The room over the bakery, with people in it: an agreement being argued over, one being read out years afterwards, or nine people of whom
// six will sit. The sim knows what's coming and how much the other side minds. This page only shows what they say, and what their faces do.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { tableView } from '../../../sim/v2/practice/view';
import type { Page } from '../../../sim/v2/named';
import { sim } from '../../client';
import { Hover, money, typo, useNav } from '../../components';
import { cap, count, W } from '../bits';
import { Face, Pace, Top } from '../books/Desk';
import { room } from '../court/sound';
import '../court/court.css';
import '../books/books.css';
import './practice.css';

type Any = Page<NonNullable<ReturnType<typeof tableView>>>;
type Paper = Extract<Any, { kind: 'table' }>;
type Reading = Extract<Any, { kind: 'reading' }>;
type Panel = Extract<Any, { kind: 'panel' }>;
interface With<V> { v: V; send: (arg: unknown) => Promise<unknown>; fresh: () => Promise<Any | null>; home: () => Promise<void>; pace: { current: Pace }; snd: ReactNode }
const get = () => sim.query<Any | null>({ q: 'ext', page: 'practicetable' });

export function PracticeOverlay() {
  const nav = useNav(), [v, setV] = useState<Any | null>(), pace = useRef(new Pace()), root = useRef<HTMLElement>(null), [sound, setSound] = useState(room.on);
  useEffect(() => { let live = true; const p = pace.current = new Pace(); p.floor = root.current; void get().then((x) => { if (!live) return; setV(x); room.music('hush'); }); return () => { live = false; p.leave(); }; }, []);
  useEffect(() => { pace.current.floor = root.current; root.current?.focus({ preventScroll: true }); }, [!!v]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.metaKey || e.ctrlKey || e.altKey) return; e.stopImmediatePropagation(); }; window.addEventListener('keydown', key, true); return () => window.removeEventListener('keydown', key, true); }, []);
  const send = (arg: unknown) => sim.command({ c: 'ext', act: 'practice', arg }), fresh = async () => { const x = await get(); if (x) setV(x); return x; };
  const home = async () => { room.music(''); room.play('page'); await send('home'); nav.refresh(); };
  if (v === undefined) return <div className="veil ct-veil" />;
  if (!v) return null;
  const all = { send, fresh, home, pace, snd: <button className="ct-snd" aria-pressed={sound} onClick={() => setSound(room.toggle())}>{sound ? 'Sound on' : 'Sound off'}</button> };
  return (
    <div className="veil ct-veil"><section ref={root} tabIndex={-1} className="ct bk pr" role="dialog" aria-modal="true" aria-label={v.kind === 'panel' ? 'Choosing the jury' : v.label} onClickCapture={() => pace.current.touch()}>
      {v.kind === 'table' ? <Agree key={v.id} v={v} {...all} /> : v.kind === 'reading' ? <Read key={v.id} v={v} {...all} /> : <Jury key={v.id} v={v} {...all} />}
    </section></div>
  );
}
const Says = ({ t, as, live = true }: { t: string; as: string; live?: boolean }) => <div className={`ct-box pr-says ${as === 'foe' ? '' : 'nar'}`} role={live ? 'status' : undefined}><p key={t} className="up1">{typo(t)}</p></div>;
const Gains = ({ list }: { list: string[] }) => (list.length ? <ul className="bk-gains">{list.map((g) => <li key={g}>{typo(g)}</li>)}</ul> : null);
const Ends = ({ t }: { t?: string }) => <>{t?.split('\n\n').filter(Boolean).map((x, i) => <p key={i} className="bk-say">{typo(x)}</p>)}</>;
const full = (p?: { first: string; last: string }) => (p ? `${p.first} ${p.last}` : 'Somebody');

// ---------------------------------------------------------------- the agreement

const SOUND: Record<string, string> = { easy: 'page', hard: 'shut', digs: 'heart', no: 'fall', given: 'ask', stands: 'slam' };
function Agree({ v, send, fresh, home, pace, snd }: With<Paper>) {
  const [open, setOpen] = useState<string>(), [busy, setBusy] = useState(false), [sure, setSure] = useState(false), [word, setWord] = useState<string>();
  const foe = v.refs[v.foe.id], client = v.refs[v.client.id], other = v.refs[v.other.id], head = v.heads.find((h) => h.key === open);
  const go = async (arg: unknown, then?: (r: { how?: string } | undefined) => Promise<void> | void) => { if (busy) return; setBusy(true); setSure(false); try { const r = await send(arg) as { how?: string } | undefined; await then?.(r); await fresh(); } finally { setBusy(false); } };
  const put = (h: string, l: string) => go({ k: 'put', h, l }, async (r) => { setOpen(undefined); room.play(SOUND[r?.how ?? ''] ?? 'page'); if (r?.how === 'digs' || r?.how === 'stands') { pace.current.quake(); await pace.current.wait(260); } });
  const slam = async (t: string, good: boolean) => { setWord(t); room.play('slam'); pace.current.quake(); await pace.current.wait(500); room.play(good ? 'win' : 'lose'); await pace.current.wait(1300); setWord(undefined); };
  const point = (h: string) => go({ k: 'point', h }, async (r) => { if (r?.how === 'caught') await slam('That isn\'t what we said', true); else room.play('fall'); });
  if (word) return <div className="ct-full dark bk-cut"><div><div className="ct-judge"><Face p={foe} mood="afraid" size={220} live /></div><div className="ct-words bk-words" role="status"><span>{typo(word)}</span></div></div></div>;
  if (v.stage === 'over') return (
    <div className="bk-floor"><Top title={v.won ? 'Signed' : 'They went home'} sub={`${v.label}, ${v.year}`} snd={snd} />
      <div className="bk-scroll bk-after">{client && <div className="bk-face"><Face p={client} mood={v.won ? 'warm' : 'grief'} size={128} /><span>{full(client)}</span></div>}<Ends t={v.ends} /><Gains list={v.gains} /><button className="ct-go" disabled={busy} onClick={() => void home()}>{v.won ? 'Put it in the drawer' : 'Straighten the chairs'}</button></div></div>
  );
  const copy = v.stage === 'copy', left = v.heads.filter((h) => !h.settled).length;
  return (
    <div className="bk-floor"><Top title={v.label} sub={`For ${full(client)}, ${v.year}. ${money(v.stake)} hangs on it`} snd={snd} />
      <div className="pr-bench"><Face p={foe} mood={v.foe.mood} size={132} live /><div>
        <b>{full(foe)}</b><small>{v.foe.nature ? <Hover tip={typo(v.foe.tip ?? '')}>{v.foe.nature}</Hover> : typo(v.foe.met)}{!v.solo && other && <>. For {full(other)}</>}</small>
        <div className="pr-temper"><W k="prpatience">Patience</W><span className="op-bar"><i style={{ width: `${v.temper}%` }} className={v.temper < 25 ? 'low' : ''} /></span><small>{v.temperWord}</small></div></div></div>
      {v.said && <Says t={v.said.t} as={v.said.as} />}
      <div className="bk-scroll">
        {!v.said && <p className="bk-lead">{typo(v.first ? `${v.what} This is what the other side has written, and all of it suits them. Touch a line to change it. Every change costs you some of their patience, and more if it's one that they're afraid of.` : v.what)}</p>}
        {copy && <p className="bk-lead"><W k="prcopy">The fair copy</W> has come back from the typist. {v.first ? 'Read it once more, and sign.' : 'If there\'s a line that isn\'t the one you agreed, put your finger on it.'}</p>}
        {!copy && (v.asks > 0 || !v.sweet) && <div className="pr-finds"><span><W k="prfinds">Before you push</W>: {v.asks ? `${v.asks} left` : 'nothing left'}</span>{v.finds.map((f) => <button key={f.key} disabled={busy || f.done || v.asks < 1} title={f.tip} onClick={() => void go({ k: 'find', h: f.key }, () => room.play('ask'))}>{typo(f.label)}</button>)}{!v.sweet && <button disabled={busy} title={v.sweetHint} onClick={() => void go('sweet', () => room.play('page'))}>{typo(v.sweetLabel)}</button>}</div>}
        {v.heard.map((t) => <p key={t} className="pr-heard">{typo(t)}</p>)}
        {v.lines.map((l) => { const h = v.heads.find((x) => x.key === l.key)!; return <div key={l.key} className={`pr-line${l.theirs ? '' : ' won'}`}><Hover tip={<><h5>{typo(l.label)}</h5><div>{typo(l.tip)}</div></>}>{typo(l.label)}</Hover><button className="ct-paper" disabled={busy} aria-label={`${l.label}. ${l.t}`} onClick={() => { if (copy) void point(l.key); else { room.play('ask'); setOpen(l.key); } }}><span>{typo(l.t)}</span>{h.settled && !copy && <i>{l.theirs ? 'Theirs' : 'Yours'}</i>}</button></div>; })}
      </div>
      <div className="bk-foot">
        {copy ? <button className="ct-go" disabled={busy} onClick={() => void go('sign', () => room.play('gavel'))}>Pass them the pen<small>{v.caught ? 'It says what you agreed, now.' : 'It\'s what it says that counts, after this.'}</small></button> : <button className="ct-go" disabled={busy} onClick={() => void go('copy', () => room.play('page'))}>Have it typed out<small>{left === v.heads.length ? 'All of it is what they want.' : left ? `${cap(count(left, 'line'))} you haven't touched.` : 'You\'ve been through all of it.'}</small></button>}
        <button className="bk-quit" disabled={busy} onClick={() => (sure ? void go('walk', () => room.play('shut')) : setSure(true))}>{sure ? 'Send everybody home, with nothing signed?' : 'Give up on it'}</button>
      </div>
      {head && <div className="ct-sheet" role="dialog" aria-label={head.key}><div className="q">{typo(v.lines.find((l) => l.key === head.key)!.label)}<small>{typo(v.lines.find((l) => l.key === head.key)!.tip)}</small></div>
        <div className="ls">{head.choices.map((c) => <button key={c.key} className="ct-paper" aria-pressed={c.on} disabled={busy || c.on} onClick={() => void put(head.key, c.key)}><b>{c.on ? 'As it stands' : c.asks === 0 ? 'What they wrote' : c.asks === 1 ? 'Asks a little of them' : 'Asks a lot of them'}</b><span>{typo(c.t)}</span></button>)}</div>
        <div className="ft"><button onClick={() => setOpen(undefined)}>Leave it</button></div></div>}
    </div>
  );
}

// ---------------------------------------------------------------- the day that it's read out

const STAMP: Record<string, [string, boolean]> = { held: ['It says so', true], argued: ['Near enough', true], lost: ['It doesn\'t say', false] };
function Read({ v, send, fresh, home, pace, snd }: With<Reading>) {
  const [busy, setBusy] = useState(false), [cut, setCut] = useState<{ t: string; word?: string; good?: boolean }>(), foe = v.refs[v.foe.id], client = v.refs[v.client.id], last = v.says[v.says.length - 1];
  const go = async (arg: unknown, snd_ = 'page') => { if (busy) return; setBusy(true); try { room.play(snd_); await send(arg); await fresh(); } finally { setBusy(false); } };
  const lay = async (h: string, t: string) => {
    if (busy) return; setBusy(true); room.music('');
    try {
      setCut({ t }); for (let i = 0; i < 2; i++) { room.play('heart'); await pace.current.wait(720); }
      const r = await send({ k: 'lay', h }) as { how?: string } | undefined, s = STAMP[r?.how ?? ''];
      if (s) { room.play('slam'); pace.current.quake(); setCut({ t, word: s[0], good: s[1] }); await pace.current.wait(500); room.play(s[1] ? 'win' : 'lose'); await pace.current.wait(1500); } else room.play('fall');
      await fresh(); room.music('hush');
    } finally { setCut(undefined); setBusy(false); }
  };
  if (cut) return <div className="ct-full dark bk-cut pr-cut"><div><div className="ct-judge"><Face p={foe} mood={cut.word ? (cut.good ? 'grief' : 'haughty') : 'wary'} size={190} live /></div><p className="pr-read">{typo(cut.t)}</p>{cut.word && <div className={`ct-words bk-words${cut.good ? '' : ' bad'}`} role="status"><span>{typo(cut.word)}</span></div>}</div></div>;
  const over = v.stage === 'over', mercy = v.stage === 'mercy';
  if (over || mercy) return (
    <div className="bk-floor"><Top title={mercy ? 'You have them' : v.how === 'settled' ? 'Somewhere in the middle' : STAMP[v.how ?? '']?.[0] ?? v.label} sub={`${v.label}, signed in ${v.signed}`} snd={snd} />
      <div className="bk-scroll bk-after">{client && <div className="bk-face"><Face p={client} mood={v.how === 'lost' ? 'grief' : 'warm'} size={128} /><span>{full(client)}</span></div>}
        {last && last.as !== 'foe' && <p className="bk-say">{typo(last.t)}</p>}<Ends t={v.ends} />
        {mercy ? <><h2>What will you ask for?</h2><button className="ct-opt no" disabled={busy} onClick={() => void go('all', 'gavel')}><span>All of it<small>{money(v.stake)}. It's what it says. {full(v.refs[v.other.id])} will have to find it.</small></span></button><button className="ct-opt no" disabled={busy} onClick={() => void go('half', 'page')}><span>Half of it<small>{money(v.half)}. Your client won't like it, and {full(v.refs[v.other.id])} won't forget it.</small></span></button></>
          : <><Gains list={v.gains} /><button className="ct-go" disabled={busy} onClick={() => void home()}>Put it back in the drawer</button></>}</div></div>
  );
  return (
    <div className="bk-floor"><Top title={v.label} sub={`Signed in ${v.signed}. It's ${v.year} now`} snd={snd} />
      <div className="pr-bench"><Face p={foe} mood={v.foe.mood} size={132} live /><div><b>{full(foe)}</b><small>For {full(v.refs[v.other.id])}</small><div className="pr-temper"><W k="prtries">You can read out</W><span className="pips" role="img" aria-label={`${v.tries} left`}>{[0, 1].map((i) => <i key={i} className={i < v.tries ? 'on' : ''} />)}</span></div></div></div>
      {last && <Says t={last.t} as={last.as} />}
      <div className="bk-scroll"><p className="bk-lead">{typo(v.comes)}</p>{v.first && <p className="pr-heard">Which line of it answers them? Touch it, and read it out.</p>}
        {v.lines.map((l) => <div key={l.key} className={`pr-line${v.laid.includes(l.key) ? ' gone' : ''}`}><Hover tip={<><h5>{typo(l.label)}</h5><div>{typo(l.tip)}</div></>}>{typo(l.label)}</Hover><button className={`ct-paper${v.laid.includes(l.key) ? ' gone' : ''}`} disabled={busy || v.laid.includes(l.key)} onClick={() => void lay(l.key, l.t)}><span>{typo(l.t)}</span></button></div>)}</div>
      <div className="bk-foot"><button className="ct-go alt" disabled={busy} onClick={() => void go('meet')}>Meet them in the middle<small>{v.crooked ? 'It\'ll cost the family half of it.' : `It'll cost ${client?.first ?? 'your client'} about ${money(v.half)}, and nobody will talk about it.`}</small></button></div></div>
  );
}

// ---------------------------------------------------------------- nine people and a clerk

function Jury({ v, send, fresh, home, pace, snd }: With<Panel>) {
  const [on, setOn] = useState<number>(), [busy, setBusy] = useState(false), left = v.chairs.filter((x) => !x.home), sit = left.slice(0, 6), who = v.refs[v.who], x = v.chairs.find((q) => q.id === on), p = x && v.refs[x.id];
  const go = async (arg: unknown, s = 'page') => { if (busy) return; setBusy(true); try { room.play(s); await send(arg); await pace.current.wait(160); await fresh(); } finally { setBusy(false); } };
  const over = v.stage === 'over';
  return (
    <div className="bk-floor"><Top title={over ? 'They\'ve sworn' : 'Nine people and a clerk'} sub={v.own ? `It's about ${v.crime}, and it's you` : `${full(who)}, about ${v.crime}`} snd={snd} />
      <div className="bk-scroll">
        {over ? <Ends t={v.ends} /> : <p className="bk-lead"><W k="prjury">Six of these will sit.</W> Touch somebody to see what you can see.</p>}
        <div className="pr-chairs">{(over ? sit : v.chairs).map((q) => { const r = v.refs[q.id]; return r && <button key={q.id} className={`${q.home ? 'home' : sit.includes(q) ? '' : 'spare'}${on === q.id ? ' on' : ''}`} aria-pressed={on === q.id} onClick={() => { room.play('blip', 260 + v.chairs.indexOf(q) * 30); setOn(q.id); }}><Face p={r} size={92} /><b>{r.first}</b><small>{q.home ? 'Gone home' : q.asked ? 'Asked' : sit.includes(q) ? typo(q.role) : 'If there\'s a chair'}</small></button>; })}</div>
      </div>
      <div className="bk-foot">
        {x && p ? <div className="pr-seen" role="status"><b>{full(p)}</b>. {typo(x.role)}. {typo(x.plain)}{x.more && <> <em>{typo(x.more)}</em></>}</div> : <div className="pr-seen muted">{over ? 'Six from you, and six from the other side.' : 'The ones at the front sit first. If you send one home, the next one moves up.'}</div>}
        {!over && <><div className="pr-two"><button disabled={busy || !x || x.home || x.asked || v.asks < 1} onClick={() => void go({ k: 'ask', id: x!.id }, 'ask')}>Ask {p ? (p.sex === 'f' ? 'her' : 'him') : 'them'} something<small>{v.asks} left</small></button><button disabled={busy || !x || x.home || v.homes < 1} onClick={() => void go({ k: 'home1', id: x!.id }, 'shut')}>Send {p ? (p.sex === 'f' ? 'her' : 'him') : 'them'} home<small>{v.homes} left</small></button></div>
          <button className="ct-go" disabled={busy} onClick={() => { setOn(undefined); void go('swear', 'gavel'); }}>Let them swear<small>The first six who are left.</small></button></>}
        {over && <>{v.price !== undefined && x && !x.home && <button className="ct-go alt" disabled={busy} onClick={() => void go({ k: 'reach', id: x.id }, 'shut')}>Go and see {p?.sex === 'f' ? 'her' : 'his'} mother<small>{money(v.price)}. It's a crime, and {p?.first} will know your name for ever.</small></button>}<button className="ct-go" disabled={busy} onClick={() => void home()}>Go home, and sleep</button></>}
      </div></div>
  );
}
