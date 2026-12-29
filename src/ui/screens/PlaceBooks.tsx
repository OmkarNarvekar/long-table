// The books of one place: what it takes and why, what each choice would be worth a year from now, and leaving it to the man who
// minds it. And the ledger's list of every place that is, or could be, in hand. The sums are all in sim/house.ts.
import { useState, type ReactNode } from 'react';
import type { HouseAct } from '../../sim/house';
import type { HousesView, InHandView } from '../../sim/viewtypes';
import { Hover, Loading, money, PersonLink, Sheet, T, TraitChip, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { Names } from './Names';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const months = (ms: number[]) => ms.map((m) => MONTHS[m]).join(', ');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const signed = (n: number) => (n > 0 ? `+$${n.toLocaleString()}` : n < 0 ? `less $${Math.abs(n).toLocaleString()}` : 'no change');
const pct = (n: number) => `${n > 0 ? '+' : n < 0 ? '\u2212' : ''}${Math.abs(n)}%`;
const D_TIP = 'The figure on each choice is what it would change in a month\'s money, about a year from now, if nothing else changed. What goes back in and what the men at the posts are paid have already come off it. It is the place\'s money, and it is divided like the rest: your own share of it is smaller.';

interface Choice { key: string | number; label: string; hint: string; on: boolean; d?: number }
/** A row of choices: what each would be worth on its face, all of them explained on the heading, and the one that stands underneath. */
export function Choices({ head, tip, xs, pick, off }: { head: string; tip: string; xs: Choice[]; pick: (k: string) => void; off?: boolean }) {
  const on = xs.find((x) => x.on);
  return (
    <div className="hs-set">
      <div className="hs-h"><Hover tip={<><h5>{head}</h5><div>{tip}</div>{xs.map((x) => <div key={x.key} className="small" style={{ marginTop: 4 }}><b>{x.label}.</b> {x.hint}</div>)}</>}><span>{head}</span></Hover></div>
      <div className="hs-seg" role="group" aria-label={head}>
        {xs.map((x) => (
          <button key={x.key} type="button" className="btn" aria-pressed={x.on} disabled={off} onClick={() => { if (!x.on) pick(String(x.key)); }}>
            <span>{x.label}</span>{x.d !== undefined && <span className={`d${x.d < 0 ? ' neg' : ''}`}>{x.on ? 'now' : signed(x.d)}</span>}
          </button>
        ))}
      </div>
      {on && <div className="small muted">{on.hint}</div>}
    </div>
  );
}
/** Nought to a hundred, with a mark for the ordinary place and another for where it is heading. */
export function Level({ label, tip, now, then, plain }: { label: string; tip: ReactNode; now: number; then?: number; plain: number }) {
  return (
    <div className="hs-level">
      <Hover tip={tip}><span>{label}</span></Hover>
      <span className="track" role="img" aria-label={`${label} ${now} of 100${then === undefined ? '' : `, heading for ${then}`}`}>
        <i className="fill" style={{ width: `${now}%` }} /><i className="plain" style={{ left: `${plain}%` }} />{then !== undefined && <i className="then" style={{ left: `${then}%` }} />}
      </span>
      <span className="num">{now}{then !== undefined && Math.abs(then - now) >= 2 && <span className={then < now ? 'blood' : 'muted'}> {then > now ? 'rising to' : 'falling to'} {then}</span>}</span>
    </div>
  );
}
function Year({ h }: { h: InHandView }) {
  const past = h.past.slice(-12), all = [...past, ...h.year], max = Math.max(1, h.base, ...all);
  const at = (i: number) => (((h.month - past.length + i) % 12) + 12) % 12;
  return (
    <div className="hs-year">
      <div className="bars" role="img" aria-label={`The year ahead: from ${money(Math.min(...h.year))} to ${money(Math.max(...h.year))} a month`}>
        <i className="line" style={{ bottom: `${(h.base / max) * 100}%` }} />
        {all.map((v, i) => <span key={i} className={i < past.length ? 'was' : 'next'}><i style={{ height: `${Math.max(2, (v / max) * 100)}%` }} /></span>)}
      </div>
      <div className="mm" aria-hidden="true">{all.map((_, i) => <span key={i}>{MONTHS[at(i)][0]}</span>)}</div>
      <div className="small muted">{past.length ? `Dark bars came in. Pale ones are the year ahead, if you change nothing.` : 'The year ahead, if you change nothing.'} The line is what an ordinary place like it takes.</div>
    </div>
  );
}

type Fits = InHandView['fits'];
/** One family of improvements: the ones that are in first, then the ones that would be worth most. */
function Built({ g, h, off, act }: { g: InHandView['groups'][number]; h: InHandView; off: boolean; act: (a: HouseAct, key?: string) => void }) {
  const [sure, setSure] = useState<string>();
  const xs: Fits = h.fits.filter((f) => f.group === g.key).sort((a, b) => Number(b.grade > 0) - Number(a.grade > 0) || b.d - a.d);
  if (!xs.length) return null;
  return (
    <div className="hs-set">
      <div className="hs-h"><Hover tip={g.hint}><span>{g.label}</span></Hover></div>
      {xs.map((f) => (
        <div key={f.key} className={`hs-fit${f.grade ? ' have' : ''}`}>
          <span><Hover tip={<><h5>{f.label}{f.grade > 1 ? `, grade ${f.grade}` : ''}</h5><div>{f.desc}</div>{f.next && <div className="small" style={{ marginTop: 4 }}><b>At grade {f.grade + 1}.</b> {f.next}</div>}</>}><span>{f.label}</span></Hover>{f.grade > 1 && <span className="tag">Grade {f.grade}</span>}</span>
          <span className="small muted">{f.idle ? 'No use to this trade' : f.grade && !f.over ? 'In' : `${money(f.cost)} \u00b7 ${signed(f.d)}`}</span>
          <span className="hs-do">
            {!f.idle && (!f.grade || f.over) && <button type="button" className="btn" disabled={off || !!f.off} onClick={() => act('fit', f.key)}>{f.grade ? 'Do it over' : 'Put in'}</button>}
            {!f.idle && (!f.grade || f.over) && <button type="button" className="plink small" disabled={off} aria-pressed={f.goal} onClick={() => act('goal', f.key)}>{f.goal ? 'Stop saving' : 'Save for it'}</button>}
            {f.grade > 0 && (sure === f.key ? <button type="button" className="plink small blood" onClick={() => { setSure(undefined); act('strip', f.key); }}>Yes, rip it out</button> : <button type="button" className="plink small" disabled={off} onClick={() => setSure(f.key)}>Rip out</button>)}
          </span>
        </div>
      ))}
    </div>
  );
}
/** Reasons with a number each: what it is on its face, and why when it is asked. */
export const Why = ({ xs, unit = '%' }: { xs: { t: string; n: number; tip: string }[]; unit?: string }) => <div className="hs-sum">{xs.map((x) => <div key={x.t} className={x.n < 0 ? 'neg' : ''}><Hover tip={x.tip}><span>{x.t}</span></Hover><span>{x.n > 0 ? '+' : x.n < 0 ? '\u2212' : ''}{Math.abs(x.n)}{unit}</span></div>)}</div>;
/** How many raids the licence has left in it. */
export function Licence({ marks, hits, years }: { marks: number; hits: number; years: number }) {
  return <p className="small"><Hover tip={`Each raid is marked on the licence, and City Hall counts the last ${years} years. At the ${['', 'first', 'second', 'third', 'fourth'][hits]} they take it away, and the shop with it.`}><span>The licence</span></Hover>: {marks === 0 ? 'nothing on it.' : <span className={marks >= hits - 1 ? 'blood' : ''}>{marks === 1 ? 'one mark' : `${marks} marks`} on it. {hits - marks === 1 ? 'The next one takes it.' : `${hits - marks} more would take it.`}</span>}</p>;
}
/** The shop in front of it: what it hides, who comes, and how it is run. Or what could be put there. */
function OutFront({ h, off, act }: { h: InHandView; off: boolean; act: (a: HouseAct, key?: string) => void }) {
  const f = h.front, n = f.now, [sure, setSure] = useState(false);
  if (!n) return (
    <>
      <div className="tab-label"><span><T k="realfront">A REAL SHOP IN FRONT</T></span><span>{f.could.length ? money(f.cost) : ''}</span></div>
      <p className="small">Somebody with a clean name keeps it, and people come in for what's in the window. It pays its own way in clean money, and it hides what goes on behind it. It's also the first thing that the police would walk through.</p>
      {f.bar && <p className="small muted">{f.bar}</p>}
      {f.could.map((x) => <div key={x.key} className="hs-fit"><Hover tip={x.hint}><span>{x.label}</span></Hover><span className="hs-do"><button type="button" className="btn" disabled={off || !!f.bar} onClick={() => act('shop', x.key)}>Open it</button></span></div>)}
    </>
  );
  return (
    <>
      <div className="tab-label"><span><T k="realfront">OUT FRONT</T></span><span>{n.label}</span></div>
      <p className="small">{h.frontKeeper ? <><PersonLink p={h.frontKeeper} /> keeps it.</> : 'Nobody is behind the counter.'} <Hover tip="How many households buy there, of the ones who could."><span>Households</span></Hover>: {n.custom} of {n.seats}. {n.net !== undefined && <>It made <b>{money(n.net)}</b> last month, </>}<Hover tip="What a month would come to when people are used to things as they are. It's clean, and it's yours."><span>and it's heading for</span></Hover> {money(n.next)}.</p>
      <Level label="What they say about it" now={n.name} plain={40} tip="Out of 100. It comes slowly, by itself, and a raid takes a good piece of it in one night. A good name brings people in, and it makes the back harder to believe." />
      <Licence marks={n.marks} hits={n.hits} years={n.years} />
      <div className="tab-label"><span><Hover tip="A share of the attention that the back would have drawn without it. The figure for heat in the books has it in already.">WHAT IT HIDES</Hover></span><span>{n.hidden}%</span></div>
      <Why xs={n.cover} />
      <div className="tab-label"><span><Hover tip="Shares of the households that could buy there.">WHY PEOPLE COME, AND WHY THEY DON'T</Hover></span></div>
      <Why xs={n.draws} />
      <Choices head="How the shop is run" tip="Any trade can be run three ways, and each brings different people. The figure is a month's clean money, once they're used to it." xs={n.ways} pick={(k) => act('shopway', k)} off={off} />
      {sure ? <button type="button" className="plink small blood" onClick={() => { setSure(false); act('shopshut'); }}>Yes, shut the shop</button> : <button type="button" className="plink small" disabled={off} onClick={() => setSure(true)}>Shut the shop</button>}
    </>
  );
}
const TABS = [['run', 'How it\'s run'], ['build', 'What\'s in it'], ['names', 'Who pays'], ['front', 'Out front'], ['men', 'The men'], ['street', 'The street'], ['be', 'What it could be']] as const;
type Tab = typeof TABS[number][0];

export function HouseSheet({ id, onClose }: { id: number; onClose: () => void }) {
  return <Sheet><div className="veil" role="dialog" aria-modal="true" aria-labelledby="house-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}><Books id={id} onClose={onClose} /></div></Sheet>;
}
/** The books of one place: in a letter over the page, or set into the Rackets page itself, where `onPick` turns to another of them. */
export function Books({ id: first, onClose, onPick }: { id: number; onClose?: () => void; onPick?: (id: number) => void }) {
  const nav = useNav();
  const [id, setId] = useState(first);
  const [said, setSaid] = useState<string>();
  const [tab, setTab] = useState<Tab>('run');
  const h = useQuery<InHandView | undefined>({ q: 'inhand', id });
  const act = async (a: HouseAct, key?: string, who?: number) => {
    const r = await sim.command<string>({ c: 'house', id, act: a, key, who });
    setSaid(r || undefined); nav.refresh();
  };
  const pace = async (value: string) => { const r = await sim.command<string>({ c: 'place', id, set: 'pace', value }); setSaid(r || undefined); nav.refresh(); };
  const go = (n: number) => { setSaid(undefined); if (onPick) onPick(n); else setId(n); };
  const mine = !!h?.on && !h.auto, off = !!h?.locked;
  return (
      <div className={onClose ? 'letter plan house' : 'house books-in'}>
        {onClose && <div className="stamp"><span>{mine ? 'IN HAND' : 'THE BOOKS'}</span><span>{sim.latest?.dateLong}</span></div>}
        {!h || h.id !== id ? <Loading what="Fetching the books" /> : (
          <><div className="plan-body">
            {onClose && <h2 id="house-title">{cap(h.name)}</h2>}
            <p className="ink2"><Hover tip={h.told}>{cap(h.racket)}</Hover>, {h.hood}. {['', 'A small place.', 'A fair-sized place.', 'As big as they come.'][h.tier]} {h.known && <>Known <Hover tip={h.known.hint}><span>{h.known.label.charAt(0).toLowerCase() + h.known.label.slice(1)}</span></Hover>.</>}</p>
            {h.locked && <p className="notice">{h.locked}</p>}
            {h.shut && <p className="notice">{h.shut}</p>}
            {said && <p className="notice" role="status">{said}</p>}
            <div className="plan-grid">
              <div>
                <div className="tab-label"><span>WHAT IT TAKES</span></div>
                <div className="hs-take"><span className="big">{money(h.take)}</span> <span className="muted">a month, {h.pct}% of an ordinary place</span></div>
                <div className="hs-sum">
                  <div><Hover tip="What a place of this size, in this trade and this neighbourhood, takes when a man minds it and nobody does anything more. His head for money, the heat, the pace and the street are already in it."><span>An ordinary place</span></Hover><span>{money(h.base)}</span></div>
                  {h.lines.map((l, i) => <div key={i} className={l.pct < 0 ? 'neg' : ''}><Hover tip={l.tip}><span>{l.label}</span></Hover><span>{pct(l.pct)}</span></div>)}
                  <div><Hover tip="How much notice it draws against an ordinary place. Half of whatever a place makes above the ordinary comes back as heat, before the door, the beat cop and the pace."><span>Heat it draws</span></Hover><span>{h.heat}% of ordinary</span></div>
                </div>
                <Level label="Condition" now={h.cond} then={mine ? h.trend.cond : undefined} plain={50} tip={<>The walls, the stock and the plumbing. It wears every month, faster when the place is squeezed, and is mended by what goes back in. Every 10 points above or below 50 are worth 5% of the take.</>} />
                <Level label={h.regLabel} now={h.reg} then={mine ? h.trend.reg : undefined} plain={40} tip={<>The people who come back without being asked. They come slowly and go quickly. A squeeze drives them off. Every 10 points above or below 40 are worth 5% of the take.</>} />
                {mine && <Year h={h} />}
                {h.time && <p className="small"><Hover tip={`A place in hand is run closely enough to feel the time of year: ${h.time.n}% up in the good months and down in the bad ones.`}><span>The season</span></Hover>: good in {months(h.time.up)}. Slow in {months(h.time.down)}. <span className="muted">{h.time.line}</span></p>}

                <div className="tab-label"><span><T k="steward">WHO RUNS IT</T></span></div>
                {h.mgr ? <p className="small">{h.mgr.you ? 'You mind it yourself' : `${h.mgr.ref.first} ${h.mgr.ref.last} ${h.mgr.pit ? 'runs it for you' : 'minds it'}`}. {h.mgr.word} at running a house{h.mgr.next !== undefined ? ` (${h.mgr.xp} of the ${h.mgr.next} months it takes to get better)` : ''}. {h.mgr.way && <TraitChip k={h.mgr.way} />}</p> : <p className="small blood">Nobody minds it.</p>}

                <div className="tab-label"><span><Hover tip="A trade that goes with this one, run by the same crew or in hand as well, in this neighbourhood or the next. Each is worth 6%, up to three.">WHAT FEEDS IT</Hover></span></div>
                {h.links.map((l) => <p key={l.id} className="small"><button type="button" className="plink" onClick={() => go(l.id)}>{l.name}</button>, {l.hood}. <span className="muted">{l.line}.</span></p>)}
                {!h.links.length && <p className="small muted">Nothing yet.</p>}
                {h.could.length > 0 && h.links.length < 3 && <p className="small muted">It would go well with {h.could.map((x, i) => <span key={i}>{i > 0 ? ', ' : ''}<Hover tip={`${x.line}.`}><span>{x.label.toLowerCase()}</span></Hover></span>)}.</p>}
                {h.log.length > 0 && <>
                  <div className="tab-label"><span><Hover tip="The last few things that were done to the place while you had it.">WHAT HAS BEEN DONE</Hover></span></div>
                  {h.log.map((l, i) => <p key={i} className="small hs-log"><span className="muted">{l.date}.</span> {l.t}</p>)}
                </>}
              </div>

              <div>
                {!mine && (
                  <>
                    <div className="tab-label"><span><T k="inhand">TAKE IT IN HAND</T></span></div>
                    <p className="small">{h.auto ? `${h.mgr?.ref.first ?? 'He'} runs it, on your orders.` : h.mgr?.you ? 'It ticks over, and you mind it.' : 'It ticks over. A man minds it and the money comes.'} Take it in hand and every choice about it is yours. You have {h.hands.used} of {h.hands.max} in hand.</p>
                    <button type="button" className="btn primary" disabled={off || h.hands.used >= h.hands.max} onClick={() => act('take')}>Take it in hand</button>
                    {h.hands.used >= h.hands.max && !off && <p className="small muted">That is as many as you can keep your eye on. Let one of them go first.</p>}
                  </>
                )}
                {mine && (
                  <div className="hs-tabs" role="tablist" aria-label="The books">
                    {TABS.filter(([k]) => k !== 'names' || h.names).map(([k, l]) => <button key={k} type="button" role="tab" className="btn" aria-selected={tab === k} onClick={() => setTab(k)}>{k === 'names' && h.names?.kind === 'loans' ? 'Who owes' : l}</button>)}
                  </div>
                )}
                {mine && tab === 'run' && (
                  <>
                    <div className="tab-label"><span><Hover tip={D_TIP}>WHAT YOU SAY</Hover></span></div>
                    <Choices head="How hard it is run" tip="Condition and custom are built slowly and spent quickly. Build, then squeeze, then build again." xs={h.paces} pick={pace} off={off} />
                    <Choices head="How the trade is worked" tip="Every trade has a decent way and a hungry way. Changing over loses you 5 points of custom, while people get used to it." xs={h.terms} pick={(k) => act('term', k)} off={off} />
                    <Choices head="Who it's for" tip="Changing it costs you some of the people you have." xs={h.crowd} pick={(k) => act('crowd', k)} off={off} />
                    <Choices head="What goes back in" tip="A share of the take that goes into the till. Upkeep comes out of it first, and the rest is there for improvements." xs={h.back} pick={(k) => act('back', k)} off={off} />
                    <div className="tab-label"><span><Hover tip="Small earners under the same roof. Have as many as you like. Starting one costs 2 points of custom, and past the second, each one more drives off a little custom every month.">ON THE SIDE</Hover></span><span>{h.sides.filter((x) => x.on).length} going</span></div>
                    {h.sides.map((x) => (
                      <div key={x.key} className={`hs-fit${x.on ? ' have' : ''}`}>
                        <Hover tip={x.hint}><span>{x.label}</span></Hover>
                        <span className="small muted">{x.on ? `without it, ${signed(x.d)}` : signed(x.d)}</span>
                        <span className="hs-do"><button type="button" className="btn" disabled={off} aria-pressed={x.on} onClick={() => act('side', x.key)}>{x.on ? 'Stop it' : 'Start it'}</button></span>
                      </div>
                    ))}
                  </>
                )}
                {mine && tab === 'build' && (
                  <>
                    <div className="tab-label"><span><Hover tip={<>There is no limit to what can go in, or to how often each thing can be done over. The second time adds half as much again as the first, the third time a third, and each time costs 1.7 times the last. A place with a lot in it costs more to add to and more to keep up. The till pays first and your pocket pays the rest. If the place is taken, all of it goes with it.</>}>WHAT IS BUILT INTO IT</Hover></span><span>{h.fits.filter((f) => f.grade).length} in{h.grades > h.fits.filter((f) => f.grade).length ? `, ${h.grades} grades` : ''}</span></div>
                    <div className="small hs-till"><Hover tip={`What the place has put by for itself, out of what goes back in. It holds up to ${money(h.tillMost)}, or the price of whatever it is saving for if that's more. Anything over that is divided like the rest of the take.`}><span>In the till</span></Hover>: <b>{money(h.till)}</b>. <Hover tip="Paid out of the till every month before anything else. If the till can't meet it, the place wears. Every grade past the third adds 6% to it."><span>Upkeep</span></Hover> is about {money(h.upkeep)} a month.{' '}
                      {h.goal ? <>Saving for <b>{h.goal.label}</b>, {money(h.goal.cost)}. It buys it by itself the month it can.</> : <><Hover tip="Pick one thing with Save for it. The till keeps back enough for it and buys it the month it can, without asking you."><span>Saving</span></Hover> for nothing in particular.</>}
                      {h.crowded > 0 && <> <Hover tip="Each improvement past the third makes the next new one 8% dearer to put in. Doing one over is not affected."><span>It's getting crowded</span></Hover>: anything new costs {h.crowded}% more.</>}</div>
                    {h.groups.map((g) => <Built key={g.key} g={g} h={h} off={off} act={act} />)}
                    {h.grow && (
                      <div className="hs-grow">
                        <Hover tip={`The next size up takes more and holds another man at a post. It has to be at ${h.grow.needs.cond} for condition and ${h.grow.needs.reg} for custom first, and it is shut for ${h.grow.days} days while the wall comes down.`}><span>Knock through into next door</span></Hover>
                        <span className="small muted">{money(h.grow.cost)}</span>
                        <span className="hs-do"><button type="button" className="btn" disabled={off || !!h.grow.off} onClick={() => act('grow')}>Knock through</button>
                          <button type="button" className="plink small" disabled={off} aria-pressed={h.goal?.key === 'grow'} onClick={() => act('goal', 'grow')}>{h.goal?.key === 'grow' ? 'Stop saving' : 'Save for it'}</button></span>
                        {h.grow.off && <span className="small muted why">{h.grow.off}</span>}
                      </div>
                    )}
                  </>
                )}
                {mine && tab === 'names' && h.names && <Names key={id} v={h.names} refs={h.nameRefs} off={off} act={(k) => act('name', k)} />}
                {mine && tab === 'front' && <OutFront h={h} off={off} act={act} />}
                {mine && tab === 'men' && (
                  <>
                    <div className="tab-label"><span><Hover tip={<>People who stand in the place all month. One of your crew is paid 3% of the take, and a <T k="connected">connected guy</T> 2%. Each gets better at the post by standing there. A bigger place has room for more, and so does the flat upstairs.</>}>AT THEIR POSTS</Hover></span><span>room for {h.postRoom}</span></div>
                    {h.posts.map((p) => {
                      const crew = p.men.filter((m) => !m.conn), street = p.men.filter((m) => m.conn);
                      const one = (m: (typeof p.men)[number]) => <option key={m.ref.id} value={m.ref.id}>{m.ref.first} {m.ref.last}{m.conn ? `, ${m.conn}` : ''} · {p.word} {m.n}{m.d !== undefined ? ` · ${signed(m.d)}` : ''}</option>;
                      return (
                        <div key={p.key} className="hs-man">
                          <label className="hs-post"><Hover tip={p.hint}><span>{p.label}</span></Hover>
                            <select value={p.who?.ref.id ?? ''} disabled={off || !p.open || (!p.who && !p.men.length)} onChange={(e) => act('post', p.key, e.target.value ? Number(e.target.value) : undefined)}>
                              <option value="">{p.who ? 'Send home' : !p.open ? 'No room' : p.men.length ? 'Nobody' : 'Nobody is free, or willing'}</option>
                              {p.who && <option value={p.who.ref.id}>{p.who.ref.first} {p.who.ref.last} · {p.word} {p.who.n}{p.who.out ? ' · away' : ''}</option>}
                              {crew.length > 0 && <optgroup label="Your crew">{crew.map(one)}</optgroup>}
                              {street.length > 0 && <optgroup label="From the neighbourhood">{street.map(one)}</optgroup>}
                            </select>
                          </label>
                          {p.who && (
                            <div className="hs-how small muted">
                              <PersonLink p={p.who.ref} />
                              <span>{p.who.conn ? <T k="connected">connected guy</T> : <Hover tip="One of the outfit. He'll fill in, but a post is not a place of his own. An ambitious man has had enough in six months, most in a year, and a contented one never."><span>{p.who.long ? 'wants a place of his own' : 'one of the crew'}</span></Hover>}</span>
                              <span><Hover tip={<>Standing at a post teaches a man what the post asks for: up to {p.who.most} points in all, and never past 14 before his nature is added. A hard worker learns faster and a lazy one slower. What he is like doesn't change, so it still matters whom you pick.</>}><span>Learning</span></Hover>: {p.who.next === undefined ? 'as good as it gets' : `${p.who.next}% to ${p.word} ${p.who.n + 1}`}{p.who.gained ? `, ${p.who.gained} gained` : ''}</span>
                              {p.who.lessons ? <span>lessons for {p.who.lessons}</span> : mine && p.who.next !== undefined && (
                                <span><button type="button" className="plink" disabled={off || !!p.who.off} onClick={() => act('teach', p.key)}>Have them taught, {money(p.who.cost)}</button> <Hover tip={<>{p.who.teacher ? <>{p.who.teacher} does the teaching.</> : 'It takes somebody of yours who is at least 3 points better at it: you, the man who minds the place, another post, or your crew.'} Four months of lessons, at four times the usual speed. The till pays first.</>}><span>{p.who.off ? 'why not' : 'who teaches'}</span></Hover></span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {h.refused.length > 0 && <p className="small muted"><Hover tip="Good people for the work who won't do it. Who says yes depends on whether they need the money, what sort of person they are, the trade, the police outside, and what the street thinks of your outfit. They may think again in a year or two."><span>Said no</span></Hover>: {h.refused.map((x, i) => <span key={x.ref.id}>{i ? ' ' : ''}<PersonLink p={x.ref} />: {x.why}.</span>)}</p>}

                  </>
                )}
                {mine && tab === 'street' && (
                  <>
                    <div className="tab-label"><span><Hover tip="Something for one night. It takes an hour of yours, and the place needs two months before it can stand another. It goes by the best man there for it, you included, and by how many people already come.">PUT SOMETHING ON</Hover></span><span>{h.rest ? `not for ${h.rest}` : 'an hour of yours'}</span></div>
                    {h.nights.map((n) => (
                      <div key={n.key} className="hs-fit">
                        <Hover tip={<><h5>{n.label}</h5><div>{n.desc}</div><div className="small" style={{ marginTop: 4 }}><b>If it goes well.</b> {n.good}</div><div className="small" style={{ marginTop: 4 }}><b>If it doesn't.</b> {n.bad}</div><div className="small muted" style={{ marginTop: 4 }}>It goes by {n.by}.</div></>}><span>{n.label}</span></Hover>
                        <span className="small muted">{n.cost ? money(n.cost) : 'Free'} {'\u00b7'} {n.odds}% chance</span>
                        <span className="hs-do"><button type="button" className="btn" disabled={off || !!n.off || !!h.rest || !!h.shut} title={n.off} onClick={() => act('night', n.key)}>Put it on</button></span>
                      </div>
                    ))}
                    <div className="tab-label"><span><Hover tip="Every other place in this neighbourhood that runs the same trade costs you 5% of the take, up to 15%. Deal with one and it stops counting for two years. It takes an hour of yours, and you can try once every two months.">THE COMPETITION</Hover></span><span>{h.tried ? `not for ${h.tried}` : ''}</span></div>
                    {!h.against.length && <p className="small muted">Nobody else in the neighbourhood is in this trade.</p>}
                    {h.against.map((q) => (
                      <div key={q.id} className="hs-spec">
                        {cap(q.name)}, <span className="muted">{q.who}</span>{q.done && <span className="muted">. Out of your way for {q.done}</span>}
                        {q.ways.map((x) => (
                          <div key={x.key} className="hs-fit">
                            <Hover tip={x.desc}><span>{x.label}</span></Hover>
                            <span className="small muted">{x.cost ? money(x.cost) : 'Free'} {'\u00b7'} {x.odds}% chance</span>
                            <span className="hs-do"><button type="button" className="btn" disabled={off || !!x.off || !!h.tried} title={x.off} onClick={() => act('rival', x.key)}>Do it</button></span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </>
                )}
                {(!mine || tab === 'be') && <>
                    {mine && !h.known && <p className="small"><Hover tip={`Keep condition and custom both at ${h.needs.cond} or better for ${h.needs.months} months running, and people start to say something about the place. You choose what.`}><span>A name</span></Hover>: {h.best ? `${h.best} of ${h.needs.months} months.` : 'nobody says anything about it yet.'}</p>}
                {h.specs.length > 0 && <div className="tab-label"><span><Hover tip="The right trade, the right people, the right men and the right room, all at once. A place answers to the best one it fits, and loses it the month something is missing.">WHAT IT COULD BE</Hover></span></div>}
                {h.specs.map((s) => (
                  <div key={s.key} className={`hs-spec${s.on ? ' on' : ''}`}>
                    <Hover tip={s.desc}><span>{s.label}</span></Hover>{s.on && <span className="tag">It is one</span>}
                    <ul>{s.needs.map((n, i) => <li key={i} className={n.ok ? 'ok' : ''}><span aria-label={n.ok ? 'Done' : 'Still to do'}>{n.ok ? '\u2713' : '\u25cb'}</span> {n.label}</li>)}</ul>
                  </div>
                ))}

                </>}

                {h.orders.length > 0 && (!mine || tab === 'run') && (
                  <>
                    <div className="tab-label"><span><T k="hisway">OR LEAVE IT TO {h.mgr?.ref.sex === 'f' ? 'HER' : 'HIM'}</T></span></div>
                    <Choices head="Your orders" tip="He sees to all of it himself, out of the place's own money. He gets between 35% and 65% of the extra out of it, going by how good he is, and it takes none of your attention." xs={h.orders} pick={(k) => act('orders', k)} off={off} />
                  </>
                )}
              </div>
            </div></div>
            <div className="plan-foot">
              <span className="muted small">{h.on ? `${h.hands.used} of ${h.hands.max} places in hand.` : ''}</span>
              {h.on && <button type="button" className="btn" disabled={off} onClick={() => act('leave')}>Let it tick over</button>}
              {onClose && <button type="button" className="btn primary" onClick={onClose}>Close the books</button>}
            </div></>
        )}
      </div>
  );
}

/** The ledger's list: what is in hand, what could be, and one word to every man who minds a place. */
export function HousesSection({ h }: { h: HousesView }) {
  const nav = useNav();
  const [open, setOpen] = useState<number>();
  const [said, setSaid] = useState<string>();
  const orders = async (key?: string) => { setSaid((await sim.command<string>({ c: 'orders', key })) || undefined); nav.refresh(); };
  const standing = h.orders.some((x) => x.on);
  return (
    <>
      <div className="tab-label"><span><T k="inhand">PLACES IN HAND</T></span><span>{h.hands.used} of {h.hands.max}</span></div>
      <p className="small muted">Run a few of them properly, down to who stands on the door, or give the men one order and let them see to it. You can do both.</p>
      <div className="hs-rows">
        {h.rows.map((r) => (
          <div key={r.id} className={`hs-row${r.on ? ' on' : ''}`}>
            <div><button type="button" className="plink" onClick={() => setOpen(r.id)}>{cap(r.name)}</button>{r.on && <span className="tag">In hand</span>}<div className="small muted"><Hover tip={r.told}>{cap(r.racket)}</Hover>, {r.hood}{r.auto && r.mgr ? `. ${r.mgr.first} runs it: ${r.auto.toLowerCase()}` : ''}{r.spec ? `. ${r.spec}` : ''}{r.known ? `. Known ${r.known.charAt(0).toLowerCase()}${r.known.slice(1)}` : ''}</div>
              {r.want.length > 0 && <div className="small blood">{r.want.join(', ').replace(/^./, (x) => x.toUpperCase())}.</div>}</div>
            <div className="small muted"><Hover tip="Out of 100. An ordinary place is at 50 for condition and 40 for the people who come back.">Condition {r.cond}, custom {r.reg}</Hover></div>
            <div className="amt">{money(r.take)}</div>
          </div>
        ))}
      </div>
      {h.more > 0 && <p className="small muted">And {h.more} more, which you can open from the places below.</p>}
      {h.theirs > 0 && (
        <div className="hs-set hs-orders">
          <Choices head="One order to every man who minds a place" tip="Each of them runs his own place from now on, out of its own money, and so does the next man who gets one. Places you have in hand are left alone." xs={h.orders} pick={(k) => orders(k)} />
          {standing && <button type="button" className="plink small" onClick={() => orders()}>Call it off</button>}
        </div>
      )}
      {said && <p className="notice" role="status">{said}</p>}
      {open !== undefined && <HouseSheet id={open} onClose={() => setOpen(undefined)} />}
    </>
  );
}
