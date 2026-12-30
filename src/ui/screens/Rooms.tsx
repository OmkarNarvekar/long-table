// What there is to do where he's standing in a prison, with whom, and what he has going in there. Pen.tsx puts these beside the drawing.
import { useState, type ReactNode } from 'react';
import type { PlaceView, RoundsView, YardView } from '../../sim/view3';
import type { BizView } from '../../sim/viewtypes';
import { sim } from '../client';
import { cap1, Fold, T, typo, useNav } from '../components';
import { deedOf, Deeds } from '../Deeds';
import { KV, Nothing, Notice, Section, Seg, Sub } from '../kit';
import { PersonRow } from '../people';
import { Tick } from '../sheet';

type You = NonNullable<YardView['you']>;
type Act = (b: BizView) => Promise<unknown>;
const low = (s: string) => s.replace(/ (in|from|at|to|over) The /g, ' $1 the ');
const Do = ({ list, act, bare }: { list: BizView[]; act: Act; bare?: boolean }) => <div className="yd-do"><Deeds wide list={[...list].sort((a, b) => Number(b.enabled) - Number(a.enabled)).map((b) => { const d = deedOf(b); return { ...d, label: bare ? cap1(low(d.label).replace(/^Begin: |, against .*/g, '')) : low(d.label), hint: low(d.hint), off: d.off && low(d.off) }; })} run={(key) => { const b = list.find((x) => deedOf(x).key === key); return b && act(b); }} /></div>;

/** What can't wait: a riot, somebody at the door, somebody who means to hurt him. */
export function Cards({ pl, acts, act }: { pl: PlaceView; acts: BizView[]; act: Act }) {
  const riot = acts.filter((a) => a.group === 'riot');
  return (
    <>
      {pl.riot && <Section title="The place is on fire" tone="blood"><p className="yd-line">Every section is shut, and every man in here is doing one of five things.</p><Do list={riot} act={act} /></Section>}
      {pl.threats.length > 0 && <Notice>{pl.threats.map((t, i) => <div key={i}>{typo(t)}</div>)}</Notice>}
      {pl.cards.map((c) => <Section key={c.name} title={c.name} aside={c.due}><p className="yd-line">{typo(c.text)}</p><Do list={c.options.map((o) => ({ key: 'thread_pick', target: o.target, label: o.label, hint: o.hint, enabled: o.enabled, reason: o.reason, hard: o.hard }))} act={(b) => act({ ...b, label: c.name })} /></Section>)}
    </>
  );
}

