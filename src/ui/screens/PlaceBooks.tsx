// One racket, opened: what it takes and why, who is in it, how it's run and what it could be. Every way into a place's books leads here,
// from the street, the map and The Ledger. The sums are in sim/house.ts, and what else goes on there is in sim/corner/.
import { useState, type ReactNode } from 'react';
import type { CornerView, PlaceExtra } from '../../sim/corner/view';
import type { HouseAct } from '../../sim/house';
import type { RacketsView } from '../../sim/rackets';
import type { HousesView, InHandView } from '../../sim/viewtypes';
import { Hover, Loading, money, T, TraitChip, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { Gauge, Nothing, Notice, Section, Seg, Sub, Tabs } from '../kit';
import { Name, PersonRow, PickPeople } from '../people';
import { chanceOf, Foot, Sheet } from '../sheet';
import { cap, Do, Past, useSend, Who, Whos } from './corner/cards';
import { OnTheLine } from './corner/Lines';
import { NightCard } from './corner/Night';
import { Deeds } from './house/Deeds';
import { Names } from './Names';
import { Settings } from './Place';
import './corner.css';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const months = (ms: number[]) => ms.map((m) => MONTHS[m]).join(', ');
const signed = (n: number) => (n > 0 ? `+$${n.toLocaleString()}` : n < 0 ? `($${Math.abs(n).toLocaleString()})` : 'no change');
const pct = (n: number) => `${n > 0 ? '+' : n < 0 ? '\u2212' : ''}${Math.abs(n)}%`;
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const D_TIP = 'The figure on each choice is what it would change in a month\'s money, about a year from now, if nothing else changed. What goes back in and what the people at the posts are paid have already come off it. It is the place\'s money, and it is divided like the rest: your own share of it is smaller.';

// ---------------------------------------------------------------- the parts

interface Choice { key: string | number; label: string; hint: string; on: boolean; d?: number }
/** A row of choices: what each would be worth beside its name, and the one that stands explained underneath. */
export function Choices({ head, tip, xs, pick, off }: { head: string; tip: string; xs: Choice[]; pick: (k: string) => void; off?: boolean }) {
  const on = xs.find((x) => x.on);
  return (
    <div className="rk-set">
      <Sub tip={tip}>{head}</Sub>
      <Seg label={head} on={on && String(on.key)} set={pick} busy={off} list={xs.map((x) => ({ k: String(x.key), l: <>{x.label}{!x.on && !!x.d && <small className={x.d < 0 ? 'neg' : ''}>{signed(x.d)}</small>}</>, tip: x.hint }))} />
      {on && <p className="rk-hint">{typo(on.hint)}</p>}
    </div>
  );
}
/** Nought to a hundred, with a mark for the ordinary place, and a word for where it is heading. */
export function Level({ label, tip, now, then, plain }: { label: string; tip: ReactNode; now: number; then?: number; plain: number }) {
  const turn = then !== undefined && Math.abs(then - now) >= 2;
  const word = turn ? `${then > now ? 'Rising to' : 'Falling to'} ${then}` : now >= plain + 20 ? 'Better than most' : now < plain - 15 ? 'Worse than most' : 'Ordinary';
  return <Gauge label={label} n={now} mark={plain} tone={turn && then < now ? 'blood' : undefined} word={word} tip={<>{tip} The mark is an ordinary one.</>} />;
}
function Year({ h }: { h: InHandView }) {
  const past = h.past.slice(-12), all = [...past, ...h.year], max = Math.max(1, h.base, ...all);
  const at = (i: number) => (((h.month - past.length + i) % 12) + 12) % 12;
  return (
    <div className="rk-year">
      <div className="bars" role="img" aria-label={`The year ahead: from ${money(Math.min(...h.year))} to ${money(Math.max(...h.year))} a month`}>
        <i className="line" style={{ bottom: `${(h.base / max) * 100}%` }} />
        {all.map((v, i) => <Hover key={i} className={i < past.length ? 'was' : 'next'} tip={`${MONTHS[at(i)]}: ${money(v)}${i < past.length ? '' : ', if you change nothing'}`}><i style={{ height: `${Math.max(2, (v / max) * 100)}%` }} /></Hover>)}
      </div>
      <div className="mm" aria-hidden="true">{all.map((_, i) => <span key={i}>{MONTHS[at(i)][0]}</span>)}</div>
      <p className="rk-hint">{past.length ? 'The dark months have been. ' : ''}The pale ones are the year ahead, if you change nothing. The line is an ordinary place.</p>
    </div>
  );
}
/** Reasons with a number each: what it is on its face, and why when it is asked. */
export const Why = ({ xs, unit = '%' }: { xs: { t: string; n: number; tip: string }[]; unit?: string }) => <div className="rk-sum">{xs.map((x) => <div key={x.t} className={x.n < 0 ? 'neg' : ''}><Hover tip={x.tip}>{x.t}</Hover><span>{x.n > 0 ? '+' : x.n < 0 ? '\u2212' : ''}{Math.abs(x.n)}{unit}</span></div>)}</div>;
/** How many raids the licence has left in it. */
export function Licence({ marks, hits, years }: { marks: number; hits: number; years: number }) {
  return <p className="rk-hint"><Hover tip={`Each raid is marked on the licence, and City Hall counts the last ${years} years. At the ${['', 'first', 'second', 'third', 'fourth'][hits]} they take it away, and the shop with it.`}>The licence</Hover>: {marks === 0 ? 'nothing on it.' : <span className={marks >= hits - 1 ? 'blood' : ''}>{marks === 1 ? 'one mark' : `${marks} marks`} on it. {hits - marks === 1 ? 'The next one takes it.' : `${hits - marks} more would take it.`}</span>}</p>;
}

type Act = (a: HouseAct, key?: string, who?: number) => void;
interface P { h: InHandView; off: boolean; act: Act }
interface Rest { c?: CornerView; r?: RacketsView; p?: PlaceExtra }

// ---------------------------------------------------------------- tonight

function Tonight({ h, off, act, c, r, p, mine }: P & Rest & { mine: boolean }) {
  const { send, busy } = useSend('corner'), asks = r?.staff.filter((d) => d.flag) ?? [], room = p?.rooms.can.find((x) => x.k === p.rooms.now), locked = !!c?.locked;
  return (
    <>
      {asks.length > 0 && <Section title="Waiting on you" aside={`${asks.length}`}><Whos list={asks} cmd="racket" off={!!r?.locked} open /></Section>}
      {p?.theft && (
        <Section title="Somebody is stealing" tone="blood" aside={money(p.theft.n)} tip="Each clue is true of the thief, and there’ll be another every month. Go through the people who work there and see who is left. If you’re wrong, the one you accused won’t forget it, and it goes on.">
          <p className="rk-line">It has been short since {p.theft.since}. Whoever it is:</p>
          <ul className="clues">{p.theft.clues.map((x) => <li key={x}>{typo(x)}</li>)}</ul>
          <Whos list={p.theft.who} off={locked} />
        </Section>
      )}
      <div className="columns">
        <div>
          {p && c && <Section title="One big thing" aside={c.moved ? 'Done this month' : undefined} tip="Once a month there’s time for something big, over all of your places: a night behind the bar, a piece of work that an improvement has opened, or a new angle.">
            <Do list={[...(p.night ? [p.night] : []), ...p.works]} title={cap(p.name)} off={locked} />
            {!p.works.length && <Nothing>The racket’s own improvements each open something new to do here.</Nothing>}
          </Section>}
        </div>
        <div>
          {p && <Section title="The back room" aside={room ? undefined : `${money(p.rooms.cost)} to do up`}>
            <Seg label="What the back room is for" on={p.rooms.now} set={(k) => void send(`room.${k}:${p.id}`, 'The back room')} busy={busy || locked} list={p.rooms.can.map((x) => ({ k: x.k, l: x.label, tip: x.hint, off: p.rooms.bar && x.k !== p.rooms.now ? p.rooms.bar : undefined }))} />
            <p className="rk-hint">{typo(room ? room.hint : 'There’s a mop in it.')}</p>
          </Section>}
          {mine && <Section title="The competition" aside={h.tried ? `Not for ${h.tried}` : undefined} tip="Every other place in this neighbourhood that runs the same trade costs you 5% of the take, up to 15%. Deal with one and it stops counting for two years. It takes an hour of yours, and you can try once every two months.">
            {!h.against.length && <Nothing>Nobody else in the neighbourhood is in this trade.</Nothing>}
            {h.against.map((q) => <div key={q.id} className="rk-rival"><p className="rk-line"><b>{typo(cap(q.name))}</b>, {q.who}{q.done ? `. Out of your way for ${q.done}` : ''}.</p>
              {q.ways.length > 0 && <Deeds list={q.ways.map((x) => ({ key: x.key, label: x.label, hint: x.desc, tip: `About ${x.odds} in 100.`, hours: 1, price: x.cost, odds: chanceOf(x.odds / 100), off: off ? h.locked : x.off ?? (h.tried ? 'You’ve tried lately.' : undefined), go: () => act('rival', x.key) }))} />}</div>)}
          </Section>}
        </div>
      </div>
      {mine && h.nights.length > 0 && <Section title="A night on" aside={h.rest ? `Not for ${h.rest}` : undefined} tip="Something for one night. It takes an hour of yours, and the place needs two months before it can stand another. It goes by the best person there for it, you included, and by how many people already come.">
        <div className="rk-nights"><Deeds list={h.nights.map((n) => ({ key: n.key, label: n.label, hint: n.desc, tip: <><h5>{n.label}</h5><div><b>If it goes well.</b> {n.good}</div><div><b>If it doesn’t.</b> {n.bad}</div><div className="muted">It goes by {n.by}. About {n.odds} in 100.</div></>, hours: 1, price: n.cost, odds: chanceOf(n.odds / 100), off: off ? h.locked : h.shut ?? n.off ?? (h.rest ? 'It needs a rest first.' : undefined), go: () => act('night', n.key) }))} /></div>
      </Section>}
    </>
  );
}

// ---------------------------------------------------------------- how it's run

function Run({ h, off, act, c, p, r, mine, go }: P & Rest & { mine: boolean; go: (id: number) => void }) {
  const nav = useNav(), { send } = useSend('corner');
  const pace = async (value: string) => { const x = await sim.command<string>({ c: 'place', id: h.id, set: 'pace', value }); if (x) nav.toast(x); nav.refresh(); };
  const full = h.hands.used >= h.hands.max;
  return (
    <>
    <OnTheLine id={h.id} go={go} />
    <div className="columns">
      <div>
        <Section title="What it takes" aside={h.lines.length ? `${h.pct}% of an ordinary place` : 'like any other'}>
          {h.lines.length > 0 && <div className="rk-sum">
            <div><Hover tip="What a place of this size, in this trade and this neighbourhood, takes when somebody minds it and nobody does anything more. The head for money, the heat, the pace and the street are already in it.">An ordinary place</Hover><span>{money(h.base)}</span></div>
            {h.lines.map((l, i) => <div key={i} className={l.pct < 0 ? 'neg' : ''}><Hover tip={l.tip}>{l.label}</Hover><span>{pct(l.pct)}</span></div>)}
            <div className="all"><span>A month</span><span>{money(h.take)}</span></div>
          </div>}
          {mine && <Year h={h} />}
          {h.time && <p className="rk-hint"><Hover tip={`A place in hand is run closely enough to feel the time of year: ${h.time.n}% up in the good months and down in the bad ones. ${h.time.line}`}>The season</Hover>: good in {months(h.time.up)}. Slow in {months(h.time.down)}.</p>}
          <p className="rk-hint"><Hover tip="How much notice it draws against an ordinary place. Half of whatever a place makes above the ordinary comes back as heat, before the door, the beat cop and the pace.">Heat</Hover>: {h.heat}% of ordinary.</p>
        </Section>
        <Section title="Good neighbours" tip="A trade that goes with this one, run by the same crew or in hand as well, in this neighbourhood or the next. Each is worth 6% just for being near, up to three. Joined up in a supply line, it’s worth far more.">
          {h.links.map((l) => <p key={l.id} className="rk-line"><button type="button" className="plink" onClick={() => go(l.id)}>{typo(l.name)}</button>, {l.hood}. {l.line}.</p>)}
          {h.could.length > 0 && h.links.length < 3 ? <p className="rk-hint">It would go well with {h.could.map((x, i) => <span key={i}>{i > 0 ? ', ' : ''}<Hover tip={`${x.line}.`}>{x.label.toLowerCase()}</Hover></span>)}.</p> : !h.links.length && <Nothing>Nothing yet.</Nothing>}
        </Section>
        {p && <Section title="If somebody comes" aside={`${Math.round(p.ears.n * 100)} in 100 a month to hear of it`} tip="The chance each month that somebody notices when your place is being looked at. A takeover takes about three months to set up.">
          <div className="lg-two">
            <Gauge label="Hidden" n={p.manner.hidden * 10} tip="Quiet, low heat, a front. Rivals look past it." />
            <Gauge label="Tough" n={p.manner.tough * 10} tip="A steel door, people on it, a gun. Rivals think twice, and look at a weaker one of yours." />
            <Gauge label="Loved" n={p.manner.loved * 10} tip="Regulars, and a street that likes you. You are warned early, and people stand up for it." />
          </div>
          <p className="rk-hint">It would be {p.ears.who} who told you. {p.ears.missing.startsWith('Nobody') ? 'Put somebody on the pavement, and you’d hear sooner.' : p.ears.missing.startsWith('There') ? 'A boy on the roof would help.' : ''}</p>
        </Section>}
        {r?.venue?.run && <Settings v={r.venue} run={r.venue.run} pace={!mine} />}
      </div>
      <div>
        {!mine && <Section title={<T k="inhand">Take it in hand</T>} aside={`${h.hands.used} of ${h.hands.max} in hand`}>
          <p className="rk-line">{h.auto ? `${h.mgr?.ref.first ?? 'Somebody'} runs it, on your orders.` : h.mgr?.you ? 'It ticks over, and you mind it.' : 'It ticks over. Somebody minds it, and the money comes.'} Take it in hand and every choice about it is yours.</p>
          <Deeds list={[{ key: 'take', label: 'Take it in hand', off: h.locked ?? (full ? 'That’s as many as you can keep your eye on. Let one of them go first.' : undefined), go: () => act('take') }]} />
        </Section>}
        {mine && <Section title={<Hover tip={D_TIP}>What you say</Hover>}>
          <Choices head="How hard it’s run" tip="Condition and regulars are built slowly and spent quickly. Build, then squeeze, then build again." xs={h.paces} pick={(k) => void pace(k)} off={off} />
          <Choices head="How the trade is worked" tip="Every trade has a decent way and a hungry way. Changing over loses you 5 points of regulars, while people get used to it." xs={h.terms} pick={(k) => act('term', k)} off={off} />
          <Choices head="Who it’s for" tip="Changing it costs you some of the people you have." xs={h.crowd} pick={(k) => act('crowd', k)} off={off} />
          <Choices head="What goes back in" tip="A share of the take that goes into the till. Upkeep comes out of it first, and the rest is there for improvements." xs={h.back} pick={(k) => act('back', k)} off={off} />
          <Sub aside={`${h.sides.filter((x) => x.on).length} going`} tip="Small earners under the same roof. Have as many as you like. Starting one costs 2 points of regulars, and past the second, each one more drives off a few more every month.">On the side</Sub>
          {h.sides.map((x) => <div key={x.key} className={`rk-fit${x.on ? ' have' : ''}`}><Hover tip={x.hint}>{x.label}</Hover><span className="n">{x.d === 0 ? '' : x.on ? `Without it, ${signed(x.d)}` : signed(x.d)}</span><button type="button" className="btn" disabled={off} aria-pressed={x.on} onClick={() => act('side', x.key)}>{x.on ? 'Stop it' : 'Start it'}</button></div>)}
        </Section>}
        {h.orders.length > 0 && <Choices head={`Or leave it to ${h.mgr?.ref.first ?? 'somebody'}`} tip="It’s all seen to for you, out of the place’s own money. You get between 35% and 65% of the extra, by how good whoever minds it is, and it takes none of your attention." xs={h.orders} pick={(k) => act('orders', k)} off={off} />}
        {p && c && <Section title="Spend it" tone={p.bleed.on ? 'blood' : undefined} aside={p.bleed.on ? `Month ${p.bleed.on} of 6` : undefined}>
          <Deeds list={[{ key: 'bleed', label: p.bleed.on ? 'Stop, while there is something left' : 'Run it into the ground', hard: !p.bleed.on, off: c.locked ?? p.bleed.bar, hint: p.bleed.on ? 'They’re selling it out of the back. There’ll be nothing left before long, and then it burns.' : 'Order on its credit, sell it out of the back door, and pay nobody. It brings in more than twice as much for about five months. Then the place is gone, and the street remembers who did it.', go: () => send(`bleed:${p.id}`, cap(p.name)) }]} />
        </Section>}
      </div>
    </div>
    </>
  );
}

// ---------------------------------------------------------------- what's in it

type Fits = InHandView['fits'];
/** One family of improvements: the ones that are in first, then the ones that would be worth most. */
function Built({ g, h, off, act }: P & { g: InHandView['groups'][number] }) {
  const [sure, setSure] = useState<string>();
  const xs: Fits = h.fits.filter((f) => f.group === g.key).sort((a, b) => Number(b.grade > 0) - Number(a.grade > 0) || b.d - a.d);
  if (!xs.length) return null;
  return (
    <div className="rk-set">
      <Sub tip={g.hint}>{g.label}</Sub>
      {xs.map((f) => {
        const can = !f.idle && (!f.grade || f.over);
        return (
          <div key={f.key} className={`rk-fit${f.grade ? ' have' : ''}`}>
            <span><Hover tip={<><h5>{f.label}{f.grade > 1 ? `, grade ${f.grade}` : ''}</h5><div>{f.desc}</div>{f.next && <div><b>At grade {f.grade + 1}.</b> {f.next}</div>}</>}>{f.label}</Hover>{f.grade > 1 && <span className="tag">Grade {f.grade}</span>}
              <span className="rk-also">
                {can && <button type="button" className="plink" disabled={off} aria-pressed={f.goal} onClick={() => act('goal', f.key)}>{f.goal ? 'Stop saving' : 'Save for it'}</button>}
                {f.grade > 0 && <button type="button" className={`plink${sure === f.key ? ' blood' : ''}`} disabled={off} onBlur={() => setSure(undefined)} onClick={() => { if (sure !== f.key) { setSure(f.key); return; } setSure(undefined); act('strip', f.key); }}>{sure === f.key ? 'Yes, rip it out' : 'Rip it out'}</button>}
              </span></span>
            <span className="n">{f.idle ? 'No use to this trade' : f.grade && !f.over ? 'In' : <>{money(f.cost)}{f.d !== 0 && <small className={f.d < 0 ? 'neg' : ''}>{signed(f.d)}</small>}</>}</span>
            {can && <button type="button" className="btn" disabled={off || !!f.off} title={f.off} onClick={() => act('fit', f.key)}>{f.grade ? 'Do it over' : 'Put it in'}</button>}
          </div>
        );
      })}
    </div>
  );
}
function In({ h, off, act }: P) {
  const g = h.grow;
  return (
    <>
      <Section title="The till" aside={<>{money(h.till)}, of <Hover tip="What the place has put by for itself, out of what goes back in. It holds this much, or the price of whatever it is saving for if that’s more. Anything over is divided like the rest of the take.">{money(h.tillMost)}</Hover></>}>
        <p className="rk-line"><Hover tip="Paid out of the till every month before anything else. If the till can’t meet it, the place wears. Every grade past the third adds 6% to it.">Upkeep</Hover> is about {money(h.upkeep)} a month. {h.goal ? <>It’s saving for {low(h.goal.label)}, {money(h.goal.cost)}, and buys it by itself the month it can.</> : <>It isn’t <Hover tip="Pick one thing with Save for it. The till keeps back enough, and buys it the month it can without asking you.">saving</Hover> for anything.</>}{h.crowded > 0 && <> <Hover tip="Each improvement past the third makes the next new one 8% dearer to put in. Doing one over is not affected.">It’s getting crowded</Hover>: anything new costs {h.crowded}% more.</>}</p>
      </Section>
      <Section title="Built into it" aside={`${h.fits.filter((f) => f.grade).length} in`} tip="There is no limit to what can go in, or to how often each thing can be done over. The second time adds half as much again as the first, the third time a third, and each time costs 1.7 times the last. A place with a lot in it costs more to add to and more to keep up. The till pays first and your pocket pays the rest. If the place is taken, all of it goes with it.">
        <div className="rk-built">{h.groups.map((x) => <Built key={x.key} g={x} h={h} off={off} act={act} />)}</div>
        {g && <Deeds list={[{ key: 'grow', label: 'Knock through into next door', hint: `It takes more and has room for one more at a post. It’s shut for ${g.days} days while the wall comes down.`, tip: `It has to be at ${g.needs.cond} for condition and ${g.needs.reg} for regulars first.`, price: g.cost, off: h.locked ?? g.off, go: () => act('grow') }, { key: 'goal', label: h.goal?.key === 'grow' ? 'Stop saving for next door' : 'Save for next door', off: h.locked, go: () => act('goal', 'grow') }]} />}
      </Section>
    </>
  );
}

// ---------------------------------------------------------------- the people

function Posts({ h, off, act }: P) {
  const [open, setOpen] = useState<string>();
  return (
    <Section title="At their posts" aside={`Room for ${h.postRoom}`} tip={<>People who stand in the place all month. One of your crew is paid 3% of the take, and a <T k="connected">connected guy</T> 2%. Each gets better at the post by standing there. A bigger place has room for more, and so does the flat upstairs.</>}>
      {h.posts.map((x) => {
        const w = x.who, on = open === x.key, can = !off && x.open && x.men.length > 0;
        const turn = <button type="button" className="plink" disabled={off} aria-expanded={on} onClick={() => setOpen(on ? undefined : x.key)}>{on ? 'Leave it' : w ? 'Change' : 'Put somebody there'}</button>;
        return (
          <div key={x.key} className="rk-post">
            <Sub tip={x.hint} aside={!w && (can ? turn : !x.open ? 'No room' : 'Nobody is free, or willing')}>{x.label}</Sub>
            {w && <PersonRow p={w.ref} note={w.out ? 'away' : w.conn ? <T k="connected">connected guy</T> : w.long ? <Hover tip="One of the outfit will fill in, but a post is not a place of his own. An ambitious one has had enough in six months, most in a year, and a contented one never.">wants a place of his own</Hover> : 'one of the crew'} end={`${cap(x.word)} ${w.n}`}
              line={<><Hover tip={<>Standing at a post teaches what the post asks for: up to {w.most} points in all, and never past 14 before nature is added. A hard worker learns faster and a lazy one slower.</>}>Learning</Hover>: {w.next === undefined ? 'as good as it gets' : `${w.next}% to ${x.word} ${w.n + 1}`}{w.gained ? `, ${w.gained} gained` : ''}{w.lessons ? `. Lessons for ${w.lessons}` : ''}.</>}>
              <span className="rk-also">{turn}
                {!w.lessons && w.next !== undefined && <Hover className="plain-tip" tip={<>{w.off ?? (w.teacher ? `${w.teacher} does the teaching.` : '')} It takes somebody of yours who is at least 3 points better at it. Four months of lessons, at four times the usual speed. The till pays first.</>}><button type="button" className="plink" disabled={off || !!w.off} onClick={() => act('teach', x.key)}>Have them taught, {money(w.cost)}</button></Hover>}
                <button type="button" className="plink" disabled={off} onClick={() => act('post', x.key)}>Send home</button></span>
            </PersonRow>}
            {on && <PickPeople label={x.label} list={x.men.map((m) => ({ p: m.ref, note: m.conn ?? 'your crew', line: `${cap(x.word)} ${m.n}`, end: !m.d ? undefined : signed(m.d) }))} onPick={(id) => { setOpen(undefined); act('post', x.key, id); }} />}
          </div>
        );
      })}
      {h.refused.length > 0 && <p className="rk-hint"><Hover tip="Good people for the work who won’t do it. It depends on whether they need the money, what sort of person they are, the trade, the police outside, and what the street thinks of your outfit. They may think again in a year or two.">Said no</Hover>: {h.refused.map((x, i) => <span key={x.ref.id}>{i ? ' ' : ''}<Name p={x.ref} quiet />{': '}{x.why}.</span>)}</p>}
    </Section>
  );
}
function Pit({ r, id }: { r: RacketsView; id: number }) {
  const { send } = useSend('racket'), [open, setOpen] = useState(false), pit = r.pit!;
  return (
    <Section title="Who runs it" aside={pit.who ? <T k="pitboss">Pit boss</T> : pit.mine ? 'You' : 'Your crew'}>
      {pit.who ? <PersonRow p={pit.who} line={pit.line} /> : <p className="rk-line">{typo(pit.line)}</p>}
      <span className="rk-also">
        {pit.mine && !pit.bar && (pit.can.length > 0 ? <button type="button" className="plink" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Leave it' : pit.who ? 'Change' : <>Find it a pit boss, for {money(pit.wage)} a month</>}</button> : !pit.who && <Nothing>Nobody round there would run it for you.</Nothing>)}
        {pit.mine && !pit.bar && pit.who && <button type="button" className="plink" onClick={() => void send(`pitboss:${id}`, 'Who runs it')}>Run it yourself</button>}
        {!pit.mine && !r.locked && <button type="button" className="plink" onClick={() => void send(`mine:${id}`, 'Yours to mind')}>Mind it yourself</button>}
      </span>
      {pit.bar && pit.mine && <p className="rk-hint">{typo(pit.bar)}</p>}
      {open && <PickPeople label="Who could run it" list={pit.can.map((x) => ({ p: x.ref, note: x.as, line: `Head for money ${x.n}` }))} onPick={(who) => { setOpen(false); void send(`pitboss:${id}`, 'Who runs it', String(who)); }} />}
    </Section>
  );
}
function People({ h, off, act, c, r, p, mine }: P & Rest & { mine: boolean }) {
  const locked = !!c?.locked, m = h.mgr;
  return (
    <>
      <div className="columns">
        <div>
          {r?.pit ? <Pit r={r} id={h.id} /> : <Section title="Who runs it">{m ? <PersonRow p={m.ref} line={`${m.word} at running a house.`} /> : <Nothing>Nobody minds it.</Nothing>}</Section>}
          {m && <p className="rk-hint"><T k="steward">Running a house</T>: {low(m.word)}{m.next !== undefined ? `, ${m.xp} of the ${m.next} months it takes to get better` : ''}. {m.way && <TraitChip k={m.way} />}</p>}
          {mine && <Posts h={h} off={off} act={act} />}
        </div>
        <div>
          {mine && h.names && <Names key={h.id} v={h.names} refs={h.nameRefs} off={off} act={(k) => act('name', k)} />}
          {p?.owner && <Section title="The name over the door"><Who d={{ ...p.owner, house: '' }} off={locked} /></Section>}
        </div>
      </div>
      {!!r?.staff.length && <Section title="Who works there" aside={`${r.staff.length}`}><Whos list={r.staff} cmd="racket" off={!!r.locked} /></Section>}
      {p && (p.regs.length > 0 || p.round.length > 0) && <>
        {p.regs.length > 0 && <Section title="In too often" aside={`${p.regs.length}`} tip="A judge who plays cards, a policeman who drinks, a clerk with a tab. They turn up at a place that is in hand and doing well, and in time they owe you something."><Whos list={p.regs} off={locked} /></Section>}
        {p.round.length > 0 && <Section title="Could be talked round" aside={`${p.round.length}`} tip="They’d be good at it, and they’ve said no. Win them round and they’d say yes to a post for about three years."><Whos list={p.round} off={locked} /></Section>}
      </>}
    </>
  );
}

// ---------------------------------------------------------------- out front, and what it could be

/** The shop in front of it: what it hides, who comes, and how it is run. Or what could be put there. */
function OutFront({ h, off, act }: P) {
  const f = h.front, n = f.now;
  if (!n) return (
    <Section title={<T k="realfront">A real shop in front</T>}>
      <p className="rk-line">Somebody with a clean name keeps it, and people come in for what’s in the window. It pays its own way in clean money, and it hides what goes on behind it. It’s also the first thing that the police would walk through.</p>
      <div className="rk-nights"><Deeds list={f.could.map((x) => ({ key: x.key, label: x.label, hint: x.hint, price: f.cost, off: h.locked ?? f.bar, go: () => act('shop', x.key) }))} /></div>
    </Section>
  );
  return (
    <div className="columns">
      <div>
        <Section title={<T k="realfront">The shop</T>} aside={n.label}>
          {h.frontKeeper ? <PersonRow p={h.frontKeeper} line="Behind the counter." /> : <Nothing>Nobody is behind the counter.</Nothing>}
          <p className="rk-line"><Hover tip="How many households buy there, of the ones who could.">Households</Hover>: {n.custom} of {n.seats}. {n.net !== undefined && `It made ${money(n.net)} last month, `}<Hover tip="What a month would come to when people are used to things as they are. It’s clean, and it’s yours.">{n.net !== undefined ? 'and it’s heading for' : 'It’s heading for'}</Hover> {money(n.next)}.</p>
          <Level label="What they say about it" now={n.name} plain={40} tip="It comes slowly, by itself, and a raid takes a good piece of it in one night. A good name brings people in, and it makes the back harder to believe." />
          <Licence marks={n.marks} hits={n.hits} years={n.years} />
          <Choices head="How the shop is run" tip="Any trade can be run three ways, and each brings different people. The figure is a month’s clean money, once they’re used to it." xs={n.ways} pick={(k) => act('shopway', k)} off={off} />
          <Deeds list={[{ key: 'shut', label: 'Shut the shop', hard: true, off: h.locked, go: () => act('shopshut') }]} />
        </Section>
      </div>
      <div>
        <Section title="What it hides" aside={`${n.hidden}%`} tip="A share of the notice that the back would have drawn without it. The figure for heat has it in already."><Why xs={n.cover} /></Section>
        <Section title="Why people come" tip="Shares of the households that could buy there."><Why xs={n.draws} /></Section>
      </div>
    </div>
  );
}
function CouldBe({ h, p, mine }: { h: InHandView; p?: PlaceExtra; mine: boolean }) {
  return (
    <div className="columns">
      <Section title="What it could be" aside={h.known?.label} tip="The right trade, the right people, the right hands and the right room, all at once. A place answers to the best one it fits, and loses it the month something is missing.">
        {h.known ? <p className="rk-line">{typo(h.known.hint)}</p> : mine && <p className="rk-hint"><Hover tip={`Keep condition and regulars both at ${h.needs.cond} or better for ${h.needs.months} months running, and people start to say something about the place. You choose what.`}>A name</Hover>: {h.best ? `${h.best} of ${h.needs.months} months.` : 'nobody says anything about it yet.'}</p>}
        {h.specs.map((s) => <div key={s.key} className={`rk-spec${s.on ? ' on' : ''}`}><Hover tip={s.desc}>{s.label}</Hover>{s.on && <span className="tag">It is one</span>}<ul>{s.needs.map((n, i) => <li key={i} className={n.ok ? 'ok' : ''}><span className="sr">{n.ok ? 'Done: ' : 'Still to do: '}</span>{n.label}</li>)}</ul></div>)}
        {!h.specs.length && <Nothing>It is what it is.</Nothing>}
      </Section>
      <Section title="Its story">{h.log.length || p?.story.length ? <Past rows={[...h.log.map((l) => ({ d: l.date, t: l.t })), ...(p?.story ?? [])]} /> : <Nothing>It hasn’t got one yet.</Nothing>}</Section>
    </div>
  );
}

// ---------------------------------------------------------------- the sheet

type Tab = 'tonight' | 'run' | 'build' | 'men' | 'front' | 'be';
export function RacketSheet({ id: first, at, onClose }: { id: number; at?: Tab; onClose: () => void }) {
  const nav = useNav(), [id, setId] = useState(first), [tab, setTab] = useState<Tab>(at ?? 'tonight');
  const h = useQuery<InHandView | undefined>({ q: 'inhand', id }), rs = useQuery<RacketsView>({ q: 'rackets', id }), c = useQuery<CornerView>({ q: 'corner', venue: id });
  const act: Act = async (a, key, who) => { const r = await sim.command<string>({ c: 'house', id, act: a, key, who }); if (r) nav.toast(r); nav.refresh(); };
  if (!h || h.id !== id) return <Sheet size="l" kicker="The racket" label="A racket" onClose={onClose}><Loading what="Going round the back" /></Sheet>;
  const mine = h.on && !h.auto, off = !!h.locked, p = c?.place?.id === id ? c.place : undefined, r = rs?.id === id ? rs : undefined, all = { h, off, act, c, r, p };
  const asks = r?.staff.filter((d) => d.flag).length ?? 0;
  const tonight = !!p || asks > 0 || mine, now: Tab = tab === 'tonight' && !tonight ? 'run' : tab;
  return (
    <Sheet size="l" tall kicker="The racket" aside={['', 'Small', 'Fair-sized', 'As big as they come'][h.tier]} title={cap(h.name)} beside={h.hood} onClose={onClose}
      foot={h.on ? <Foot say={<T k="inhand">{h.hands.used} of {h.hands.max} in hand</T>}><button type="button" className="btn" disabled={off} onClick={() => act('leave')}>Let it tick over</button></Foot> : undefined}>
      <div className="rk-head">
        <div className="rk-take"><b>{money(h.take)}</b><span>a month from <Hover tip={h.told}>{low(h.racket)}</Hover></span></div>
        <Level label="Condition" now={h.cond} then={mine ? h.trend.cond : undefined} plain={50} tip="The walls, the stock and the plumbing. It wears every month, faster when the place is squeezed, and is mended by what goes back in. Every 10 points above or below 50 are worth 5% of the take." />
        <Level label={h.regLabel} now={h.reg} then={mine ? h.trend.reg : undefined} plain={40} tip="The people who come back without being asked. They come slowly and go quickly. A squeeze drives them off. Every 10 points above or below 40 are worth 5% of the take." />
      </div>
      {h.locked && <Notice>{h.locked}</Notice>}
      {h.shut && <Notice>{h.shut}</Notice>}
      <Tabs<Tab> label="The racket" on={now} set={setTab} list={[...(tonight ? [{ key: 'tonight' as const, label: 'Tonight', n: asks + (p?.theft ? 1 : 0), soon: !!p?.theft }] : []), { key: 'run', label: 'How it’s run' }, ...(mine ? [{ key: 'build' as const, label: 'What’s in it' }] : []), { key: 'men', label: 'People' }, ...(mine ? [{ key: 'front' as const, label: 'Out front' }] : []), { key: 'be', label: 'What it could be' }]} />
      {now === 'tonight' && <Tonight {...all} mine={mine} />}
      {now === 'run' && <Run {...all} mine={mine} go={(n) => setId(n)} />}
      {now === 'build' && <In h={h} off={off} act={act} />}
      {now === 'men' && <People {...all} mine={mine} />}
      {now === 'front' && <OutFront h={h} off={off} act={act} />}
      {now === 'be' && <CouldBe h={h} p={p} mine={mine} />}
      {c?.night && nav.screen !== 'rackets' && <NightCard n={c.night} />}
    </Sheet>
  );
}

/** One word to every man who minds a place. */
export function Orders({ h }: { h: HousesView }) {
  const nav = useNav(), standing = h.orders.some((x) => x.on);
  const orders = async (key?: string) => { const r = await sim.command<string>({ c: 'orders', key }); if (r) nav.toast(r); nav.refresh(); };
  return (
    <div className="rk-orders">
      <Choices head="One order to everybody who minds a place" tip="Each of them runs the place from now on, out of its own money, and so does the next one who gets a place. Places you have in hand are left alone." xs={h.orders} pick={(k) => void orders(k)} />
      {standing && <button type="button" className="plink" onClick={() => void orders()}>Call it off</button>}
    </div>
  );
}
