// What they have on him: each job that somebody is still looking into, who is looking, which trails are warm, and the list that a
// robbed crew is keeping. And the other way about, when it is his own street that was robbed.
import type { workView } from '../../sim/v2/workpage';
import { useState } from 'react';
import { Hover, money, PersonLink, Portrait, typo } from '../components';
import { Acts, cap, Card, count, Gauge, Log, usePage, W } from './bits';

type V = NonNullable<ReturnType<typeof usePage<ReturnType<typeof workView>>>>;
type Case = V['cases'][number];
const STEP = ['faint', 'warm', 'nearly there'];

export function LooseCard({ l, r, about }: { l: V['loose'][number]; r: V['refs']; about?: boolean }) {
  return <Card p={r[l.who]} refs={r} top={<Hover tip={l.tip}>{l.title}</Hover>} line={about ? `About “${l.about}”` : undefined} flag={l.step >= 2 ? <><b>Soon</b><span>It won't wait much longer.</span></> : undefined} quirk={l.line} acts={l.acts} art="alley" tabs="See to it" />;
}
export function Cases({ v }: { v: V }) {
  return <>
    <div className="tab-label blood"><span><W k="trails">WHAT THEY HAVE ON YOU</W></span><span>{v.cases.length ? count(v.cases.length, 'job') : ''}</span></div>
    {v.low !== undefined && <p className="notice calm">The door is shut for {count(v.low, 'more day')}. Everybody is at home.</p>}
    <div className="v2-cases">{v.cases.map((k) => <One key={k.job} k={k} v={v} />)}</div>
    <div className="v2-low"><Acts list={v.lowActs} art="alley" /></div>
  </>;
}
function One({ k, v }: { k: Case; v: V }) {
  const r = v.refs, mine = v.loose.filter((l) => l.job === k.job), t = k.tec, h = k.hunt, [open, setOpen] = useState(false);
  return (
    <section className="v2-case">
      <header><h3>{typo(k.label)}</h3><span className="small muted">{k.hood}, {k.months < 1 ? 'this month' : `${count(k.months, 'month')} ago`}</span></header>
      <div className="v2-sides">
        {t && <div className="v2-side"><div className="v2-from">{r[t.who] && <Portrait p={r[t.who]} size={46} />}<div className="small"><b>The police.</b> {r[t.who] ? <><PersonLink p={r[t.who]} /> has it.</> : 'Somebody has it.'} {t.cooling ? 'He has nothing left to follow.' : ''}</div></div>
          <Gauge label={<W k="warm">Warm</W>} n={t.hot} tone="law" word={t.word} />
          <div className="v2-chips">{k.trails.map((x, i) => <span key={i} className={`v2-chip s${x.step}`}>{cap(x.label)}<i>{x.key === 'goods' ? 'in the cellar' : STEP[Math.min(2, x.step)]}</i></span>)}{k.got.map((x, i) => <span key={`g${i}`} className="v2-chip got"><Hover tip="This one came to something. They have it for good, unless a lawyer loses it.">{cap(x)}</Hover><i>they have it</i></span>)}{k.trails.length === 0 && k.got.length === 0 && <span className="small muted">No trails.</span>}</div>
          <Acts list={k.acts} art="alley" /></div>}
        {h && <div className={`v2-side hunt${h.bad ? ' bad' : ''}`}><div className="v2-from">{r[h.who] && <Portrait p={r[h.who]} size={46} />}<div className="small"><b>{cap(h.them)}.</b> {r[h.who] && <PersonLink p={r[h.who]} />} is finding out who did it. <W k="huntday">They'll decide</W> in about {count(Math.max(1, Math.round(h.days / 7)), 'week')}.{h.told && <> You told them something else: “{h.told}”.</>}{h.friend !== undefined && r[h.friend] && <> <PersonLink p={r[h.friend]} /> tells you what they say.</>}</div></div>
          {h.list ? <div className="v2-listed"><div className="k small"><W k="onelist">Their list</W></div>{h.list.map((q) => <Gauge key={q.name} label={q.you ? <b>{q.name}</b> : q.name} n={q.n} tone={q.you ? 'blood' : undefined} word={q.word} />)}</div> : <p className="small ink2">There's a <W k="onelist">list</W>. You don't know if you're on it.</p>}
          <div className="desk-tabs"><button className={`btn${open ? ' primary' : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>Do something about it</button></div>{open && <Acts list={h.acts} art="alley" />}</div>}
      </div>
      {mine.length > 0 && <div className="desk-grid v2-grid">{mine.map((l) => <LooseCard key={l.id} l={l} r={r} />)}</div>}
      <Log rows={k.log} />
    </section>
  );
}
export function Robbed({ v }: { v: NonNullable<V['robbed']> }) {
  return <>
    <div className="tab-label blood"><span><W k="robbed">SOMEBODY ROBBED YOUR STREET</W></span></div>
    <section className="v2-case">
      <p className="ink2">They took {v.what}, in {v.hood}. It came to {money(v.take)}. The street will give you {count(v.days, 'more day')} or so.</p>
      <div className="v2-suspects">{v.names.map((n) => <div key={n.name}><b>{n.name}</b>{n.clues.length ? <ul>{n.clues.map((c) => <li key={c}>{typo(c)}</li>)}</ul> : <p className="small muted">Nobody has said anything about them.</p>}</div>)}</div>
      <Acts list={v.acts} art="alley" wide />
    </section>
  </>;
}
