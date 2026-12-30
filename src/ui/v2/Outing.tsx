// A job, played out on the night. The same dark street as a small night, with a file on what was seen beforehand, how much noise
// there has been, and everybody who came.
import { useState } from 'react';
import type { outingView } from '../../sim/v2/outing';
import { sim } from '../client';
import { Hover, Loading, money, PersonLink, Portrait, typo, useNav } from '../components';
import { cap, count, usePage, W } from './bits';
import { DeskOverlay } from './books/Desk';
import { PracticeOverlay } from './practice/Table';
import { LivingOverlay } from './lives/Now';
import { BigDay } from './bigday/BigDay';
import { TapeOverlay } from './tape/Reels';
import { DinnerOverlay } from './dinner/Table';
import { VigilOverlay } from './vigils/Vigil';
import { NightCourt } from './bail/Night';
import { CourtOverlay } from './court/Court';
import type { Brief } from './menu';
import { listed, PlayBoard } from './Plays';
import { Houses, Met, NightOverlay } from './Night';

type V = NonNullable<ReturnType<typeof usePage<NonNullable<ReturnType<typeof outingView>>>>>;
const NIGHT = ['six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'one', 'two', 'three', 'four', 'five', 'six'], DAY = ['nine', 'ten', 'eleven', 'noon', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const END: Record<string, string> = { clean: 'It went the way you said it would', messy: 'It\'s done, and somebody heard', failed: 'You came home with nothing', busted: 'It went as badly as it can', off: 'You called it off', later: 'Not tonight' };
const RISK_TIP = 'How rough it gets for whoever is there if it goes wrong.';

export const TonightOverlay = () => { const b = sim.latest?.ext as Brief | undefined; return b?.court ? <CourtOverlay /> : b?.tape ? <TapeOverlay /> : b?.dinner ? <DinnerOverlay /> : b?.vigil ? <VigilOverlay /> : b?.bigday ? <BigDay /> : b?.bail ? <NightCourt /> : b?.out ? <OutingOverlay /> : b?.vote ? <LivingOverlay page="firmnow" act="firm" /> : b?.living?.open ? <LivingOverlay /> : b?.practice?.open ? <PracticeOverlay /> : b?.books?.open ? <DeskOverlay /> : <NightOverlay />; };

