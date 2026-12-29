// The room behind the microphone: a table on a Thursday, the evenings that are put on for whoever is listening, the reel played in court, and
// the pages that somebody gives him on a bench. The wall is the same one all the way through, and so is the picture on it.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { tapeView } from '../../../sim/v2/tape/view';
import type { Page } from '../../../sim/v2/named';
import { sim } from '../../client';
import { Hover, Portrait, typo, useNav } from '../../components';
import { W } from '../bits';
import { Top } from '../books/Desk';
import { room } from '../court/sound';
import '../court/court.css';
import '../books/books.css';
import '../bigday/bigday.css';
import './tape.css';

type V = Page<NonNullable<ReturnType<typeof tapeView>>>;
type On<K extends V['on']> = Extract<V, { on: K }>;
const get = () => sim.query<V | null>({ q: 'ext', page: 'tape' });
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
type Go = (arg: Record<string, unknown>, noise?: string) => Promise<void>;
interface Has<K extends V['on']> { v: On<K>; go: Go; busy: boolean; snd: ReactNode }

/** The wall of the room. Once he knows what's behind the picture, so does whoever is looking. */
const Wall = ({ wire, men }: { wire?: boolean; men: number }) => (
  <svg className="tp-wall" viewBox="0 0 390 96" preserveAspectRatio="xMidYMax slice" aria-hidden>
    <path d="M0 0H390V96H0Z" className="w" />{Array.from({ length: 20 }, (_, i) => <path key={i} d={`M${i * 20 + 8} 0V96`} className="p" />)}
    <path d="M0 78H390" className="r" /><path d="M178 14H212V58H178Z" className="f" /><path d="M182 18H208V54H182Z" className="g" /><path d="M187 54C187 42 191 40 195 40S203 42 203 54ZM195 39C190 39 190 28 195 28S200 39 195 39ZM190 28C191 20 199 20 200 28Z" className="i" />
    <path d="M195 14V6" className="r" /><path d="M58 0V26M40 40L50 26H66L76 40Z" className="l" /><path d="M322 0V26M304 40L314 26H330L340 40Z" className="l" />
    {wire && <path d="M212 50C236 60 230 78 262 78S352 70 392 82" className="y" />}
    <path d={`M${120 - men * 6} 96C${130 - men * 6} 86 ${260 + men * 6} 86 ${270 + men * 6} 96Z`} className="t" />
  </svg>);
/** Two reels, and the tape that goes from one to the other. */
const Reel = ({ on, full = 0.5 }: { on: boolean; full?: number }) => (
  <svg className={`tp-reel${on ? ' on' : ''}`} viewBox="0 0 260 104" aria-hidden>
    <path d="M58 93L112 93M148 93L202 93M112 93H148" className="tape" />
    {[[58, 1 - full], [202, full]].map(([x, n]) => <g key={x} transform={`translate(${x} 48)`}><circle r="45" className="rim" /><circle r={16 + n * 25} className="wound" /><g className="turn"><path d="M0 -42V-12M36.4 21L10.4 6M-36.4 21L-10.4 6" className="spoke" /><circle r="11" className="hub" /><circle r="3" className="pin" /></g></g>)}
    <path d="M118 84H142V100H118Z" className="head" />
  </svg>);
/** Words that arrive the way that somebody typed them. */
function Typed({ t, onDone }: { t: string; onDone?: () => void }) {
  const [n, setN] = useState(still() ? t.length : 0), done = useRef(onDone); done.current = onDone;
  useEffect(() => { if (still()) { setN(t.length); done.current?.(); return; } setN(0); let i = 0; const id = setInterval(() => { i += 1; setN(i); if (i % 3 === 0) room.play('blip'); if (i >= t.length) { clearInterval(id); done.current?.(); } }, 26); return () => clearInterval(id); }, [t]);
  return <span onClick={() => setN(t.length)}><span className="sr">{t}</span><span aria-hidden>{typo(t.slice(0, n))}<span className="tp-rest">{typo(t.slice(n))}</span></span></span>;
}

