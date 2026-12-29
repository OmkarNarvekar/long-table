// A big day at a shop, played out by the hour. Four jobs, in order, and the people who work there. Press a face, and then where it should
// stand. Then an hour goes by, and the bars fill, and somebody drops something.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { bigDayView } from '../../../sim/v2/bigday/view';
import type { Page } from '../../../sim/v2/named';
import { sim } from '../../client';
import { Hover, money, Portrait, typo, useNav } from '../../components';
import { cap, W } from '../bits';
import { room } from '../court/sound';
import '../court/court.css';
import '../books/books.css';
import './bigday.css';

type V = Page<NonNullable<ReturnType<typeof bigDayView>>>;
type Mate = V['team'][number];
const get = () => sim.query<V | null>({ q: 'ext', page: 'bigday' });
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const CLOCK = ['four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const END: Record<string, [string, string]> = { perfect: ['PERFECT', 'Every one of them was right'], good: ['DONE', 'It all went out of the door'], rough: ['DONE', 'It went, and it wasn\'t pretty'], short: ['SHORT', 'Most of it went'], bad: ['LATE', 'They\'re still waiting for it'] };
const BY: Record<string, string> = { craft: 'It goes by how well they know the trade', nerve: 'It goes by nerve', cunning: 'It goes by cunning', presence: 'It goes by presence', acumen: 'It goes by acumen' };

