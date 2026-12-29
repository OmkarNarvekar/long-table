// A night at the courthouse: the cage, what the police wrote down, the three who'll put up money, and so many calls until morning. The sim
// keeps to itself which line is the mistake. This page shows the papers, and in the morning lets them out one at a time.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Mood } from '../../../sim/face';
import type { nightView } from '../../../sim/v2/bail/view';
import type { Page } from '../../../sim/v2/named';
import type { PersonRef } from '../../../sim/viewtypes';
import { sim } from '../../client';
import { Hover, money, Portrait, typo, useNav } from '../../components';
import { cap, count, W } from '../bits';
import { room } from '../court/sound';
import '../court/court.css';
import '../books/books.css';
import './bail.css';

type V = Page<NonNullable<ReturnType<typeof nightView>>>;
type Man = V['men'][number];
type Said = { t: string; good?: boolean; stamp?: string; who?: number };
const get = () => sim.query<V | null>({ q: 'ext', page: 'bailnight' });
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const Face = ({ p, mood, size }: { p?: PersonRef; mood?: Mood; size: number }) => (p ? <Portrait p={mood && p.face ? { ...p, face: { ...p.face, mood } } : p} size={size} /> : null);
const KNOWS = ['Knows nothing that matters', 'Knows a street and a day', 'Knows your name, and what you do', 'Knows all of it'];
const Pips = ({ n, of }: { n: number; of: number }) => <span className="pips" role="img" aria-label={`${n} of ${of} calls left`}>{Array.from({ length: of }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</span>;

export function NightCourt() {
  const nav = useNav(), [v, setV] = useState<V | null>(), [on, setOn] = useState<number>(), [tab, setTab] = useState<'sheet' | 'word' | 'bond' | 'friend'>('sheet'), [line, setLine] = useState<string>(), [lend, setLend] = useState<number>(), [said, setSaid] = useState<Said>(), [busy, setBusy] = useState(false), [sure, setSure] = useState<'dawn' | 'lawyer'>(), [out, setOut] = useState(99), [sound, setSound] = useState(room.on), live = useRef(true), root = useRef<HTMLElement>(null), skip = useRef<() => void>(undefined);
  const wait = (ms: number) => new Promise<void>((done) => { if (!live.current || still()) { done(); return; } const t = setTimeout(done, ms); skip.current = () => { clearTimeout(t); done(); }; });
  const fresh = async () => { const x = await get(); if (live.current) setV(x); return x; };
  useEffect(() => { live.current = true; void fresh().then((x) => { if (x?.stage === 'night') room.music('hush'); root.current?.focus({ preventScroll: true }); }); return () => { live.current = false; room.music(''); }; }, []);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) e.stopImmediatePropagation(); }; window.addEventListener('keydown', key, true); return () => window.removeEventListener('keydown', key, true); }, []);
  if (v === undefined) return <div className="veil ct-veil" />;
  if (!v) return null;
  const r = v.refs, send = (arg: unknown) => sim.command<Said | undefined>({ c: 'ext', act: 'bail', arg }), man = v.men.find((m) => m.id === on) ?? v.men.find((m) => !m.out) ?? v.men[0], p = r[man.id];
  const go = async (arg: unknown, loud = false) => {
    if (busy) return; setBusy(true); setSure(undefined);
    try { room.play(loud ? 'heart' : 'ask'); if (loud) await wait(650); const x = await send(arg); if (!x) return; if (x.good) room.play(loud ? 'gavel' : 'page'); else { room.play('slam'); if (!still()) root.current?.animate(['0,0', '-6px,4px', '6px,-4px', '0,0'].map((t) => ({ transform: `translate(${t})` })), { duration: 260 }); } setSaid(x); setLine(undefined); setLend(undefined); setOn(man.id); await fresh(); } finally { setBusy(false); }
  };
  const dawn = async (k: 'dawn' | 'lawyer') => { if (busy) return; setBusy(true); setSure(undefined); setOut(0); room.music(''); try { room.play('shut'); await send({ k }); const x = await fresh(); await wait(900); for (let i = 0; i < (x?.men.length ?? 0); i++) { const m = x!.men[i]; if (m.end?.k === 'talked') { room.play('heart'); await wait(700); room.play('slam'); } else room.play(m.end?.k === 'home' ? 'page' : 'shut'); if (!live.current) return; setOut(i + 1); await wait(m.end?.k === 'talked' ? 1900 : 1300); } setOut(99); room.play(x?.men.some((m) => m.end?.k === 'talked') ? 'lose' : 'win'); } finally { setBusy(false); } };
  const home = async () => { if (busy) return; setBusy(true); room.play('page'); await send({ k: 'home' }); nav.refresh(); };
  const pick = (id: number) => { room.play('ask'); setOn(id); setLine(undefined); setLend(undefined); setSure(undefined); };
  const snd = <button className="ct-snd" aria-pressed={sound} onClick={() => setSound(room.toggle())}>{sound ? 'Sound on' : 'Sound off'}</button>;
  const top = (t: string, sub: string): ReactNode => <header className="ct-top bk-top"><div><b>{typo(t)}</b><span>{typo(sub)}</span></div>{snd}</header>;
  const shell = (x: ReactNode) => <div className="veil ct-veil"><section ref={root} tabIndex={-1} className="ct bk bn" role="dialog" aria-modal="true" aria-label={v.title} onClickCapture={() => { if (out < 99) skip.current?.(); }}>{x}</section></div>;
  if (v.stage === 'dawn') { const all = out >= v.men.length; return shell(
    <div className="bk-floor bn-dawn">{top('In the morning', `${v.hood}, ${v.year}`)}
      <div className="bk-scroll">{v.men.slice(0, Math.min(out, v.men.length)).map((m) => <div key={m.id} className={`bn-end is-${m.end?.k}`}><Face p={r[m.id]} mood={m.mood} size={92} /><div><b>{r[m.id]?.first} {r[m.id]?.last}</b><span className="stamp">{m.end?.k === 'home' ? 'Home' : m.end?.k === 'talked' ? 'Talked' : 'Held'}</span><p>{typo(m.end?.t ?? '')}</p></div></div>)}</div>
      {all && <div className="bk-foot"><p className="bn-sum">{tally(v)}</p><button className="ct-go" disabled={busy} onClick={() => void home()}>Go home yourself</button></div>}
    </div>); }
  const none = v.left < 1, away = !!man.out, him = p?.sex === 'f' ? 'her' : 'him', TABS = [['sheet', 'The sheet'], ['word', `Talk to ${him}`], ['bond', 'Bail'], ...(v.help.length ? [['friend', 'A friend']] : [])] as [typeof tab, string][], at = tab === 'friend' && !v.help.length ? 'sheet' : tab, lender = man.ways.find((x) => x.id === lend);
  return shell(
    <div className="bk-floor">
      {top(v.title, `${v.hood}, ${v.year}`)}
      <div className="bn-cage" role="tablist" aria-label="Who's in there">{v.men.map((m) => <button key={m.id} role="tab" aria-selected={m.id === man.id} className={`${m.out ? 'free' : ''}`} onClick={() => pick(m.id)}><Face p={r[m.id]} mood={m.mood} size={74} /><i aria-hidden="true" /><span>{r[m.id]?.first}</span>{m.out && <em>Out</em>}</button>)}</div>
      <div className="bk-lamp bn-calls"><W k="bncalls">Calls until morning</W><Pips n={v.left} of={v.of} /><b>{v.men.filter((m) => !m.out).length} still in there</b></div>
      <div className="bk-scroll">
        <div className="bn-man"><div><b>{p?.first} {p?.last}, {p?.age}</b><small><W k="bnknows">{KNOWS[man.knows]}</W>{man.nature && <> · <Hover tip="Whoever runs the Ear told you this on the way in. Say the thing that suits it.">{typo(man.nature)}</Hover></>}</small></div>{!away && <span><small><W k="bnsum">Bail</W></small>{money(man.sum)}</span>}</div>
        <p className="bk-quote bn-says">{typo(man.word?.t ?? man.says)}</p>
        {away ? <p className="bn-gone">{man.out!.how === 'paper' ? 'Dismissed. There was a mistake in the paper, and you found it.' : man.out!.how === 'friend' ? 'The sheet has been mislaid.' : `Out on a bond, against ${typo(man.out!.on ?? 'something')}.`}</p> : <>
          <div className="bn-tabs">{TABS.map(([k, t]) => <button key={k} aria-pressed={at === k} onClick={() => { room.play('blip', 260); setTab(k); setSaid(undefined); }}>{t}</button>)}</div>
          {at === 'sheet' && <>
            <div className="bn-paper war"><b><W k="bnwarrant">The warrant</W></b><dl>{v.warrant.map((l) => <div key={l.key}><dt>{l.label}</dt><dd>{typo(l.t)}</dd></div>)}</dl></div>
            <div className="bn-paper"><b><W k="bnsheet">What they wrote about {him}</W></b>{man.sheet.map((l) => { const was = man.tried.includes(l.key); return <button key={l.key} className={`${line === l.key ? 'on' : ''}${was ? ' was' : ''}`} disabled={busy || was || none} aria-pressed={line === l.key} onClick={() => { room.play('blip', 340); setLine(line === l.key ? undefined : l.key); setSaid(undefined); }}><span>{l.label}</span><span>{typo(l.t)}</span></button>; })}</div></>}
          {at === 'word' && (man.word ? <p className="bn-gone">You've said what you had to say to {him}.</p> : v.words.map((x) => <button key={x.key} className="ct-opt no" disabled={busy || none} onClick={() => void go({ k: 'word', who: man.id, word: x.key })}><span>{typo(x.label)}<small>{typo(x.hint)}</small></span></button>))}
          {at === 'bond' && (lender ? <><button className="ct-opt" aria-pressed onClick={() => setLend(undefined)}><Face p={r[lender.id]} size={56} /><span>{r[lender.id]?.first} {r[lender.id]?.last}, {money(lender.fee)}<small>Ask somebody else</small></span></button><p className="bn-lead"><W k="bnagainst">What will you put up against it?</W></p>{lender.on.map((x) => <button key={x.key} className="ct-opt no" disabled={busy || none || !!x.block} onClick={() => void go({ k: 'bond', who: man.id, by: lender.id, on: x.key })}><span>{typo(x.label)}{x.key !== 'name' && x.key !== 'ring' && <>: {typo(x.t)}</>}<small>{typo(x.block ?? x.hint)}</small></span></button>)}</>
            : man.ways.map((x) => <button key={x.id} className="ct-opt" disabled={busy || none || !!x.wont} onClick={() => { room.play('ask'); setLend(x.id); }}><Face p={r[x.id]} size={62} /><span>{r[x.id]?.first} {r[x.id]?.last}, {money(x.fee)}<small>{typo(cap(x.kind))}. {typo(x.wont ?? x.tip)}</small></span></button>))}
          {at === 'friend' && v.help.map((x) => <button key={x.key} className="ct-opt" disabled={busy || none} onClick={() => void go({ k: 'friend', who: man.id, key: x.key })}><Face p={r[x.who]} size={62} /><span>{r[x.who]?.first} {r[x.who]?.last}<small>{typo(x.how)}</small></span></button>)}
        </>}
        {v.dirty && <p className="bn-gone">The court has asked where the bail money came from, and somebody wrote down what you said.</p>}
      </div>
      <div className="bk-foot">
        <div className={`bk-said${said ? (said.good ? ' ok' : ' near') : ''}`} role="status">{said?.stamp && <span className="stamp">{said.stamp}</span>}<p>{said ? typo(said.t) : none ? 'It\'s nearly light. There\'s nobody left to ring.' : v.first && at === 'sheet' ? 'Read the warrant, and then the sheet. If they don\'t agree about something, touch the line, and show it to the magistrate.' : 'If you can\'t get somebody out, say something that\'ll help them through it.'}</p></div>
        {at === 'sheet' && line && !away ? <button className="ct-go" disabled={busy || none} onClick={() => void go({ k: 'show', who: man.id, line }, true)}>“This isn't right”<small>If there's nothing wrong with it, everybody's bail goes up.</small></button>
          : <button className={`ct-go${none ? '' : ' alt'}`} disabled={busy} onClick={() => (none || v.men.every((m) => m.out) || sure === 'dawn' ? void dawn('dawn') : setSure('dawn'))}>{sure === 'dawn' ? `Leave ${count(v.men.filter((m) => !m.out).length, 'person', 'people')} in there?` : 'Wait for the morning'}<small>{v.men.every((m) => m.out) ? 'They\'re all out.' : 'Whoever\'s still in there will be asked about you.'}</small></button>}
        {v.men.some((m) => !m.out) && !none && <button className="bk-quit" disabled={busy} onClick={() => (sure === 'lawyer' ? void dawn('lawyer') : setSure('lawyer'))}>{sure === 'lawyer' ? 'He\'ll use your money, and one call fewer. Let him?' : 'Let your lawyer see to it'}</button>}
      </div>
    </div>);
}
function tally(v: V) { const n = (k: 'home' | 'held' | 'talked') => v.men.filter((m: Man) => m.end?.k === k).length, h = n('home'), t = n('talked'); return t ? `${count(t, 'person', 'people')} talked. You'll hear about it.` : h === v.men.length ? 'Everybody\'s home, and nobody said a word.' : `${h} home, ${n('held')} held, and nobody said a word.`; }
