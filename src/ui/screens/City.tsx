// The City: the map, and nothing in its way. Who holds what floats at its side. A neighbourhood opens as a model of its streets (block/), with
// everything about them beside it: whose they are, what's happening on them, the law, the people and the places.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { edition } from '../../edition/ui';
import type { BizView, BlockHome, CityView, HoodHub, HubOutfit, MapHood, MapView, OutfitRow, TimesView, VenueView } from '../../sim/viewtypes';
import { HERITAGE_LABEL } from '../../sim/data/names';
import type { Heritage } from '../../sim/types';
import { sim } from '../client';
import { cap1 as cap, Fold, Hover, Loading, money, PlaceLink, T, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { CityMap, LEVEL_WORD, SIGNS, Swatch, WEALTH, type MapMode } from '../citymap';
import { OpBox, ThisMonth } from '../mapops';
import { deedOf, Deeds } from '../Deeds';
import { Gauge, KV, Nothing, PageHead, Pull, Section, Sub } from '../kit';
import { Name, Names, PersonRow } from '../people';
import { deskId } from './Desk';
import { PlanMove } from './Move';
import { PlaceRun } from './Place';
import { Block, type Part } from '../block/Block';
import { HOME_WORD } from '../block/Scene';
import { Sheet } from '../sheet';
import './city.css';

const TIER = ['', 'I', 'II', 'III'];
/** An outfit's name, with whatever the edition has to say about it. */
function OutfitName(p: { id: number; hood?: number; children: ReactNode }) { const Own = edition.OutfitName; return Own ? <Own {...p} /> : <>{p.children}</>; }
const places = (n: number) => `${n} ${n === 1 ? 'place' : 'places'}`;

/** The last map jump that the page acted on, so coming back to it later starts at the top instead of jumping again. */
let handledMap = 0;

export function CityScreen() {
  const nav = useNav(), m = useQuery<MapView>({ q: 'map' }), c = useQuery<CityView>({ q: 'city' });
  const [sel, setSel] = useState<number>(), [marked, setMarked] = useState<string>(), [more, setMore] = useState(false), frame = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<MapMode>(() => { try { return (localStorage.getItem('lt-mapmode') as MapMode) || 'control'; } catch { return 'control'; } });
  const pickMode = (x: MapMode) => { setMode(x); try { localStorage.setItem('lt-mapmode', x); } catch { /* private mode */ } };
  const go = (hood: number, mark?: string) => { setSel(hood); setMarked(mark); };
  // a name somewhere in the game led here: open the neighbourhood, at the place if it was one
  useEffect(() => { if (nav.mapTo && nav.mapTo.n !== handledMap) { handledMap = nav.mapTo.n; go(nav.mapTo.hood, nav.mapTo.mark ?? (nav.mapTo.venue !== undefined ? `v${nav.mapTo.venue}` : undefined)); } }, [nav.mapTo?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const hub = useQuery<HoodHub>(sel !== undefined ? { q: 'hood', id: sel } : null), hood = sel !== undefined ? m?.hoods[sel] : undefined, ready = hub?.id === sel;
  // the map takes whatever is left of the window under the title, so that the page never scrolls
  const loaded = !!m, warned = !!sim.latest?.threats;
  useLayoutEffect(() => {
    const el = frame.current; if (!el) return;
    const fit = () => { el.style.height = `${Math.max(360, window.innerHeight - el.getBoundingClientRect().top - window.scrollY - 12)}px`; };
    fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit);
  }, [loaded, warned]);
  if (!m) return <Loading what="Unfolding the map" />;
  const byId = new Map(m.outfits.map((o) => [o.id, o])), mine = m.outfits.find((o) => o.mine), most = [...m.outfits].sort((a, b) => b.venues - a.venues)[0];
  const held = mine && m.hoods.filter((h) => h.control.some((x) => x.outfit === mine.id)).length;
  const shut = () => { setSel(undefined); setMarked(undefined); };
  return (
    <div className="cy">
      <PageHead title="The City" kicker={`New Harrow, ${m.year}`}
        line={mine && mine.venues > 0 ? `${cap(mine.name)} ${/s$/.test(mine.name) ? 'hold' : 'holds'} ${places(mine.venues)}, in ${held} ${held === 1 ? 'neighbourhood' : 'neighbourhoods'} of ${m.hoods.length}.` : most ? `Nobody holds more of it than ${most.name}.` : 'Nobody holds any of it.'}
        tip="Drag to move, and scroll or pinch to come closer. A neighbourhood opens as a model of its streets: every place of business, every door you know, and what you can do about any of it. The more of one you hold, the more of what goes on in it reaches you." />
      <div className="cy-map" ref={frame}>
        <CityMap m={m} byId={byId} sel={sel} onSel={(id) => (id === undefined ? shut() : go(id))} mode={mode} onMode={pickMode} marked={marked} onMark={(id, h) => go(h, id)}>
          <Legend m={m} />
          {!edition.streetsElsewhere && <div className="map-ui cy-more"><button type="button" className="btn" onClick={() => setMore(true)}>The month and the times</button></div>}
        </CityMap>
      </div>
      {more && <Sheet size="l" kicker={`New Harrow, ${m.year}`} title="The month and the times" onClose={() => setMore(false)}><Town m={m} city={c ?? undefined} onGo={(h, op) => { setMore(false); go(h, op !== undefined ? `op${op}` : undefined); }} /></Sheet>}
      {hood && <Block h={hood} hub={ready ? hub ?? undefined : undefined} m={m} byId={byId} marked={marked} onMark={setMarked} onClose={shut}
        line={[hood.borough, WEALTH[hood.wealth], hood.heritage.map((x) => HERITAGE_LABEL[x as Heritage] ?? x).join(' and '), hood.docks && 'the docks', hood.night && 'nightlife'].filter(Boolean).join(', ')}
        parts={(only) => <Streets h={hood} hub={ready ? hub ?? undefined : undefined} m={m} city={c ?? undefined} byId={byId} marked={marked} only={only} />}
        place={(v) => <VenueRow v={v} kept={hub?.shops.find((x) => x.id === v.id)} picked />} home={(x) => <HomeRow x={x} open />} />}
    </div>
  );
}

/** Who holds what, floating at the side of the map: every outfit's hatch with its name. It folds away to its heading. */
function Legend({ m }: { m: MapView }) {
  const [open, setOpen] = useState(() => { try { return localStorage.getItem('lt-maplegend') !== 'shut' && window.innerWidth > 760; } catch { return true; } }), [rest, setRest] = useState(false);
  const flip = () => { const o = !open; setOpen(o); try { localStorage.setItem('lt-maplegend', o ? 'open' : 'shut'); } catch { /* private mode */ } };
  const all = m.outfits.slice().sort((a, b) => Number(b.mine) - Number(a.mine) || b.venues - a.venues), top = all.filter((o, i) => o.mine || o.atWarWithYou || (o.venues > 0 && i < 9)), others = all.filter((o) => !top.includes(o));
  return (
    <div className={`map-ui cy-legend${open ? '' : ' shut'}`}>
      <button type="button" className="cy-legend-head" aria-expanded={open} onClick={flip}><Hover tip="Every outfit has a hatch of its own, and yours is the red. A gang that answers to one of them wears its colours. The harder it holds a neighbourhood, the darker the hatch. A dashed red edge means the precinct is under pressure there, and raids follow.">Who holds what</Hover><span>{open ? 'Fold' : all.length}</span></button>
      {open && <><Outfits list={top} />
        {others.length > 0 && <button type="button" className="plink cy-legend-rest" aria-expanded={rest} onClick={() => setRest(!rest)}>{rest ? 'Only the big ones' : `The rest, ${others.length}`}</button>}
        {rest && <Outfits list={others} />}</>}
    </div>
  );
}

// ---------------------------------------------------------------- nothing picked: the month, and who holds what

function Outfits({ list }: { list: OutfitRow[] }) {
  return <ul className="cy-key">{list.map((o) => <li key={o.id} className={o.mine ? 'yours' : ''}><Swatch pattern={o.pattern} /><b><OutfitName id={o.id}>{cap(o.name)}</OutfitName></b><span className={o.atWarWithYou ? 'blood' : ''}>{o.atWarWithYou ? 'at war with you' : o.venues ? places(o.venues) : `${o.members} ${o.members === 1 ? 'man' : 'men'}`}</span></li>)}</ul>;
}
function Town({ m, city, onGo }: { m: MapView; city?: CityView; onGo: (hood: number, op?: number) => void }) {
  const n = warCount(m, city);
  return (
    <>
      <Section title="This month" tip={SIGNS}><ThisMonth m={m} onGo={(t) => onGo(t.hood, t.op)} /></Section>
      {n > 0 && <Fold id="city.wars" title="Wars and feuds" aside={n} shut><Wars m={m} city={city} /></Fold>}
      {m.times && <Times t={m.times} />}
    </>
  );
}
const warCount = (m: MapView, city?: CityView) => m.wars.length + (city?.feuds.length ?? 0);
function Wars({ m, city }: { m: MapView; city?: CityView }) {
  const nav = useNav();
  return (
    <ul className="cy-rows">
      {m.wars.map((x) => <li key={x.id}><span>{typo(cap(x.aName))} against {typo(x.bName)}, over {typo(x.cause)}.</span><time>since {x.started}, {x.losses} dead</time></li>)}
      {(city?.feuds ?? []).map((f, i) => <li key={`f${i}`}><span>The <button type="button" className="plink" onClick={() => nav.go('house', f.aId)}>{f.a}s</button> and the <button type="button" className="plink" onClick={() => nav.go('house', f.bId)}>{f.b}s</button>, a <T k="feud">blood feud</T>.</span><time>since {f.started}{f.deaths ? `, ${f.deaths} dead` : ''}</time></li>)}
    </ul>
  );
}
/** What the city is doing, where an edition gives it a home of its own (Who's Who) and the City page leaves it to the map. */
export function CityNews() {
  const nav = useNav(), m = useQuery<MapView>({ q: 'map' }), c = useQuery<CityView>({ q: 'city' });
  if (!m) return <Loading what="Asking around" />;
  const n = warCount(m, c ?? undefined);
  return (
    <div className="cy-news">
      <Section title="This month" tip={SIGNS}><ThisMonth m={m} onGo={(t) => nav.map(t.hood)} /></Section>
      {n > 0 && <Section title="Wars and feuds" aside={n} tip="A war is between two outfits, over something, until one of them stops. A blood feud is between two houses, and outlasts both."><Wars m={m} city={c ?? undefined} /></Section>}
      {m.times && <Times t={m.times} open />}
    </div>
  );
}
/** The era, what it changed, and how every outfit in the city has chosen to meet it. */
function Times({ t, open }: { t: TimesView; open?: boolean }) {
  const stances = [...new Map(t.stances.map((x) => [x.key, x])).values()];
  return (
    <Fold id={open ? 'outfits.times' : 'city.times'} title="The times" aside={`${t.name}, ${t.from} to ${t.to}`} shut={!open}>
      <p className="cy-line">{typo(t.line)}</p>
      <ul className="cy-rows">{t.changes.map((c, i) => <li key={i}><span>{typo(c)}</span></li>)}</ul>
      <Sub>How each outfit means to meet them</Sub>
      <KV rows={stances.map((x) => ({ k: <Hover tip={<><h5>{cap(x.short)}</h5><div><i>{typo(x.label)}</i></div><div>{typo(x.gloss)}</div><div className="muted">{typo(x.hint)}</div></>}>{cap(x.short)}</Hover>, v: t.stances.filter((y) => y.key === x.key).map((y, i) => <span key={y.outfit}>{i ? ', ' : ''}{y.mine ? <b>{y.name}</b> : y.name}</span>) }))} />
      {t.past.length > 1 && <p className="cy-line">Your family, era by era: {t.past.map((p, i) => <span key={p.era}>{i ? '; ' : ''}{p.name}, <i>{p.label}</i>{p.misread && <span className="blood"> (misread)</span>}</span>)}.</p>}
    </Fold>
  );
}

// ---------------------------------------------------------------- one neighbourhood

const HEARS: Record<string, string> = { dominion: 'You hear of plans while they are made, and can get in their way.', medium: 'You hear most things while they happen, and can get in their way.', foothold: 'You hear after the fact, and not always right. You can’t lift a hand here.', thin: 'Only talk reaches you.', none: 'Only the big things reach you, as news.' };
const PRECINCT: Record<string, string> = { yours: 'the precinct is yours', 'leaning your way': 'the precinct leans your way', 'a friend or two': 'a friend or two in the precinct', 'against you': 'the precinct is against you', nobody: 'nobody of yours in the precinct' };
const GRUDGE = { nemesis: 'sworn against you', rival: 'a rival', grudge: 'a grudge' } as const;

/** Everything about one neighbourhood, or one part of it when `only` says which. */
function Streets({ h, hub, m, city, byId, marked, only }: { h: MapHood; hub?: HoodHub; m: MapView; city?: CityView; byId: Map<number, OutfitRow>; marked?: string; only?: Part }) {
  const show = (p: Part) => !only || only === p;
  const nav = useNav(), here = m.marks.filter((k) => k.hood === h.id && k.kind !== 'raid' && k.kind !== 'blood'), houses = city?.houses.filter((x) => x.hoods.includes(h.id)) ?? [];
  const venues = [...(m.venuesByHood[h.id] ?? [])].sort((a, b) => Number(b.ours) - Number(a.ours) || Number(b.owner !== undefined) - Number(a.owner !== undefined) || b.tier - a.tier), keeper = new Map(hub?.shops.map((s) => [s.id, s]));
  const heat = h.heat > 55 ? 'raids coming' : h.heat > 30 ? 'watched' : h.heat > 10 ? 'noticed' : 'quiet';
  const deed = async (key: string) => { const r = await sim.command<{ ok: boolean; text: string }>({ c: 'deed', key: key.split(':')[0], hood: h.id }); if (r) nav.toast(r.text); nav.refresh(); };
  return (
    <>
      {show('facts') && <KV rows={[
        { k: <Hover tip="How hard the law is looking at this neighbourhood. It cuts what every place here earns, by about a quarter at the worst, and when it’s bad enough the raids come. It cools month by month if things stay quiet, and quiet men and quiet rackets add less.">Heat</Hover>, v: <><span className={h.heat > 55 ? 'blood' : ''}>{cap(heat)}</span>{h.heat > 15 && <> <button type="button" className="plink" onClick={() => nav.go('law', undefined, ['you', 'dept.fire'])}>Cool it</button></>}</> },
        h.ears && { k: <Hover tip={<><div>How well you hold this ground. It decides how much of what goes on here you hear about.</div>{h.ears.why.length > 0 && <div className="muted">{cap(h.ears.why.join(', '))}.</div>}</>}>Your hold</Hover>, v: <><Hover tip={HEARS[h.ears.grade]}>{cap(h.ears.word)}</Hover></> },
        h.income !== undefined && { k: <Hover tip="What your places here brought in last month.">Your takings</Hover>, v: `${money(h.income)} last month` }, h.rivalIncome !== undefined && { k: 'Theirs', v: `About ${money(h.rivalIncome)}` },
        h.friends && { k: 'Friends', v: <Names list={h.friends} /> }, h.rivals && { k: 'Rivals', v: <Names list={h.rivals} /> },
      ]} />}
      {show('happening') && (here.length > 0 || h.ears?.grade !== 'none') && <Section title="What’s happening" aside={here.some((k) => { const f = m.favours[k.op ?? -1]; return !!f?.options.length && !f.own; }) ? `${m.favourLeft} of ${m.favourMax} favours left` : undefined} tip="A solid sign is something you know. A dotted one is only talk. Getting in the way of somebody else’s business is a favour, and you have only so many in a month. A move on a place of your own is another matter: you can answer that as often as you’ve the men and the money. Men who are sent are tied up for a month, and rivals can do the same to you.">
        {here.length === 0 && <Nothing>{h.ears?.grade === 'thin' ? 'Nothing has reached you from here. That isn’t the same as nothing happening.' : 'Nothing you know of.'}</Nothing>}
        {here.map((k) => <OpBox key={k.id} mk={k} box={k.op !== undefined ? m.favours[k.op] : undefined} picked={marked === k.id} />)}
      </Section>}
      {!hub ? <Nothing>{`Asking around ${h.name}…`}</Nothing> : <>
        {show('holds') && <Section title="Who holds it" tip="A presence is any place at all, a foothold a quarter of them, control half, and dominion four in five. The more you hold, the more you hear of what happens here.">
          {hub.outfits.length === 0 && <Nothing>Nobody yet. It’s up for anyone with the nerve, and a few friends with bats.</Nothing>}
          {hub.outfits.map((o) => <Stake key={o.id} o={o} hood={h.id} level={h.control.find((x) => x.outfit === o.id)?.level} war={byId.get(o.id)?.atWarWithYou} />)}
        </Section>}
        {show('name') && (h.sentiment || h.deeds) && <Section title="Your name here" id="city.name">
          {h.sentiment && <><Pull n={(h.sentiment.respect + 100) / 2} left="They resent you" right="They respect you" tip={<><div>How well the street likes and trusts your outfit. Feasts and coal build it; beatings, shakedowns and takeovers wear it down. It moves what your places here earn by up to a fifth.</div>{h.sentiment.does.map((t) => <div key={t}>{typo(t)}</div>)}</>} />
            <Gauge label={<T k="dread">Fear</T>} n={h.sentiment.fear} word={h.sentiment.fear > 60 ? 'they cross the street' : h.sentiment.fear > 25 ? 'they’re careful of you' : 'not much'} tip="How much the street dreads your outfit. It comes from violence and from the word going round. Fear keeps people paying, but nobody loves a man for it." /></>}
          {h.deeds && <Deeds list={h.deeds.map((d) => ({ key: d.key, label: d.label, hint: d.hint, off: d.enabled ? undefined : d.reason ?? 'Not now.', money: d.price || undefined }))} run={deed} />}
        </Section>}
        {show('enemies') && hub.opps.length > 0 && <Section title="Enemies here" tone="blood">{hub.opps.map((x) => <PersonRow key={x.ref.id} p={x.ref} quiet note={GRUDGE[x.level]} line={x.line ? cap(x.line) : cap(x.ref.role)} />)}</Section>}
        {show('law') && <Section title="The law here" aside={PRECINCT[hub.law.cover.word]}>
          {hub.law.seats.length === 0 && <Nothing>No official sits for these streets alone. The city’s big seats cover them all the same.</Nothing>}
          {hub.law.seats.map((x) => { const go = x.inst === 'police' ? 'law' : x.inst === 'prison' ? 'yard' : 'seats'; return <PersonRow key={x.id} p={x.holder} line={`${x.title}${x.take === 'yours' && x.pay ? `, ${money(x.pay)} a month` : x.take === 'theirs' ? `. Paid by ${x.by ?? 'another outfit'}` : ''}`} note={x.take === 'yours' ? 'yours' : undefined} end={<button type="button" className="btn" onClick={() => nav.go(go, undefined, [...(go === 'law' ? ['force'] : []), deskId(x.id)])}>What to do</button>} />; })}
          {hub.law.beat.count > 0 && <p className="cy-line">{hub.law.beat.count} {hub.law.beat.count === 1 ? 'patrolman walks' : 'patrolmen walk'} the beat{hub.law.beat.named.length > 0 && <>: <Names list={hub.law.beat.named} max={4} />{hub.law.beat.count > hub.law.beat.named.length ? ' and others' : ''}</>}.</p>}
        </Section>}
        {show('places') && <Section title="Places of business" aside={venues.length}>{venues.map((v) => <VenueRow key={v.id} v={v} kept={keeper.get(v.id)} picked={marked === `v${v.id}`} />)}</Section>}
        {show('homes') && hub.block.homes.length > 0 && <Section title="Who lives here" aside={hub.block.homes.length} tip={`The front doors you could put a name to. About ${hub.block.pop},000 people live in ${h.name}, and most of them are nobody you know.`}>{hub.block.homes.map((x) => <HomeRow key={x.key} x={x} picked={marked === `h${x.key}`} />)}</Section>}
        {show('families') && houses.length > 0 && <Fold id="city.families" title="Families living here" aside={houses.length} shut={!only}><ul className="cy-rows">{houses.map((x) => <li key={x.id}><span><button type="button" className="plink" onClick={() => nav.go('house', x.id)}>The {x.name}s</button>{x.outfits.length > 0 ? `, ${x.group === 'heads' ? 'who run' : 'with men in'} ${x.outfits.join(', ')}` : ''}{x.shops.length > 0 && `. ${x.shops.length > 2 ? `Keep ${x.shops.slice(0, 2).join(', ')} and ${x.shops.length - 2} more` : `Keep ${x.shops.join(' and ')}`}`}.</span><time>{x.members} living</time></li>)}</ul></Fold>}
      </>}
    </>
  );
}
const DOOR: Record<BlockHome['tone'], string> = { you: 'yours', kin: 'your family', ours: 'one of yours', friend: 'a friend', rival: 'no friend of yours', theirs: 'another outfit’s', law: 'the law', shop: 'keeps a place here', known: 'you know of them' };
/** One front door: the address, whose it is to the player, and whoever he knows behind it. `open` gives each of them a row. */
function HomeRow({ x, picked, open }: { x: BlockHome; picked?: boolean; open?: boolean }) {
  return (
    <div id={`home-${x.key.replace(/\W+/g, '-')}`} className={`cy-place cy-home${x.tone === 'you' ? ' yours' : ''}${picked ? ' picked' : ''}`}>
      <div className="top"><b>{x.tone === 'you' ? `Your ${HOME_WORD[x.grade].replace(/^A /, '').toLowerCase()}` : typo(x.at.replace(/ (at|behind) .*/, ''))}</b><span className={`cy-door${x.tone === 'rival' ? ' blood' : ''}`}>{x.tone === 'theirs' && x.outfit ? typo(x.outfit) : DOOR[x.tone]}</span></div>
      <p>{typo(cap(x.at.replace(/^.*? (at|behind) /, '$1 ')))}.{!open && <> <Names list={x.people} max={4} />{x.more > 0 && ` and ${x.more} more`}.</>}</p>
      {open && x.people.map((p) => <PersonRow key={p.id} p={p} quiet line={cap(p.post || p.role)} />)}
      {open && x.more > 0 && <p>{x.more} more you couldn’t put a name to.</p>}
    </div>
  );
}
function Stake({ o, hood, level, war }: { o: HubOutfit; hood: number; level?: string; war?: boolean }) {
  const men = [...o.leaders, ...o.men];
  return (
    <div className={`cy-stake${o.mine ? ' yours' : ''}`}>
      <Swatch pattern={o.pattern} /><b><OutfitName id={o.id} hood={hood}>{cap(o.name)}</OutfitName></b><span className={war ? 'blood' : ''}>{war ? 'at war with you' : level ? cap(LEVEL_WORD[level]) : 'no places here'}</span>
      <p>{[o.venues > 0 && places(o.venues), o.based > 0 && `${o.based} ${o.based === 1 ? 'man lives' : 'men live'} here`].filter(Boolean).join(', ')}{men.length > 0 && <>: <Names list={men} max={5} />{o.hidden > 0 && `, and ${o.hidden} you couldn’t put a name to`}</>}.</p>
    </div>
  );
}

// ---------------------------------------------------------------- a place of business

/** Moves on a place are planned first: who goes, and who gets it. */
const PLANNED = new Set(['shakedown', 'takeover', 'hijack', 'bombing']);
function Moves({ list }: { list: BizView[] }) {
  const nav = useNav(), [plan, setPlan] = useState<BizView>();
  const run = async (key: string) => {
    const a = list.find((x) => deedOf(x).key === key); if (!a) return; if (PLANNED.has(a.key)) { setPlan(a); return; }
    const r = await sim.command<string>(a.key === 'callin' ? { c: 'place', id: a.target, set: 'callin' } : { c: 'biz', key: a.key, target: a.target }); nav.refresh(); if (r) nav.toast(r);
  };
  return <><Deeds list={list.map((a) => { const d = deedOf(a); return { ...d, hard: d.hard && !PLANNED.has(a.key) }; })} run={run} />{plan && <PlanMove move={plan.key} venue={plan.target} onClose={() => setPlan(undefined)} />}</>;
}
export function VenueRow({ v, showHood, picked, kept }: { v: VenueView; showHood?: boolean; picked?: boolean; kept?: HoodHub['shops'][number] }) {
  const nav = useNav(), [open, setOpen] = useState(false), city = nav.screen === 'city', acts = v.run ? v.actions.filter((a) => a.key !== 'take_over_running') : v.actions, show = acts.length > 0 && (open || !city);
  const row = { id: v.id, name: v.name, hood: v.hood, hoodName: v.hoodName, kind: v.kind, street: v.street };
  return (
    <div id={`venue-${v.id}`} className={`cy-place${v.ours ? ' yours' : ''}${v.closed ? ' shut' : ''}${picked ? ' picked' : ''}`}>
      <div className="top"><b>{city ? typo(cap(v.name)) : <PlaceLink hood={v.hood} venue={row}>{cap(v.name)}</PlaceLink>}</b><Hover className="term size" tip="How much the place can earn, from I to III.">{TIER[v.tier]}</Hover>
        {city && acts.length > 0 && <button type="button" className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>What to do</button>}</div>
      <p>{typo(cap(v.kindLabel))} on {typo(v.street)}{showHood && <>, <PlaceLink hood={v.hood}>{v.hoodName}</PlaceLink></>}{v.front && ', a front'}{v.closed && <span className="blood">, padlocked</span>}.{kept?.proprietor && <> Kept by <Name p={kept.proprietor} quiet />.</>}</p>
      <p>{v.ownerName ? <>{typo(cap(v.ownerName))}{v.racketLabel && <>: <Hover tip={<>{v.racketTold} See <T k="rackets">rackets</T>.</>}>{v.racketLabel}</Hover></>}</> : 'Pays nobody'}{v.manager && <>, run by <Name p={v.pit ?? v.manager} quiet />{v.pit && <>, the <T k="pitboss">pit boss</T></>}</>}{v.earned !== undefined && v.earned > 0 && <>. {money(v.earned)} last month{v.run?.should ? `, about ${money(v.run.should)} in an ordinary one` : ''}</>}.{v.heat > 30 && <span className="blood"> Hot.</span>}{v.heat > 30 && v.ours && <> <button type="button" className="plink" onClick={() => nav.go('law', undefined, ['you', 'dept.fire'])}>Cool it</button></>}</p>
      {!!v.notes?.length && <p className="note">{typo(cap(v.notes.join('. ')))}.</p>}
      {v.run && <PlaceRun v={v} run={v.run} />}
      {show && <Moves list={acts} />}
    </div>
  );
}
