// The War Room: the wars that are yours, the ones that aren't, and the ones that are over. One war has one board: your side at the left,
// theirs at the right, the street between, and one short list of orders under it. A face that nobody has found out about is face down.
import { useState, type ReactNode } from 'react';
import type { WarCard, WarRoomView } from '../../sim/warroom';
import type { mywarsView } from '../../sim/v2/mywars';
import type { boardView } from '../../sim/v2/warboard';
import type { PersonRef } from '../../sim/viewtypes';
import { sim } from '../client';
import { DeadList, Fold, Hover, Loading, typo } from '../components';
import { useQuery } from '../hooks';
import { Face, Name, Names, PersonRow } from '../people';
import { Crackdown, useWar } from '../screens/WarRoom';
import { PastWars } from '../screens/PastWars';
import { Acts, cap, count, Log, Nothing, PageHead, Pull, Section, Seg, Strip, Sub, Tabs, usePage, useDo, useTab, W } from './bits';
import { deedOf, Deeds } from '../Deeds';
import { Feud, Gangs, Killings, OldFeuds } from './MyWars';
import '../war.css';

type Refs = Record<number, PersonRef>;
type V = ReturnType<typeof boardView>;
type On = Extract<V, { theirs: unknown }>;
type Row = On['theirs'][number]['rows'][number];
type Act = Row['acts'][number];
export type Mine = NonNullable<ReturnType<typeof usePage<ReturnType<typeof mywarsView>>>>;

export function V2War() {
  const [tab, setTab] = useTab<'yours' | 'city' | 'past'>('war', 'yours'), v = usePage<V>('board'), m = usePage<ReturnType<typeof mywarsView>>('mywars'), b = useQuery<WarRoomView>({ q: 'war' }), c = sim.latest?.calls;
  if (!v || !m || !b) return <Loading what="Turning over the cards" />;
  const w = 'theirs' in v ? v.war : undefined, n = (c?.war?.n ?? 0) + (c?.mywars?.n ?? 0);
  const line = w ? `${w.word} ${w.word.endsWith('winning') && w.word.startsWith('You') || w.word === 'You are losing' ? 'the war with' : 'against'} ${w.them}.` : b.crackdowns[0] ? `${b.crackdowns[0].name} has your name on a door.` : m.feuds.length ? `It’s only you and ${m.refs[m.feuds[0].who]?.first ?? 'him'}, so far.` : v.brew ? `Something is coming, and it’s ${v.brew.name}.` : 'Nobody is shooting at you. Somebody has hung a calendar on the board.';
  return (
    <div className="war">
      <PageHead art="cards" line={line} tip="A war is fought over neighbourhoods, one corner at a time, and decided by who is still standing. A crackdown is a war with the state. What you can do about either depends on where you sit at the table."
        tabs={<Tabs label="The war room" on={tab} set={setTab} list={[{ key: 'yours', label: 'Yours', n, soon: c?.war?.soon || c?.mywars?.soon }, { key: 'city', label: 'The city’s' }, { key: 'past', label: 'Past' }]} />} />
      {tab === 'yours' ? <Yours v={v} m={m} b={b} /> : tab === 'city' ? <City v={v} m={m} b={b} /> : <Past m={m} b={b} />}
    </div>
  );
}

function Yours({ v, m, b }: { v: V & { refs: Refs }; m: Mine; b: WarRoomView }) {
  const run = useWar(), on = 'theirs' in v && v.war ? v as On & { refs: Refs } : undefined, base = on && b.wars.find((x) => x.id === on.war!.id), rest = b.wars.filter((x) => x !== base);
  const quiet = !b.wars.length && !b.crackdowns.length && !m.feuds.length && !m.proxies.length && !v.brew && !m.killings.length;
  // what is said once, about sleeping elsewhere, belongs to whatever is going on
  const low = b.you.actions.length > 0 && <Deeds wide list={b.you.actions.map(deedOf)} run={run(b.you.actions)} />;
  return <>
    <Killings m={m} />
    {v.brew && <Section title={`Trouble with ${v.brew.name}`} tone="blood"><p className="war-line">Their men have stopped drinking where yours do. Somebody’s wife has gone to stay with her sister, and taken the good china. It hasn’t started yet.</p><Acts wide list={v.brew.acts} art="car" /></Section>}
    {on && <Board v={on} base={base} low={low} />}
    {rest.map((x) => <Plain key={x.id} w={x} />)}
    {!on && low && <Section title="Your own bed">{low}</Section>}
    {b.crackdowns.map((x) => <Fold key={x.id} id="crackdown" tone="law" title={x.name} aside={x.level === 'federal' ? 'federal' : 'the city'}><Crackdown cd={x} /></Fold>)}
    {m.feuds.map((f) => <Feud key={f.id} f={f} r={m.refs} />)}
    <Gangs m={m} />
    {quiet && !m.start.length && <Section title="Yours"><Nothing>{m.has ? 'You aren’t at war with anybody.' : 'You’d need a crew of your own to have a war of your own.'}</Nothing></Section>}
    {m.start.length > 0 && <Section title={<W k="mywar">A war of your own</W>}><div className="war-start"><Acts wide list={m.start} refs={m.refs} art="car" /></div></Section>}
  </>;
}

