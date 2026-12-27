// A night, by the hour. The clock stops, and the street goes dark one window at a time.
import { useState } from 'react';
import type { nightView } from '../../sim/v2/night';
import { sim } from '../client';
import { Hover, Loading, money, PersonLink, Portrait, typo, useNav } from '../components';
import type { PersonRef } from '../../sim/viewtypes';
import { oddsOf } from './odds';
import { cap, usePage } from './bits';

type V = NonNullable<ReturnType<typeof nightView>>;
const HOURS = ['six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'one', 'two'];

const MORNING: Record<string, string> = { good: 'Nobody can stop grinning. Somebody\'s mother has noticed, and is saying nothing for now.', poor: 'It wasn\'t much, but it was a night out, and everybody came home from it.', bad: 'Nobody says anything on the way home. In a week it\'ll be a funny story, if you\'re lucky.' };

/** The row of houses behind the night: lit early, dark late, with whoever is out walking along it. */
/** What has happened, and who is standing there, if it is somebody. */
export const Met = ({ p, text, past, wary }: { p?: PersonRef; text: string; past?: string; wary?: boolean }) => (p ? <div className="v2-met"><Portrait p={p} size={76} /><div><p className="v2-beat">{typo(text)}</p><p className="small"><PersonLink p={p} />. {past ? <><Hover tip="What you've done before is remembered, and it changes how this goes.">You've met.</Hover> {typo(past)}</> : "You've never met."}{wary && <span className="blood"> You've been to talk about it, and it went badly. You're expected.</span>}</p></div></div> : <p className="v2-beat">{typo(text)}</p>);

export function Houses({ hour, seed, men, day }: { hour: number; seed: number; men: number; day?: boolean }) {
  let r = (seed * 7919 + 13) % 2147483647; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const dark = 0.62 - hour * 0.066, cols = 15, w = 900 / cols;
  return (
    <svg className="v2-houses" viewBox="0 0 900 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="900" height="150" fill={day ? '#8d8f86' : '#1c2028'} /><circle cx={120 + hour * 78} cy={42 - Math.sin((hour / 8) * Math.PI) * 18} r="11" fill={day ? '#cfcab8' : '#d9cfba'} />
      {Array.from({ length: cols }, (_, i) => { const h = 62 + rnd() * 46, x = i * w, t = 132 - h; return <g key={i}><rect x={x} y={t} width={w - 1} height={h} fill={i % 3 ? '#2b2822' : '#26252a'} /><rect x={x - 1} y={t - 4} width={w + 1} height="5" fill="#57503f" />{Array.from({ length: 6 }, (_, k) => { const on = rnd() < dark; return <rect key={k} x={x + 9 + (k % 2) * 25} y={t + 10 + Math.floor(k / 2) * 24} width="13" height="15" fill={on && !day ? '#e3b75a' : '#171510'} />; })}</g>; })}
      <rect y="132" width="900" height="18" fill="#0d0c0a" />
      {Array.from({ length: men }, (_, i) => <g key={i} transform={`translate(${60 + hour * 92 + i * 17} 142)`} fill="#0d0c0a" stroke="#7d7465" strokeWidth=".8"><path d="M-5 0-4-18Q-6-29 0-30 6-29 4-18L5 0H1L0-13-1 0Z" /><path d="M-7-35H7L5-37H3L2-41H-3L-4-37H-6Z" /><circle cy="-33" r="3.6" /></g>)}
    </svg>
  );
}
export function NightOverlay() {
  const nav = useNav(), v = usePage<V>('night'), [busy, setBusy] = useState(false);
  if (v === undefined) return <div className="veil"><div className="letter"><Loading what="Waiting for it to get dark" /></div></div>;
  if (!v) return null;
  const go = async (k: string) => { if (busy) return; setBusy(true); try { await sim.command({ c: 'ext', act: 'night', arg: k }); nav.refresh(); } finally { setBusy(false); } };
  return (
    <div className="veil v2-veil"><section className="v2-night" role="dialog" aria-modal="true" aria-label="Tonight">
      <Houses hour={v.hour} seed={v.day} men={Math.max(1, v.crew.length)} />
      <ol className="v2-clock" aria-label={`It is ${v.clock}`}>{HOURS.map((h, i) => <li key={h} className={i === v.hour ? 'on' : i < v.hour ? 'gone' : ''}>{h}</li>)}</ol>
      <div className="v2-night-in">
        {v.stage === 'dusk' && <><h2>What shall we do tonight?</h2><p className="ink2">It's {v.clock} o'clock. {v.leads.length === 1 ? 'Somebody has heard about something.' : 'Everybody has heard about something.'}</p>
          <div className="v2-leads">{v.leads.map((l) => <button key={l.i} className="act" disabled={busy} onClick={() => go(String(l.i))}><span className="l">{l.place}</span><span className="h">{typo(l.line)}</span><span className="v2-lead"><b>{cap(l.prize)}.</b> {typo(l.about)}</span><span className="h">In the way: {l.way}. {typo(l.wayLine)}</span>{l.tip && <span className="h v2-tip">{typo(l.tip)} heard about it</span>}<span className="m">about {money(l.pay)} · {l.risk}</span></button>)}
            <button className="act v2-stay" disabled={busy} onClick={() => go('home')}><span className="l">Stay on the step</span><span className="h">There'll be other nights. There always are.</span></button></div></>}
        {v.stage === 'who' && v.lead && <><h2>{v.lead.place}</h2><p className="ink2">{cap(v.lead.prize)}, and {v.lead.way} in the way. Who's coming?</p>
          <div className="v2-crew">{v.men.map((m) => <button key={m.id} className={`v2-man${m.in ? ' in' : ''}`} aria-pressed={m.in} disabled={busy || !!m.no} onClick={() => go(String(m.id))}>{v.refs[m.id] && <Portrait p={v.refs[m.id]} size={64} />}<b>{m.name}</b><small>{typo(m.line)}</small></button>)}</div>
          <div className="v2-foot"><button className="btn primary" disabled={busy} onClick={() => go('go')}>Go</button><button className="btn" disabled={busy} onClick={() => go('back')}>{v.find ? 'Not tonight' : 'Somewhere else'}</button></div></>}
        {v.stage === 'beat' && v.beat && <><div className="v2-where">{v.place}{v.trouble > 0 && <span className="blood"> · somebody has noticed</span>}</div><Met p={v.beat.who === undefined ? undefined : v.refs[v.beat.who]} text={v.beat.text} past={v.beat.past} />
          <div className="choices">{v.beat.opts.map((o) => <button key={o.key} className="act" disabled={busy} onClick={() => go(o.key)}><span className="l">{typo(o.label)}</span><span className="m"><Hover tip={<><h5>{cap(oddsOf(o.p))}</h5>{o.why.map((x, i) => <div key={i} className="small">{x}</div>)}</>}>{oddsOf(o.p)}</Hover> · {o.who}</span></button>)}
            {v.beat.home && <button className="act" disabled={busy} onClick={() => go('home')}><span className="l">Take what you've got, and go home</span><span className="m">{money(v.take)}</span></button>}</div></>}
        {v.stage === 'split' && <><h2>{money(v.take)}, on the floor</h2><p className="ink2">Everybody's looking at it, and then at you.</p><div className="choices">{v.splits.map((s) => <button key={s.key} className="act" disabled={busy} onClick={() => go(s.key)}><span className="l">{typo(s.label)}</span><span className="h">{typo(s.hint)}</span></button>)}</div></>}
        {v.stage === 'morning' && <><h2>Morning</h2><p className="v2-beat">{MORNING[v.end ?? 'poor']}</p><div className="v2-foot"><button className="btn primary" disabled={busy} onClick={() => go('ok')}>Go to bed</button></div></>}
        {v.log.length > 0 && <ol className="v2-sofar">{v.log.slice(-4).map((l, i) => <li key={i}>{typo(l)}</li>)}</ol>}
      </div>
      <footer className="small muted"><Hover tip="After midnight anybody who is out had better have a reason. Every choice gets a little harder.">Midnight</Hover> is when the police start stopping people.</footer>
    </section></div>
  );
}
