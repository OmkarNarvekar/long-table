// The Day: the first page of the game. Who is waiting, round a table; what they want; and then his own affairs: a job, something to want,
// an odd hour, and what the street has decided about him.
import { useMemo, useRef, useState } from 'react';
import type { dayView } from '../../sim/v2/day/page';
import type { tableView } from '../../sim/v2/day/table';
import { WAYS, type Way } from '../../sim/v2/data/block';
import { sim } from '../client';
import { cap1, Hover, Linked, Loading, money, typo, useNav, type Screen } from '../components';
import { Face, Name, Names, PersonRow } from '../people';
import { Answer, Answers, chanceOf, Sheet } from '../sheet';
import { Acts, cap, count, Gauge, Log, Nothing, order, PageHead, Price, Pull, Section, Seg, usePage, W } from './bits';
import { LongTable, type Chair, type Seats, type TableView } from './day/LongTable';
import { Fallen } from './High';
import { menu } from './menu';
import './day/day.css';

type V = NonNullable<ReturnType<typeof usePage<ReturnType<typeof dayView>>>>;
type T = NonNullable<ReturnType<typeof usePage<ReturnType<typeof tableView>>>>;
const NUM = ['Nobody', 'One person', 'Two people', 'Three people', 'Four people', 'Five people', 'Six people', 'Seven people', 'Eight people', 'Nine people', 'Ten people', 'Eleven people', 'Twelve people'];

export function V2Day() {
  const v = usePage<ReturnType<typeof dayView>>('day'), t = usePage<ReturnType<typeof tableView>>('daytable');
  if (v === undefined || t === undefined) return <Loading what="Putting your boots on" />;
  if (v === null || t === null) return null;
  const n = t.chairs.length;
  return (
    <div className="day">
      <PageHead line={<>{v.street}. <Lives v={v} />{n > 0 && ` ${NUM[n] ?? `${n} people`} ${n === 1 ? 'is' : 'are'} waiting on you.`}</>} />
      <Tonight t={t} />
      <Fallen v={v} />
      <div className="columns">
        <div><Post v={v} /><Spare v={v} /></div>
        <div><Want v={v} /><Streets v={v} />
          {v.standing.length > 0 && <Standing v={v} />}
          {v.log.length > 0 && <Section title="Lately"><Log rows={v.log} refs={v.refs} /></Section>}
        </div>
      </div>
    </div>
  );
}

/** What he does with himself, and the way to its page when it has one. */
function Lives({ v }: { v: V }) {
  const nav = useNav(), to = (key: Screen, name: string) => <button type="button" className="plink" onClick={() => nav.go(key)}>{typo(name)}</button>;
  if (v.post) return <>{v.post.stage >= 3 ? 'You own' : 'You work at'} {typo(v.post.name.replace(/^The /, 'the '))}.</>;
  if (v.shop) return <>You keep {to('shop', v.shop)}.</>;
  if (v.law) return <>You’re {to('practice', 'a lawyer, over a bakery')}.</>;
  if (v.life) return <>Your work is {to('living', menu(sim.latest!).flatMap((g) => g.items).find((i) => i.key === 'living')?.label ?? 'Your Work')}.</>;
  if (v.desk) return <>You keep {to('books', 'other people’s books')}.</>;
  return null;
}

// ---------------------------------------------------------------- the table

