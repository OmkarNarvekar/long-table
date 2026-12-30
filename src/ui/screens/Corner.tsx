// The Corner: what is the player's own. His street drawn as it is tonight, who is waiting to see him, the places and the people who
// work in them, the envelope, and what he is called. One neighbourhood at a time. The sums are in src/sim/corner/.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CornerView, PlaceExtra } from '../../sim/corner/view';
import type { RaidView } from '../../sim/corner/raids';
import { Fold, Hover, Loading, money, PersonLink, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { READS } from '../DoorCard';
import { StreetScene } from '../StreetScene';
import { Choices, Desk } from './Law';
import { RacketsBody } from './Rackets';

type Tab = 'table' | 'rackets' | 'money' | 'street' | 'name';
const keep: { tab: Tab; hood?: number; venue?: number } = { tab: 'table' };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Every button of the page that isn't on a card goes through here. */
function useAct() {
  const nav = useNav(), [busy, setBusy] = useState(false);
  const act = async (key: string, title?: string, arg?: string, art = 'bar') => {
    if (busy) return ''; setBusy(true);
    try { const r = await sim.command<string>({ c: 'corner', key, arg }); nav.refresh(); if (r && title) nav.letter({ title, text: r, art, stamp: 'THE CORNER' }); return r; } finally { setBusy(false); }
  };
  return { act, busy };
}
const Bar = ({ n, tone }: { n: number; tone?: string }) => <span className={`op-bar${tone ? ` ${tone}` : ''}`}><i style={{ width: `${Math.max(2, Math.min(100, n))}%` }} /></span>;

export function CornerScreen() {
  const [tab, setTab] = useState<Tab>(keep.tab), [hood, setHood] = useState(keep.hood), [venue, setVenue] = useState(keep.venue), [year, setYear] = useState<number>();
  const v = useQuery<CornerView>({ q: 'corner', hood, venue });
  const { act, busy } = useAct();
  keep.tab = tab; keep.hood = hood; keep.venue = venue;
  const places = v?.street.places, hoodNow = v?.hood;
  // the rackets tab always has a place open: the first of his in this neighbourhood, until he picks another
  useEffect(() => { if (places && !places.some((p) => p.yours && p.id === venue)) setVenue(places.find((p) => p.yours)?.id); }, [hoodNow, places?.map((p) => (p.yours ? p.id : '')).join()]);
  if (!v) return <Loading what="Walking down the street" />;
  const past = v.street.years.find((y) => y.y === year), h = v.hoods.find((x) => x.id === v.hood)!, calls = v.court.seats > 0 ? v.court.cards.length : 0, soon = v.court.cards.some((c) => c.flag?.soon);
  const TABS: [Tab, string, number?][] = [['table', 'Table', calls + v.raids.length], ['rackets', 'Rackets', v.placeAsks], ['money', 'Money', v.angles.filter((a) => a.flag).length], ['street', 'Street'], ['name', 'Name']];
  const pick = (id: number) => { setVenue(id); setTab('rackets'); };
  return (
    <div className="corner">
      <header className="corner-head">
        <div><h1>The Corner</h1>
          <p className="ink2">{v.name.nick ? <>They call you <Hover tip={<><h5>{v.name.type}</h5><div>{v.name.line} {v.name.tip}</div></>}><b>“{v.name.nick}”</b></Hover>. {v.name.line}</> : v.name.line}</p></div>
      </header>
      {v.hoods.length > 1 && (
        <nav className="corner-hoods" aria-label="Which neighbourhood">
          {v.hoods.map((x) => <button key={x.id} type="button" className={x.id === v.hood ? 'on' : ''} aria-pressed={x.id === v.hood} onClick={() => { setHood(x.id); setYear(undefined); setVenue(undefined); }}>{x.name}{x.table && <i>your table</i>}{x.calls > 0 && <em className={x.soon ? 'soon' : ''}>{x.calls}</em>}</button>)}
        </nav>
      )}
      <figure className="corner-scene">
        <StreetScene hood={v.hood} name={h.name} year={past?.y ?? v.street.year} month={past ? undefined : v.street.month} look={past?.s ?? v.street.look} heat={past ? 0 : v.street.heat} nick={past ? undefined : v.name.nick} table={v.hood === v.table && !past}
          places={past ? v.street.places.map((p, i) => ({ ...p, raid: false, shut: false, yours: v.street.places.filter((q) => q.yours).indexOf(p) >= 0 && i < (past.s[4] ?? 0) })) : v.street.places} on={tab === 'rackets' ? venue : undefined} onPick={pick} doors={past ? undefined : v.street.doors} />
        <figcaption>
          <span><b>{past ? h.name : <Hover tip={READS}>{h.name}</Hover>}</b>{past ? `, as it was in ${past.y}` : `. ${caption(v)}`}</span>
          {v.street.years.length > 1 && (
            <label className="corner-years"><Hover tip="Your street is kept once a year. Slide back to see what it was before you, and after."><span>{past?.y ?? v.street.year}</span></Hover>
              <input type="range" min={0} max={v.street.years.length} value={past ? v.street.years.indexOf(past) : v.street.years.length} aria-label="Look back" onChange={(e) => setYear(v.street.years[Number(e.target.value)]?.y)} /></label>
          )}
        </figcaption>
      </figure>
      {v.none && <p className="notice calm">{v.none}</p>}
      {v.locked && <p className="notice">{v.locked}</p>}
      <nav className="corner-tabs" role="tablist" aria-label="The Corner">
        {TABS.map(([k, l, n]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}{!!n && <em title={k === 'table' ? `${n} at the table: people waiting to see you, and places under threat` : k === 'rackets' ? `${n} of your places want something from you` : `${n} to look at`} className={k === 'table' && (soon || v.raids.some((r) => r.known >= 3)) ? 'soon' : ''}>{n}</em>}</button>)}
      </nav>
      {tab === 'table' && <Table v={v} act={act} busy={busy} />}
      {tab === 'rackets' && <RacketsBody hood={v.hoods.length > 1 ? v.hood : undefined} id={venue} onPick={setVenue} extra={v.place && <Inside p={v.place} v={v} act={act} busy={busy} />} />}
      {tab === 'money' && <Money v={v} act={act} busy={busy} />}
      {tab === 'street' && <Street v={v} act={act} busy={busy} />}
      {tab === 'name' && <Name v={v} />}
      {v.night && <Night n={v.night} act={act} busy={busy} />}
    </div>
  );
}
/** One sentence about how it looks tonight. */
function caption(v: CornerView): string {
  const [lights, , people, fear, own] = v.street.look;
  if (v.raids.some((r) => v.street.places.some((p) => p.id === r.venue))) return 'There\'s a man across the road who isn\'t waiting for a tram.';
  if (v.street.heat > 45) return 'The grey car has been there since the morning. They\'ve got a flask.';
  if (fear >= 6) return 'It\'s very tidy, and very quiet, and people are walking quite quickly.';
  if (lights >= 8) return 'Every window\'s lit. You can hear three different suppers and a piano.';
  if (people >= 6) return 'They\'re all out on the steps. Somebody has saved you some.';
  if (own > 0) return lights < 4 ? 'Half the windows are dark. One of the lit ones is yours.' : 'It\'s an ordinary night. Somebody said good evening, and used your name.';
  return 'Nobody looked up when you went by.';
}
type P = { v: CornerView; act: ReturnType<typeof useAct>['act']; busy: boolean };

// ---------------------------------------------------------------- the table

function Table({ v, act, busy }: P) {
  const c = v.court, m = c.manner.all.find((x) => x.k === c.manner.k)!;
  return (
    <>
      {v.raids.length > 0 && <Fold id="corner.raids" title="TROUBLE COMING" tone="blood" aside={`${v.raids.length}`}>{v.raids.map((r) => <Raid key={r.op} r={r} />)}</Fold>}
      {v.lost.length > 0 && <Fold id="corner.lost" title="TAKEN FROM YOU" tone="blood" aside={`${v.lost.length}`}>{v.lost.map((x) => <article key={x.id} className="desk"><div className="n">{cap(x.name)}</div><div className="small muted">{x.who} has it. You could still get it back quickly, until {x.until}.</div><Choices list={x.choices} title={cap(x.name)} cmd="corner" /></article>)}</Fold>}
      <Fold id="corner.court" title="WHO'S WAITING" tone={c.cards.some((x) => x.flag?.soon) && c.seats > 0 ? 'blood' : undefined} aside={c.left ? `${c.cards.length}` : 'nobody'}>
        <div className="cups">
          <Hover tip={<><h5>Time for three</h5><div>People come to see you every month, and you have time for three of them. There's a fresh pot at the start of each month, and what's left in the old one is thrown away. Everybody waits at least a month, and there's a second letter before anybody gives up. The ones you don't see do something about it for themselves.</div></>}>
            <span className="cuprow" aria-label={`Time for ${c.seats} more`}>{Array.from({ length: c.of }, (_, i) => <Cup key={i} full={i < c.seats} />)}<span>{!c.left ? 'The chairs are empty' : c.seats ? `Time for ${c.seats === 1 ? 'one more' : ['', '', 'two more', 'three'][c.seats]}` : 'The pot\'s empty until next month. Some of them may wait'}</span></span>
          </Hover>
          <span className="small muted">You sit at {v.tableAt}.</span>
        </div>
        {c.cards.length > 0 ? <div className="desks">{c.cards.map((d) => <Desk key={d.id} d={v.locked ? { ...d, groups: [] } : d} cmd="corner" />)}</div>
          : <p className="small muted">{c.next ? `Nobody tonight. They'll come again about ${c.next}.` : 'Nobody has come to see you yet. They will, once you have a place for them to come to.'}</p>}
        {c.last && <blockquote className="lastword"><Hover tip="Somebody tells you one thing as you're getting your coat. It's always true."><span className="small-caps">As you got your coat</span></Hover><p>{c.last}</p></blockquote>}
      </Fold>
      <Fold id="corner.manner" title="HOW YOU USUALLY ARE" aside={c.manner.on ? `${m.label.toLowerCase()}, always` : m.label.toLowerCase()}>
        <p className="small ink2">An evening can be left to go <Hover tip={<><h5>The way that you usually are</h5><div>Your table, a wedding, a feast, a dinner or a wake. You see everybody who wants a word first, and then whoever matters, and you answer as a man of that kind would. You're told what was said. Your word is never given for you, nor anybody's name, and nothing is done that can't be taken back.</div></>}><span>the way that you usually are</span></Hover>. There's a button for it on the evening itself, or it can go like that every time.</p>
        <div className="hs-seg" role="group" aria-label="How you usually are">{c.manner.all.map((x) => <button key={x.k} type="button" className="btn" aria-pressed={x.k === c.manner.k} disabled={busy} onClick={() => void act(`manner.${x.k}`)}><span>{x.label}</span></button>)}</div>
        <p className="small muted">{m.hint}</p>
        <div className="foot">
          <label className="corner-check"><input type="checkbox" checked={c.manner.on} onChange={() => void act('manner.on')} /> Every evening goes this way, and I'm told afterwards</label>
          {c.left && c.seats > 0 && !v.locked && <button type="button" className="btn primary" disabled={busy} onClick={() => void act('play', 'How the evening went', undefined, 'table')}>See tonight's people that way</button>}
        </div>
      </Fold>
      {c.near.length > 0 && <Fold id="corner.near" title="WHO WENT HOME" shut aside={`${c.near.length}`}>{c.near.map((x, i) => <div key={i} className="mem"><span>{x.t}</span><span className="wt">{x.d}</span></div>)}</Fold>}
    </>
  );
}
const Cup = ({ full }: { full: boolean }) => <svg viewBox="0 0 34 28" width="30" height="25" aria-hidden="true"><path d="M4 6h20v10q0 8-10 8T4 16z" fill={full ? 'var(--blood)' : 'none'} stroke="var(--ink-2)" strokeWidth="2" /><path d="M24 9q8 0 7 5t-8 4M1 26h27" fill="none" stroke="var(--ink-2)" strokeWidth="2" /></svg>;

function Raid({ r }: { r: RaidView }) {
  const nav = useNav(), [open, setOpen] = useState(false), [how, setHow] = useState<'warn' | 'beat' | 'kill'>('warn'), [ids, setIds] = useState<number[]>([]), [self, setSelf] = useState(false), [ask, setAsk] = useState(false);
  const o = useQuery<{ p: number; half: number; lines: { t: string; n: number }[]; guess: boolean } | undefined>({ q: 'strike', op: r.op, how, ids, self });
  const go = async () => { const x = await sim.command<string>({ c: 'corner', key: `strike.${how}:${r.op}`, arg: `${ids.join(',')}|${self ? 1 : 0}|${ask ? 1 : 0}` }); setOpen(false); nav.refresh(); if (x) nav.letter({ title: 'Before they came', text: x, art: 'alley', stamp: 'THE CORNER' }); };
  const flip = (id: number) => setIds(ids.includes(id) ? ids.filter((x) => x !== id) : ids.length < 3 ? [...ids, id] : ids);
  return (
    <article className="desk raid">
      <header><div><div className="t">{r.hood}</div><div className="n">{r.who ? <><PersonLink p={r.who} /> wants {r.place}</> : <>Somebody is looking at {r.place}</>}</div><div className="small muted">{r.who ? `${r.outfit}. ${r.kind}.` : 'You don\'t know whose man he is.'}</div></div>{r.hold && <Hover tip="The chance that it holds if they came as things stand now."><b className="pct">{r.hold}</b></Hover>}</header>
      <ol className="raid-know" aria-label="What you know">{['A stranger', 'A name', 'A night'].map((t, i) => <li key={t} className={r.known > i ? 'on' : ''}>{t}</li>)}</ol>
      <p className="quirk">{r.why ? `${r.why} ` : ''}{r.when}</p>
      <div className="raid-sum"><Hover tip="Everything that counts for the place, and against it, on the night."><span className="small-caps">On the door</span></Hover>{r.lines.map((l, i) => <span key={i} className={l.n < 0 ? 'blood' : ''}>{l.t} <b>{l.n > 0 ? '+' : '−'}{Math.abs(Math.round(l.n))}</b></span>)}</div>
      <Choices list={r.answers} title={cap(r.place)} cmd="corner" />
      {r.strike && !r.strike.done && (
        <div className={`choice${open ? ' on' : ''} hard`}>
          <button type="button" className="act" aria-expanded={open} onClick={() => setOpen(!open)}><span className="l">Hit them first</span><span className="h">{r.who ? 'Go and see them before they come to see you. You choose who goes, and how hard.' : 'You don\'t know who they are. It would be a guess, and you could hit the wrong people.'}</span></button>
          {open && (
            <div className="strike">
              <div className="hs-seg" role="group" aria-label="How hard">{([['warn', 'Talk to him', 'Nobody is hurt. He may not listen.'], ['beat', 'Beat them', 'It works better, and they will hold it against you.'], ['kill', 'Kill him', 'It ends it. It is a murder, and may be a war.']] as const).map(([k, l, t]) => <button key={k} type="button" className="btn" aria-pressed={how === k} title={t} onClick={() => setHow(k)}><span>{l}</span></button>)}</div>
              <p className="small muted">{{ warn: 'Nobody is hurt, and there is little bad blood. He may not listen.', beat: 'It works better. They hold a grudge, and the street gets warmer.', kill: 'It ends it, if it works. It is a murder, and may be a war.' }[how]}</p>
              <div className="strike-men"><label><input type="checkbox" checked={self} onChange={() => setSelf(!self)} /> You</label>{r.strike.men.map((m) => <label key={m.ref.id}><input type="checkbox" checked={ids.includes(m.ref.id)} disabled={!ids.includes(m.ref.id) && ids.length >= 3} onChange={() => flip(m.ref.id)} /> {m.ref.first} {m.ref.last} <i>nerve {m.n}</i></label>)}</div>
              {how === 'kill' && r.strike.ask && <label className="corner-check"><input type="checkbox" checked={ask} onChange={() => setAsk(!ask)} /> Ask {r.strike.ask} first</label>}
              {o && <div className="raid-sum">{o.lines.map((l, i) => <span key={i} className={l.n < 0 ? 'blood' : ''}>{l.t} <b>{l.n > 0 ? '+' : '−'}{Math.abs(Math.round(l.n))}</b></span>)}</div>}
              <div className="foot"><span className="small">{o ? <><b>{Math.round(o.p * 100)} in 100</b> that it's off, and {Math.round(o.half * 100)} that they come later and fewer.</> : ''}</span><button type="button" className="btn primary" disabled={!self && !ids.length} onClick={() => void go()}>Go tonight</button></div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

// ---------------------------------------------------------------- inside one of the places

function Inside({ p, v, act, busy }: P & { p: PlaceExtra }) {
  const room = p.rooms.can.find((x) => x.k === p.rooms.now), n = p.regs.length;
  return (
    <>
      {p.theft && (
        <Fold id="corner.theft" title="SOMEBODY IS STEALING" tone="blood" aside={money(p.theft.n)}>
          <p className="small ink2">It has been short since {p.theft.since}. This is what's known, and there'll be a bit more every month. <Hover tip="Each clue is true of the thief. Go through the people who work there and see who is left. If you're wrong, the one you accused won't forget it, and it goes on."><span>How to find out</span></Hover></p>
          <ul className="clues">{p.theft.clues.map((c) => <li key={c}>{c}</li>)}</ul>
          <div className="desks">{p.theft.who.map((d) => <Desk key={d.id} d={d} cmd="corner" />)}</div>
        </Fold>
      )}
      <Fold id="corner.works" title="ONE BIG THING THIS MONTH" aside={v.moved ? 'done' : 'not yet'}>
        <p className="small muted"><Hover tip={<><h5>One big thing</h5><div>Once a month there's time for something big: a night behind the bar, a piece of work that one of your improvements has opened, or a new angle.</div></>}><span>One a month</span></Hover>, over all of your places. {p.works.length ? '' : 'Buy this racket\'s own improvements in its books, below, and each opens something new to do here.'}</p>
        <Choices list={[...(p.night ? [p.night] : []), ...p.works]} title={cap(p.name)} cmd="corner" />
      </Fold>
      <Fold id="corner.kind" title="WHAT KIND OF PLACE IT IS" aside={([['hidden', p.manner.hidden], ['tough', p.manner.tough], ['loved', p.manner.loved]] as [string, number][]).sort((a, b) => b[1] - a[1])[0][0]}>
        <div className="kinds">
          {([['Hidden', p.manner.hidden, 'Quiet, low heat, a front man. Rivals look past it.'], ['Tough', p.manner.tough, 'A steel door, men, a gun. Rivals think twice, and look at a weaker one of yours.'], ['Loved', p.manner.loved, 'Regulars, and a street that likes you. You are warned early, and people stand up for it.']] as [string, number, string][]).map(([l, x, tip]) => <div key={l}><Hover tip={tip}><span>{l}</span></Hover><Bar n={x * 10} /></div>)}
        </div>
        <p className="small ink2"><Hover tip="The chance each month that somebody notices when your place is being looked at. A takeover takes about three months to set up."><b>{Math.round(p.ears.n * 100)} in 100</b></Hover> a month that you'd hear if somebody was after it. It would be {p.ears.who} who told you. {p.ears.missing.startsWith('Nobody') ? 'Put somebody on the pavement, and you\'d hear sooner.' : p.ears.missing.startsWith('There') ? 'A boy on the roof would help.' : ''}</p>
      </Fold>
      <Fold id="corner.regs" title="THE ONES WHO COME IN TOO OFTEN" aside={n ? `${n}` : 'nobody yet'}>
        {n ? <div className="desks">{p.regs.map((d) => <Desk key={d.id} d={d} cmd="corner" />)}</div> : <p className="small muted"><Hover tip="A judge who plays cards, a policeman who drinks, a clerk with a tab. They turn up at a place that is in hand and doing well, and in time they owe you something."><span>Regulars</span></Hover> turn up at a place that's in hand and doing well.</p>}
      </Fold>
      <Fold id="corner.back" title="THE BACK ROOM" aside={room ? room.label.toLowerCase() : 'a mop'}>
        <div className="hs-seg" role="group" aria-label="What the back room is for">{p.rooms.can.map((x) => <button key={x.k} type="button" className="btn" aria-pressed={x.k === p.rooms.now} disabled={busy || (!!p.rooms.bar && x.k !== p.rooms.now)} onClick={() => { if (x.k !== p.rooms.now) void act(`room.${x.k}:${p.id}`, 'The back room'); }}><span>{x.label}</span></button>)}</div>
        <p className="small muted">{room ? room.hint : `It could be put to use, for ${money(p.rooms.cost)}.`} {p.rooms.bar}</p>
        {!room && <ul className="small ink2 plain">{p.rooms.can.map((x) => <li key={x.k}><b>{x.label}.</b> {x.hint}</li>)}</ul>}
      </Fold>
      {p.owner && <Fold id="corner.owner" title="THE NAME OVER THE DOOR" aside={p.owner.called}><div className="desks"><Desk d={p.owner} cmd="corner" /></div></Fold>}
      {p.round.length > 0 && <Fold id="corner.round" title="WHO COULD BE TALKED ROUND" shut aside={`${p.round.length}`}><p className="small ink2">They'd be good at it, and they've said no. Win them round and they'd say yes to a post for about three years.</p><div className="desks">{p.round.map((d) => <Desk key={d.id} d={d} cmd="corner" />)}</div></Fold>}
      <Fold id="corner.bleed" title="SPEND IT" shut tone={p.bleed.on ? 'blood' : undefined} aside={p.bleed.on ? `month ${p.bleed.on} of 6` : 'run it into the ground'}>
        <p className="small ink2">{p.bleed.on ? 'They\'re selling it out of the back. There\'ll be nothing left of it before long, and then it burns.' : 'Order on its credit, sell it out of the back door, and pay nobody. It brings in more than twice as much for about five months. Then the place is gone, and the street remembers who did it.'}</p>
        <button type="button" className={`btn${p.bleed.on ? ' primary' : ''}`} disabled={busy || !!p.bleed.bar} onClick={() => void act(`bleed:${p.id}`, cap(p.name))}>{p.bleed.on ? 'Stop, while there is something left' : 'Spend it'}</button> <span className="small muted">{p.bleed.bar}</span>
      </Fold>
      {p.story.length > 0 && <Fold id="corner.tale" title="ITS STORY" shut aside={`${p.story.length}`}>{p.story.map((x, i) => <div key={i} className="mem"><span>{x.t}</span><span className="wt">{x.d}</span></div>)}</Fold>}
    </>
  );
}

function Night({ n, act, busy }: { n: NonNullable<CornerView['night']>; act: P['act']; busy: boolean }) {
  // on the body, because the page itself slides in and would carry the dialog with it
  return createPortal(
    <div className="veil" role="dialog" aria-modal="true" aria-labelledby="night-title">
      <div className="letter nightcard">
        <div className="stamp"><span>BEHIND THE BAR</span><span>{n.place}</span></div>
        <div className="night-top"><h2 id="night-title">{cap(n.clock)} o'clock</h2><div><Hover tip="What you'd go home with if you shut now."><span className="pot">{money(n.pot)}</span></Hover></div></div>
        <p className="night-text" aria-live="polite">{n.said ?? n.text}</p>
        {(n.a || n.b) && <div className="room-opts">{n.a && <button type="button" className="opt" disabled={busy} onClick={() => void act('night.a')}>{n.a}</button>}{n.b && <button type="button" className="opt" disabled={busy} onClick={() => void act('night.b')}>{n.b}</button>}</div>}
        <div className="night-risk"><Hover tip="The chance that somebody comes through the door in the next hour. They'd take nearly all of it."><span>If you stay another hour, {n.risk} in 100 that it ends badly</span></Hover><Bar n={n.risk * 1.7} tone="blood" /></div>
        <div className="foot"><button type="button" className="btn" disabled={busy} onClick={() => void act('night.close', 'You shut the door', undefined, 'bar')}>Shut, and take {money(n.pot)}</button>{!n.last && <button type="button" className="btn primary" disabled={busy} onClick={() => void act('night.more', 'They came in', undefined, 'bars')}>One more hour</button>}</div>
      </div>
    </div>, document.body);
}

// ---------------------------------------------------------------- the money

function Money({ v, act, busy }: P) {
  const m = v.money, g = m.gives.find((x) => x.k === m.give)!;
  return (
    <>
      <Fold id="corner.env" title="THE ENVELOPE" tone={m.sus.n >= 45 ? 'blood' : undefined} aside={m.old ? g.label.toLowerCase() : 'nobody above you'}>
        {m.old ? (
          <>
            <p className="small ink2">A share of what your places take goes up to <PersonLink p={m.old} /> every month. <Hover tip={<><h5>The envelope</h5><div>He's owed a share, and he can't see what you made. What you keep back goes in a tin that nobody knows about. It pays for whatever he'd forbid: friends in other outfits, angles he hasn't heard of. The longer it's light, the more he wonders.</div></>}><span>What does he see?</span></Hover></p>
            <div className="hs-seg" role="group" aria-label="The envelope">{m.gives.map((x) => <button key={x.k} type="button" className="btn" aria-pressed={x.k === m.give} disabled={busy} onClick={() => void act(`give.${x.k}`)}><span>{x.label}</span></button>)}</div>
            <p className="small muted">{g.hint}</p>
            <dl className="env">
              <div><dt><Hover tip="What he was owed last month, and what you sent.">Last month</Hover></dt><dd>{m.was && m.was.due ? <>{money(m.was.gave)} of {money(m.was.due)}</> : 'nothing yet'}</dd></div>
              <div><dt><Hover tip="It grows when the envelope is light, when you have money that he hasn't been told of, and when you're seen with the wrong people. It fades when it's full. Past 45, he may say something.">What he suspects</Hover></dt><dd>{m.sus.word}<Bar n={m.sus.n} tone="blood" /></dd></div>
              <div><dt><Hover tip="It grows with every full envelope, and faster with a fat one. He lends you men more easily, and forgives more.">What he thinks of you</Hover></dt><dd>{m.credit.word}<Bar n={m.credit.n} /></dd></div>
              {m.expect > 0 && <div><dt><Hover tip="You gave him more than he asked for. He has got used to it, and less than this looks light to him now.">What he expects</Hover></dt><dd>about {money(m.expect)}</dd></div>}
            </dl>
          </>
        ) : <p className="small ink2">There's nobody above you to send it to. What the places make is yours, and other men are sending you theirs. You've seen those envelopes from the other side.</p>}
        <div className="tin"><svg viewBox="0 0 60 44" width="60" height="44" aria-hidden="true"><path d="M4 14h52v26q0 2-2 2H6q-2 0-2-2z" fill="var(--paper-3)" stroke="var(--ink-2)" strokeWidth="2" /><path d="M2 8h56v7H2z" fill="var(--blood)" stroke="var(--ink-2)" strokeWidth="2" /><path d="M14 27h32M14 33h20" stroke="var(--ink-3)" strokeWidth="2" /></svg>
          <div><Hover tip="Money that nobody has been told about. It's spent first on anything that you'd rather wasn't noticed."><b>{money(m.stash)}</b></Hover> in the tin.<div className="small muted">{m.stash > 0 ? 'Bring it out and you can spend it on anything. People will see that you have it.' : 'There\'s a button in it, and a key that doesn\'t fit anything.'}</div></div>
          {m.stash > 0 && !v.locked && <button type="button" className="btn" disabled={busy} onClick={() => void act('stash', 'Out of the tin', undefined, 'envelope')}>Put it in your pocket</button>}</div>
      </Fold>
      <Fold id="corner.angles" title="ANGLES" aside={v.angles.length ? `${v.angles.length}` : 'none yet'}>
        <p className="small ink2">An <Hover tip={<><h5>Angle</h5><div>A person, a place, and something that people want, and nobody has put them together. They come from who really lives round there and what year it is. Get in first and it's yours until somebody copies it, in a year or two. Setting one up is your one big thing for the month.</div></>}><span>angle</span></Hover> is a racket that you thought of yourself.</p>
        {v.angles.length ? <div className="desks">{v.angles.map((d) => <Desk key={d.id} d={v.locked ? { ...d, groups: [] } : d} cmd="corner" />)}</div> : <p className="small muted">You haven't seen one lately. Keep your ears open.</p>}
      </Fold>
      <Fold id="corner.partners" title="YOUR OWN TABLE" aside={v.partners.length ? `${v.partners.length} of 3` : 'nobody'}>
        <p className="small ink2"><Hover tip={<><h5>Your own table</h5><div>Young men in other outfits, who think as you do. A brain, a gun and a talker. Each of them helps with something that you can't do alone. The old men forbid it, and any of the three could sell you.</div></>}><span>Friends you aren't supposed to have</span></Hover>. {m.old ? `If ${m.old.first} ${m.old.last} heard about it, there'd be a conversation.` : 'Nobody can tell you not to, now.'}</p>
        {v.partners.length > 0 && <div className="desks">{v.partners.map((d) => <Desk key={d.id} d={d} cmd="corner" />)}</div>}
        {v.hungry.length > 0 && <Fold id="corner.hungry" title="WHO MIGHT HAVE SUPPER WITH YOU" shut={v.partners.length > 0} aside={`${v.hungry.length}`}><div className="desks">{v.hungry.map((d) => <Desk key={d.id} d={v.locked ? { ...d, groups: [] } : d} cmd="corner" />)}</div></Fold>}
      </Fold>
      <Dream v={v} act={act} busy={busy} />
    </>
  );
}
function Dream({ v, act, busy }: P) {
  const d = v.dream;
  return (
    <Fold id="corner.dream" title="WHAT IT'S ALL FOR" aside={d.now ? d.now.label.toLowerCase() : 'you haven\'t said'}>
      {d.now ? (
        <div className="dream"><b>{d.now.label}</b><p className="quirk">{d.now.line}</p><Bar n={(d.now.saved / d.now.cost) * 100} /><div className="foot"><span className="small">{money(d.now.saved)} of {money(d.now.cost)}</span><button type="button" className="btn primary" disabled={busy || !!v.locked} onClick={() => void act('dream.save', d.now!.label, undefined, 'envelope')}>Put by {money(d.now.step)}</button></div></div>
      ) : <><p className="small ink2">Pick <Hover tip="One thing that you want, put by for a little at a time. You can take as many years as you like over it, and the street will see it when it comes."><span>something to want</span></Hover>.</p><div className="choices">{d.can.map((x) => <div key={x.k} className="choice"><button type="button" className="act" disabled={busy} onClick={() => void act('dream.pick', x.label, x.k, 'envelope')}><span className="l">{x.label}</span><span className="h">{x.line}</span><span className="m">{money(x.cost)}</span></button></div>)}</div></>}
      {d.done.length > 0 && <p className="small muted">You've had: {d.done.join(', ').toLowerCase()}.</p>}
    </Fold>
  );
}

// ---------------------------------------------------------------- the street, and the name

function Street({ v, act, busy }: P) {
  const s = v.street, h = v.hoods.find((x) => x.id === v.hood)!;
  return (
    <>
      <Fold id="corner.signs" title="HOW YOU CAN TELL" aside={`${s.signs.filter((x) => x.on).length} of ${s.signs.length}`}>
        <p className="small ink2">Nobody gives you these. They come one at a time, and they can go again. <Hover tip={`What people in ${h.name} feel for you. It moves with how you answer them, what you spend on them and what you do to them.`}><span>Respect {s.respect}, fear {s.fear}</span></Hover>.</p>
        <ul className="signs">{s.signs.map((x) => <li key={x.t} className={x.on ? 'on' : ''}><Hover tip={x.why}><span>{x.t}</span></Hover></li>)}</ul>
        {s.bar !== 'here' && <div className="foot"><span className="small muted">Your table is in {v.hoods.find((x) => x.id === v.table)?.name ?? 'another part of town'}. {s.bar}</span><button type="button" className="btn" disabled={busy || !!s.bar || !!v.locked} onClick={() => void act(`table:${v.hood}`, 'Your table')}>Sit here from now on</button></div>}
      </Fold>
      <Fold id="corner.folk" title="THE PEOPLE YOU'D KNOW" aside={`${s.people.length}`}>
        <div className="folk">{s.people.map((x) => <div key={x.ref.id}><PersonLink p={x.ref} /><span className="small muted">{cap(x.why)}</span><span className="small ink2">{cap(x.feel)}</span></div>)}</div>
      </Fold>
      <Fold id="corner.scout" title="OTHER PEOPLE'S DOORS" shut aside={v.scout.length ? `${v.scout.length}` : 'none near'}>
        <p className="small ink2">What can be seen <Hover tip="How hard it would be to take, judging by who stands there and what the door is made of. Buy somebody inside, and then send your men to take it, from the City map."><span>from the pavement</span></Hover>. Everything that can be done to you can be done to them.</p>
        {v.scout.map((x) => <article key={x.id} className="desk scout"><header><div><div className="t">{x.owner}</div><div className="n">{cap(x.name)}</div><div className="small muted">{x.hood}, {x.racket.toLowerCase()}. <b>{x.door}.</b></div></div></header>{!v.locked && <Choices list={[x.choice]} title={cap(x.name)} cmd="corner" />}</article>)}
      </Fold>
      <Fold id="corner.order" title="IF SOMEBODY COMES WHILE YOU'RE BUSY" shut aside={{ ask: 'they ask you', pit: 'the pit boss', pay: 'they are paid' }[v.order]}>
        <div className="hs-seg" role="group" aria-label="Standing orders">{([['ask', 'Ask me'], ['pit', 'The pit boss sees to small ones'], ['pay', 'Pay the greedy ones']] as const).map(([k, l]) => <button key={k} type="button" className="btn" aria-pressed={v.order === k} disabled={busy} onClick={() => void act(`order.${k}`)}><span>{l}</span></button>)}</div>
        <p className="small muted">{{ ask: 'You get a letter whenever somebody is seen looking at a place of yours.', pit: 'Two men and a crowbar are left to whoever runs the place. You still hear about anything bigger.', pay: 'If it\'s only money that they\'re after, they\'re paid, and you\'re told what it cost.' }[v.order]}</p>
      </Fold>
    </>
  );
}
function Name({ v }: { v: CornerView }) {
  const n = v.name, max = Math.max(30, ...n.axes.map((a) => a.n));
  return (
    <>
      <section className="nameplate">
        <Hover tip={<><h5>What they call you</h5><div>You don't pick it. The street makes it out of what you do, and it changes if you do. It decides who comes to your table, gives you your own way of answering trouble, and has its own way of ending. Your heir inherits it.</div></>}><span className="small-caps">What they call you</span></Hover>
        <div className="nick">{n.nick ? `“${n.nick}”` : 'Nothing yet'}</div>
        <div className="kindname">{n.type ?? ''}{n.since ? <span className="muted small"> since {n.since}</span> : null}</div>
        <p>{n.line}</p>
        {n.opens && <p className="small ink2">{n.opens} {n.shuts}</p>}
        {n.end && <p className="small blood">How it usually ends: {low(n.end)}</p>}
        {n.next && <p className="small muted">There are people who have started to think of you as {n.next}.</p>}
        {n.past.length > 0 && <p className="small muted">Before that: {n.past.join('; ')}.</p>}
      </section>
      <Fold id="corner.axes" title="WHAT IT'S MADE OF">
        <div className="axes">{n.axes.map((a) => <div key={a.k}><Hover tip={a.tip}><span>{a.k}</span></Hover><Bar n={(a.n / max) * 100} /></div>)}</div>
      </Fold>
      <Fold id="corner.story" title="THE STORY SO FAR" aside={`${v.story.length}`}>{v.story.length ? v.story.map((x, i) => <div key={i} className="mem"><span>{x.t}</span><span className="wt">{x.d}</span></div>) : <p className="small muted">It hasn't started.</p>}</Fold>
    </>
  );
}
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