function OutingOverlay() {
  const nav = useNav(), v = usePage<NonNullable<ReturnType<typeof outingView>>>('outing'), [busy, setBusy] = useState(false);
  if (v === undefined) return <div className="veil"><div className="letter"><Loading what="Finding your hat" /></div></div>;
  if (!v) return null;
  const go = async (k: string) => { if (busy) return; setBusy(true); try { const r = await sim.command<string>({ c: 'ext', act: 'outing', arg: k }); nav.refresh(); if (r) nav.toast(r); } finally { setBusy(false); } };
  const last = v.stage === 'morning', hours = v.dark ? NIGHT : DAY;
  return (
    <div className="veil v2-veil"><section className="v2-night v2-outing" role="dialog" aria-modal="true" aria-label={v.label}>
      <Houses hour={Math.min(8, v.hour)} seed={v.day + v.job} men={1 + v.crew.length} day={!v.dark} />
      <ol className="v2-clock" aria-label={`It is ${v.clock}`}>{hours.map((h, i) => <li key={i} className={i === v.hour ? 'on' : i < v.hour ? 'gone' : ''}>{h}</li>)}</ol>
      <div className="v2-night-in">
        <div className="v2-where">{v.kind && <><Hover tip={v.kind.tip}>{v.kind.label}</Hover>. </>}{typo(v.label)}. {v.hood}{!v.who && !last && `. ${v.quarter ? `${cap(v.quarter)} ${v.clock}` : cap(v.clock)}`}</div>
        {!v.who && !last && <div className="v2-stand">
          <div className="v2-gauge"><span className="k"><W k="nightnoise">Noise</W></span><span className={`op-bar${v.noise >= 50 ? ' loud' : ''}`}><i style={{ width: `${Math.max(2, v.noise)}%` }} /></span><span className="small muted">{v.noiseLine}</span></div>
          {v.crew.length > 0 && <div className="v2-with">{v.crew.map((id) => v.refs[id] && <span key={id}><Portrait p={v.refs[id]} size={30} />{v.refs[id].first}</span>)}</div>}
        </div>}
        {v.who && <Who v={v} busy={busy} go={go} />}
        {v.doing && <>{v.doing.title && <h2>{typo(v.doing.title)}</h2>}{v.doing.seen && <p className="v2-seen">You knew about this one. <Hover tip="You went to look beforehand, so everything you try here has a better chance.">It helps.</Hover></p>}<Met p={v.doing.who === undefined ? undefined : v.refs[v.doing.who]} text={v.doing.text} past={v.doing.past} wary={v.doing.wary} />
          {v.play && <PlayBoard v={v} busy={busy} go={go} />}
          <div className="choices">{v.doing.opts.filter((o) => !v.play || listed(v.play.board, o)).map((o) => <button key={o.key} className="act" disabled={busy || !!o.block} onClick={() => go(o.key)}><span className="l">{typo(o.label)}</span>{(o.block ?? o.hint) && <span className="h">{typo(o.block ?? o.hint ?? '')}</span>}{o.odds && <span className="m">{cap(o.odds)}</span>}</button>)}</div>
          {v.worth !== undefined && <p className="small ink2">You're holding about {money(v.worth)} worth.</p>}
        </>}
        {v.goods && <><h2>{v.dark ? 'It\'s all on the cellar floor' : 'You\'ve got it'}</h2><p className="ink2">It's worth about {money(v.goods.worth)} to somebody. You can sell it tonight for a poor price, or put it in the <W k="cellar">cellar</W> and wait until nobody is looking for it.</p>
          <div className="choices">{v.goods.rows.map((b) => <button key={b.who} className="act" disabled={busy || !!b.block} onClick={() => go(`buyer:${b.who}`)}><span className="l">{v.refs[b.who] ? `${v.refs[b.who].first} ${v.refs[b.who].last}` : 'Somebody'}, {b.label.toLowerCase()}</span><span className="h">{typo(b.block ?? b.line)}</span>{!b.block && <span className="m">{money(b.pays)} tonight</span>}</button>)}
            <button className="act" disabled={busy} onClick={() => go('sit')}><span className="l">Put it in the cellar</span><span className="h">Under the coal. Nobody gets paid until it's sold.</span></button></div></>}
        {v.split && <><h2>{v.split.crew ? 'Everybody\'s looking at it, and then at you' : 'It\'s only you, and it'}</h2>
          {(v.split.tip || v.split.up) && <div className="v2-ticks">
            {v.split.tip && <label className="toggle"><input type="checkbox" checked={v.split.tip.on} disabled={busy} onChange={() => go('tip')} /><span><b>See that {v.refs[v.split.tip.by]?.first ?? 'the one who told you'} gets {v.split.tip.ask}</b><br /><span className="small"><W k="told">Who told you</W> about it, and is waiting to hear.</span></span></label>}
            {v.split.up && <label className="toggle"><input type="checkbox" checked={v.split.up.on} disabled={busy} onChange={() => go('short')} /><span><b>Tell {v.refs[v.split.up.by]?.first ?? 'them'} that it was half as much</b><br /><span className="small">Their part comes out of what you say. <Hover tip="About one time in four somebody has done the sum already. Then they remember it.">They may know better.</Hover></span></span></label>}</div>}
          <div className="choices">{(v.split.crew ? [['even', 'The same for everybody', 'Nobody complains, and nobody writes home about it.'], ['big', 'More for them', 'You take less. Good people hear about that, and come.'], ['small', 'More for you', 'It\'s your job, and your neck. They\'ll remember who counted it.']] : [['even', 'Go home', 'By the back way.']]).map(([k, l, hint]) => <button key={k} className="act" disabled={busy} onClick={() => go(k)}><span className="l">{l}</span><span className="h">{hint}</span></button>)}</div></>}
        {last && <><h2>{END[v.end ?? ''] ?? 'Morning'}</h2>{v.story && <p className="v2-beat">{typo(v.story)}</p>}
          {(v.take > 0 || v.held) && <p className="v2-took">{v.held && !v.marks.some((m) => /gave you/.test(m)) ? <>Worth about <b>{money(v.take)}</b>, when it's sold.</> : <>It came to <b>{money(v.take)}</b>.</>}</p>}
          {v.marks.length > 0 && <><div className="tab-label"><span>WHAT CAME OF IT</span></div><ul className="v2-marks">{v.marks.map((m, i) => <li key={i}>{typo(m)}</li>)}</ul></>}
          <div className="v2-foot"><button className="btn primary" disabled={busy} onClick={() => go('done')}>Go to bed</button></div></>}
        {v.log.length > 0 && !v.who && <ol className="v2-sofar">{v.log.slice(last ? 0 : -4).map((l, i) => <li key={i}>{typo(l)}</li>)}</ol>}
      </div>
      {!last && !v.who && <footer className="small"><button className="plink" disabled={busy} onClick={() => go('auto')}><Hover tip="Everything from here to the morning is done the sensible way: the best chance each time, and home at the first sign of trouble.">Let it play out</Hover></button></footer>}
    </section></div>
  );
}

function Who({ v, busy, go }: { v: V; busy: boolean; go: (k: string) => void }) {
  const w = v.who!, f = v.face, short = w.have < w.hours;
  return <>
    <h2>{v.dark ? 'Tonight' : 'Today'}</h2>
    {f && <p className="ink2">{f.how ? `${typo(f.how)} ` : ''}{typo(f.line)}</p>}
    {f && f.seen.length > 0 && <div className="v2-known"><b><W k="scouting">What you know is coming</W></b><ul>{f.seen.map((s) => <li key={s.title}><b>{s.title}</b>{s.id !== undefined && v.refs[s.id] && <>: {v.refs[s.id].first} {v.refs[s.id].last}</>}. {s.helps.length > 0 ? `You'd want somebody for ${s.helps.join(', or ')}.` : ''}</li>)}</ul>{f.more && <span className="small">There's something else, and you haven't seen it.</span>}</div>}
    {f && f.seen.length === 0 && f.more && <p className="small blood">You haven't been to look at it. Something is going to surprise you.</p>}
    <div className="tab-label"><span>HOW</span></div>
    <div className="v2-ways">{w.ways.map((a) => <button key={a.key} className={`act${a.on ? ' in' : ''}`} aria-pressed={a.on} disabled={busy || !!a.block} onClick={() => go(`way:${a.key}`)}><span className="l">{typo(a.label)}</span><span className="h">{typo(a.block ?? a.hint)}</span>{a.cost ? <span className="m">{money(a.cost)} first</span> : null}</button>)}</div>
    <div className="tab-label"><span>WHO'S COMING</span><span>{w.need[1] === 0 ? 'one-man work' : w.need[0] === w.need[1] ? `${w.need[0]} besides you` : w.need[0] ? `${w.need[0]} to ${w.need[1]} besides you` : `up to ${w.need[1]} besides you`}</span></div>
    {w.roles.length > 0 && <p className="small">It wants {w.roles.map((r, i) => <span key={r.label}>{i ? ', ' : ''}<span className={r.missing ? 'blood' : ''}>{r.label}{r.missing ? ' (nobody yet)' : ''}</span></span>)}.</p>}
    <div className="v2-crew">{w.men.map((m) => { const p = v.refs[m.id]; return p && <button key={m.id} className={`v2-man${m.in ? ' in' : ''}`} aria-pressed={m.in} disabled={busy || (m.word === 'no' && !m.in)} onClick={() => go(`man:${m.id}`)}><Portrait p={p} size={64} /><b>{p.first}</b><small>{m.roles.join(', ') || 'no trade yet'}</small><small className={m.word === 'no' ? 'blood' : ''}>{m.word === 'yes' ? '' : m.word === 'maybe' ? 'Might not come. ' : ''}{cap(typo(m.why))}</small></button>; })}{w.men.length === 0 && <p className="muted">There's nobody to ask. It's only you.</p>}</div>
    {w.tell && <><div className="tab-label"><span><W k="ground">WHAT YOU TELL {w.tell.them.toUpperCase()}</W></span></div><p className="small ink2">It's their ground.</p>
      <div className="v2-ways">{w.tell.rows.map((a) => <div key={a.key} className="v2-tell"><button className={`act${a.on ? ' in' : ''}`} aria-pressed={a.on} disabled={busy} onClick={() => go(`tell:${a.key}`)}><span className="l"><Hover tip={a.tip}>{a.label}</Hover></span><span className="h">{typo(a.hint)}</span></button></div>)}</div></>}
    {w.care.length > 0 && <><div className="tab-label"><span><Hover tip="Each of these takes time or money beforehand, and leaves the police with less to go on.">BEING CAREFUL</Hover></span></div><div className="v2-care">{w.care.map((x) => <label key={x.key} className={x.off ? 'off' : ''}><input type="checkbox" checked={x.on} disabled={busy || x.off} onChange={() => go(`care:${x.key}`)} /><span><b>{x.label}</b> <span className="small muted">{[x.cost ? money(x.cost) : '', x.hours ? count(x.hours, 'more hour') : ''].filter(Boolean).join(' · ')}</span><br /><span className="small">{typo(x.hint)}</span></span></label>)}</div></>}
    <div className="v2-sum"><div><small>The thing itself</small><b><Hover tip={<>{w.notes.map((n, i) => <div key={i} className="small">{n}</div>)}{w.notes.length === 0 && <div className="small">The way in, who comes, and how well you know the streets.</div>}</>}>{cap(w.odds)}</Hover></b></div><div><small>In it for you</small><b>{w.pay[1] <= 0 ? 'No money' : `${money(w.pay[0])} to ${money(w.pay[1])}`}</b></div><div><small><Hover tip={RISK_TIP}>Risk</Hover></small><b>{cap(w.danger)}</b></div></div>
    <div className="v2-foot"><button className="btn primary" disabled={busy || short} onClick={() => go('go')}>Go</button><button className="btn" disabled={busy} onClick={() => go('back')}>Not yet</button><span className="small muted">{short ? `It takes ${w.hours} hours, and you have ${w.have}.` : `It takes ${count(w.hours, 'hour')} of the ${w.have} you have.`}</span></div>
  </>;
}
