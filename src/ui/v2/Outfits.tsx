// Who's Who: the room with the Long Table in it, who stands along the wall, who is out on the pavement and behind whom, and how far into the
// room the player has got. The second tab is the same city from each man's chair (Chairs.tsx), and the third is what
// it is doing this month: the feuds, and the times. An outfit's own sheet opens from its name anywhere.
import { useEffect, useState, type ReactNode } from 'react';
import type { chairsView } from '../../sim/v2/chairs/page';
import type { roomsView } from '../../sim/v2/town/rooms';
import type { blurbView, outfitsView, outfitView, OutfitCard } from '../../sim/v2/views';
import type { FamilyView } from '../../sim/viewtypes';
import { sim } from '../client';
import { Hover, Linked, Loading, typo, useNav } from '../components';
import { deedOf, Deeds } from '../Deeds';
import { useQuery } from '../hooks';
import { CityNews } from '../screens/City';
import { Face, Name, PersonCard, PersonRow } from '../people';
import { Sheet } from '../sheet';
import { Acts, cap, count, Gauge, KV, Log, Nothing, Notice, PageHead, Pull, Section, Tabs, usePage, useTab, W } from './bits';
import { Chairs, KnownRows } from './Chairs';
import { Next } from './Street';
import './outfits.css';

interface Cycle { label: string; line: string; phase: string; dead: number; months: number; hot: { id: number; name: string; n: number }[] }
type Gone = { dead?: { name: string; founded: number; ended: number }[] };
const COLOUR = (hue: number) => `var(--oc${hue})`;
const short = (s: string) => cap(s.replace(/^the /i, '').replace(/ family$/, ''));
const behind = (o: OutfitCard) => (o.patron ? `Behind ${o.patron.name}` : o.tier === 1 ? '' : 'Behind nobody');

export function V2Outfits() {
  const [tab, setTab] = useTab<'room' | 'chair' | 'streets'>('outfits', 'room'), cy = usePage<Cycle>('cycle'), ch = usePage<ReturnType<typeof chairsView>>('chairs', {});
  const coat = ch?.errands ?? [];
  return (
    <div className="v2-outfits">
      <PageHead line={cy ? <Hover tip={<><h5><W k="temperature">{cy.label}</W></h5><div>{cy.dead > 0 ? `${cy.dead} dead in the last ${count(Math.max(1, cy.months), 'month')}.` : 'Nobody has died of it lately.'}{cy.hot.length > 0 && ` Worst in ${cy.hot.slice(0, 4).map((h) => h.name).join(', ')}.`}</div></>}>{typo(cy.line)}</Hover> : undefined}
        tip={<W k="colours">Each big outfit has a colour, and everybody who answers to it wears the same.</W>}
        tabs={<Tabs label="Who's Who" on={tab} set={setTab} list={[{ key: 'room', label: 'The room' }, { key: 'chair', label: 'The chairs', n: coat.length, soon: coat.some((e) => e.days < 3) }, { key: 'streets', label: 'The streets' }]} />} />
      {tab === 'room' ? <Room /> : tab === 'chair' ? <Chairs /> : <CityNews />}
    </div>
  );
}

// ---------------------------------------------------------------- the room

