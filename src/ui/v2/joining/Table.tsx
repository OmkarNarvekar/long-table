// The table where a gang talks about going in with somebody bigger. What he'd ask for is on the left and what it comes to is on the right,
// and it's all tried out there before anything is said.
import { useState, type ReactNode } from 'react';
import type { tableView } from '../../../sim/v2/joining/joining';
import type { Place, Terms } from '../../../sim/v2/joining/types';
import type { Page } from '../../../sim/v2/named';
import type { Act } from '../../../sim/v2/kit';
import { sim } from '../../client';
import { Hover, money, typo, useNav } from '../../components';
import { Gauge, Seg, Sub } from '../../kit';
import { Face, Name } from '../../people';
import { Answer, Answers, Chance, Foot, PickOne, Sheet, Table, Tick } from '../../sheet';
import { cap, usePage, W } from '../bits';
import './joining.css';

type V = Page<NonNullable<ReturnType<typeof tableView>>>;
const PLACES: Record<Place, { l: string; line: string }> = {
  associate: { l: 'An associate', line: 'You work for one of their made men, and wait.' },
  soldier: { l: 'A made man', line: 'You take the oath, and it holds in every family.' },
  capo: { l: 'A capo, with your own crew', line: 'Your men are yours, and you answer to the boss.' },
};
/** What a line adds to the asking, or takes off it. */
const Pts = ({ n }: { n: number }) => (n ? <span className={`jn-pts${n < 0 ? ' gives' : ''}`}>{n > 0 ? `+${n}` : `−${-n}`}</span> : null);
const YEARS = ['None', '1 year', '2 years', '3 years'];

export function JoiningTable() {
  const nav = useNav(), [t, setT] = useState<Partial<Terms>>(), [busy, setBusy] = useState(false), v = usePage<NonNullable<ReturnType<typeof tableView>>>('joining', t);
  if (!v) return null;
  const run = async (what: () => Promise<unknown>) => { if (busy) return; setBusy(true); try { await what(); nav.refresh(); } finally { setBusy(false); } };
  const act = (a: Act) => () => void run(() => sim.command({ c: 'ext', act: 'do', arg: { key: a.key } })), head = { size: 'l' as const, kicker: v.lunch ? 'Lunch' : 'A sit-down', tall: true, owed: true, className: 'jn' };
  const log = <ol className="jn-log" aria-live="polite">{v.log.map((l, i) => <li key={i} className={l.good === undefined ? '' : l.good ? 'good' : 'bad'}>{typo(l.t)}</li>)}</ol>;
  if (!v.talk) return (
    <Sheet {...head} size="m" title={v.stage === 'agreed' ? `You’re with ${v.to}` : 'Nobody shook hands'} foot={<Foot><button type="button" className="btn primary" disabled={busy} onClick={() => void run(() => sim.command({ c: 'ext', act: 'do', arg: { key: 'jn.done:0' } }))}>Go home</button></Foot>}>
      <div className="match-two"><Face p={v.refs[v.me.id]} size="l" name="You" /><Face p={v.refs[v.them.id]} size="l" name="first" /></div>
      {v.deal ? <ul className="jn-deal">{v.deal.map((d) => <li key={d}>{typo(d)}</li>)}</ul> : null}
      {log}
    </Sheet>
  );
  return <Talk v={v} k={v.talk} {...{ setT, run, act, busy, head, log }} />;
}

