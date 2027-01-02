// The Corner: what is the player's own. His street drawn as it is tonight, who is waiting to see him, his rackets, the people round there,
// and what he is called. One neighbourhood at a time. The sums are in src/sim/corner/. The money is in The Ledger.
import { useEffect, useState, type ReactNode } from 'react';
import type { RaidView } from '../../sim/corner/raids';
import type { CornerView } from '../../sim/corner/view';
import { Fold, Hover, Loading, money, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { READS } from '../DoorCard';
import { Badge, Gauge, Nothing, Notice, PageHead, Section, Seg, Tabs, useTab } from '../kit';
import { Name as Person, PersonCard, PersonRow } from '../people';
import { Answer, Answers, Chance, chanceOf, Foot, PickOne, Sheet, Table, Tick } from '../sheet';
import { StreetScene } from '../StreetScene';
import { cap, Do, Past, useSend, Whos } from './corner/cards';
import { NightCard } from './corner/Night';
import { RacketSheet } from './PlaceBooks';
import { RacketsBody } from './Rackets';
import './corner.css';

type Tab = 'step' | 'court' | 'wants' | 'street' | 'name';
const keep: { hood?: number } = {};

/** What an edition puts on the page. `step` is a first tab of its own, `line` is said under the title, and `under` stands below that.
 *  `wish` is false where what it's all for has a page of its own. */
export interface CornerProps { step?: { label: string; body: ReactNode }; line?: ReactNode; under?: ReactNode; wish?: boolean }
export function CornerScreen({ step, line, under, wish = true }: CornerProps) {
  const [tab, setTab] = useTab<Tab>('corner', step ? 'step' : 'court'), [hood, setHood] = useState(keep.hood), [venue, setVenue] = useState<number>(), [year, setYear] = useState<number>();
  const v = useQuery<CornerView>({ q: 'corner', hood }), nav = useNav(), { spot } = nav;
  keep.hood = hood;
  // a link that leads to a part of a tab opens the tab first
  useEffect(() => { if (spot?.some((x) => x === 'corner.raids' || x === 'corner.court')) setTab('court'); else if (spot?.includes('rackets.wants')) setTab('wants'); }, [spot]);
  if (!v) return <Loading what="Walking down the street" />;
  const past = v.street.years.find((y) => y.y === year), h = v.hoods.find((x) => x.id === v.hood)!, mine = v.street.places.filter((p) => p.yours);
  const calls = v.court.seats > 0 ? v.court.cards.length : 0, table = !v.none || v.court.left || v.raids.length > 0 || v.lost.length > 0, holds = v.hoods.some((x) => x.places > 0) || v.angles.length > 0 || v.quiet.holds.length > 0 || v.quiet.offers.length > 0;
  const tabs = [
    step && { key: 'step' as const, label: step.label },
    table && { key: 'court' as const, label: 'Table', n: calls + v.raids.length, soon: v.court.cards.some((c) => c.flag?.soon) || v.raids.some((r) => r.known >= 3) },
    holds && { key: 'wants' as const, label: 'Rackets', n: v.placeAsks, soon: false },
    { key: 'street' as const, label: 'Street' }, { key: 'name' as const, label: 'Name' },
  ].filter((x) => !!x);
  const now = tabs.some((t) => t.key === tab) ? tab : tabs[0].key;
  return (
    <div className="corner">
      <PageHead line={line ?? (v.name.nick ? <>They call you <Hover tip={<><h5>{v.name.type}</h5><div>{typo(`${v.name.line} ${v.name.tip}`)}</div></>}>“{v.name.nick}”</Hover>.</> : 'Nobody has a name for you yet.')}>{under}</PageHead>
      {v.hoods.length > 1 && <div className="corner-where"><Seg label="Which neighbourhood" on={String(v.hood)} set={(k) => { setHood(Number(k)); setYear(undefined); }}
        list={v.hoods.map((x) => ({ k: String(x.id), l: <>{x.name}{x.calls > 0 && <Badge n={x.calls} soon={x.soon} />}</>, tip: x.table ? 'Your table is here.' : x.places ? `${x.places === 1 ? 'One place' : `${x.places} places`} of yours.` : undefined }))} /></div>}
      <figure className={`corner-scene${now === tabs[0].key ? '' : ' rest'}`}>
        <StreetScene hood={v.hood} name={h.name} year={past?.y ?? v.street.year} month={past ? undefined : v.street.month} look={past?.s ?? v.street.look} heat={past ? 0 : v.street.heat} nick={past ? undefined : v.name.nick} table={v.hood === v.table && !past}
          places={past ? v.street.places.map((p) => ({ ...p, raid: false, shut: false, yours: mine.indexOf(p) >= 0 && mine.indexOf(p) < (past.s[4] ?? 0) })) : v.street.places} on={venue} onPick={setVenue} doors={past ? undefined : v.street.doors} />
        <figcaption>
          <span><b>{past ? h.name : <Hover tip={READS}>{h.name}</Hover>}</b>{past ? `, as it was in ${past.y}` : `. ${typo(caption(v))}`}</span>
          {v.street.years.length > 1 && (
            <label className="corner-years"><Hover tip="Your street is kept once a year. Slide back to see what it was before you, and after.">{past?.y ?? v.street.year}</Hover>
              <input type="range" min={0} max={v.street.years.length} value={past ? v.street.years.indexOf(past) : v.street.years.length} aria-label="Look back" onChange={(e) => setYear(v.street.years[Number(e.target.value)]?.y)} /></label>
          )}
        </figcaption>
      </figure>
      {v.none && !step && <Notice tone="calm">{v.none}</Notice>}
      {v.locked && <Notice>{v.locked}</Notice>}
      <Tabs<Tab> label="The Corner" on={now} set={setTab} list={tabs} />
      {now === 'step' && step?.body}
      {now === 'court' && <TableTab v={v} />}
      {now === 'wants' && <RacketsBody onPick={setVenue} angles={v.angles} quiet={v.quiet} off={!!v.locked} />}
      {now === 'street' && <Street v={v} />}
      {now === 'name' && <Name v={v} wish={wish} />}
      {venue !== undefined && <RacketSheet key={venue} id={venue} onClose={() => setVenue(undefined)} />}
      {v.night && <NightCard n={v.night} />}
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

// ---------------------------------------------------------------- the table

function TableTab({ v }: { v: CornerView }) {
  const c = v.court, m = c.manner.all.find((x) => x.k === c.manner.k)!, off = !!v.locked, { send, busy } = useSend('corner'), old = v.money.old;
  return (
    <>
      {v.raids.length > 0 && <Fold id="corner.raids" title="Trouble coming" tone="blood" aside={`${v.raids.length}`}><div className="who-cards">{v.raids.map((r) => <Raid key={r.op} r={r} />)}</div></Fold>}
      {v.lost.length > 0 && <Fold id="corner.lost" title="Taken from you" tone="blood" aside={`${v.lost.length}`}>{v.lost.map((x) => <div key={x.id} className="rk-rival"><p className="rk-line"><b>{typo(cap(x.name))}</b>. {x.who} has it. You could still get it back quickly, until {x.until}.</p><Do list={x.choices} title={cap(x.name)} off={off} /></div>)}</Fold>}
      <Fold id="corner.court" title="Who’s waiting" tone={c.cards.some((x) => x.flag?.soon) && c.seats > 0 ? 'blood' : undefined} aside={c.left ? `${c.cards.length}` : undefined}>
        <div className="cups">
          <Hover className="plain-tip" tip={<><h5>Time for three</h5><div>People come to see you every month, and you have time for three of them. There’s a fresh pot at the start of each month, and what’s left in the old one is thrown away. Everybody waits at least a month, and there’s a second letter before anybody gives up. The ones you don’t see do something about it for themselves.</div></>}>
            <span className="cuprow" aria-label={`Time for ${c.seats} more`}>{Array.from({ length: c.of }, (_, i) => <Cup key={i} full={i < c.seats} />)}</span>
          </Hover>
          <span>{!c.left ? c.next ? `Nobody tonight. They’ll come again about ${c.next}.` : 'Nobody has come to see you yet. They will, once you have a place for them to come to.' : c.seats ? `Time for ${c.seats === 1 ? 'one more' : ['', '', 'two more', 'three'][c.seats]}, at ${typo(v.tableAt)}.` : 'The pot’s empty until next month. Some of them may wait.'}</span>
        </div>
        {c.cards.length > 0 && <Whos list={c.cards} off={off} />}
        {c.last && <blockquote className="lastword"><Hover tip="Somebody tells you one thing as you’re getting your coat. It’s always true.">As you got your coat</Hover><p>{typo(c.last)}</p></blockquote>}
      </Fold>
      <div className="columns">
        <Section title="Your manner" tip="Your table, a wedding, a feast, a dinner or a wake can go the way that you usually are. You see everybody who wants a word first, and then whoever matters, and you answer as somebody of that kind would. You’re told what was said. Your word is never given for you, nor anybody’s name, and nothing is done that can’t be taken back.">
          <Seg label="Your manner" on={c.manner.k} set={(k) => void send(`manner.${k}`)} busy={busy} list={c.manner.all.map((x) => ({ k: x.k, l: x.label, tip: x.hint }))} />
          <p className="rk-hint">{typo(m.hint)}</p>
          <Tick on={c.manner.on} set={() => void send('manner.on')} say="Every evening goes this way, and you’re told afterwards" />
          {c.left && c.seats > 0 && !off && <button type="button" className="btn" disabled={busy} onClick={() => void send('play', 'How the evening went', undefined, 'table')}>See tonight’s people that way</button>}
        </Section>
        <Section title="While you’re busy" tip="What happens if somebody is seen looking at a place of yours.">
          <Seg label="If somebody comes while you’re busy" on={v.order} set={(k) => void send(`order.${k}`)} busy={busy} list={[{ k: 'ask', l: 'They ask you', tip: 'You get a letter whenever somebody is seen looking at a place of yours.' }, { k: 'pit', l: 'Leave the small ones', tip: 'Two men and a crowbar are left to whoever runs the place. You still hear about anything bigger.' }, { k: 'pay', l: 'Pay the greedy ones', tip: 'If it’s only money that they’re after, they’re paid, and you’re told what it cost.' }]} />
          <p className="rk-hint">{{ ask: 'You get a letter whenever somebody is seen looking at a place of yours.', pit: 'Two men and a crowbar are left to whoever runs the place. You still hear about anything bigger.', pay: 'If it’s only money that they’re after, they’re paid, and you’re told what it cost.' }[v.order]}</p>
        </Section>
      </div>
      {(v.partners.length > 0 || v.hungry.length > 0) && <Fold id="corner.partners" title="Your own friends" aside={v.partners.length ? `${v.partners.length} of 3` : undefined}>
        <p className="rk-line"><Hover tip="A brain, a gun and a talker, in other outfits. Each of them helps with something that you can’t do alone. The old men forbid it, and any of the three could sell you.">Friends you aren’t supposed to have</Hover>. {old ? <>If <Person p={old} /> heard about it, there’d be a conversation.</> : 'Nobody can tell you not to, now.'}</p>
        {v.partners.length > 0 && <Whos list={v.partners} off={off} />}
        {v.hungry.length > 0 && <Fold id="corner.hungry" title="Might come round" shut aside={`${v.hungry.length}`}><Whos list={v.hungry} off={off} /></Fold>}
      </Fold>}
      {c.near.length > 0 && <Fold id="corner.near" title="Who went home" shut aside={`${c.near.length}`}><Past rows={c.near} /></Fold>}
    </>
  );
}
const Cup = ({ full }: { full: boolean }) => <svg viewBox="0 0 34 28" width="30" height="25" aria-hidden="true"><path d="M4 6h20v10q0 8-10 8T4 16z" fill={full ? 'var(--ink-2)' : 'none'} stroke="var(--ink-2)" strokeWidth="1.5" /><path d="M24 9q8 0 7 5t-8 4M1 26h27" fill="none" stroke="var(--ink-2)" strokeWidth="1.5" /></svg>;

const Counts = ({ lines }: { lines: { t: string; n: number }[] }) => <div className="rk-sum">{lines.map((l, i) => <div key={i} className={l.n < 0 ? 'neg' : ''}><span>{typo(l.t)}</span><span>{l.n > 0 ? '+' : '−'}{Math.abs(Math.round(l.n))}</span></div>)}</div>;
function Raid({ r }: { r: RaidView }) {
  const [open, setOpen] = useState(false), know = ['A stranger', 'A name', 'A night'][Math.max(0, Math.min(2, r.known - 1))], holds = parseFloat(r.hold ?? '');
  return (
    <PersonCard p={r.who} dim={!r.who} top={r.hood} name={r.who ? undefined : 'Somebody'} line={`${r.who ? 'Wants' : 'Looking at'} ${r.place}. ${r.who ? `${r.outfit}. ${r.kind}.` : 'You don’t know whose he is.'}`} flag={`${r.why ? `${r.why} ` : ''}${r.when}`} soon={r.known >= 3}
      rows={[{ k: <Hover tip="First you hear of a stranger, then you get a name, and then the night that they’re coming.">What you know</Hover>, v: know }]}>
      {r.hold && Number.isFinite(holds) && <Gauge label="It would hold" n={holds} tone={holds < 50 ? 'blood' : undefined} word={chanceOf(holds / 100)} tip="The chance that it holds if they came as things stand now." />}
      <Fold id={`corner.raid.${r.op}`} title="On the door" shut><Counts lines={r.lines} /></Fold>
      <Do list={r.answers} title={cap(r.place)} />
      {r.strike && !r.strike.done && <button type="button" className="btn blood" onClick={() => setOpen(true)}>Hit them first</button>}
      {open && <Strike r={r} onClose={() => setOpen(false)} />}
    </PersonCard>
  );
}
type How = 'warn' | 'beat' | 'kill';
function Strike({ r, onClose }: { r: RaidView; onClose: () => void }) {
  const nav = useNav(), [how, setHow] = useState<How>('warn'), [ids, setIds] = useState<number[]>([]), [self, setSelf] = useState(false), [ask, setAsk] = useState(false);
  const o = useQuery<{ p: number; half: number; lines: { t: string; n: number }[]; guess: boolean } | undefined>({ q: 'strike', op: r.op, how, ids, self }), s = r.strike!;
  const go = async () => { const x = await sim.command<string>({ c: 'corner', key: `strike.${how}:${r.op}`, arg: `${ids.join(',')}|${self ? 1 : 0}|${ask ? 1 : 0}` }); onClose(); nav.refresh(); if (x) nav.letter({ title: 'Before they came', text: x, art: 'alley', stamp: 'THE CORNER' }); };
  const flip = (id: number) => setIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  return (
    <Sheet size="l" kicker="Before they come" title="Hit them first" beside={typo(cap(r.place))} onClose={onClose}
      foot={<Foot say={!self && !ids.length ? 'Somebody has to go.' : undefined} quiet={<button type="button" className="plink" onClick={onClose}>Not yet</button>}><button type="button" className="btn primary" disabled={!self && !ids.length} onClick={() => void go()}>Go tonight</button></Foot>}>
      <Table picks={<>
        {!r.who && <Notice>You don’t know who they are. It would be a guess, and you could hit the wrong people.</Notice>}
        <PickOne<How> label="How hard" on={how} set={setHow} list={[{ k: 'warn', l: 'Talk to them', line: 'Nobody is hurt, and there is little bad blood. They may not listen.' }, { k: 'beat', l: 'Beat them', line: 'It works better. They hold a grudge, and the street gets warmer.' }, { k: 'kill', l: 'Kill him', line: 'It ends it, if it works. It is a murder, and may be a war.' }]} />
        <Section title="Who goes" aside={`${ids.length} of 3, and you if you like`}>
          <Tick on={self} set={setSelf} say="You" />
          {s.men.map((m) => { const on = ids.includes(m.ref.id); return <PersonRow key={m.ref.id} p={m.ref} line={`Nerve ${m.n}`} on={on} off={!on && ids.length >= 3 ? 'Three is enough.' : undefined} onPick={() => flip(m.ref.id)} />; })}
          {!s.men.length && <Nothing>Nobody of yours is free.</Nothing>}
        </Section>
        {how === 'kill' && s.ask && <Tick on={ask} set={setAsk} say={`Ask ${s.ask} first`} />}
      </>}>
        {o ? <><Chance p={o.p} say="that it’s off" tip="What it goes by is in the list." /><p className="rk-hint">Otherwise they may come later, and fewer: <Hover tip={`About ${Math.round(o.half * 100)} in 100.`}>{chanceOf(o.half)}</Hover>.</p><Counts lines={o.lines} /></> : null}
      </Table>
    </Sheet>
  );
}

// ---------------------------------------------------------------- the street, and the name

function Street({ v }: { v: CornerView }) {
  const s = v.street, h = v.hoods.find((x) => x.id === v.hood)!, { send } = useSend('corner');
  // twelve people who feel the same are told of once
  const alike = s.people.length > 2 && s.people.every((x) => x.feel === s.people[0].feel) ? s.people[0].feel.charAt(0).toLowerCase() + s.people[0].feel.slice(1) : undefined;
  return (
    <>
      <div className="columns">
        <Section title="The signs" aside={`${s.signs.filter((x) => x.on).length} of ${s.signs.length}`} tip="Nobody gives you these. They come one at a time, and they can go again.">
          <ul className="signs">{s.signs.map((x) => <li key={x.t} className={x.on ? 'on' : ''}><Hover tip={x.why}>{typo(x.t)}</Hover></li>)}</ul>
          <div className="lg-two">
            <Gauge label="Respect" n={s.respect} tip={`What people in ${h.name} feel for you. It moves with how you answer them, what you spend on them and what you do to them.`} />
            <Gauge label="Fear" n={s.fear} tone="blood" tip={`What people in ${h.name} think you would do.`} />
          </div>
          {s.bar !== 'here' && <button type="button" className="btn" disabled={!!s.bar || !!v.locked} title={s.bar} onClick={() => void send(`table:${v.hood}`, 'Your table')}>{s.bar ? `Your table can’t move yet` : 'Sit here from now on'}</button>}
        </Section>
        <Section title="People you’d know" aside={`${s.people.length}`}>
          {s.people.map((x) => <PersonRow key={x.ref.id} p={x.ref} line={typo(cap(x.why))} end={alike ? undefined : cap(x.feel)} />)}
          {alike && <p className="rk-hint">Every one of them {typo(alike)}.</p>}
          {!s.people.length && <Nothing>Nobody, to talk to.</Nothing>}
        </Section>
      </div>
      {v.scout.length > 0 && <Fold id="corner.scout" title="Other people’s doors" shut aside={`${v.scout.length}`}>
        <p className="rk-line">What can be seen <Hover tip="How hard it would be to take, judging by who stands there and what the door is made of. Buy somebody inside, and then send your people to take it, from the map of the city.">from the pavement</Hover>. Everything that can be done to you can be done to them.</p>
        <div className="who-cards">{v.scout.map((x) => <div key={x.id} className="rk-door"><b>{typo(cap(x.name))}</b><span>{x.owner}. {cap(x.racket.toLowerCase())}, {x.hood}. {x.door}.</span><Do list={[x.choice]} title={cap(x.name)} off={!!v.locked} /></div>)}</div>
      </Fold>}
    </>
  );
}
function Name({ v, wish }: { v: CornerView; wish: boolean }) {
  const n = v.name, max = Math.max(30, ...n.axes.map((a) => a.n)), axes = [...n.axes].sort((a, b) => b.n - a.n), story = [...v.story];
  return (
    <>
      <section className="nameplate">
        <div className="nick"><Hover className="plain-tip" tip={<><h5>What they call you</h5><div>You don’t pick it. The street makes it out of what you do, and it changes if you do. It decides who comes to your table, gives you your own way of answering trouble, and has its own way of ending. Your heir inherits it.</div></>}>{n.nick ? `“${n.nick}”` : 'Nothing yet'}</Hover></div>
        {n.type && <div className="kindname">{n.type}{n.since ? `, since ${n.since}` : ''}</div>}
        <p>{typo(n.nick ? n.line : n.line.replace('Nobody has a name for you yet. ', ''))}{n.opens ? ` ${typo(n.opens)}` : ''}{n.shuts ? ` ${typo(n.shuts)}` : ''}</p>
        {n.end && <p className="blood">How it usually ends: {typo(n.end.charAt(0).toLowerCase() + n.end.slice(1))}</p>}
        {n.next && <p>There are people who have started to think of you as {n.next}.</p>}
        {n.past.length > 0 && <p>Before that: {n.past.join('; ')}.</p>}
      </section>
      <div className="columns">
        <Section title="What it’s made of"><div className="lg-two">{axes.map((a) => <Gauge key={a.k} label={a.k} n={(a.n / max) * 100} tip={a.tip} />)}</div></Section>
        <div>
          <Section title="How you got it">{story.length ? <Past rows={story} /> : <Nothing>It hasn’t started.</Nothing>}</Section>
          {wish && <Dream v={v} />}
        </div>
      </div>
    </>
  );
}
function Dream({ v }: { v: CornerView }) {
  const d = v.dream, { send, busy } = useSend('corner');
  return (
    <Section title="Saving up" tip="One thing that you want, put by for a little at a time. You can take as many years as you like over it, and the street will see it when it comes.">
      {d.now ? <><p className="rk-line"><b>{typo(d.now.label)}</b>. {typo(d.now.line)}</p><Gauge label={`${money(d.now.saved)} of ${money(d.now.cost)}`} n={(d.now.saved / d.now.cost) * 100} /><button type="button" className="btn" disabled={busy || !!v.locked} onClick={() => void send('dream.save', d.now!.label, undefined, 'envelope')}>Put by {money(d.now.step)}</button></>
        : <Answers keys={false}>{d.can.map((x) => <Answer key={x.k} say={x.label} hint={x.line} price={{ money: x.cost }} busy={busy} onPick={() => void send('dream.pick', x.label, x.k, 'envelope')} />)}</Answers>}
      {d.done.length > 0 && <p className="rk-hint">You’ve had: {typo(d.done.join(', ').toLowerCase())}.</p>}
    </Section>
  );
}