/** Where everybody sits. While the day lasts nobody changes his place, and a chair that somebody has got up from stands empty. */
function useSeats(t: T): Seats {
  const kept = useRef<{ day: number; keys: (string | null)[] }>({ day: -1, keys: [] });
  return useMemo(() => {
    const now = new Map(t.chairs.map((c) => [c.key, c])), k = kept.current;
    if (k.day !== t.day) kept.current = { day: t.day, keys: [...now.keys()] };
    else kept.current = { day: t.day, keys: [...k.keys.map((x) => (x && now.has(x) ? x : null)), ...[...now.keys()].filter((x) => !k.keys.includes(x))] };
    return kept.current.keys.map((x) => (x ? now.get(x)! : null));
  }, [t]);
}
function Tonight({ t }: { t: T }) {
  const seats = useSeats(t), [on, setOn] = useState<string>(), seen = useRef<Chair | undefined>(undefined);
  const live = seats.find((c) => c?.key === on), first = seats.find((c): c is Chair => !!c);
  // what he has just said to somebody stays to be read after they have gone
  const c = live ?? (on && seen.current?.key === on ? seen.current : first);
  seen.current = c;
  const pick = (x: Chair) => { setOn(x.key); if (window.innerWidth < 761) window.setTimeout(() => document.querySelector('.lt-matter')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60); };
  return (
    <>
      <LongTable v={t as TableView} refs={t.refs} chairs={seats} on={c?.key} onPick={pick} />
      {c ? <Matter key={c.key} c={c} t={t} over={!t.chairs.some((x) => x.key === c.key)} touched={() => setOn(c.key)} /> : <p className="lt-quiet">{t.size === 0 ? 'Nobody tonight. Even the cat has gone in.' : t.inside ? 'Nobody tonight. You’ve got the whole bench.' : 'Nobody tonight. The table has been wiped twice.'}</p>}
    </>
  );
}
function Matter({ c, t, over, touched }: { c: Chair; t: T; over: boolean; touched: () => void }) {
  const met = useRef(c.who === undefined ? undefined : t.refs[c.who]), p = (c.who === undefined ? undefined : t.refs[c.who]) ?? met.current, here = !!c.acts?.length || !!c.court;
  return (
    <article className={`lt-matter${c.soon && !over ? ' soon' : ''}${here ? '' : ' away'}`} aria-live="polite">
      <div className="who">{p && <Face p={p} size="l" />}</div>
      <div className="says">
        <h2>{typo(c.desk === 'day' || c.tale ? c.text : c.name)}</h2>
        <p className="by">{p ? <Name p={p} /> : typo(c.desk === 'day' || c.tale ? c.name : '')}{c.when && !over && <span className={c.soon ? 'blood' : ''}>{c.desk === 'day' ? <W k="settles">{c.when}</W> : c.when}</span>}{c.tie && <span className={c.tie.startsWith('you owe') ? 'blood' : ''}>{cap1(c.tie)}</span>}</p>
        <p className="tale">{c.tale ? <Linked text={typo(c.tale)} /> : c.desk === 'day' ? null : typo(`${cap1(c.text)}.`)}</p>
        {!here && !over && <Way c={c} />}
      </div>
      {here && <div className="deeds" onClickCapture={touched} {...(over ? { inert: true } : {})}>{c.court ? <Court c={c} evening={t.evening} /> : <Acts list={c.acts} refs={t.refs} art={c.desk === 'day' ? 'street' : 'table'} />}{c.desk !== 'day' && !c.court && !over && <Way c={c} />}</div>}
    </article>
  );
}
/** It is settled on its own page. The link leads to the tab that it is on. */
function Way({ c }: { c: Chair }) {
  const nav = useNav(), name = menu(sim.latest!).flatMap((g) => g.items).find((i) => i.key === c.desk)?.label ?? { rackets: 'The Corner', chairs: 'Who’s Who', mywars: 'The War Room' }[c.desk] ?? 'their page';
  return <p className="lt-way">{c.acts?.length ? 'The rest of it is in' : 'You’d see to it in'} <button type="button" className="plink" onClick={() => nav.go(c.desk as Screen, undefined, [...c.at])}>{name}</button>.</p>;
}
/** Somebody who has come to sit at his table. An evening has room for three. */
function Court({ c, evening }: { c: Chair; evening: number }) {
  const nav = useNav(), [busy, setBusy] = useState(false), [more, setMore] = useState<string>();
  const say = async (key: string, label: string, free?: boolean) => {
    if (busy) return; setBusy(true);
    try { const r = await sim.command<string>({ c: 'corner', key: `court.${key}:${c.court!.id}` }); nav.refresh(); if (r && free) setMore(r); else if (r) nav.letter({ title: label, text: r, art: 'bar' }); } finally { setBusy(false); }
  };
  return (
    <>
      {more && <p className="more">{typo(more)}</p>}
      <div className="choices">{c.court!.answers.map((a) => <div key={a.key} className="choice"><button type="button" className="act" disabled={busy || a.block !== undefined} onClick={() => void say(a.key, a.label, a.free)}><span className="l">{typo(a.label)}</span><span className="h">{typo(a.block ?? a.hint)}</span>{a.block === undefined && <Price money={a.price} odds={a.odds && chanceOf(parseInt(a.odds, 10) / 100)} />}</button></div>)}</div>
      <p className="lt-way"><Hover tip="Your table is three people long. After that they come back another night, or go to somebody else.">{evening === 1 ? 'Time for one more' : `Time for ${evening === 2 ? 'two' : 'three'}`} tonight</Hover>.</p>
    </>
  );
}

