// The books of one place: what it takes and why, what each choice would be worth a year from now, and leaving it to the man who
// minds it. And the ledger's list of every place that is, or could be, in hand. The sums are all in sim/house.ts.
import { useState, type ReactNode } from 'react';
import type { HouseAct } from '../../sim/house';
import type { HousesView, InHandView } from '../../sim/viewtypes';
import { Hover, Loading, money, Sheet, T, TraitChip, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const months = (ms: number[]) => ms.map((m) => MONTHS[m]).join(', ');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const signed = (n: number) => (n > 0 ? `+$${n.toLocaleString()}` : n < 0 ? `less $${Math.abs(n).toLocaleString()}` : 'no change');
const pct = (n: number) => `${n > 0 ? '+' : n < 0 ? '\u2212' : ''}${Math.abs(n)}%`;
const D_TIP = 'The figure on each choice is what it would change in a month\'s money, about a year from now, if nothing else changed. What goes back in and what the men at the posts are paid have already come off it.';

interface Choice { key: string | number; label: string; hint: string; on: boolean; d?: number }
/** A row of choices: what each would be worth on its face, all of them explained on the heading, and the one that stands underneath. */
function Choices({ head, tip, xs, pick, off }: { head: string; tip: string; xs: Choice[]; pick: (k: string) => void; off?: boolean }) {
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
function Level({ label, tip, now, then, plain }: { label: string; tip: ReactNode; now: number; then?: number; plain: number }) {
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

export function HouseSheet({ id: first, onClose }: { id: number; onClose: () => void }) {
  const nav = useNav();
  const [id, setId] = useState(first);
  const [said, setSaid] = useState<string>();
  const [sure, setSure] = useState<string>();
  const h = useQuery<InHandView | undefined>({ q: 'inhand', id });
  const act = async (a: HouseAct, key?: string, who?: number) => {
    const r = await sim.command<string>({ c: 'house', id, act: a, key, who });
    setSaid(r || undefined); setSure(undefined); nav.refresh();
  };
  const pace = async (value: string) => { const r = await sim.command<string>({ c: 'place', id, set: 'pace', value }); setSaid(r || undefined); nav.refresh(); };
  const go = (n: number) => { setSaid(undefined); setSure(undefined); setId(n); };
  const mine = !!h?.on && !h.auto, off = !!h?.locked;
  return (
    <Sheet><div className="veil" role="dialog" aria-modal="true" aria-labelledby="house-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="letter plan house">
        <div className="stamp"><span>{mine ? 'IN HAND' : 'THE BOOKS'}</span><span>{sim.latest?.dateLong}</span></div>
        {!h || h.id !== id ? <Loading what="Fetching the books" /> : (
          <><div className="plan-body">
            <h2 id="house-title">{cap(h.name)}</h2>
            <p className="ink2">{cap(h.racket)}, {h.hood}. {['', 'A small place.', 'A fair-sized place.', 'As big as they come.'][h.tier]} {h.known && <>Known <Hover tip={h.known.hint}><span>{h.known.label.charAt(0).toLowerCase() + h.known.label.slice(1)}</span></Hover>.</>}</p>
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
                {h.mgr ? <p className="small">{h.mgr.you ? 'You mind it yourself' : `${h.mgr.ref.first} ${h.mgr.ref.last} minds it`}. {h.mgr.word} at running a house{h.mgr.next !== undefined ? ` (${h.mgr.xp} of the ${h.mgr.next} months it takes to get better)` : ''}. {h.mgr.way && <TraitChip k={h.mgr.way} />}</p> : <p className="small blood">Nobody minds it.</p>}

                <div className="tab-label"><span><Hover tip="A trade that goes with this one, run by the same crew or in hand as well, in this neighbourhood or the next. Each is worth 6%, up to three.">WHAT FEEDS IT</Hover></span></div>
                {h.links.map((l) => <p key={l.id} className="small"><button type="button" className="plink" onClick={() => go(l.id)}>{l.name}</button>, {l.hood}. <span className="muted">{l.line}.</span></p>)}
                {!h.links.length && <p className="small muted">Nothing yet.</p>}
                {h.could.length > 0 && h.links.length < 3 && <p className="small muted">It would go well with {h.could.map((x, i) => <span key={i}>{i > 0 ? ', ' : ''}<Hover tip={`${x.line}.`}><span>{x.label.toLowerCase()}</span></Hover></span>)}.</p>}
              </div>

              <div>
                {!mine && (
                  <>
                    <div className="tab-label"><span><T k="inhand">TAKE IT IN HAND</T></span></div>
                    <p className="small">{h.auto ? `${h.mgr?.ref.first ?? 'He'} runs it, on your orders.` : 'It ticks over. A man minds it and the money comes.'} Take it in hand and every choice about it is yours. You have {h.hands.used} of {h.hands.max} in hand.</p>
                    <button type="button" className="btn primary" disabled={off || h.hands.used >= h.hands.max} onClick={() => act('take')}>Take it in hand</button>
                    {h.hands.used >= h.hands.max && !off && <p className="small muted">That is as many as you can keep your eye on. Let one of them go first.</p>}
                  </>
                )}
                {mine && (
                  <>
                    <div className="tab-label"><span><Hover tip={D_TIP}>WHAT YOU SAY</Hover></span></div>
                    <Choices head="How hard it is run" tip="Condition and custom are built slowly and spent quickly. Build, then squeeze, then build again." xs={h.paces} pick={pace} off={off} />
                    <Choices head="What goes back in" tip="A share of the take that goes into the till. Upkeep comes out of it first, and the rest is there for improvements." xs={h.back} pick={(k) => act('back', k)} off={off} />
                    <div className="small hs-till">In the till: <b>{money(h.till)}</b>. Upkeep is about {money(h.upkeep)} a month.</div>
                    <Choices head="Who it's for" tip="Changing it costs you some of the people you have." xs={h.crowd} pick={(k) => act('crowd', k)} off={off} />

                    <div className="tab-label"><span><Hover tip="Men who stand in the place all month. Each is paid 3% of the take, and learns to run a house by watching one being run.">MEN AT THEIR POSTS</Hover></span><span>room for {h.postRoom}</span></div>
                    {h.posts.map((p) => (
                      <label key={p.key} className="hs-post"><Hover tip={p.hint}><span>{p.label}</span></Hover>
                        <select value={p.who?.ref.id ?? ''} disabled={off || !p.open || (!p.who && !p.men.length)} onChange={(e) => act('post', p.key, e.target.value ? Number(e.target.value) : undefined)}>
                          <option value="">{p.who ? 'Send him home' : !p.open ? 'No room' : p.men.length ? 'Nobody' : 'Nobody is free'}</option>
                          {p.who && <option value={p.who.ref.id}>{p.who.ref.first} {p.who.ref.last} · {p.word} {p.who.n}{p.who.out ? ' · away' : ''}</option>}
                          {p.men.map((m) => <option key={m.ref.id} value={m.ref.id}>{m.ref.first} {m.ref.last} · {p.word} {m.n}{m.d !== undefined ? ` · ${signed(m.d)}` : ''}</option>)}
                        </select>
                      </label>
                    ))}

                    <div className="tab-label"><span><Hover tip="Built into the walls. A bigger place has room for more. The till pays first and your pocket pays the rest. If the place is taken, they go with it.">WHAT IS BUILT INTO IT</Hover></span><span>{h.fits.filter((f) => f.have).length} of {h.fitRoom}</span></div>
                    {h.fits.slice().sort((a, b) => Number(b.have) - Number(a.have) || b.d - a.d).map((f) => (
                      <div key={f.key} className={`hs-fit${f.have ? ' have' : ''}`}>
                        <Hover tip={f.desc}><span>{f.label}</span></Hover>
                        <span className="small muted">{f.have ? (f.idle ? 'No use to this trade' : 'In') : `${money(f.cost)} · ${signed(f.d)}`}</span>
                        {f.have
                          ? sure === f.key ? <button type="button" className="btn" onClick={() => act('strip', f.key)}>Yes, rip it out</button> : <button type="button" className="btn" disabled={off} onClick={() => setSure(f.key)}>Rip out</button>
                          : <button type="button" className="btn" disabled={off || !!f.off} onClick={() => act('fit', f.key)}>{f.off ?? 'Put in'}</button>}
                      </div>
                    ))}
                    {h.grow && (
                      <div className="hs-grow">
                        <Hover tip={`The next size up takes more, holds another improvement and may hold another man. It has to be at ${h.grow.needs.cond} for condition and ${h.grow.needs.reg} for custom first, and it is shut for ${h.grow.days} days while the wall comes down.`}><span>Knock through into next door</span></Hover>
                        <span className="small muted">{money(h.grow.cost)}</span>
                        <button type="button" className="btn" disabled={off || !!h.grow.off} onClick={() => act('grow')}>Knock through</button>
                        {h.grow.off && <span className="small muted why">{h.grow.off}</span>}
                      </div>
                    )}
                    {!h.known && <p className="small"><Hover tip={`Keep condition and custom both at ${h.needs.cond} or better for ${h.needs.months} months running, and people start to say something about the place. You choose what.`}><span>A name</span></Hover>: {h.best ? `${h.best} of ${h.needs.months} months.` : 'nobody says anything about it yet.'}</p>}
                  </>
                )}

                {h.specs.length > 0 && <div className="tab-label"><span><Hover tip="The right trade, the right people, the right men and the right room, all at once. A place answers to the best one it fits, and loses it the month something is missing.">WHAT IT COULD BE</Hover></span></div>}
                {h.specs.map((s) => (
                  <div key={s.key} className={`hs-spec${s.on ? ' on' : ''}`}>
                    <Hover tip={s.desc}><span>{s.label}</span></Hover>{s.on && <span className="tag">It is one</span>}
                    <ul>{s.needs.map((n, i) => <li key={i} className={n.ok ? 'ok' : ''}><span aria-label={n.ok ? 'Done' : 'Still to do'}>{n.ok ? '\u2713' : '\u25cb'}</span> {n.label}</li>)}</ul>
                  </div>
                ))}

                {h.orders.length > 0 && (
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
              <button type="button" className="btn primary" onClick={onClose}>Close the books</button>
            </div></>
        )}
      </div>
    </div></Sheet>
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
            <div><button type="button" className="plink" onClick={() => setOpen(r.id)}>{cap(r.name)}</button>{r.on && <span className="tag">In hand</span>}<div className="small muted">{cap(r.racket)}, {r.hood}{r.auto && r.mgr ? `. ${r.mgr.first} runs it: ${r.auto.toLowerCase()}` : ''}{r.spec ? `. ${r.spec}` : ''}{r.known ? `. Known ${r.known.charAt(0).toLowerCase()}${r.known.slice(1)}` : ''}</div>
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
