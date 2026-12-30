// What the crew is good at, what it knows by name, the trades that a man can learn, and the few people whose opinion of it counts.
import { useState } from 'react';
import type { WorkView } from '../../sim/view3';
import { sim } from '../client';
import { cap1, Hover, Pips, T, typo, useNav } from '../components';
import { Name, PersonRow } from '../people';
import { ARCH_DESC, levelTip } from '../screens/Work';
import { Acts, cap, count, Gauge, Notice, Price, Section, W } from './bits';
import type { V } from './Lead';

export function Craft({ v, you }: { v: V; you: WorkView['you'] }) {
  const c = v.craft, r = v.refs, done = c.lines.filter((l) => l.n > 0), not = c.lines.filter((l) => l.n <= 0), me = sim.latest?.player?.id;
  return (
    <Section title={<W k="craft">The crew</W>} aside={<Hover tip={typo(ARCH_DESC[you.archetype] ?? '')}>{cap(you.word)}</Hover>}>
      {done.length === 0 && <p className="nothing">Nobody has done anything hard yet. The hard ones are what teach you.</p>}
      <div className="wk-craft">{done.map((l) => <div key={l.key}>
        <Gauge label={<Hover tip={typo(l.tip)}>{l.label}</Hover>} n={l.n} word={cap(l.word)} />
        {(l.who !== undefined && r[l.who] || l.open > 0) && <div className="wk-where">{l.who !== undefined && r[l.who] && (l.who === me ? 'You’re the best at it. ' : <>Best at it: <Name p={r[l.who]} quiet />. </>)}{l.open > 0 && `${count(l.open, 'thing')} still to learn.`}</div>}
        {l.lessons.length > 0 && <div className="wk-marks">{l.lessons.map((x) => <span key={x.key} className={`wk-mark${x.old ? ' old' : ''}`}><Hover tip={<><h5>{typo(x.label)}</h5><div>{typo(x.does)}</div>{x.old && <div>The world has moved on, and it’s no use any more.</div>}</>}>{typo(x.label)}</Hover>{x.by !== undefined && !x.old && <i>only {r[x.by]?.first ?? 'one of you'}</i>}</span>)}</div>}
      </div>)}</div>
      {not.length > 0 && done.length > 0 && <p className="wk-line">Never done: {not.map((l, i) => <span key={l.key}>{i ? ', ' : ''}<Hover tip={typo(l.tip)}>{l.label.toLowerCase()}</Hover></span>)}.</p>}
      <Acts list={c.acts} refs={r} art="street" />
    </Section>
  );
}

export function TheTrades({ v }: { v: WorkView }) {
  const nav = useNav(), [open, setOpen] = useState<string>(), held = v.trades.filter((t) => t.held).length;
  const run = async (op: 'learn' | 'drop', role: string, title: string) => { const r = await sim.command<string>({ c: 'trade', op, role: role as never }); if (r) nav.letter({ title, text: r, art: 'paper' }); nav.refresh(); };
  return (
    <Section title={<T k="trades">Your trades</T>} aside={`${held} of 3`}>
      {v.course && <Notice tone="calm">{v.course}</Notice>}
      {[...v.trades].sort((a, b) => Number(b.held) - Number(a.held) || b.practice - a.practice).map((t) => (
        <div key={t.role} className={`wk-trade${t.held ? ' own' : ''}`}>
          <div className="top"><b><Hover tip={<><h5>{t.name}</h5><div>{typo(t.use)}</div><div>Picked up from {typo(t.from)}.{t.natural ? ' You’d take to it quickly.' : ''} Each step up adds a point of {t.skill}.</div></>}>{t.name}</Hover></b>
            {t.held && <Hover tip={<>{levelTip(t.level)}{t.next ? ` Practice: ${t.practice} of ${t.next}.` : ''}</>}><Pips level={t.level} /> {t.word}</Hover>}
            <span className="who">{t.best ? <>Best near you: <Name p={t.best.ref} quiet /></> : ''}{t.wanted > 0 && `${t.best ? '. ' : ''}${t.wanted === 1 ? 'A lead wants one' : `${t.wanted} leads want one`}`}</span>
            <button type="button" className="plink" aria-expanded={open === t.role} onClick={() => setOpen(open === t.role ? undefined : t.role)}>{t.level > 0 ? 'Get better' : 'Learn it'}</button></div>
          {open === t.role && <div className="how">
            <p>{t.level === 0 ? <><b>{t.learn.label}.</b> {typo(t.learn.hint)}</> : 'You get better by doing it, or by minding a place that runs on it.'}</p>
            {t.level === 0 && <button type="button" className="btn" disabled={!!t.learn.bar || v.you.hours < 2} onClick={() => void run('learn', t.role, t.name)}>Pay for lessons</button>}
            {t.held && held > 1 && <Hover tip="Makes room for another trade. The practice is lost."><button type="button" className="btn" onClick={() => void run('drop', t.role, t.name)}>Give it up</button></Hover>}
            {t.level === 0 && (t.learn.bar || v.you.hours < 2 ? <span className="ink2">{typo(t.learn.bar ?? 'It takes 2 hours to arrange.')}</span> : <Price hours={2} money={t.learn.cost} />)}
          </div>}
        </div>
      ))}
    </Section>
  );
}

export function Regard({ v }: { v: V }) {
  const g = v.regard, r = v.refs;
  return (
    <Section title={<W k="regard">Who rates you</W>}>
      {g.regard > 0 && <Gauge label={<W k="regard">Regard</W>} n={g.regard} word={g.called ? `They call you “${g.called}”` : 'Nobody says it out loud'} />}
      {g.rates.map((x) => r[x.who] && <PersonRow key={x.who} p={r[x.who]} line={`${cap1(x.what)}.`}><Gauge label={`For ${x.line}`} tip={x.why} n={x.n} /></PersonRow>)}
      {g.rates.length === 0 && <p className="nothing">{g.regard ? 'Nobody in particular.' : 'Nobody who matters has noticed. Do something hard, and do it quietly.'}</p>}
      <Acts list={g.acts} refs={r} art="car" />
    </Section>
  );
}