// ---------------------------------------------------------------- the board

/** The dead, one square each. */
const Tally = ({ n, side }: { n: number; side: string }) => <Hover className="war-tally" tip={`Dead: ${n} of ${side}.`}><span className="sr">{n} dead</span>{Array.from({ length: Math.min(n, 40) }, (_, i) => <i key={i} />)}{n === 0 && <em>Nobody dead</em>}{n > 40 && <em>and {n - 40}</em>}</Hover>;
export function Sides({ left, right, n, word, l, r, tip }: { left?: PersonRef; right?: PersonRef; n: number; word: string; l: ReactNode; r: ReactNode; tip?: string }) {
  return (
    <div className="war-sides">
      <Face p={left} size="l" /><div className="l">{l}</div>
      <div className="mid"><b>{word}</b><Pull n={n} left="You" right="Them" tip={tip} /></div>
      <div className="r">{r}</div><Face p={right} size="l" />
    </div>
  );
}

function Board({ v, base, low }: { v: On & { refs: Refs }; base?: WarCard; low: ReactNode }) {
  const run = useWar(), [sel, setSel] = useState<number>(), r = v.refs, w = v.war!, o = v.ours, me = sim.latest?.player?.id;
  const pick = (id: number) => setSel(sel === id ? undefined : id);
  const name = (p?: PersonRef) => (p?.id === me ? 'You' : p ? <Name p={p} quiet /> : 'somebody');
  const posture = base?.postures.find((a) => a.current), free = base?.postures.some((a) => a.enabled), walk = (hood: number) => base?.fronts.find((f) => f.hoodId === hood)?.actions.find((a) => a.key === 'walk');
  // the few orders that the boards don't have: asking for work, and finding a man who has gone to ground
  const extra = (id: number) => (base?.hunted.find((h) => h.ref.id === id)?.actions ?? []).filter((a) => a.key === 'hunt' || a.key === 'ask_hit'), ask = (base?.actions ?? []).filter((a) => a.key === 'volunteer');
  const gone = base?.hidden ?? [], dead = w.dead.ours + w.dead.theirs, detail = (f: Row) => { const p = r[f.id], known = f.seen > 0, more = extra(f.id); return (
    <div className="war-card"><header><b>{known && p ? <Name p={p} /> : 'Nobody has a name for this one yet'}</b>{f.open && <span className="blood"><W k="exposed">In the open</W>, {count(f.open.days, 'day')} left</span>}{f.inside ? <span>Locked up</span> : f.hiding && <span>Gone to ground</span>}</header>
      {(f.open || known) && <p>{f.open && `${typo(f.open.why)}. `}{known && typo(f.line)}</p>}
      <Acts list={f.acts} refs={r} art="alley" />{more.length > 0 && <Deeds list={more.map(deedOf)} run={run(more)} />}</div>); };
  return <>
    <Fold id="war-board" tone="blood" title={`War with ${w.them}`} aside={w.months < 1 ? 'since this month' : count(w.months, 'month')}>
      <Sides left={w.heads.a !== undefined ? r[w.heads.a] : undefined} right={w.heads.b !== undefined ? r[w.heads.b] : undefined} n={50 - w.standing / 2} word={w.word} tip="Who is ahead, by the streets, the dead and the money."
        l={<><b>{cap(w.us)}</b><Tally n={w.dead.ours} side="yours" /></>} r={<><b>{cap(w.them)}</b><Tally n={w.dead.theirs} side="theirs" /></>} />
      <Strip items={[{ k: 'Next move', tip: 'Both sides move at the same time, about once a week.', v: w.days ? `${count(w.days, 'day')}` : 'Tonight', word: `Round ${w.round}` }, { k: <W k="aim">It’s for</W>, v: w.aim ?? 'Nobody has said', word: `Over ${w.cause}` }, w.weeks && { k: <W k="weeks">The money</W>, v: cap(w.weeks.ours), word: /nobody/.test(w.weeks.theirs) ? 'Theirs, nobody knows' : `Theirs, ${w.weeks.theirs}` }]} />
      <p className="war-line"><b>How they fight.</b> {typo(w.style.style)} <span className="ink2">{typo(w.style.weak)}</span></p>
      {base && (free ? <div className="war-how"><Seg label="How it’s fought" on={posture?.key} set={(k) => { const a = base.postures.find((x) => x.key === k); if (a) void run([a])(deedOf(a).key); }} list={base.postures.map((a) => ({ k: a.key, l: a.label, tip: a.hint, off: a.enabled || a.current ? undefined : a.reason }))} /></div> : posture && <p className="war-line">The boss’s word is <Hover tip={<><h5>{posture.label}</h5><div>{typo(posture.hint)}</div></>}>{posture.label.toLowerCase()}</Hover>.</p>)}

      <div className="war-board">
        <section aria-label="Your side">
          <Sub>Your side</Sub>
          {o.crews.map((k) => r[k.id] && <div key={k.id} className="war-crew"><PersonRow p={r[k.id]} quiet note={k.id === me ? 'You' : undefined} end={k.men ? count(k.men, 'man', 'men') : 'alone'} line={<><span className={k.task ? '' : 'ink3'}>{k.taskLabel}{k.target ? `: ${k.target}` : ''}</span>{k.stake && <>. <W k="stake">{k.stake.want === 'war' ? 'Wants it to go on' : 'Wants it over'}</W>: {typo(k.stake.why)}</>}</>} />{k.acts[0] && <Order a={k.acts[0]} />}</div>)}
          {o.top.length > 0 && <Sub tip="A capo can put his men on somebody at the top. They make it harder to reach him, and they see who comes and goes.">At the top</Sub>}
          {o.top.map((p) => { const g = o.guards.filter((x) => x.of === p.id); return r[p.id] && <PersonRow key={p.id} p={r[p.id]} quiet line={<><W k="guards">At the door</W>: {g.length ? [...new Set(g.map((x) => (x.from === me ? 'your men' : r[x.from] ? `${r[x.from].last}’s men` : 'somebody')))].join(', ') : 'nobody'}. {p.stake && <W k="stake">{p.stake.want === 'war' ? 'Wants it to go on' : 'Wants it over'}</W>}</>} />; })}
          <div className="war-notes">
            <p><W k="carrier">The envelopes</W>: {o.carrier !== undefined ? name(r[o.carrier]) : 'whoever is free'}.</p>
            {o.shaky.length > 0 && <p className="blood">Not sleeping: <Names list={o.shaky.map((id) => r[id])} />.</p>}
            {gone.length > 0 && <p>Gone to ground: {gone.map((h, i) => <span key={h.ref.id}>{i ? ', ' : ''}<Name p={h.ref} quiet />{h.found && <span className="blood"> (they know where)</span>}</span>)}.</p>}
          </div>
          {o.gangs.length > 0 && <><Sub>Your gangs</Sub><div className="war-notes">{o.gangs.map((g) => <p key={g.id}>{cap(g.name)}: {g.men}, in {g.hood}.</p>)}</div></>}
        </section>
        <section className="street" aria-label="The street">
          <Sub>The street</Sub>
          {v.fronts.length === 0 && <Nothing>No ground in dispute yet.</Nothing>}
          {v.fronts.map((f) => { const a = walk(f.hood); return <div key={f.hood} className={`war-front${f.won ? ` ${f.won}` : ''}`}><b>{f.name}</b>{f.won ? <span>{f.won === 'ours' ? 'Yours now' : f.won === 'theirs' ? 'Theirs now' : 'Gone quiet'}</span> : <><Pull n={50 - f.p / 2} left="" right="" /><span>{f.p > 15 ? 'Going your way' : f.p < -15 ? 'Going theirs' : 'Nobody has it'}{f.crews.length > 0 && `. ${f.crews.map((id) => (id === me ? 'You' : r[id]?.last ?? 'Somebody')).join(', ')} on the corners`}</span></>}{a && (a.enabled ? <Hover tip={`${typo(a.hint)} 2 hours.`}><button type="button" className="plink" onClick={() => void run([a])(deedOf(a).key)}>{a.label}</button></Hover> : null)}</div>; })}
          {v.log.length > 0 && <><Sub>This week</Sub><Log rows={v.log.slice(0, 6)} /></>}
        </section>
        <section aria-label="Their side">
          <Sub>Their side</Sub>
          {v.theirs.map((g) => { const hid = 'hidden' in g ? Number(g.hidden) || 0 : 0, rows = [...g.rows].sort((a, c) => Number(!!c.open) - Number(!!a.open) || c.seen - a.seen), on = rows.find((x) => x.id === sel); if (!rows.length && !hid) return null; return (
            <div key={g.key} className="war-group"><h5><Hover tip={typo(g.hint)}>{g.label}</Hover></h5>
              {rows.length > 0 && <div className="war-faces">{rows.map((f) => { const p = f.seen > 0 ? r[f.id] : undefined; return <Face key={f.id} p={p} name={p ? 'last' : 'Somebody'} note={f.open ? <span className="blood">in the open</span> : f.inside ? 'locked up' : f.hiding ? 'gone to ground' : f.tag} gone={f.inside} on={sel === f.id} onPick={() => pick(f.id)} />; })}</div>}
              {on && detail(on)}
              {hid > 0 && <div className="war-fan"><span aria-hidden="true">{Array.from({ length: Math.min(hid, 9) }, (_, i) => <i key={i} />)}</span>{hid} {rows.length ? 'more ' : ''}that you know nothing about.</div>}
            </div>); })}
          {v.places.length > 0 && <Fold id="war-places" shut title="Their places" aside={v.places.length}>{v.places.map((p) => <Place key={p.id} on={sel === p.id} pick={() => pick(p.id)} name={cap(p.name)} line={p.where} end={p.shut ? 'shut' : undefined} acts={p.acts} />)}</Fold>}
          {v.gangs.length > 0 && <Fold id="war-gangs" shut title={<Hover tip="Each has its own reasons. Some can be bought, some frightened, and some are only waiting to be asked.">Their gangs</Hover>} aside={v.gangs.length}>{v.gangs.map((p) => <Place key={p.id} on={sel === p.id} pick={() => pick(p.id)} name={cap(p.name)} line={`In ${p.hood}${p.behind !== undefined && r[p.behind] ? `. ${r[p.behind].last}’s` : ''}`} end={`${p.men} of them`} acts={p.acts} />)}</Fold>}
        </section>
      </div>

      <Sub>Your orders</Sub>
      <div className="war-orders"><Acts wide list={v.top} refs={r} art="table" />{ask.length > 0 && <Deeds wide list={ask.map(deedOf)} run={run(ask)} />}{low}</div>
      {base && <Fold id="war-dead" shut title="The dead" aside={dead || 'none'}><div className="columns"><div><Sub aside={w.dead.ours}>Yours</Sub><DeadList rows={base.fallen.ours} empty="Nobody of yours yet." /></div><div><Sub aside={w.dead.theirs}>Theirs</Sub><DeadList rows={base.fallen.theirs} empty="Nobody of theirs yet." /></div></div></Fold>}
      {base && base.diary.length + Math.max(0, v.log.length - 6) > 0 && <Fold id="war-diary" shut title="So far">{v.log.length > 6 && <Log rows={v.log.slice(6)} />}{base.diary.map((d, i) => <div key={i} className="war-day"><span>{d.date}</span>{typo(d.text)}</div>)}</Fold>}
    </Fold>
  </>;
}
/** A crew's orders for the week: one button, and what it could be told. */
function Order({ a }: { a: Act }) {
  const { busy, run } = useDo(), [open, setOpen] = useState(false);
  if (a.block !== undefined) return <p className="nothing">{typo(a.block)}</p>;
  return <div className="choice war-order"><button type="button" className={`btn${open ? ' on' : ''}`} aria-expanded={open} disabled={busy} onClick={() => setOpen(!open)}>{a.label}</button>
    {open && <div className="pick">{a.subs?.map((s) => <button key={s.key} type="button" className="btn" disabled={busy} onClick={() => { setOpen(false); void run(a.key, s.key, a.label, 'car', a); }}><span>{typo(s.label)}{s.hint && <i>{typo(s.hint)}</i>}</span></button>)}</div>}</div>;
}
const Place = ({ name, line, end, acts, on, pick }: { name: string; line: string; end?: string; acts: Act[]; on: boolean; pick: () => void }) => <div className="war-place"><button type="button" aria-expanded={on} onClick={pick}><b>{name}</b><span>{line}</span>{end && <i>{end}</i>}</button>{on && <Acts list={acts} art="alley" />}</div>;