export function TapeOverlay() {
  const nav = useNav(), [v, setV] = useState<V | null>(), [busy, setBusy] = useState(false), [sound, setSound] = useState(room.on), root = useRef<HTMLElement>(null), live = useRef(true);
  const fresh = async () => { const x = await get(); if (live.current) setV(x); if (!x) nav.refresh(); root.current?.querySelector('.bk-scroll')?.scrollTo({ top: 0 }); return x; };
  useEffect(() => { live.current = true; void fresh().then(() => root.current?.focus({ preventScroll: true })); return () => { live.current = false; }; }, []);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) e.stopImmediatePropagation(); }; window.addEventListener('keydown', key, true); return () => window.removeEventListener('keydown', key, true); }, []);
  if (v === undefined) return <div className="veil ct-veil" />;
  if (!v) return null;
  const go: Go = async (arg, noise = 'ask') => { if (busy) return; setBusy(true); try { room.play(noise as 'ask'); await sim.command<string>({ c: 'ext', act: 'tape', arg }); await fresh(); } finally { setBusy(false); } };
  const snd = <button className="ct-snd" aria-pressed={sound} onClick={() => setSound(room.toggle())}>{sound ? 'Sound on' : 'Sound off'}</button>, all = { go, busy, snd };
  return <div className="veil ct-veil"><section ref={root} tabIndex={-1} className={`ct bk bd tp is-${v.on}`} role="dialog" aria-modal="true" aria-label={v.on === 'court' ? 'The recording' : v.on === 'pages' ? 'The pages' : 'Thursday'}><div className="bk-floor">
    {v.on === 'meeting' ? <Meeting v={v} {...all} /> : v.on === 'thursday' ? <Thursday v={v} {...all} /> : v.on === 'court' ? <Played v={v} {...all} /> : <Pages v={v} {...all} />}
  </div></section></div>;
}