function Room() {
  const v = usePage<ReturnType<typeof outfitsView>>('outfits'), d = usePage<ReturnType<typeof roomsView> & { led: boolean; you: { id: number } }>('door'), old = useQuery<Gone>({ q: 'family' });
  const [on, setOn] = useState<number>();
  if (!v || !d) return <Loading what="Counting the chairs" />;
  const of = (n: number) => v.rows.filter((o) => o.tier === n), me = d.refs[d.you.id], seated = v.rows.some((o) => o.mine && o.tier <= 2), alone = !v.me || v.next !== undefined || d.led;
  const at = seated || !alone ? undefined : d.door, rung = d.rungs[d.door], f = d.friend !== undefined ? d.refs[d.friend] : undefined;
  const self = (n: number[]) => at !== undefined && n.includes(at) && me && <Hover key="you" className="wr-you" tip={<><h5>{typo(rung.label)}</h5><div>{typo(rung.line)}</div></>}><Face p={me} name="You" note={rung.label} still /></Hover>;
  const seat = (o: OutfitCard) => <Seat key={o.id} o={o} on={on === o.id} pick={setOn} />;
  const small = [...of(3), ...of(4)], heads = [...of(1), ...of(2), ...of(3)].filter((o) => small.some((s) => s.patron?.id === o.id)), own = small.filter((s) => !s.patron);
  return <>
    <div className="wr-room">
      <div className="wr-table"><span className="tag"><W k="tier">The Long Table</W></span><div className="wr-seats">{of(1).map(seat)}{self([4])}</div><Wood /></div>
      <div className="wr-wall"><span className="tag"><W k="tier">Along the wall</W></span><div className="wr-seats">{of(2).map(seat)}{self([3])}{!of(2).length && at !== 3 && <Nothing>Nobody, this year.</Nothing>}</div></div>
      <div className="wr-door"><i aria-hidden="true" /><div>{self([2])}</div><i aria-hidden="true" /></div>
    </div>
    <Section title={<W k="tier">The pavement</W>} aside={`${small.length} outfits`}>
      {at !== undefined && at < 4 && <div className="wr-out">{self([0, 1])}<p className="wr-line">{typo(rung.line)} <W k="door">What next</W>: {typo(rung.next.charAt(0).toLowerCase() + rung.next.slice(1))}{f && <> <Name p={f} quiet /> would speak for you.</>}</p></div>}
      <div className="wr-groups">
        {heads.map((h) => <Group key={h.id} hue={h.hue} head={<button type="button" className="plink" onClick={() => setOn(h.id)}>{cap(h.name)}</button>} list={small.filter((s) => s.patron?.id === h.id)} pick={setOn} />)}
        {own.length > 0 && <Group hue={12} head="On their own" list={own} pick={setOn} wide />}
      </div>
    </Section>
    {v.next && <Next n={v.next} />}
    {(old?.dead?.length ?? 0) > 0 && <Section title="Gone"><p className="wr-line">{old!.dead!.map((x, i) => <span key={i}>{i ? ', ' : ''}{typo(cap(x.name))} <span className="muted">{x.founded === x.ended ? x.ended : `${x.founded} to ${x.ended}`}</span></span>)}.</p></Section>}
    {on !== undefined && <OutfitSheet id={on} go={setOn} onClose={() => setOn(undefined)} />}
  </>;
}
/** The near edge of the table, and the shine on it. */
const Wood = () => <svg className="wr-wood" viewBox="0 0 800 54" preserveAspectRatio="none" aria-hidden="true"><path d="M46 0H754L800 38H0Z" className="top" /><path d="M0 38H800V54H0Z" className="edge" /><path d="M36 9H764M22 20H778M9 31H791" className="grain" /></svg>;
function Seat({ o, on, pick }: { o: OutfitCard; on: boolean; pick: (id: number) => void }) {
  return (
    <button type="button" className={`wr-seat${on ? ' on' : ''}${o.mine ? ' mine' : ''}`} aria-haspopup="dialog" onClick={() => pick(o.id)}>
      <Face p={o.boss} size="m" still /><i style={{ background: COLOUR(o.hue) }} /><b>{short(o.name)}</b><small>{o.men !== undefined ? count(o.men, 'person', 'people') : o.hood}</small>{o.tier === 2 && o.patron && <small>behind {short(o.patron.name)}</small>}
    </button>
  );
}
function Group({ hue, head, list, pick, wide }: { wide?: boolean; hue: number; head: ReactNode; list: OutfitCard[]; pick: (id: number) => void }) {
  return (
    <section className={`wr-group${wide ? ' wide' : ''}`} style={{ borderColor: COLOUR(hue) }}>
      <h4>{head}</h4>
      <ul>{list.map((o) => <li key={o.id}><button type="button" className={`plink${o.mine ? ' mine' : ''}`} aria-haspopup="dialog" onClick={() => pick(o.id)}>{typo(cap(o.name))}</button><span>{typo(o.hood)}{o.men !== undefined ? `, ${o.men}` : ''}</span></li>)}</ul>
    </section>
  );
}

// ---------------------------------------------------------------- an outfit's name, anywhere