/** One of the men in the room. What can be done about him opens under his name. */
function Man({ x, acts, act }: { x: PlaceView['here'][number]; acts: BizView[]; act: Act }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`yd-man${open ? ' open' : ''}`}>
      <PersonRow p={x.ref} note={x.side === 'ours' ? 'one of yours' : x.side || undefined} line={`In for ${x.crime}. Juice ${x.juice}.`} end={acts.length > 0 && <button type="button" className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>What to do</button>} />
      {open && <Do list={acts} act={act} bare />}
    </div>
  );
}
export function Here({ you, act }: { you: You; act: Act }) {
  const pl = you.place!, s = pl.sections.find((x) => x.you), acts = you.actions.filter((a) => a.key !== 'thread_pick' && a.group !== 'riot'), men = new Map<number, BizView[]>(), rest: BizView[] = [];
  const ids = new Set(pl.here.map((x) => x.ref.id));
  for (const a of acts) { if (ids.has(a.target) && (a.group === 'men' || a.key === 'inform')) men.set(a.target, [...(men.get(a.target) ?? []), a]); else { const him = pl.here.find((x) => a.label.includes(x.ref.name)); if (him) men.set(him.ref.id, [...(men.get(him.ref.id) ?? []), a]); else rest.push(a); } }
  const by = (g: (a: BizView) => boolean) => rest.filter(g), guard = pl.staff.filter((g) => g.at === pl.at), guards = by((a) => a.group === 'guards'), place = by((a) => a.group === 'section'), self = by((a) => !['guards', 'section'].includes(a.group ?? '') && !a.label.startsWith('Begin: ')), long = by((a) => a.label.startsWith('Begin: '));
  const people = [...pl.here].sort((a, b) => Number(men.has(b.ref.id)) - Number(men.has(a.ref.id)) || b.juice - a.juice), first = people.filter((x) => men.has(x.ref.id)), others = people.filter((x) => !men.has(x.ref.id));
  const wall = pl.at === 'yard', name = wall ? 'Over by the wall' : cap1(pl.atName);
  return (
    <Section title={`${name}, now`} tip={pl.blurb} id="yard.here">
      {s && <p className="yd-line">{s.holder ? <>{s.mine ? 'Your people hold it' : typo(`${cap1(s.holder)} hold it`)}. </> : !wall && 'Nobody holds it. '}{typo(cap1(s.scrut))}.{s.goods.length > 0 && <> What moves here: {s.goods.map((g) => `${g.name.toLowerCase()}, ${g.price === 'the usual' ? 'at the usual price' : g.price}`).join('; ')}.</>}{(s.mine || !s.holder) && s.yours > 0 && <span className="ink2"> Your weight in here is {s.yours}.</span>}</p>}
      {place.length > 0 && <Do list={place} act={act} />}
      {self.length > 0 && <><Sub>For yourself</Sub><Do list={self} act={act} /></>}
      {long.length > 0 && <><Sub>Something longer</Sub><Do list={long} act={act} bare /></>}
      {guards.length > 0 && <><Sub aside={guard.map((g) => `${g.name}, ${g.trait}${g.owner ? `, paid by ${g.owner}` : ''}`).join('; ') || undefined}>The guards</Sub><Do list={guards} act={act} /></>}
      {first.length > 0 && <Sub>Who’s in here</Sub>}
      {first.map((x) => <Man key={x.ref.id} x={x} acts={men.get(x.ref.id)!} act={act} />)}
      {others.length > 0 && <Fold id="yard.others" title={first.length ? 'And the rest of them' : 'Who’s in here'} aside={others.length} shut>{others.map((x) => <Man key={x.ref.id} x={x} acts={[]} act={act} />)}</Fold>}
      {!acts.length && <Nothing>Nothing to do here but be seen.</Nothing>}
    </Section>
  );
}

/** What he has going in there. */
export function Mine({ pl }: { pl: PlaceView }) {
  const n = pl.schemes.length + pl.owes.length + pl.owed.length + (pl.pipe ? 1 : 0); if (!n && !pl.news.length) return null;
  return (
    <Section title="What you’ve got going" id="yard-books">
      <ul className="dp-dated">
        {pl.pipe && <li><span>A line in: {typo(pl.pipe)}</span></li>}
        {pl.schemes.map((s) => <li key={s.name}><span>{typo(s.name)}. Next: {typo(s.step)}</span><time>{s.wait}</time></li>)}
        {pl.owes.map((t) => <li key={t} className="blood"><span>You owe {typo(t)}</span></li>)}{pl.owed.map((t) => <li key={t}><span>{typo(t)}</span></li>)}
        {pl.news.map((t, i) => <li key={`n${i}`} className={i ? 'ink2' : ''}><span>{typo(t)}</span></li>)}
      </ul>
    </Section>
  );
}
export function Books({ pl }: { pl: PlaceView }) {
  const holds = (h: string[]) => (h.length ? `Hold ${h.map((x) => x.replace(/^The /, 'the ')).join(', ')}.` : 'Hold nothing.');
  return (
    <>
      {pl.marks.length > 0 && <Fold id="yard-marks" title="Marked men" aside={pl.marks.length} shut>{pl.marks.map((k) => <p key={k.name} className="yd-line"><b>{k.name}</b>. {k.saved ? 'Somebody stood beside him.' : typo(`${cap1(k.by)} mean to make an example of him.`)}</p>)}</Fold>}
      <Fold id="yard-cars" title="Who runs with whom" aside={pl.cars.length} shut><ul className="dp-dated">{pl.cars.map((c) => <li key={c.key} className={c.mine ? 'yours' : ''}><span><b>{typo(c.name)}</b>{c.boss && ` answer to ${c.boss}.`} {typo(holds(c.holds))}</span><time>{c.men} {c.men === 1 ? 'man' : 'men'}, weight {c.power}</time></li>)}</ul></Fold>
      <Fold id="yard-staff" title="The guards" aside={pl.staff.length} shut><ul className="dp-dated">{pl.staff.map((g) => <li key={g.id}><span><b>{g.name}</b>, {g.trait}. Walks {typo(g.post.replace(/^The /, 'the '))}.</span>{g.owner && <time>paid by {typo(g.owner)}</time>}</li>)}</ul></Fold>
      <Fold id="yard-prices" title="What things cost in here" shut><KV rows={pl.prices.map((p) => ({ k: cap1(p.name), v: cap1(p.word) }))} /></Fold>
    </>
  );
}
export const Everybody = ({ you }: { you: You }) => (you.inmates.length ? <Fold id="yard-all" title="Everybody in here with you" aside={you.inmates.length} shut>{you.inmates.map((x) => <PersonRow key={x.ref.id} p={x.ref} note={x.side === 'ours' ? 'one of yours' : x.side || undefined} line={`In for ${x.crime}, out ${x.until}.${x.tag ? ` You’re ${x.tag} with him.` : ''}`} end={`juice ${x.juice}`} />)}</Fold> : null);

