// Supply lines, on the Corner: every line drawn from one end to the other, with what goes between, who takes it and what it's worth; what could
// be joined on; who else may buy; and everything at once down the road. The sums are in sim/supply/.
import { useState } from 'react';
import type { FameView, JointView, JoinView, LineView, PlaceLine, SupplyView, TurnView } from '../../../sim/supply/view';
import type { Cargo } from '../../../sim/data/links';
import { Fold, Hover, money, T, typo, useNav } from '../../components';
import { sim } from '../../client';
import { useQuery } from '../../hooks';
import { Gauge, Nothing, Section, Seg, Sub } from '../../kit';
import { Face, PickPeople } from '../../people';
import { chanceOf } from '../../sheet';
import { Deeds, type Deed } from '../house/Deeds';
import { cap } from './cards';
import './lines.css';

const signed = (n: number, unit = '%') => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}${unit}`;
const more = (n: number) => `${n < 0 ? '−' : '+'}${money(Math.abs(n))} a month`;
type Act = (key: string, arg?: string, title?: string) => Promise<void>;

function useSupply(): Act {
  const nav = useNav();
  return async (key, arg, title) => {
    const r = await sim.command<string>({ c: 'supply', key, arg });
    nav.refresh();
    if (r && title) nav.letter({ title, text: r, art: 'truck', stamp: 'THE LINE' }); else if (r) nav.toast(r);
  };
}

// ---------------------------------------------------------------- the drawing

/** What goes along the road: a crate, somebody in a hat, or a slip of paper. */
const Going = ({ sort }: { sort: Cargo }) => (
  <svg className="go" viewBox="0 0 24 24" aria-hidden="true">
    {sort === 'goods' ? <><rect x="3" y="7" width="18" height="14" /><path d="M3 12h18M8 7v14M16 7v14" /></>
      : sort === 'people' ? <><path d="M4 10h16M7 10V4h10v6" /><circle cx="12" cy="13" r="3.5" /><path d="M5 23c0-4 3-6 7-6s7 2 7 6" /></>
        : <><path d="M5 3h10l4 4v14H5z" /><path d="M8 10h8M8 13h8M8 16h5" /></>}
  </svg>
);
const howGood = (j: JointView) => (j.pct <= 0 ? 'off' : j.pct >= 45 ? 'good' : j.pct >= 28 ? 'fair' : 'thin');

function Joint({ j, on, open, loaded }: { j: JointView; on: boolean; open: () => void; loaded: boolean }) {
  return (
    <li className={`sl-joint ${howGood(j)}${on ? ' on' : ''}${loaded ? ' loaded' : ''}`}>
      <button type="button" aria-expanded={on} aria-label={`${j.what}, ${signed(j.pct)}. ${j.who ? `${j.who.first} takes it.` : 'Nobody in particular takes it.'}`} onClick={open}>
        <span className="what">{typo(cap(j.what))}</span>
        <span className="road"><Going sort={j.sort} /></span>
        <span className="n"><b>{j.pct > 0 ? signed(j.pct) : 'Nothing moves'}</b>{j.who && !j.away && <Face p={j.who} size="s" still />}</span>
      </button>
    </li>
  );
}
function Row({ l, sel, pick, onStop, at }: { l: LineView; sel?: number; pick: (i: number) => void; onStop: (id: number) => void; at?: number }) {
  const load = l.load.on, room = l.joins.length + l.turns.length + l.seen.length > 0;
  return (
    <ol className="sl-row">
      {l.stops.flatMap((s, i) => [
        <li key={`s${s.id}`} className={`sl-stop${s.shut ? ' shut' : ''}${at === i ? ' here' : ''}${load?.at === i ? ' loaded' : ''}`}>
          <button type="button" onClick={() => onStop(s.id)}>
            <span className="r">{typo(cap(s.racket))}</span>
            <span className="p">{typo(cap(s.name))}</span>
            <span className="t">{s.shut ?? <><b>{money(s.take)}</b> a month</>}</span>
            {s.covers && l.cover && <span className="c">{l.cover.n ? `${signed(l.cover.n)} to all the others` : 'Looks after the others'}</span>}
            {!s.shut && s.from > 0 && <span className="f">{money(s.from)} of it from the line</span>}
          </button>
          {load?.at === i && <span className="sl-load">{money(load.worth)}</span>}
        </li>,
        l.joints[i] && <Joint key={`j${i}`} j={l.joints[i]} on={sel === i} open={() => pick(i)} loaded={load?.at === i} />,
      ])}
      {room && at === undefined && <li className="sl-ghost" aria-hidden="true"><span>?</span></li>}
    </ol>
  );
}

// ---------------------------------------------------------------- one joint, looked into

function JointSheet({ l, j, act, off }: { l: LineView; j: JointView; act: Act; off: boolean }) {
  const [who, setWho] = useState(false), a = l.stops[j.i], b = l.stops[j.i + 1], best = j.men[0];
  return (
    <div className="sl-joint-open">
      <div>
        <p className="rk-line">{typo(j.line)}.</p>
        <div className="rk-sum">
          {j.parts.map((x) => <div key={x.t} className={x.n < 0 ? 'neg' : ''}><Hover tip={x.tip}>{typo(x.t)}</Hover><span>{x.n ? signed(x.n) : 'nothing'}</span></div>)}
          <div className="all"><Hover tip="Every place on the line gets this, from this joint alone. The joints are added up.">For every place on the line</Hover><span>{signed(j.pct)}</span></div>
        </div>
      </div>
      <div>
        <Sub tip={`One person to a joint. It goes by ${j.skill}, and pays 2% of what the second place takes. It can be somebody who works in either place already.`}>Who takes it across</Sub>
        {j.who ? <PickPeople label="Who takes it now" list={[{ p: j.who, line: j.away ? 'Not there to do it at the moment.' : `${cap(j.skill)} ${j.n}.` }]} on={j.who.id} onPick={() => setWho(!who)} /> : <p className="rk-hint">Nobody in particular.{best && best.d > 0 ? ` ${best.ref.first} would add ${best.d}%.` : ''}</p>}
        {who || !j.who ? <PickPeople label="Who could take it" none="Everybody you have is busy with something else." list={off ? [] : j.men.map((m) => ({ p: m.ref, line: `${cap(j.skill)} ${m.n}`, end: signed(m.d) }))} onPick={(id) => { setWho(false); void act(`carry:${l.id}:${j.i}`, String(id)); }} /> : null}
        <div className="rk-also">
          {j.who && !off && <button type="button" className="plink" onClick={() => setWho(!who)}>{who ? 'Leave it as it is' : 'Give it to somebody else'}</button>}
          {!off && !l.load.on && <button type="button" className="plink blood" onClick={() => void act(`cut:${l.id}:${j.i}`)}>{typo(`Stop ${a.name} sending to ${b.name}`)}</button>}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- what comes next

const joinDeed = (x: JoinView, act: Act, off?: string): Deed => ({
  key: `${x.a}.${x.b}`, label: `${cap(x.fromName)} to ${x.toName}`, hint: `${x.line}. ${more(x.gain)}.`, hours: 1, price: x.cost, off: off ?? x.off,
  tip: <>{cap(x.from)} to {x.to}. What goes across is {x.what}. The {money(Math.abs(x.gain))} is what every place on the line would take between them, more than now, on the first day. It grows as it wears in and somebody good takes it across. Both places come into your own hands.</>,
  go: () => act(`join:${x.a}:${x.b}`, undefined, 'Joined up'),
});
const turnDeed = (x: TurnView, act: Act, off?: string): Deed => ({
  key: `t${x.id}.${x.key}`, label: `Turn ${x.name} to ${x.to}`, hint: `It’s ${x.now} now. ${x.line}.`, off, hard: true,
  tip: 'The place shuts for a time while it changes over, and its regulars go somewhere else. When it opens you can join it on.',
  go: () => act(`turn:${x.id}`, x.key),
});

/** What people call it, what that is worth, and the one thing that only it can do. */
function Named({ l, act, off, moves }: { l: LineView; act: Act; off?: string; moves: boolean }) {
  return (
    <div className="sl-names">
      {l.names.map((f) => (
        <div key={f.key} className="sl-name">
          <div>
            <p className="top"><b>{f.label === l.name ? 'Its name is worth' : typo(f.label)}</b> <Hover tip={<>Every place on the line gets this because of the name.{f.counts < f.worth ? ` It is worth ${f.worth}%, and a smaller name on the same line counts for half.` : ''} A longer name is worth more: 15% for three places, 30% for four, 50% for five and 75% for six.</>}>{signed(f.counts)}</Hover></p>
            <p>{typo(f.perk)}</p>
            <Gauge label={f.word} n={Math.min(100, (f.m / (f.next?.at ?? 36)) * 100)} word={f.next ? `${f.next.word}: ${signed(f.next.worth)}` : 'as far as it goes'} tip={`${f.m} ${f.m === 1 ? 'month' : 'months'} of working under this name.${f.next ? ` At ${f.next.at} it is ${f.next.word.toLowerCase()}, and worth ${f.next.worth}%.` : ''} A raid takes 6 off. A big load that goes all the way puts 3 on. It fades a month at a time when it isn’t running, and comes back if you build it again.`} />
          </div>
          {moves && <Deeds list={[{ key: f.key, label: f.move.label, hint: f.move.hint, hours: 1, off: off ?? f.move.off, tip: `Only ${f.label} can do this, and only twice a year, once it is known. ${f.move.off ? f.move.hint : ''}`, go: () => act(`move:${l.id}:${f.key}`, undefined, f.label) }]} />}
        </div>
      ))}
    </div>
  );
}
/** One of the lines that people talk about, whether he has it or not. */
function Famous({ f }: { f: FameView }) {
  return (
    <li className={f.state}>
      <div className="top"><Hover tip={<>{typo(f.desc)} Once it’s known, it can: {typo(f.move.charAt(0).toLowerCase() + f.move.slice(1))}. {typo(f.moveLine)}{f.within.length > 0 && <> It has {typo(f.within.join(' and '))} inside it, and keeps what {f.within.length > 1 ? 'they do' : 'that does'}.</>}</>}><b>{typo(f.label)}</b></Hover><span className="n">{signed(f.worth)}</span></div>
      <ol>{f.trades.map((t) => <li key={t.t} className={t.have ? 'have' : ''}>{typo(t.t)}{t.from ? <i> from {t.from}</i> : null}</li>)}</ol>
      <p>{typo(f.perk)}</p>
      <p className={`when${f.soon ? ' soon' : ''}`}>{[
        f.state === 'on' ? 'Yours' : f.state === 'later' ? `From ${f.from}` : f.state === 'gone' ? `Ended in ${f.until}` : f.missing ? `${f.missing} to find` : 'You have all of it: put them in order',
        f.state !== 'gone' && f.until ? `until ${f.until}` : '',
      ].filter(Boolean).join(', ')}{f.level && <>. <Hover tip={f.levelTip}>{f.level}</Hover>{f.best && `, and once ${f.best.toLowerCase()}`}</>}</p>
    </li>
  );
}

function OneLine({ l, act, onStop, locked, at }: { l: LineView; act: Act; onStop: (id: number) => void; locked?: string; at?: number }) {
  const [sel, setSel] = useState<number>(), off = !!locked, j = sel === undefined ? undefined : l.joints[sel], on = l.load.on;
  const nav = useNav(), next = [...l.joins.map((x) => joinDeed(x, act, locked)), ...l.turns.map((x) => turnDeed(x, act, locked))];
  return (
    <article className="sl-line">
      <header>
        <div><h3>{typo(l.name)}</h3>{l.fame && <p className="rk-hint">{typo(l.fame)}</p>}</div>
        <div className="sum"><Hover tip="What these places take in a month beyond what they’d take with no line between them. It is shared out evenly, so a cheap trade earns as much of it as a dear one."><b>{money(l.makes)}</b></Hover><span>a month from being joined, of {money(l.takes)}</span></div>
      </header>
      <Row l={l} sel={sel} pick={(i) => setSel(sel === i ? undefined : i)} onStop={onStop} at={at} />
      {l.names.length > 0 && <Named l={l} act={act} off={locked} moves={at === undefined} />}
      {l.cover && <p className="sl-cover"><Hover tip={<>Every improvement in {typo(l.cover.name)} that adds to its own take adds {l.cover.by > 2 ? 'three times' : 'twice'} as much to every other place on this line, on top of whatever they have themselves. Doing one over counts again: a counting room at grade 5 adds 14% there, and about {l.cover.by > 2 ? 41 : 27}% to each of the others. It stops at 150%. If there are two such places on a line, the better one counts.</>}>{typo(cap(l.cover.name))} looks after the line</Hover>: {l.cover.n ? <>{signed(l.cover.n)} for every other place, which is <b>{money(l.cover.worth)}</b> a month.</> : <>build something into it, and every other place on the line gets {l.cover.by > 2 ? 'three times' : 'twice'} as much from it as it does.</>} {at === undefined && !off && <button type="button" className="plink" onClick={() => onStop(l.cover!.id)}>Build it up</button>}</p>}
      {j && <JointSheet key={j.i} l={l} j={j} act={act} off={off} />}
      {l.mood && <p className={`rk-hint${l.mood.n < 0 ? ' blood' : ''}`}>{typo(l.mood.t)}: {signed(l.mood.n)} for now.</p>}
      {on && (
        <div className="sl-road">
          <Sub aside={`${money(on.worth)} at ${typo(on.place)}`} tip={`Each joint it crosses makes it worth ${Math.round(l.load.grows * 100 - 100)}% more. ${l.load.kept ? 'If it’s lost, you get back what you put in.' : 'If it’s lost, all of it is lost.'} You can sell it wherever it has got to.`}>On the road</Sub>
          {on.said.length > 0 && <p className="rk-line">{typo(on.said[on.said.length - 1])}</p>}
          <Deeds list={[
            { key: 'send', label: on.next ? `Send it on to ${on.next}` : 'Send it on', hint: on.next ? `Worth ${money(on.worth * l.load.grows)} there. You put in ${money(on.stake)}.` : undefined, odds: on.odds === undefined ? undefined : chanceOf(on.odds), tip: on.odds === undefined ? undefined : `About ${Math.round(on.odds * 100)} in 100. It goes by who takes it across, the rooms at either end, how worn in it is, and the heat at the other end.`, off: locked ?? (on.odds === undefined ? 'There’s no way through at the moment.' : undefined), go: () => act(`send:${l.id}`) },
            { key: 'sell', label: `Sell it at ${on.place}`, hint: on.at ? `${money(on.worth)}, today.` : `${money(on.worth * 0.8)}. They’d be doing you a favour.`, off: locked, go: () => act(`sell:${l.id}`, undefined, 'Sold') },
          ]} />
        </div>
      )}
      {at === undefined && <div className="columns">
        <div>
          <Sub tip="A line can have six places in it. They have to be in the same neighbourhood as the one before, or the next. From the fourth joint on, each counts for half.">What could go on it next</Sub>
          <Deeds list={next} />
          {l.seen.length > 0 && <ul className="sl-seen">{l.seen.map((x) => <li key={x.id}><button type="button" className="plink" onClick={() => nav.map(x.at, x.id)}>{typo(cap(x.name))}</button>, {x.hood}, would do for {x.to}. {typo(x.whose)}</li>)}</ul>}
          {l.grows.length > 0 && <><Sub tip="A line can have several names at once. The longest counts in full and the others count for half, and it keeps what every one of them does.">What it could grow into</Sub><ul className="sl-grows">{l.grows.map((g) => <li key={g.label}><Hover tip={typo(g.perk)}><b>{typo(g.label)}</b></Hover> {signed(g.worth)}. {typo(cap(g.add))}.</li>)}</ul></>}
          {!next.length && !l.seen.length && <Nothing>Nothing near enough would fit on it.</Nothing>}
        </div>
        <div>
          <Sub tip={l.wayOff ?? 'It’s for the whole line, and you can change it whenever you like.'}>Who else may buy</Sub>
          <Seg label="Who else may buy" on={l.ways.find((x) => x.on)?.key} set={(k) => void act(`way:${l.id}`, k)} list={l.ways.map((x) => ({ k: x.key, l: x.label, tip: x.hint, off: x.on ? undefined : locked ?? l.wayOff }))} />
          <p className="rk-hint">{typo(l.wayOff ?? `${l.ways.find((x) => x.on)?.hint ?? ''}${l.hurting ? ` It’s taking trade from ${l.hurting === 1 ? 'one place' : `${l.hurting} places`} of theirs.` : ''}`)}</p>
          {!on && <Deeds list={[{ key: 'load', label: 'Send a big load', hint: 'Fill a truck at the first place, and see how far it gets. Sell it anywhere on the way.', tip: `It grows by ${Math.round(l.load.grows * 100 - 100)}% at every joint, and at every joint it can be lost. You decide after each one whether to send it on or sell it where it is. Then the line has to rest for ${l.load.rest >= 90 ? 'three months' : 'six weeks'}.${l.names.length ? ' One that goes all the way is 3 months towards a bigger name.' : ''}`, hours: 1, price: l.load.cost, off: locked ?? l.load.off, go: () => act(`load:${l.id}`) }]} />}
        </div>
      </div>}
    </article>
  );
}

/** Every line that he has, and what could be the first. */
export function Lines({ onPick }: { onPick: (id: number) => void }) {
  const v = useQuery<SupplyView>({ q: 'supply' }), act = useSupply();
  if (!v || v.places < 1) return null;
  const next = [...v.starts.map((x) => joinDeed(x, act, v.locked)), ...v.turns.map((x) => turnDeed(x, act, v.locked))];
  return (
    <Section id="corner.lines" title={<T k="supplyline">Supply lines</T>} aside={<><T k="inhand">In hand</T>: {v.hands.used} of {v.hands.max}</>}>
      {v.lines.map((l) => <OneLine key={l.id} l={l} act={act} onStop={onPick} locked={v.locked} />)}
      {!v.lines.length && <p className="rk-line">Four rackets side by side are four rackets. Join one to the next, so that what the first has the second can use, and every place on the line takes more.</p>}
      {next.length > 0 && <><Sub tip="The figure is for both places together, in a month, on the first day.">{v.lines.length ? 'Another line' : 'Where you could start'}</Sub><Deeds list={next} /></>}
      {!v.lines.length && !next.length && <Nothing>{v.places < 2 ? 'It takes two places, near each other.' : 'None of your places has anything that another one wants.'}</Nothing>}
      {v.famous.length > 0 && <Fold id="corner.famous" shut title={<Hover tip="Certain trades, one after another, anywhere in a line. When all of it works, people give it a name. A name is worth more the longer it is, it does something that no other does, and it gets better known for every month that it runs.">Lines that people talk about</Hover>} aside={`${v.famous.filter((f) => f.state === 'on').length} of ${v.famous.length}`}>
        <ul className="sl-famous">{v.famous.filter((f) => f.state === 'on' || f.state === 'now').map((f) => <Famous key={f.key} f={f} />)}</ul>
        {v.famous.some((f) => f.state === 'later') && <><Sub tip="One of the trades doesn’t exist yet.">Not yet</Sub><ul className="sl-famous">{v.famous.filter((f) => f.state === 'later').map((f) => <Famous key={f.key} f={f} />)}</ul></>}
        {v.famous.some((f) => f.state === 'gone') && <><Sub tip="One of the trades has died out.">Too late</Sub><ul className="sl-famous">{v.famous.filter((f) => f.state === 'gone').map((f) => <Famous key={f.key} f={f} />)}</ul></>}
      </Fold>}
    </Section>
  );
}

/** The line that one place is on, for its own page. */
export function OnTheLine({ id, go }: { id: number; go: (id: number) => void }) {
  const v = useQuery<PlaceLine | undefined>({ q: 'onaline', id }), act = useSupply();
  if (!v || (!v.line && !v.joins.length && !v.turns.length)) return null;
  return (
    <Section title={<T k="supplyline">Its supply line</T>} aside={v.line ? `${signed(v.line.pct)} for each place` : 'not on one'}>
      {v.line && <OneLine l={v.line} act={act} onStop={go} locked={v.locked} at={v.at} />}
      <Deeds list={[...v.joins.map((x) => joinDeed(x, act, v.locked)), ...v.turns.map((x) => turnDeed(x, act, v.locked))]} />
    </Section>
  );
}