/** A second war at the same time. The board is only ever on one of them. */
function Plain({ w }: { w: WarCard }) {
  const run = useWar(), all = [...w.postures.filter((a) => !a.current), ...w.actions];
  return <Fold id={`war-${w.id}`} tone="blood" title={`War with ${w.other}`} aside={count(w.months, 'month')}>
    <p className="war-line">Over {typo(w.cause)}. Dead: {w.dead.ours} of yours, {w.dead.theirs} of theirs. They are {w.theirs}.</p>
    {w.fronts.map((f) => <div key={f.hoodId} className="war-front"><b>{f.hood}</b><Pull n={50 - f.ours / 2} left="You" right="Them" /><Deeds wide list={f.actions.map(deedOf)} run={run(f.actions)} /></div>)}
    <Deeds wide list={all.map(deedOf)} run={run(all)} />
    {w.hunted.length > 0 && <Sub>At the top of it</Sub>}
    {w.hunted.map((h) => <PersonRow key={h.ref.id} p={h.ref} quiet note={h.ref.role} line={h.line}><Deeds list={h.actions.map(deedOf)} run={run(h.actions)} /></PersonRow>)}
  </Fold>;
}

// ---------------------------------------------------------------- everybody else's

function City({ v, m, b }: { v: V & { refs: Refs }; m: Mine; b: WarRoomView }) {
  const none = !v.others.length && !b.city.crackdowns.length && !m.others.length;
  return <>
    {none && <Section title="Other wars"><Nothing>Nobody else is shooting either. It won’t last.</Nothing></Section>}
    {v.others.length > 0 && <Section title="Other wars" aside={v.others.length}><div className="v2-grid">{v.others.map((o) => { const w = b.city.wars.find((x) => x.a === o.a && x.b === o.b); return (
      <article key={o.id} className="desk war-other"><header><div><h3 className="n">{cap(o.a)} and {o.b}</h3><div className="ln">{o.months < 1 ? 'It’s only just started' : count(o.months, 'month')}, {o.dead ? `${o.dead} dead` : 'and nobody dead yet'}.</div></div></header>{w && <p>{typo(w.word)}</p>}<Acts list={o.acts} art="cards" /></article>); })}</div></Section>}
    {b.city.crackdowns.length > 0 && <Section title="Crackdowns" aside={b.city.crackdowns.length}>{b.city.crackdowns.map((x, i) => <div key={i} className="war-row"><div><b>{x.name}</b><span>Against {x.target}. {x.level === 'federal' ? 'Federal' : 'The city'}, and {x.will}.</span></div><i>since {x.since}</i></div>)}</Section>}
    {m.others.length > 0 && <Section title="At your own table"><div className="columns war-pairs">{m.others.map((o, i) => <div key={i} className="war-row"><div><b><Names list={[m.refs[o.a!], m.refs[o.b!]]} /></b><span>Over {typo(o.over)}.</span></div></div>)}</div></Section>}
  </>;
}
function Past({ m, b }: { m: Mine; b: WarRoomView }) {
  const [one, setOne] = useState<number>();
  return <><PastWars open={one} setOpen={setOne} />{one === undefined && <>
    <OldFeuds m={m} />
    {b.history.length > 0 && <Section title="Old crackdowns">{b.history.map((h, i) => <div key={i} className="war-day"><span>{h.date}</span>{typo(h.text)}</div>)}</Section>}</>}</>;
}