interface Has { v: V; k: NonNullable<V['talk']>; setT: (t?: Partial<Terms>) => void; run: (f: () => Promise<unknown>) => Promise<void>; act: (a: Act) => () => void; busy: boolean; head: object; log: ReactNode }
function Talk({ v, k, setT, run, act, busy, head, log }: Has) {
  const x = k.t, L = k.limits, set = (p: Partial<Terms>) => setT({ ...x, ...p }), take = k.acts.find((a) => a.key.startsWith('jn.take')), leave = k.acts.find((a) => a.key.startsWith('jn.leave')), who = v.refs[v.them.id];
  const step = (label: ReactNode, n: number, most: number, key: 'made' | 'keep', word: string, off?: string) => (
    <><Sub aside={<Pts n={k.each[key]} />}>{label}</Sub>
      {most ? <div className="cash-step jn-step"><button type="button" className="btn" disabled={!n} aria-label="One fewer" onClick={() => set({ [key]: n - 1 })}>−1</button><b>{n} <small>{word}</small></b><button type="button" className="btn" disabled={n >= most} aria-label="One more" onClick={() => set({ [key]: n + 1 })}>+1</button></div> : <p className="small ink2">{typo(off ?? 'You have none.')}</p>}</>);
  return (
    <Sheet {...head} title={`Going in with ${v.to}`}
      foot={<Foot price={{ odds: k.word === 'They\'ve said no to that' ? undefined : k.word }} say={k.word === 'They\'ve said no to that' ? k.word : undefined} quiet={leave && <button type="button" className="plink" disabled={busy} onClick={act(leave)}>Get up and leave</button>}>
        <button type="button" className="btn primary" disabled={busy || k.word === 'They\'ve said no to that'} onClick={() => void run(async () => { await sim.command({ c: 'ext', act: 'joining', arg: { do: 'put', t: x } }); })}>Ask for this</button></Foot>}>
      <Table picks={<>
        <Sub aside={<Pts n={k.each.place} />}><W k="jnplace">Your place</W></Sub>
        <PickOne label="Your place" on={x.place} set={(place) => set({ place })} list={L.places.map((p) => ({ k: p.key, l: PLACES[p.key].l, line: L.sworn && p.key === 'soldier' ? 'You were made already, and you stay made.' : PLACES[p.key].line, off: p.off }))} />
        {step(<W k="jnmade">Men made with you</W>, x.made, L.made, 'made', `of ${L.made} at most`, L.madeOff)}
        {step(<W k="jnkeep">Places you keep</W>, x.keep, L.keep, 'keep', `of ${L.keep}`)}
        {x.place !== 'capo' && L.people > 0 && <Tick on={x.crew} set={(crew) => set({ crew })} say={<W k="jncrew">Your men stay with you</W>} hint="Or they’re shared out among the crews." end={<Pts n={k.each.crew} />} />}
        <Sub aside={<Pts n={k.each.box} />}><W k="jnbox">The box</W></Sub>
        <Seg label="The box" on={String(x.box)} set={(b) => set({ box: Number(b) })} list={[{ k: '100', l: `Hand over ${money(L.box)}` }, { k: '50', l: 'Half of it' }, { k: '0', l: 'Keep it' }]} />
        {x.place === 'capo' && <><Sub aside={<Pts n={k.each.cut} />}><W k="jncut">What goes up</W></Sub><Seg label="What goes up" on={String(x.cut)} set={(c) => set({ cut: Number(c) })} list={L.cuts.map((c) => ({ k: String(c), l: `${c}%` }))} /></>}
        <Sub aside={<Pts n={k.each.years} />}><W k="jnyears">Before you have a vote</W></Sub>
        <Seg label="Before you have a vote" on={String(x.years)} set={(y) => set({ years: Number(y) })} list={YEARS.map((l, i) => ({ k: String(i), l }))} />
      </>}>
        <div className="jn-two"><Face p={who} size="l" name="first" /><div>
          <Gauge label={<W k="jnmood">Their patience</W>} n={k.mood} tone={k.mood < 25 ? 'blood' : undefined} word={k.moodWord} />
          {k.soft && <p className="small"><W k="jnsoft">What they care about most</W>: {typo(k.soft.word)}</p>}
        </div></div>
        {log}
        {k.his && take && <section className="jn-his"><Sub>{who ? <>What <Name p={who} as={who.first} quiet /> will give you</> : 'Their offer'}</Sub><ul>{k.his.lines.map((l) => <li key={l}>{typo(l)}</li>)}</ul>
          <div className="jn-row"><button type="button" className="btn" disabled={busy} onClick={act(take)}>Shake on it</button><button type="button" className="plink" onClick={() => setT(k.his!.t)}>Start from there</button></div></section>}
        <div className="jn-sums">
          <Hover tip={<><h5>What you bring</h5>{k.rows.map((r) => <div key={r.k} className="jn-tip"><b>{r.k}</b> <span>{r.n > 0 ? `+${r.n}` : `−${-r.n}`}</span><br />{typo(r.why)}</div>)}</>}>What you bring</Hover><b>{k.known}</b>
          <W k="jnask">What you’re asking for</W><b>{k.cost < 0 ? `−${-k.cost}` : k.cost}</b>
        </div>
        <Chance p={k.p} word={typo(cap(k.word))} tip="How what you bring sits against what you’re asking for. They have a figure in mind that you can’t see, so it’s never quite sure." say={k.soft ? undefined : 'You don’t know yet what they care about most. It could cost more than this.'} />
        {k.say.length > 0 && <><Sub>Say something first</Sub><Answers keys={false}>{k.say.map((a) => <Answer key={a.key} say={a.label} hint={a.hint} tip={a.tip} off={a.block} price={a.odds ? { odds: a.odds } : undefined} busy={busy} onPick={act(a)} />)}</Answers></>}
      </Table>
    </Sheet>
  );
}