// ---------------------------------------------------------------- his own affairs

function Post({ v }: { v: V }) {
  const x = v.post, r = v.refs;
  if (!x && (v.law || v.life || v.desk || v.shop)) return null;
  if (!x) return <Section title={<W k="post">Your job</W>}><Nothing>You haven’t got one that you could tell your mother about.</Nothing><Acts list={v.take} refs={r} art="street" /></Section>;
  return (
    <Section title={<W k="post">Your job</W>} aside={`${money(x.pay)} a month`}>
      <h3 className="day-name">{typo(x.name)}</h3>
      <p className="day-line"><Hover tip={<><h5>{x.stageLabel}</h5><div>{typo(x.stageLine)}</div><div className="muted">{x.stages.join(', then ')}.</div></>}>{x.stageLabel}</Hover>, {x.hood}{x.home ? ', round the corner' : ''}. {typo(`You ${x.does}.`)}{x.months ? ` ${cap(count(x.months, 'month'))} of it, and ${money(x.made)}.` : ''}</p>
      <div className="day-two"><Gauge label={<W k="trust">They trust you</W>} n={x.trust} word={x.trustWord} /><Gauge label={<W k="inside">You know the place</W>} n={x.inside} word={x.insideWord} /></div>
      {x.boss !== undefined && r[x.boss] && <PersonRow p={r[x.boss]} line={cap(x.bossIs)} />}
      {x.mates.map((id) => r[id] && <PersonRow key={id} p={r[id]} line={cap(x.mateIs)} />)}
      {x.learned.length > 0 && <ul className="day-learned">{x.learned.map((l) => <li key={l}>{typo(l)}</li>)}</ul>}
      {x.lent && <p className="day-line"><W k="lent">Under your bed</W>: {typo(x.lent.label)}, for your next night of {x.lent.night}.</p>}
      {x.room > 0 && <p className="day-line"><W k="books">On the books</W>: <Names list={x.books.map((id) => r[id])} />. Room for {x.room}.</p>}
      <Acts list={[...x.acts, ...v.take]} refs={r} art="car" />
    </Section>
  );
}
/** Odd hours. A shop is bought here, because there is no page for one until he has it. */
function Spare({ v }: { v: V }) {
  const list = [...v.acts, ...v.buy];
  return list.length ? <Section title={<W k="spare">When you have an hour</W>}><Acts list={list} refs={v.refs} art="street" /></Section> : null;
}