export const TimeFacts = ({ you }: { you: You }) => (
  <Section title="The paper on you">
    <KV rows={[{ k: 'Charged with', v: cap1(you.crime) }, { k: 'Since', v: you.since }, { k: you.pretrial ? 'Trial' : 'Out', v: you.until }, !!(you.parole || you.board) && { k: <T k="parole">Parole</T>, v: you.parole ?? 'The board will hear you now' }, !!you.job && { k: 'Works', v: `The ${you.job}` }]} />
  </Section>
);

const PRI = [{ k: '3', l: 'First' }, { k: '2', l: 'In turn' }, { k: '1', l: 'Last' }];
function Treated({ x, r, set }: { x: RoundsView['people'][number]; r: RoundsView; set: (c: Record<string, unknown>) => Promise<void> }) {
  const [open, setOpen] = useState(false), now = r.treats.find((t) => t.key === x.treat)?.label ?? '';
  return (
    <div className={`yd-man${open ? ' open' : ''}`}>
      <PersonRow p={x.ref} note={x.note === 'one of ours' ? 'one of yours' : x.note || undefined} line={x.custom ? undefined : 'As it stands between you.'} end={<button type="button" className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>{now}</button>} />
      {open && <div className="yd-treat"><Seg label={`How to treat ${x.ref.name}`} on={x.treat} set={(treat) => void set({ who: x.ref.id, treat })} list={r.treats.map((t) => ({ k: t.key, l: t.label }))} />{x.treat !== 'leave' && <Seg label={`When to see ${x.ref.name}`} on={String(x.pri)} set={(k) => void set({ who: x.ref.id, pri: Number(k) })} list={PRI} />}</div>}
    </div>
  );
}
/** The hours that he doesn't spend himself. */
export function Rounds({ r }: { r: RoundsView }) {
  const nav = useNav(), set = async (c: Record<string, unknown>) => { await sim.command({ c: 'rounds', ...c } as never); nav.refresh(); }, hint = r.focuses.find((f) => f.key === r.focus)?.hint;
  const body: ReactNode = <>
    <Seg label="What the days go to" on={r.focus} set={(focus) => void set({ focus })} list={r.focuses.map((f) => ({ k: f.key, l: f.label, tip: f.hint }))} />
    {hint && <p className="yd-line">{typo(hint)}</p>}
  </>;
  return (
    <Section title="The hours you don’t spend" id="yard-rounds" tip="Each day, the hours you haven’t used are used for you: one thing for yourself, and one with one other man. It never fights and never goes over the wall, and it hands the day back when something needs you: a letter, a hurt, a riot, the parole board, the gate.">
      <Tick on={r.on} set={(on) => void set({ on })} say="Let them look after themselves" />
      {r.halt && <Notice tone="calm">{r.halt}</Notice>}
      {body}
      <Fold id="yard-treat" title="How you treat them" aside={r.people.length} shut>{r.people.length ? r.people.map((x) => <Treated key={x.ref.id} x={x} r={r} set={set} />) : <Nothing>Nobody else is in here with you.</Nothing>}</Fold>
      {r.log.length > 0 && <Fold id="yard-did" title="What came of it" aside={r.log[0].head} shut><ul className="dp-dated">{r.log.map((l, i) => <li key={i}><span>{typo(l.text)}</span><time>{l.head}</time></li>)}</ul></Fold>}
    </Section>
  );
}