export function BigDay() {
  const nav = useNav(), [v, setV] = useState<V | null>(), [on, setOn] = useState<number>(), [busy, setBusy] = useState(false), [said, setSaid] = useState<string>(), [sound, setSound] = useState(room.on), root = useRef<HTMLElement>(null), live = useRef(true);
  const fresh = async () => { const x = await get(); if (live.current) setV(x); return x; };
  useEffect(() => { live.current = true; void fresh().then(() => root.current?.focus({ preventScroll: true })); return () => { live.current = false; }; }, []);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) e.stopImmediatePropagation(); }; window.addEventListener('keydown', key, true); return () => window.removeEventListener('keydown', key, true); }, []);
  if (v === undefined) return <div className="veil ct-veil" />;
  if (!v) return null;
  const r = v.refs, send = (arg: unknown) => sim.command<string>({ c: 'ext', act: 'bigday', arg }), wait = (ms: number) => new Promise<void>((done) => { setTimeout(done, still() ? 0 : ms); });
  const go = async (arg: Record<string, unknown>, noise = 'ask', slow = 0) => { if (busy) return; setBusy(true); try { room.play(noise as 'ask'); const t = await send(arg); if (arg.do !== 'place') setSaid(t || undefined); const x = await fresh(); if (slow) await wait(slow); if (x?.end && !v.end) room.play(x.end.k === 'perfect' || x.end.k === 'good' ? 'gavel' : 'slam'); else if (x?.snag && !v.snag) room.play('slam'); } finally { setBusy(false); } };
  const move = async (at: string) => { if (on === undefined) return; const m = v.team.find((q) => q.id === on); setOn(undefined); if (m && m.at !== at) await go({ do: 'place', id: on, at }, 'page'); };
  const home = async () => { if (busy) return; setBusy(true); room.play('page'); await send({ do: 'close' }); nav.refresh(); };
  const picked = v.team.find((m) => m.id === on), name = (m: Mate) => (m.you ? 'You' : m.first);
  const face = (m: Mate) => <button key={m.id} className={`bd-face${on === m.id ? ' on' : ''}${m.here ? '' : ' gone'}${m.tired >= 5 ? ' weary' : ''}`} disabled={busy || !m.here || !!v.end} aria-pressed={on === m.id} aria-label={`${name(m)}. ${m.back || m.word}`} onClick={(e) => { e.stopPropagation(); room.play('ask'); setOn(on === m.id ? undefined : m.id); }}>
    {r[m.id] && <Portrait p={r[m.id]} size={46} />}<b>{name(m)}</b><span className="bd-tired" aria-hidden><i style={{ width: `${Math.min(100, m.tired * 12.5)}%` }} /></span>{m.run >= 2 && m.at !== v.places.rest && <em title="Has the rhythm of it">♪</em>}</button>;
  const at = (k: string) => v.team.filter((m) => m.at === k && m.here);
  const place = (k: string, label: string, word: Parameters<typeof W>[0]['k'], line: string, bar?: number) => (
    <div className={`bd-place${picked ? ' open' : ''}`}><div className="t"><b><W k={word}>{label}</W></b><small>{line}</small></div>{bar !== undefined && <span className={`bd-bar thin${bar < 25 ? ' low' : ''}`}><i style={{ width: `${bar}%` }} /></span>}<div className="bd-who">{at(k).map(face)}{picked && picked.at !== k && <button className="bd-here" disabled={busy} onClick={() => void move(k)}>Send {picked.you ? 'yourself' : picked.first}</button>}</div></div>);
  const snd = <button className="ct-snd" aria-pressed={sound} onClick={() => setSound(room.toggle())}>{sound ? 'Sound on' : 'Sound off'}</button>;
  const gone = v.team.filter((m) => !m.here);
  return <div className="veil ct-veil"><section ref={root} tabIndex={-1} className="ct bk bd" role="dialog" aria-modal="true" aria-label={v.what}><div className="bk-floor">
    <header className="ct-top bk-top"><div><b>{typo(cap(v.what))}</b><span>{typo(v.shop)}, {v.year}. {money(v.pay)}</span></div>{snd}</header>
    <ol className="bd-clock" aria-label={v.end ? 'It\'s over' : `It's ${CLOCK[v.hour]} o'clock, and ${v.left} hours are left`}>{CLOCK.slice(0, v.hours).map((h, i) => <li key={h} className={i < v.hour ? 'gone' : i === v.hour && !v.end ? 'on' : ''}>{h}</li>)}<li className="last">{CLOCK[v.hours]}</li></ol>
    <div className="bk-scroll">
      {v.end ? <div className={`bd-end is-${v.end.k}`}>
        <div className="bd-stamp">{END[v.end.k][0]}</div><h2>{END[v.end.k][1]}</h2><p className="bd-sum">{money(v.end.pay)}</p>
        <div className="bd-team">{v.team.map((m) => r[m.id] && <figure key={m.id}><Portrait p={r[m.id]} size={56} /><figcaption>{name(m)}</figcaption></figure>)}</div>
        <ul>{v.end.marks.map((m, i) => <li key={i} style={{ '--n': i } as CSSProperties}>{typo(m)}.</li>)}</ul>
      </div>
      : v.snag ? <div className="bd-snag">
        {v.snag.who !== undefined && r[v.snag.who] && <Portrait p={r[v.snag.who]} size={84} />}<h2>{typo(v.snag.title)}</h2>{v.snag.text.split('\n\n').map((t, i) => <p key={i}>{typo(t)}</p>)}
        {v.snag.opts.map((x) => <button key={x.key} className="ct-opt" disabled={busy || !!x.block} onClick={() => void go({ do: 'answer', key: x.key }, 'page')}><b>{typo(x.label)}</b><small>{typo(x.block ?? x.hint)}</small></button>)}
      </div>
      : v.more ? <div className="bd-snag"><h2>They'd like some more</h2><p>Somebody has put a head round the door. There are people coming who weren't asked, and there's another {money(v.more.pay)} in it if you can do half as many again of what's left.</p>
        <button className="ct-opt" disabled={busy} onClick={() => void go({ do: 'more' }, 'page')}><b>"We can do it."</b><small>About a sixth more of everything that isn't finished.</small></button>
        <button className="ct-opt" disabled={busy} onClick={() => void go({ do: 'enough' }, 'page')}><b>"You'll have what we promised."</b><small>Nobody ever lost a customer by finishing.</small></button></div>
      : <>
        <p className="bd-say" role="status">{typo(said ?? (v.hour === 0 ? `${v.line} ${v.came.length ? `${v.came.join(' and ')} ${v.came.length === 1 ? 'has' : 'have'} come in to help. ` : ''}Press somebody, and then where they ought to stand.` : v.log[v.log.length - 1] ?? 'It\'s quiet back here. That\'s a good sign.'))}</p>
        {v.stations.map((x, i) => { const pct = (n: number) => `${Math.min(100, (n / x.need) * 100)}%`, full = x.done >= x.need - 0.01, dry = !full && x.top - x.done < 6; return (
          <div key={x.key} className={`bd-job${full ? ' full' : ''}${picked && !full ? ' open' : ''}`}>
            <div className="t"><b>{i + 1}. <Hover tip={<><div>{typo(x.line)}</div><div>{BY[x.by]}.{x.fine ? ' A tired hand spoils it.' : ''}</div></>}>{typo(x.label)}</Hover>{x.fine && <>, <W k="bdfine">fine work</W></>}</b><small>{full ? 'All of it' : `${Math.floor(x.done)} of ${x.need}`}</small></div>
            <span className="bd-bar"><u style={{ width: pct(x.top) }} /><s style={{ width: pct(x.next) }} /><i style={{ width: pct(x.done) }} /></span>
            <div className="bd-who">{at(x.key).map(face)}{dry && <span className="bd-dry"><W k="bdwait">Waiting for the job before it</W></span>}
              {picked && !full && picked.at !== x.key && <button className="bd-here" disabled={busy} onClick={() => void move(x.key)}>Send {picked.you ? 'yourself' : picked.first}: about {Math.round(picked.can[x.key])} an hour{x.fine && picked.spoils > 0.3 ? ', and might spoil some' : ''}</button>}</div>
          </div>); })}
        {place(v.places.door, 'The front of the shop', 'bddoor', v.moodWord, v.mood)}
        <div className="bd-two">{place(v.places.check, 'Looking them over', 'bdcheck', v.flaws ? `${v.flaws} not right` : 'All right so far')}{place(v.places.rest, 'Sitting down', 'bdrest', 'On a sack')}</div>
        {gone.length > 0 && <p className="bd-gone">{gone.map((m) => `${name(m)}: ${m.back.charAt(0).toLowerCase()}${m.back.slice(1)}`).join('. ')}.</p>}
      </>}
    </div>
    <div className="bk-foot bd-foot">
      {v.end ? <button className="ct-go" disabled={busy} onClick={() => void home()}>Sweep up</button> : v.snag || v.more ? <p className="bd-say">Everybody has stopped to see what you'll say.</p> : <>
        {picked && <p className="bd-pick"><b>{name(picked)}</b>. {typo(picked.word)}.{picked.run >= 1 ? <> <W k="bdrhythm">Getting the rhythm of it</W>.</> : ''}</p>}
        <div className="bd-row"><button className="bd-small" aria-pressed={v.hurry} disabled={busy} onClick={() => void go({ do: 'hurry' })}>{v.hurry ? 'Hurrying' : 'Hurry them'}</button><button className="bd-small" disabled={busy} onClick={() => { setOn(undefined); void go({ do: 'plan' }, 'page'); }}>Let them sort it out</button></div>
        <button className="ct-go" disabled={busy} onClick={() => { setOn(undefined); void go({ do: 'hour' }, 'shut', 700); }}>{v.left === 1 ? 'The last hour' : 'Work for an hour'}</button>
        <button className="bd-auto" disabled={busy} onClick={() => void go({ do: 'auto' }, 'shut')}><Hover tip="They do the rest of it by themselves. It'll go about as well as it does on most days.">Leave them to it</Hover></button></>}
    </div>
  </div></section></div>;
}