function Meeting({ v, go, busy, snd }: Has<'meeting'>) {
  const r = v.refs, it = v.item, last = v.said[v.said.length - 1], man = it && r[it.man];
  return <>
    <Top title="Thursday" sub={`${v.room}, ${v.year}. ${v.over ? 'The coffee' : `${v.n} of ${v.of}`}`} snd={snd} /><Wall men={v.men.length} />
    <div className="tp-men">{v.men.map((m) => r[m.id] && <figure key={m.id} className={it?.man === m.id ? 'on' : ''}><Portrait p={r[m.id]} size={46} /><figcaption>{r[m.id].first}</figcaption></figure>)}</div>
    <div className="bk-scroll">
      {v.over ? <><h2 className="tp-h">That's everything</h2><p className="tp-p">The coffee has come, and somebody has started on the story about the priest and the goat. Everybody at this table has heard it, and they all want to hear it again.</p></>
      : v.heard ? <>
        {last && <blockquote className={`tp-said${last.hand ? ' hand' : ''}`}>{typo(last.hand ? last.t : `"${last.t}"`)}</blockquote>}
        {v.again ? <p className="tp-p">{typo(v.again.t)}</p> : <p className={`tp-came${v.heard.ok ? '' : ' no'}`}><b>{v.heard.ok ? 'By the end of the week' : 'What came of it'}</b>{typo(v.heard.t)}</p>}
      </> : it && <>
        <h2 className="tp-h">{typo(it.name)}</h2><p className="tp-p">{typo(it.about)}</p>
        <p className="tp-k"><W k="tpways">How do you put it?</W></p>
        {it.ways.map((w) => <button key={w.key} className={`ct-opt tp-way is-${w.key}`} disabled={busy || ('off' in w && w.off)} onClick={() => void go({ do: 'say', key: w.key }, w.key === 'hand' ? 'page' : 'ask')}><i>{w.word}</i><b>{typo(w.key === 'hand' || w.key === 'wait' ? w.t : `"${w.t}"`)}</b><small>{typo(w.hint)}</small></button>)}
      </>}
    </div>
    <div className="bk-foot bd-foot">
      {v.over ? <button className="ct-go" disabled={busy} onClick={() => void go({ do: 'home' }, 'shut')}>Say goodnight</button>
      : v.again ? <><button className="ct-opt" disabled={busy} onClick={() => void go({ do: 'again', key: 'plain' })}><b>Say it again, plainly.</b><small>Then everybody will know what you meant.</small></button><button className="ct-opt" disabled={busy} onClick={() => void go({ do: 'again', key: 'no' })}><b>"It doesn't matter."</b><small>Go on to the next thing.</small></button><button className="ct-opt" disabled={busy} onClick={() => void go({ do: 'again', key: 'look' }, 'heart')}><b>Say nothing, and look at who asked.</b><small>It's probably nothing.</small></button></>
      : v.heard ? <button className="ct-go" disabled={busy} onClick={() => void go({ do: 'on' }, 'page')}>{v.n >= v.of ? 'Have the coffee' : 'The next thing'}</button>
      : <button className="bd-auto" disabled={busy} onClick={() => void go({ do: 'auto' })}><Hover tip="You'll say it all the way that you usually do, and whatever you say, you've said.">Get through it</Hover></button>}
      {man && !v.heard && !v.over && <span className="sr">You're talking to {man.first}.</span>}
    </div>
  </>;
}

const BADGE: Record<string, string> = { true: 'tptrue', dead: 'tpdead', lie: 'tplie', small: 'tpsmall' };
function Thursday({ v, go, busy, snd }: Has<'thursday'>) {
  const [on, setOn] = useState<number>(), r = v.refs, cast = [v.you, ...v.told], name = (id: number) => (id === v.you ? 'You' : r[id]?.first ?? 'Somebody'), chosen = v.hand.find((h) => h.key === on);
  const head = <><Top title={v.stage === 'after' ? 'A fortnight later' : 'Thursday'} sub={`${v.room}, ${v.year}. ${v.stage === 'who' ? 'Before they come' : v.stage === 'guess' ? 'The last one' : `${Math.min(v.n - (v.stage === 'after' ? 1 : 0), v.of)} of ${v.of}`}`} snd={snd} /><Wall wire men={v.men.length} /></>;
  if (v.stage === 'who') return <>{head}<div className="bk-scroll">
    <h2 className="tp-h">Who are you going to tell?</h2><p className="tp-p">They all sit here on a Thursday. Whoever knows can be given a line to say. Whoever doesn't will go on talking about whatever they like, and it'll sound real, because it is.</p>
    <p className="tp-k"><W k="tptold">Press the ones who are to know</W></p>
    <div className="tp-cast">{v.men.map((m) => r[m.id] && <button key={m.id} className={v.told.includes(m.id) ? 'on' : ''} aria-pressed={v.told.includes(m.id)} disabled={busy} onClick={() => void go({ do: 'tell', id: m.id })}><Portrait p={r[m.id]} size={76} /><b>{r[m.id].first}</b><small>{v.told.includes(m.id) ? 'Knows' : 'Doesn\'t know'}</small></button>)}</div>
  </div><div className="bk-foot bd-foot"><button className="ct-go" disabled={busy} onClick={() => void go({ do: 'start' }, 'shut')}>{v.told.length ? 'Lay the table' : 'Tell nobody, and say it all yourself'}</button></div></>;
  if (v.stage === 'after') return <>{head}<div className="bk-scroll">
    <h2 className="tp-h">What came of it</h2><p className="tp-k"><W k="tpsigns">Nobody will tell you how it went. This is what you've seen.</W></p>
    {v.signs.map((s, i) => <p key={i} className={`tp-sign is-${s.k}`} style={{ '--n': i } as CSSProperties}>{typo(s.t)}</p>)}
  </div><div className="bk-foot bd-foot"><button className="ct-go" disabled={busy} onClick={() => void go({ do: 'next' }, 'page')}>Go on</button></div></>;
  if (v.stage === 'guess') return <>{head}<div className="bk-scroll">
    <h2 className="tp-h">Who's been listening?</h2><p className="tp-p">It's nearly midnight, and everybody else has gone. You could just put the lamp out. Or you could say goodnight, to whoever it is.</p>
    {v.past.filter((p) => p.kind === 'small').length > 0 && <><p className="tp-k"><W k="tpmind">What they couldn't leave alone</W></p>{v.past.filter((p) => p.kind === 'small').map((p, i) => <p key={i} className="tp-sign">{typo(`"${p.t}"`)}</p>)}</>}
    {v.guesses?.map((g) => <button key={g.key} className="ct-opt" disabled={busy} onClick={() => void go({ do: 'guess', key: g.key }, 'heart')}><b>{typo(g.t)}</b></button>)}
  </div><div className="bk-foot bd-foot"><button className="ct-go" disabled={busy} onClick={() => void go({ do: 'guess', key: '' }, 'shut')}>Put the lamp out</button></div></>;
  return <>{head}<div className="bk-scroll">
    <p className="tp-p">{typo(v.n === 1 ? `Choose ${v.say} things to be heard tonight, and who says each of them.` : 'What do they hear tonight?')}</p>
    {v.hand.map((h) => <div key={h.key} className={`tp-card is-${h.kind}${h.at ? ' put' : ''}${on === h.key ? ' open' : ''}`}>
      <button className="tp-line" disabled={busy || (v.full && !h.at)} aria-pressed={!!h.at} onClick={() => { if (h.at) { setOn(undefined); void go({ do: 'give', id: h.key, by: 0 }, 'page'); } else setOn(on === h.key ? undefined : h.key); }}><span className="tp-n" aria-hidden>{h.at ?? ''}</span><b>{typo(`"${h.t}"`)}</b></button>
      <div className="tp-tag"><W k={BADGE[h.kind] as 'tptrue'}>{h.label}</W>{h.by !== undefined && <span>{h.by === v.you ? 'You\'ll say it' : `${name(h.by)} will say it`}</span>}</div>
      {chosen?.key === h.key && !h.at && <div className="tp-by"><span>Who says it?</span>{cast.map((id) => r[id] && <button key={id} disabled={busy} onClick={() => { setOn(undefined); void go({ do: 'give', id: h.key, by: id }); }}><Portrait p={r[id]} size={48} /><small>{name(id)}</small></button>)}</div>}
    </div>)}
  </div><div className="bk-foot bd-foot"><button className="ct-go" disabled={busy || !v.full} onClick={() => void go({ do: 'perform' }, 'shut')}>{v.full ? 'Let them hear it' : `${v.say - v.hand.filter((h) => h.at).length} more to choose`}</button><button className="bd-auto" disabled={busy} onClick={() => void go({ do: 'auto' }, 'shut')}><Hover tip="Something true, something small, and a lie if it might be believed. It'll go about as well as it does on most evenings.">Leave it to them</Hover></button></div></>;
}

const END: Record<string, [string, string]> = { won: ['NOT GUILTY', 'They were out for forty minutes, and one of them was laughing when they came back'], hung: ['NO VERDICT', 'They couldn\'t agree, and nobody wants to hear it all again'], lost: ['GUILTY', 'It was your voice'] };
const Twelve = ({ n, of }: { n: number; of: number }) => <div className="ct-jury tp-jury"><span aria-hidden>{Array.from({ length: of }, (_, i) => <svg key={i} viewBox="0 0 17 27" className={i < n ? 'on' : ''}><path d="M8.5 1.5a4.5 4.5 0 0 1 0 10a4.5 4.5 0 0 1 0-10zM1.5 25.500c0-7 2-11 7-11s7 4 7 11z" /></svg>)}</span><span><W k="tpjury">{n} of {of} believe you</W></span></div>;
function Played({ v, go, busy, snd }: Has<'court'>) {
  const [heard, setHeard] = useState(-1), now = v.now, went = v.i > 0 ? v.lines[v.i - 1].went : undefined;
  if (!v.ready) return <><Top title="The pages" sub="The night before" snd={snd} /><div className="bk-scroll tp-paper">
    <p className="tp-p">This is what they'll play. Whatever you say that you were talking about, <W k="tpaccount">you'll have to go on saying it</W> all day.</p>
    <ol className="tp-script">{v.lines.map((l, i) => <li key={i} className={l.plain ? 'straight' : ''}><b>{typo(l.t)}</b><small>{typo(l.asked)}{l.way ? ` You'd put it as if it were about ${l.way}.` : ''}</small></li>)}</ol>
  </div><div className="bk-foot bd-foot"><button className="ct-go" disabled={busy} onClick={() => void go({ do: 'ready' }, 'gavel')}>Go in</button></div></>;
  if (v.end) return <><Top title="The recording" sub="The verdict" snd={snd} /><div className="bk-scroll"><div className={`bd-end ${v.end === 'lost' ? 'is-bad' : v.end === 'hung' ? 'is-rough' : 'is-good'}`}>
    <div className="bd-stamp">{END[v.end][0]}</div><h2>{typo(END[v.end][1])}</h2>{v.end === 'lost' && <p className="bd-sum">{v.years} years</p>}
    <ul>{v.lines.map((l, i) => <li key={i} style={{ '--n': i } as CSSProperties}>{typo(l.went?.t ?? '')}</li>)}</ul></div>
  </div><div className="bk-foot bd-foot"><button className="ct-go" disabled={busy} onClick={() => void go({ do: 'rise' }, v.end === 'lost' ? 'slam' : 'shut')}>{v.end === 'lost' ? 'Give somebody your watch' : 'Go down the steps'}</button></div></>;
  const said = heard >= v.i || !now?.t;
  return <><header className="ct-top bk-top"><Twelve n={v.believe} of={v.of} />{snd}</header>
    <div className="tp-stage"><Reel on={!said} full={v.i / Math.max(1, v.lines.length)} />{now && <blockquote className="tp-tape">{now.t ? <Typed key={v.i} t={now.t} onDone={() => setHeard(v.i)} /> : <i>Nobody says anything. Somebody is drawing on a tablecloth.</i>}</blockquote>}</div>
    <div className="bk-scroll">
      {went && !said && <p className={`tp-came${went.n > 0 ? '' : ' no'}`}>{typo(went.t)}</p>}
      {v.accounts.length > 0 && <p className="tp-sworn"><W k="tpaccount">You've sworn</W>: {typo(v.accounts.map((a) => a.t).join(' '))}</p>}
      {said && now && <><h2 className="tp-h">{typo(`"${now.asked}"`)}</h2>{now.answers.map((a) => <button key={a.key} className="ct-opt" disabled={busy} onClick={() => void go({ do: 'answer', key: a.key }, 'ask')}><b>{typo(a.label)}</b><small>{typo(a.hint)}</small></button>)}</>}
    </div>
    <div className="bk-foot bd-foot"><p className="bd-say">{v.i + 1} of {v.lines.length}. You need {v.need} of the twelve.</p></div></>;
}

function Pages({ v, go, busy, snd }: Has<'pages'>) {
  const nights = [...new Set(v.lines.map((l) => l.n))];
  return <><Top title="One copy" sub={`${v.name}'s. There isn't another`} snd={snd} /><div className="bk-scroll tp-paper">
    {nights.map((n) => <section key={n} className="tp-night"><h3>REEL {n + 1}</h3>{v.lines.filter((l) => l.n === n).map((l, i) => <div key={i}><p>{l.by === v.you ? 'VOICE 1' : `VOICE ${2 + (l.by % 7)}`}: {typo(l.t)}</p><em style={{ '--t': `${((l.by + i * 5 + n) % 5) - 2}deg` } as CSSProperties}>{typo(l.note)}</em></div>)}</section>)}
  </div><div className="bk-foot bd-foot"><button className="ct-go" disabled={busy} onClick={() => void go({ do: 'close' }, 'page')}>Put it somewhere safe</button></div></>;
}
