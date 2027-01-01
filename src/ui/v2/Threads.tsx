// The Threads in v2: the same strings, and over them the story that they're making: who it's about, what is still open, and how the rest came out.
import type { StorylinesView } from '../../sim/v2/story/page';
import { Fold, Hover, typo } from '../components';
import { Gauge, Nothing, Section } from '../kit';
import { Face, PersonCard } from '../people';
import { Log, Story, ThreadsScreen } from '../screens/Threads';
import { usePage, W } from './bits';

function Storylines() {
  const v = usePage<StorylinesView>('storylines'); if (!v) return null;
  const { refs } = v; if (!v.leads.length && !v.open.length && !v.done.length) return null;
  return (
    <>
      <Section title={<W k="storyquestion">Still open</W>} id="t.open">
        {v.known.map((k) => <p key={k.key} className="ink2"><W k="knownfor">{typo(k.line)}</W></p>)}
        {v.open.length ? v.open.map((q) => (
          <Story key={`${q.who}${q.ask}`} title={<Hover tip={<><h5>{typo(q.ask)}</h5><div>{typo(q.tip)}</div></>}>{typo(q.ask)}</Hover>} note={`since ${q.since}`} left={<div className="v2-asked"><Face p={refs[q.who]} name turned={!refs[q.who]?.alive} />{q.other !== undefined && <Face p={refs[q.other]} name turned={!refs[q.other]?.alive} />}</div>}>
            <p>{typo(q.why)}</p>
            <Gauge label={<W k="nearend">How close it is</W>} n={q.near * 25} word={q.word} />
            <Log log={q.log.map((l) => ({ when: l.when, text: `${l.t.replace(/[.]$/, '')}${/[?!]$/.test(l.t) ? '' : '.'}${l.a ? ` ${l.a}` : ''}` }))} />
          </Story>
        )) : <Nothing>Nothing that you don’t know the answer to. Give it a month or two.</Nothing>}
      </Section>
      {v.leads.length > 0 && (
        <Section title={<W k="lead">Who it’s about</W>} id="t.leads">
          <div className="v2-grid">
            {v.leads.map((l) => (
              <PersonCard key={l.id} p={refs[l.id]} line={typo(`${refs[l.id]?.first ?? ''} ${l.word}.`)} rows={[
                l.want !== undefined && { k: <W k="wants">Wants</W>, v: typo(l.want) },
                l.between !== undefined && { k: <W k="betweenyou">Between you</W>, v: typo(l.between) },
                l.hides !== undefined && { k: <W k="hides">Hides</W>, v: typo(l.hides), ...(l.told ? { tone: 'brass' as const } : {}) },
              ]} />
            ))}
          </div>
        </Section>
      )}
      {v.done.length > 0 && (
        <Fold title={<W k="answered">Answered</W>} id="t.done" shut>
          {v.done.map((d, i) => <div key={i} className="pe-line"><p><b>{typo(d.ask)}</b> <span className="ink2">{typo(d.line ?? (d.by ? `${d.by} never settled it. It may come to your door.` : 'It was never settled.'))} {d.when}.</span></p></div>)}
        </Fold>
      )}
    </>
  );
}
export function V2Threads() { return <ThreadsScreen extra={<Storylines />} />; }
