// The stories he is in, drawn as people with a string between them, and The Board, which is the same strings all at once.
import { type ReactNode, useState } from 'react';
import type { SagaView, SchemeCardView, ThreadCardView, ThreadsView } from '../../sim/threads/view';
import type { PersonRef } from '../../sim/viewtypes';
import { Fold, Hover, Loading, money, typo, useNav } from '../components';
import { Gauge, Nothing, PageHead, Section, Tabs, useTab } from '../kit';
import { Face, Faces, Name, Names } from '../people';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { bare, Deeds, PlotCard } from './Between';
import { Wall } from './Board';

/** The picture on the letter that comes back after a thing is done, by the kind of story. */
const ART: Record<string, string> = { rivalry: 'bars', skirmish: 'alley', bond: 'table', vendetta: 'envelope', plan: 'paper', courting: 'table', oath: 'ring', race: 'stage', place: 'table' };
const TONE: Record<string, string> = { rivalry: 'blood', skirmish: 'blood', vendetta: 'blood', plan: 'blood', squad: 'blood', file: 'law', blue: 'brass', bond: 'brass', courting: 'brass' };

/** The string between two people: slack while it is quiet, drawn tight as it heats up, and cut when one of them is dead. */
function Between2({ a, b, pull, tone, tip }: { a: PersonRef; b: PersonRef; pull: number; tone: string; tip: ReactNode }) {
  const cut = !a.alive || !b.alive, sag = 24 + (1 - Math.max(0, Math.min(100, pull)) / 100) * 58;
  return (
    <div className="pe-pair">
      <Face p={a} name turned={!a.alive} />
      <Hover className={`pe-string ${tone}`} tip={tip}>
        <svg viewBox="0 0 100 70" preserveAspectRatio="none" aria-hidden="true">
          {cut ? <><path d="M0 24 Q9 27 11 62" /><path d="M100 24 Q93 27 90 54" /></> : <path d={`M0 24 Q50 ${sag} 100 24`} />}
        </svg>
      </Hover>
      <Face p={b} name turned={!b.alive} />
    </div>
  );
}