function Want({ v }: { v: V }) {
  const w = v.want, a = w.aim, done = [...w.dones, ...v.wish.done];
  return (
    <Section title={<W k="ambition">What you want</W>} aside={a && `since ${a.since}`}>
      {a ? <>
        <h3 className="day-name"><Hover tip={<><h5>{typo(a.label)}</h5><div>{typo(a.tip)}</div></>}>{typo(a.label)}</Hover></h3>
        <p className="day-line">{typo(a.line)}</p>
        <ul className="day-steps">{a.steps.map((s) => <li key={s.text} className={s.done ? 'done' : ''}>{typo(s.text)}</li>)}</ul>
        {a.days !== undefined && <p className="day-line">The boat is due in about {count(a.days, 'day')}.</p>}
        {a.by !== undefined && v.refs[a.by] && <p className="day-line"><W k="aimknown">Somebody knows</W>: <Name p={v.refs[a.by]} />.</p>}
      </> : <Nothing>Everybody else in this city wants something, and you can see it on them.</Nothing>}
      <Acts list={w.acts} refs={v.refs} art="envelope" />
      <Wish v={v} />
      {done.length > 0 && <p className="day-had">You’ve had {typo(done.join('; ').toLowerCase())}.</p>}
    </Section>
  );
}
/** The thing that he puts money by for, a little at a time. */
function Wish({ v }: { v: V }) {
  const nav = useNav(), d = v.wish, [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  const act = async (key: string, title: string, arg?: string) => {
    if (busy) return; setBusy(true);
    try { const r = await sim.command<string>({ c: 'corner', key, arg }); setOpen(false); nav.refresh(); if (r) nav.letter({ title, text: r, art: 'envelope' }); } finally { setBusy(false); }
  };
  if (!d.now && !d.can.length) return null;
  const tip = 'One thing that you want, put by for a little at a time. You can take as many years as you like over it, and the street will see it when it comes.';
  return (
    <div className="day-wish">
      {d.now ? <>
        <Gauge label={typo(d.now.label)} tip={`${d.now.line} ${tip}`} n={(d.now.saved / d.now.cost) * 100} word={`${money(d.now.saved)} of ${money(d.now.cost)}`} />
        <button type="button" className="act" disabled={busy || !!d.bar} onClick={() => void act('dream.save', d.now!.label)}><span className="l">Put a bit by</span><span className="h">{typo(d.bar ?? 'It goes behind the bath.')}</span>{!d.bar && <Price money={d.now.step} />}</button>
      </> : <button type="button" className="act" disabled={busy || !!d.bar} onClick={() => setOpen(true)}><span className="l"><Hover tip={tip}>Save up for something</Hover>…</span><span className="h">{typo(d.bar ?? 'It’s what the money is for, after all.')}</span></button>}
      {open && <Sheet size="m" kicker="What it’s all for" title="Something to save up for" onClose={() => setOpen(false)}><Answers label="What you want" cols={2}>{d.can.map((x) => <Answer key={x.k} say={x.label} hint={x.line} price={{ money: x.cost }} onPick={() => void act('dream.pick', x.label, x.k)} />)}</Answers></Sheet>}
    </div>
  );
}

/** His own street, and any other that has made up its mind about him. */
function Streets({ v }: { v: V }) {
  const nav = useNav(), said = v.homes.filter((h, i) => i === 0 || Math.abs(h.n) >= 15), rest = v.homes.length - said.length;
  if (!v.lead && said.every((h) => Math.abs(h.n) < 15)) return null;
  return (
    <Section title={<W k="goodwill">What the street thinks of you</W>}>
      {said.map((h) => (
        <div key={h.hood} className="day-home">
          <p><b>{h.name}</b> {typo(h.mood)}.</p>
          <Pull n={(h.n + 100) / 2} left="hated" right="loved" />
          {v.lead && <Seg label={`How you run ${h.name}`} on={h.way} set={(k) => void order(nav, 'way', { hood: h.hood, way: k })} list={(Object.keys(WAYS) as Way[]).map((k) => ({ k, l: WAYS[k].label, tip: `${WAYS[k].line} ${WAYS[k].tip}` }))} />}
          {v.lead && h.does && <p className="day-had">{h.does}.</p>}
        </div>
      ))}
      {rest > 0 && <Nothing>{rest === 1 ? 'The other one hasn’t made up its mind.' : `The other ${rest} haven’t made up their minds.`}</Nothing>}
    </Section>
  );
}
function Standing({ v }: { v: V }) {
  const nav = useNav();
  return <Section title={<W k="standing2">Every month, without being asked</W>}><div className="autopilot">{v.standing.map((o) => <label key={o.key} className="toggle"><input type="checkbox" checked={o.on} onChange={() => void order(nav, 'standing', o.key)} /><span><b>{typo(o.label)}</b><br /><span className="small muted">{typo(o.hint)}</span></span></label>)}</div></Section>;
}