type Det = NonNullable<ReturnType<typeof outfitView>>;
/** An outfit's name anywhere: point at it for the short version, press it for the whole of it. */
export function OutfitName({ id, hood, children }: { id: number; hood?: number; children: ReactNode }) {
  const [on, setOn] = useState<number>();
  return <><Hover className="term" tip={<Blurb id={id} hood={hood} />}><span role="button" tabIndex={0} onClick={() => setOn(id)} onKeyDown={(e) => { if (e.key === 'Enter') setOn(id); }}>{children}</span></Hover>{on !== undefined && <OutfitSheet id={on} go={setOn} onClose={() => setOn(undefined)} />}</>;
}
function Blurb({ id, hood }: { id: number; hood?: number }) {
  const o = usePage<NonNullable<ReturnType<typeof blurbView>>>('blurb', { id, hood }), h = o?.here;
  if (!o) return <div className="small muted">{o === null ? 'There is no such outfit any more.' : 'Asking about them.'}</div>;
  return (
    <div className="wr-blurb"><h5><i style={{ background: COLOUR(o.hue) }} />{cap(o.name)}</h5>
      <div>{cap(o.size)}, {o.kind.toLowerCase()}. {o.boss ? <>Run by <b>{o.boss.name}</b>.</> : 'You don’t know who runs it.'}</div>
      <div>{o.men !== undefined ? `${count(o.men, 'person', 'people')}. ` : ''}{o.tier === 1 ? '' : `${behind(o)}. `}{cap(o.presenceWord)}.</div>
      {h && <div className="here"><b>In {h.name}.</b> {h.home ? 'This is home. ' : ''}{h.n ? `${h.n} of the ${h.of} places that anybody holds here, ${h.places.join(', ')}${h.n > h.places.length ? ' among them' : ''}. ` : 'No place of its own here. '}{h.men !== undefined ? (h.men ? `${h.men === 1 ? 'One of them lives' : `${h.men} of them live`} here${h.lead ? `, and ${h.lead} looks after it` : ''}.` : 'None of them lives here.') : ''}</div>}
    </div>
  );
}

// ---------------------------------------------------------------- the sheet on one outfit