export function Story({ left, title, note, waiting, id, children }: { left?: ReactNode; title: ReactNode; note?: ReactNode; waiting?: boolean; id?: number; children: ReactNode }) {
  return (
    <article className={`pe-story${left ? '' : ' alone'}`} data-story={id}>
      {left && <div className="who-in">{left}</div>}
      <div className="told">
        <header><h3>{title}</h3>{waiting ? <span className="blood">waiting on you</span> : note && <span>{note}</span>}</header>
        {children}
      </div>
    </article>
  );
}
/** The last thing that happened, and the rest behind a word. */
export function Log({ log, line }: { log: { when: string; text: string }[]; line?: string }) {
  const [all, setAll] = useState(false), rows = log.filter((l) => l.text !== line);
  if (!rows.length) return null;
  const more = rows.length - 1;
  return (
    <div className="pe-log">
      {(all ? rows : rows.slice(0, 1)).map((l, i) => <p key={i}><span>{l.when}.</span> {typo(l.text)}{i === 0 && more > 0 && <> <button type="button" className="plink" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Less' : 'Before that'}</button></>}</p>)}
    </div>
  );
}

function ThreadStory({ t }: { t: ThreadCardView }) {
  const nav = useNav(), [a, b] = t.ends, [hand, setHand] = useState(false);
  const act = async (key: string, label: string) => {
    const r = await sim.command<string>({ c: 'thread', id: t.id, key });
    nav.refresh();
    if (r) nav.letter({ title: label, text: r, art: ART[t.kind] ?? 'table', stamp: t.noun.toUpperCase() });
  };
  const left = a && b ? <Between2 a={a} b={b} pull={t.heat} tone={TONE[t.kind] ?? ''} tip={<><h5>{typo(t.noun)}</h5><div>{t.progress ? typo(t.progress.word) : t.heatWord}, since {t.since}.</div></>} /> : a ? <Face p={a} name turned={!a.alive} /> : undefined;
  return (
    <Story id={t.id} left={left} title={typo(t.name)} note={<Hover tip={`Since ${t.since}.`}>{t.noun !== t.name ? typo(t.noun) : t.heatWord}</Hover>} waiting={t.waiting}>
      <p>{typo(bare(t.line, t.name))}</p>
      {t.progress && <Gauge label="How far along" n={t.progress.pct} word={t.progress.word} tip="Five turns: the whisper, who speaks for you, a rival’s move, the old man’s test, and his choice. A race that stands still for five months is given up." />}
      {t.people.length > 0 && <p className="ink2">Also in it: <Names list={t.people} />.</p>}
      <Log log={t.log} line={t.line} />
      {!t.mine && t.acts.length > 0 && <p><button type="button" className="plink" aria-expanded={hand} onClick={() => setHand(!hand)}>{hand ? 'Leave them to it' : 'Take a hand in it'}</button></p>}
      {(t.mine || hand) && <Deeds list={t.acts.map((x) => ({ key: x.key, label: x.label, hint: x.hint, block: x.enabled ? undefined : x.reason ?? 'Not today', hours: x.hours, money: x.price, run: () => act(x.key, x.label) }))} />}
    </Story>
  );
}

function Scheme({ s, me }: { s: SchemeCardView; me?: PersonRef }) {
  const nav = useNav();
  const off = async () => { const r = await sim.command<string>({ c: 'scheme_off', id: s.id }); nav.refresh(); return r || undefined; };
  return (
    <Story left={me ? <Between2 a={me} b={s.target} pull={s.progress} tone="blood" tip={<>Since {s.since}.</>} /> : <Face p={s.target} name />} title={typo(s.label)} note={s.ready ? undefined : s.word} waiting={s.ready}>
      <p>{typo(s.why)} <span className="ink2">{typo(s.risk.charAt(0).toUpperCase() + s.risk.slice(1))}.</span></p>
      <Gauge label="How ready" n={s.progress} word={s.word} />
      {s.accomplices.length > 0 && <p className="ink2">In on it: <Names list={s.accomplices} />.</p>}
      <Deeds list={[{ key: 'off', label: 'Call it off', hint: 'The men go home. Whatever was said about it stays where it was said.', hard: true, sure: 'Call it off for good', run: off }]} />
    </Story>
  );
}

function Saga({ s }: { s: SagaView }) {
  return (
    <Section title={s.name} aside={s.over ? 'over' : `since ${s.since}`} tip="A story that runs for years, a letter at a time. What you answer in one decides who turns up in the next, what they think of you, and how it ends.">
      <p>{typo(s.line)}</p>
      {(s.paid > 0 || s.monthly > 0 || s.owing > 0) && <p className="ink2">{[s.paid > 0 && `Paid to you so far, ${money(s.paid)}`, s.monthly > 0 && `about ${money(s.monthly)} a month`, s.owing > 0 && `${money(s.owing)} put by for the next letter`].filter(Boolean).join('; ').replace(/^./, (c) => c.toUpperCase())}.</p>}
      {s.people.length > 0 && <Faces label="Who’s in it">{s.people.map((p) => <Face key={p.id} p={p} name turned={!p.alive} />)}</Faces>}
      <Log log={s.told} line={s.line} />
    </Section>
  );
}

function Stories({ v, extra }: { v: ThreadsView; extra?: ReactNode }) {
  const nav = useNav(), me = sim.latest?.player;
  const plan = async (id: number, name: string) => {
    const r = await sim.command<string>({ c: 'plan', target: id });
    nav.refresh();
    if (r) nav.letter({ title: `A plan against ${name}`, text: r, art: 'paper', stamp: 'THE THREADS' });
  };
  const alone = v.schemes.filter((s) => !v.plots?.some((x) => x.id === s.id)), mine = [...v.mine].sort((a, b) => Number(b.waiting) - Number(a.waiting));
  return (
    <>
      {extra}
      {(alone.length > 0 || !!v.plots?.length) && <Section title="Set moving">{v.plots?.map((x) => <PlotCard key={x.id} p={x} />)}{alone.map((s) => <Scheme key={s.id} s={s} me={me} />)}</Section>}
      <Section title="Yours">{mine.length ? mine.map((t) => <ThreadStory key={t.id} t={t} />) : <Nothing>Nothing touches you directly. It won’t stay that way.</Nothing>}</Section>
      {v.sagas.map((s) => <Saga key={s.key} s={s} />)}
      {v.around.length > 0 && <Section title="Other people’s">{v.around.map((t) => <ThreadStory key={t.id} t={t} />)}</Section>}
      {v.road && (
        <Section title="Your road" aside={v.road.rank} id="t.road">
          <p>{typo(v.road.headline)}</p>
          {v.road.lines.map((k) => <div key={k.label} className={`pe-step${k.ok ? ' ok' : ''}`}><i role="img" aria-label={k.ok ? 'done' : 'not yet'} /><b>{typo(k.label)}</b><span>{typo(k.note)}</span></div>)}
          {v.road.notes.map((n, i) => <p key={i} className="ink2">{typo(n)}</p>)}
        </Section>
      )}
      {v.plans.length > 0 && (
        <Fold id="t.plans" title="Plans" shut>
          <p className="ink2">A war starts with somebody who looks, then somebody who listens, then a reason. Nobody is committed until the last step.</p>
          <Deeds list={v.plans.map((x) => ({ key: `${x.id}`, label: x.name.replace(/^the /, 'The '), hint: `${x.kind.charAt(0).toUpperCase()}${x.kind.slice(1)}, ${x.weight}${x.war ? ', at war with you' : ''}${x.grudge > 40 ? ', and there is bad blood' : x.grudge > 0 ? ', and there is something between you' : ''}.`, run: () => plan(x.id, x.name) }))} />
        </Fold>
      )}
      {v.closed.length > 0 && <Fold id="t.closed" title="Settled lately" shut>{v.closed.map((x, i) => <div key={i} className="pe-line"><p><b>{typo(x.name)}.</b> <span className="ink2">{typo(x.outcome.charAt(0).toUpperCase() + x.outcome.slice(1))}.</span> {x.last && typo(x.last)}</p><span>{x.when}</span></div>)}</Fold>}
    </>
  );
}

const NUMBER = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
/** `extra` is what an edition has to say before the rest of them. */
export function ThreadsScreen({ extra }: { extra?: ReactNode } = {}) {
  const v = useQuery<ThreadsView>({ q: 'threads' });
  const [tab, setTab] = useTab<'stories' | 'board'>('threads', 'stories');
  if (!v) return <Loading what="Reading the room" />;
  const n = v.mine.filter((t) => t.waiting).length + v.schemes.filter((s) => s.ready).length, hot = [...v.mine].sort((a, b) => b.heat - a.heat)[0];
  const line = n ? `${NUMBER[n] ?? n} of these ${n === 1 ? 'wants' : 'want'} an answer. The rest only want watching.` : hot && hot.heat >= 60 ? 'Nobody is waiting on you. One of these strings is very tight.' : v.mine.length ? 'Nothing pulls tonight. That is not the same as nothing moving.' : 'You have no enemies tonight, as far as anybody has told you.';
  return (
    <div className="pe-threads">
      <PageHead art="telephone" line={line} tabs={<Tabs label="The Threads" on={tab} set={setTab} list={[{ key: 'stories', label: 'Stories', n, soon: true }, { key: 'board', label: 'The Board' }]} />} />
      {tab === 'stories' ? <Stories v={v} extra={extra} /> : <Wall gone={v.gone} />}
    </div>
  );
}
