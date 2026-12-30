// What they have on him: each job that somebody is still looking into, who is looking, which trails are warm, and the list that a
// robbed crew is keeping. And the other way about, when it is his own street that was robbed.
import { useState } from 'react';
import { Hover, money, typo } from '../components';
import { Face, Name, PersonCard } from '../people';
import { Acts, cap, count, Gauge, Log, Notice, Section, W } from './bits';
import type { V } from './Lead';

type Case = V['cases'][number];
const STEP = ['faint', 'warm', 'nearly there'];

export const LooseCard = ({ l, r, about }: { l: V['loose'][number]; r: V['refs']; about?: boolean }) => (
  <PersonCard p={r[l.who]} top={<Hover tip={typo(l.tip)}>{typo(l.title)}</Hover>} line={about ? `About “${l.about}”` : undefined} flag={l.step >= 2 ? 'It won’t wait much longer.' : undefined} soon quirk={l.line} deeds={l.acts.length > 0 && <Acts list={l.acts} art="alley" />} press="See to it" />
);
export function Cases({ v, id }: { v: V; id?: string }) {
  return (
    <Section id={id} title={<W k="trails">What they have</W>} aside={v.cases.length ? count(v.cases.length, 'job') : undefined}>
      {v.low !== undefined && <Notice tone="calm">The door is shut for {count(v.low, 'more day')}. Everybody is at home.</Notice>}
      <div className="wk-cases">{v.cases.map((k) => <One key={k.job} k={k} v={v} />)}</div>
      <Acts wide list={v.lowActs} art="alley" />
    </Section>
  );
}
function One({ k, v }: { k: Case; v: V }) {
  const r = v.refs, mine = v.loose.filter((l) => l.job === k.job), t = k.tec, h = k.hunt, [open, setOpen] = useState(false), man = t && r[t.who];
  const marks = [...k.got.map((x, i) => <span key={`g${i}`} className="wk-mark got"><Hover tip="This one came to something. They have it for good, unless a lawyer loses it.">{cap(typo(x))}</Hover><i>they have it</i></span>), ...k.trails.map((x, i) => <span key={i} className={`wk-mark s${x.step}`}>{cap(typo(x.label))}<i>{x.key === 'goods' ? 'in the cellar' : STEP[Math.min(2, x.step)]}</i></span>)];
  return (
    <section className="desk wk-case">
      <header><div><h3 className="n">{typo(k.label)}</h3><div className="wk-where">{k.hood}, {k.months < 1 ? 'this month' : `${count(k.months, 'month')} ago`}</div></div></header>
      <div className="wk-sides">
        {t && <div>
          <div className="wk-told"><Face p={man} size="s" /><span><b>The police.</b> {man ? <><Name p={man} quiet /> has it</> : 'Somebody has it'}{t.cooling && marks.length === 0 ? ', and nothing left to follow. It’s going cold.' : '.'}</span></div>
          <Gauge label={<W k="warm">How warm</W>} n={t.hot} tone="law" word={t.word} />
          {marks.length > 0 && <div className="wk-marks">{marks}</div>}
          <Acts list={k.acts} art="alley" />
        </div>}
        {h && <div>
          <div className="wk-told"><Face p={r[h.who]} size="s" /><span><b>{cap(h.them)}.</b> {r[h.who] && <Name p={r[h.who]} quiet />} is finding out who did it. <W k="huntday">They’ll decide</W> in about {count(Math.max(1, Math.round(h.days / 7)), 'week')}.{h.told && <> You told them something else: “{typo(h.told)}”.</>}{h.friend !== undefined && r[h.friend] && <> <Name p={r[h.friend]} quiet /> tells you what they say.</>}</span></div>
          {h.list ? h.list.map((q) => <Gauge key={q.name} label={q.you ? <b>You</b> : q.name} n={q.n} tone={q.you ? 'blood' : undefined} word={q.word} />) : <p className="wk-line">There’s a <W k="onelist">list</W>. You don’t know if you’re on it.</p>}
          <div className="desk-tabs"><button type="button" className={`btn${open ? ' on' : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>Do something about it</button></div>
          {open && <Acts list={h.acts} art="alley" />}
        </div>}
      </div>
      {mine.length > 0 && <div className="v2-grid">{mine.map((l) => <LooseCard key={l.id} l={l} r={r} />)}</div>}
      <Log rows={k.log.map((l) => ({ ...l, t: typo(l.t) }))} />
    </section>
  );
}
export function Robbed({ v }: { v: NonNullable<V['robbed']> }) {
  const told = v.names.filter((n) => n.clues.length), not = v.names.filter((n) => !n.clues.length);
  return (
    <Section id="robbed" tone="blood" title={<W k="robbed">Your street, robbed</W>} aside={`${count(v.days, 'day')} left`}>
      <p className="wk-line">They took {typo(v.what)}, in {v.hood}. It came to {money(v.take)}.</p>
      {told.length > 0 && <div className="wk-names">{told.map((n) => <div key={n.name}><b>{typo(n.name)}</b><ul>{n.clues.map((c) => <li key={c}>{typo(c)}</li>)}</ul></div>)}</div>}
      {not.length > 0 && <p className="wk-line ink2">Nobody has said anything about {not.map((n, i) => `${i === 0 ? '' : i === not.length - 1 ? ' or ' : ', '}${n.name.replace(/^The /, 'the ')}`).join('')}.</p>}
      <Acts list={v.acts} art="alley" wide />
    </Section>
  );
}