/** One outfit, over the page. A name in it opens that outfit in the same place. */
export function OutfitSheet({ id, go, onClose }: { id: number; go: (id: number) => void; onClose: () => void }) {
  const o = usePage<Det>('outfit', id);
  useEffect(() => { document.querySelector('.wr-sheet .sh-body')?.scrollTo(0, 0); }, [id]);
  if (o === null) return <Sheet size="s" title="Gone" onClose={onClose}><p>There is no such outfit any more.</p></Sheet>;
  if (!o) return <Sheet size="l" label="Asking about them" onClose={onClose} className="wr-sheet" tall><Loading what="Asking about them" /></Sheet>;
  return <Sheet size="l" kicker={`${o.size}, since ${o.since}`} title={`${cap(o.name)}${o.alias ? ` (“${o.alias}”)` : ''}`} beside={o.hood} onClose={onClose} className="wr-sheet" tall><Detail key={o.id} o={o} go={go} /></Sheet>;
}
/** The deeds that the base game answers for a whole outfit. */
export function Money({ list }: { list: Parameters<typeof deedOf>[0][] }) {
  const nav = useNav();
  return <Deeds wide list={list.map(deedOf)} run={async (key) => { const [k, target] = key.split(':'), a = list.find((x) => x.key === k && String(x.target) === target), r = await sim.command<string>({ c: 'biz', key: k, target: Number(target) }); nav.refresh(); if (r) nav.letter({ title: a?.label ?? 'Done', text: r, art: 'envelope' }); }} />;
}
/** What the player said to a letter is his own business, and no news about them. */
const told = (t: string) => !/^You (answered|said|told)\b/.test(t);
function Detail({ o, go }: { o: Det; go: (id: number) => void }) {
  const nav = useNav(), c = usePage<ReturnType<typeof chairsView>>('chairs', { who: o.boss?.id ?? -1 }), chair = c?.chair && c.chair.id === o.boss?.id && !o.mine ? c.chair : undefined, knows = chair?.rows.some((r) => r.text);
  const war = useQuery<FamilyView>({ q: 'family' })?.others.find((x) => x.id === o.id)?.actions ?? [];
  const jump = (id: number, name: string) => <button type="button" className="plink" onClick={() => go(id)}>{cap(name)}</button>;
  const people = [...o.chairs.map((k) => ({ p: k.p, line: `${k.label}${k.note ? `, ${k.note}` : ''}`, feel: o.known.find((x) => x.p.id === k.p.id)?.line })), ...o.known.filter((k) => !o.chairs.some((x) => x.p.id === k.p.id)).map((k) => ({ p: k.p, line: cap(k.p.role), feel: k.line as string | undefined }))].filter((x) => x.p.id !== o.boss?.id);
  const hoods = [...new Set(o.holds.map((h) => h.hood))], news = o.news.filter((n) => told(n.t)), how = o.passes.how.trim(), line = typo(o.passes.line);
  return <>
    <div className="wr-letterhead" style={{ borderColor: COLOUR(o.hue) }}>
      <PersonCard lead p={o.boss} dim={!o.boss} top={<Hover tip={<div>{typo(o.kindLine)}</div>}>{o.kind}</Hover>} name={o.boss ? undefined : 'Nobody you know of'} quirk={o.line} line={o.men !== undefined ? `${count(o.men, 'person', 'people')} and ${count(o.places, 'place')}` : 'You don\'t know how many they are.'} />
      <div className="wr-figures"><Gauge label={<W k="cred">Known</W>} n={o.presence} word={cap(o.presenceWord)} />{o.seen && <Gauge label={<W k="cred">Their word</W>} n={o.word} word={cap(o.wordWord)} />}{o.seen && o.tier < 4 && <Hover className="wr-lean" tip={<div>{typo(o.leanWord)}</div>}><Pull n={o.lean} left="Street" right="Office" /></Hover>}</div>
    </div>
    {o.between && o.between !== 'Nothing, so far.' && <Notice tone={/^(You are at war|There is bad blood)/.test(o.between) ? undefined : 'calm'}>{o.between}</Notice>}
    <div className="wr-cols">
      <div>
        <Section title={<W k="patron">Who they’re with</W>}>
          {o.patron ? <p className="wr-line">They answer to {jump(o.patron.id, o.patron.name)}{o.patron.who ? `, through ${o.patron.who}` : ''}.{o.deal && <> <Hover tip={<div>{typo(o.deal.hint)}</div>}>{typo(o.deal.label)}</Hover>.</>}</p> : <p className="wr-line">They answer to nobody.</p>}
          {o.gangs.length > 0 && <p className="wr-line">Behind them: {[...new Set(o.gangs.map((g) => g.who))].map((who, n) => <span key={who ?? ''}>{n ? '; ' : ''}{o.gangs.filter((g) => g.who === who).map((g, i) => <span key={g.id}>{i ? ', ' : ''}{jump(g.id, g.name)}</span>)}{who && <span className="muted">, through {who}</span>}</span>)}.</p>}
        </Section>
        {chair && knows && <Section title="From his chair" aside={<button type="button" className="plink" onClick={() => nav.go('outfits', undefined, ['chair'])}>All the chairs</button>}><KnownRows c={chair} /></Section>}
        {o.wars.length > 0 && <Section title="Wars">{o.wars.map((x) => <p key={x.id} className="wr-line"><b className={x.on ? 'blood' : ''}>{cap(x.vs)}</b>, {x.on ? `since ${x.year}` : x.year}. <span className="muted">They lost {x.lost} and killed {x.took}.</span></p>)}</Section>}
        <Section title="Their ways"><KV rows={[
          { k: <Hover tip="Every kind of outfit fights in its own way, and each has something it is bad at.">In a war</Hover>, v: <>{typo(o.war.style)} <span className="muted">Weak side: {o.war.weak.charAt(0).toLowerCase() + typo(o.war.weak).slice(1)}</span></> }, { k: 'Families', v: o.codeLine },
          o.tier <= 2 && { k: <W k="policy">Gangs that pay two</W>, v: <Hover tip={<div>{typo(o.policyRule.hint)}</div>}>{typo(o.policyRule.label)}</Hover> }, { k: 'When a boss dies', v: <Hover tip={<div>{typo(how)}.</div>}>{line}</Hover> }, !!o.streak && { k: 'Lately', v: `${o.streak}.` }]} /></Section>
      </div>
      <div>
        {people.length > 0 && <Section title="The people">{people.map((k) => <PersonRow key={k.p.id} p={k.p} line={k.line} end={k.feel} />)}</Section>}
        {!o.seen && <Section title="The people"><Nothing>Nobody you know can say. You'll hear more when your name travels further.</Nothing></Section>}
        {o.holds.length > 0 && <Section title="What they hold" aside={count(o.places, 'place')}>{hoods.map((h) => <p key={h} className="wr-line"><b><Linked text={h} /></b>. {o.holds.filter((x) => x.hood === h).map((x, i) => <span key={x.id}>{i ? ', ' : ''}<Hover tip={<div>{typo(x.what)}</div>}>{typo(cap(x.name))}</Hover></span>)}.</p>)}{o.places > o.holds.length && <Nothing>{`And ${o.places - o.holds.length} more.`}</Nothing>}</Section>}
        {news.length > 0 && <Section title="What people say"><Log rows={news.map((n) => ({ t: `${n.date}. ${n.t}` }))} /></Section>}
      </div>
    </div>
    {(o.acts.length > 0 || war.length > 0) && <Section title="What to do">{war.length > 0 && <Money list={war.map((a) => ({ ...a, hard: a.key === 'declare_war' }))} />}<Acts list={o.acts} art="table" wide /></Section>}
  </>;
}
