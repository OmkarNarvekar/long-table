import { PlaceRun } from './Place';
import { useEffect, useState, type ReactNode } from 'react';
import { edition } from '../../edition/ui';
import type { CityHouse, CityView, HoodHub, HubOutfit, HubShop, MapHood, MapView, OutfitRow, PersonRef, TimesView, VenueView } from '../../sim/viewtypes';
import { sim } from '../client';
import { Fold, Hover, Meter, setFolds, Loading, PersonLink, PlaceLink, T, useNav } from '../components';
import { useQuery } from '../hooks';
import { CityMap, LEVEL_WORD, Swatch, WEALTH, type MapMode } from '../citymap';
import { OpBox, Ticker } from '../mapops';
import { BizButtons } from './Family';
import { HERITAGE_LABEL } from '../../sim/data/names';
import type { Heritage } from '../../sim/types';

const TIER = ['', 'I', 'II', 'III'];
/** An outfit's name, with whatever the edition has to say about it. */
function OutfitName(p: { id: number; hood?: number; children: ReactNode }) { const Own = edition.OutfitName; return Own ? <Own {...p} /> : <>{p.children}</>; }

/** The last map jump the City tab acted on, so coming back to the tab later starts at the top instead of jumping again. */
let handledMap = 0;

export function CityScreen() {
  const nav = useNav();
  const m = useQuery<MapView>({ q: 'map' });
  const c = useQuery<CityView>({ q: 'city' });
  const [sel, setSel] = useState<number>();
  const [mode, setMode] = useState<MapMode>(() => { try { return (localStorage.getItem('lt-mapmode') as MapMode) || 'control'; } catch { return 'control'; } });
  const [focus, setFocus] = useState<{ hood: number; n: number; venue?: number }>();
  const [marked, setMarked] = useState<string>();
  const pickMode = (x: MapMode) => { setMode(x); try { localStorage.setItem('lt-mapmode', x); } catch { /* private mode */ } };
  const go = (hood: number, mark?: string, venue?: number) => { setSel(hood); setMarked(mark); setFocus({ hood, venue, n: (focus?.n ?? 0) + 1 }); };
  // a name somewhere in the game was clicked: come to the neighbourhood, and to the place if it was one
  useEffect(() => { if (nav.mapTo && nav.mapTo.n !== handledMap) { handledMap = nav.mapTo.n; go(nav.mapTo.hood, nav.mapTo.venue !== undefined ? `v${nav.mapTo.venue}` : undefined, nav.mapTo.venue); } }, [nav.mapTo?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (marked?.startsWith('v')) window.setTimeout(() => document.getElementById(`venue-${marked.slice(1)}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 250); }, [marked, sel]);
  useEffect(() => { if (sel !== undefined && window.innerWidth < 1300) document.querySelector('.map-side')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [sel]);
  const hub = useQuery<HoodHub>(sel !== undefined ? { q: 'hood', id: sel } : null);
  if (!m) return <Loading what="Unfolding the map" />;
  const byId = new Map(m.outfits.map((o) => [o.id, o]));
  const hood = sel !== undefined ? m.hoods[sel] : undefined;
  return (
    <div>
      <h1>New Harrow</h1>
      <p className="ink2">Five boroughs, {m.hoods.length} neighbourhoods, and who holds them in {m.year}. Drag to move, scroll or pinch to come closer, and change the mode to see heat, money, what is happening and who your friends are. The more of a neighbourhood you hold, the more of what goes on in it reaches you. Click one to see who matters there.</p>
      <div className="map-layout">
        <div className="map-wrap">
          <CityMap m={m} byId={byId} sel={sel} onSel={setSel} mode={mode} onMode={pickMode} focus={focus} marked={marked} onMark={(id, h) => go(h, id)} />
          <Ticker m={m} onGo={(t) => go(t.hood, t.op !== undefined ? `op${t.op}` : undefined)} />
        </div>
        <div className="map-side">
          {hood ? <HoodPanel h={hood} m={m} venues={m.venuesByHood[hood.id] ?? []} byId={byId} marked={marked} onClose={() => { setSel(undefined); setMarked(undefined); }} /> : <Legend m={m} />}
        </div>
      </div>

      {hood && hub && hub.id === hood.id && <HoodHubView hub={hub} />}
      {hood && (!hub || hub.id !== hood.id) && <p className="muted small" style={{ marginTop: 18 }}>Asking around {hood.name}…</p>}

      {m.times && <Times t={m.times} />}

      {m.wars.length > 0 && (
        <>
          <div className="tab-label"><span>WARS IN THE CITY</span></div>
          {m.wars.map((x) => <div key={x.id} className="ledger-row"><span className="yr">{x.started}</span><span>{cap(x.aName)} against {x.bName}, over {x.cause}</span><span className="sz large">{x.losses} dead</span></div>)}
        </>
      )}

      {c && (
        <>
          <div className="tab-label"><span><T k="feud">OPEN BLOOD FEUDS</T></span></div>
          {c.feuds.length === 0 && <p className="muted">The city is, for the moment, at peace with itself.</p>}
          {c.feuds.map((f, i) => <div key={i} className="ledger-row"><span className="yr">{f.started}</span><span>The <button type="button" className="plink" onClick={() => nav.go('house', f.aId)}>{f.a}s</button> and the <button type="button" className="plink" onClick={() => nav.go('house', f.bId)}>{f.b}s</button>{f.deaths ? `, ${f.deaths} dead` : ''}</span><span className="sz large">heat {f.heat}</span></div>)}
          <Families houses={c.houses} sel={sel} hoodName={hood?.name} hoodNames={m.hoods.map((x) => x.name)} onAll={() => setSel(undefined)} />
        </>
      )}
    </div>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The era, what it changed, and how every outfit in the city has chosen to meet it. */
function Times({ t }: { t: TimesView }) {
  const seen = new Set<string>();
  const glossed = new Set<string>();
  const words = t.stances.filter((x) => { if (seen.has(x.key) || !x.gloss) return false; seen.add(x.key); return true; });
  return (
    <section className="times" aria-label="The times">
      <Fold id="c.times" title="THE TIMES" aside={`${t.name}, ${t.from} to ${t.to}`}>
        <p className="times-line">{t.line}</p>
        <ul className="times-changes">{t.changes.map((c, i) => <li key={i}>{c}</li>)}</ul>
        <div className="small muted" style={{ margin: '12px 0 2px' }}>How each outfit means to meet them</div>
        {t.stances.map((x) => {
          // the plain-English line is said once, under the first outfit that holds the stance; the fold below says it all
          const first = !glossed.has(x.key);
          glossed.add(x.key);
          return (
          <div key={x.outfit} className="stance">
          <div className={`ledger-row${x.mine ? ' mine' : ''}`}>
            <span className="yr">{x.since}</span>
            <span>{x.mine ? <b>{cap(x.name)}</b> : cap(x.name)}</span>
            <Hover className="ink2 times-stance term" tip={<><h5>{cap(x.short)}</h5><div className="small"><i>{x.label}</i></div><div style={{ marginTop: 6 }}>{x.gloss}</div><div className="small muted" style={{ marginTop: 6 }}>In the game: {x.hint}</div></>}>{x.short}</Hover>
          </div>
          {x.gloss && first && <p className="small muted stance-gloss">{firstSentence(x.gloss)}</p>}
          </div>
          );
        })}
        {words.length > 0 && (
          <Fold id="c.words" title="WHAT THE WORDS MEAN" aside="in plain English">
            {words.map((x) => (
              <div key={x.key} className="gloss-row">
                <b className="cond">{cap(x.short)}</b>
                <p>{x.gloss}</p>
                <p className="small muted">In the game: {x.hint}</p>
              </div>
            ))}
          </Fold>
        )}
        {t.past.length > 1 && (
          <p className="small ink2" style={{ marginTop: 10 }}>
            Your family, era by era: {t.past.map((p, i) => <span key={p.era}>{i ? '; ' : ''}{p.name}, <i>{p.label}</i>{p.misread ? <span className="blood"> (misread)</span> : ''}</span>)}.
          </p>
        )}
      </Fold>
    </section>
  );
}

function Legend({ m }: { m: MapView }) {
  const outfits = m.outfits.slice().sort((a, b) => (b.mine ? 1 : 0) - (a.mine ? 1 : 0) || b.venues - a.venues);
  return (
    <div className="legend">
      <div className="tab-label" style={{ marginTop: 0 }}><span>WHO HOLDS WHAT</span></div>
      {outfits.map((o) => (
        <div key={o.id} className={`legend-row${o.mine ? ' mine' : ''}`}>
          <Swatch pattern={o.pattern} />
          <span><b><OutfitName id={o.id}>{cap(o.name)}</OutfitName></b><br /><span className="small muted">{o.venues} {o.venues === 1 ? 'place' : 'places'} · {o.members} men{o.seat ? ' · a seat at the Commission' : ''}{o.atWarWithYou ? ' · at war with you' : ''}</span></span>
        </div>
      ))}
      <p className="small muted" style={{ marginTop: 10 }}>A dashed red edge means the precinct is under pressure there. Raids follow.</p>
      <div className="tab-label"><span>THE SIGNS</span></div>
      <p className="small muted" style={{ margin: 0 }}>A solid sign is something you know. A dotted sign with a ? is only talk. A red ring means it is aimed at you. Signs that have just appeared pulse once.</p>
    </div>
  );
}

/** How the street stands toward the player's outfit, and what he can do about it. */
function Standing({ h }: { h: MapHood }) {
  const nav = useNav();
  if (!h.deeds && !h.sentiment) return null;
  const r = h.sentiment?.respect ?? 0, f = h.sentiment?.fear ?? 0;
  const run = async (key: string) => {
    const res = await sim.command<{ ok: boolean; text: string }>({ c: 'deed', key, hood: h.id });
    if (res) nav.toast(res.text);
    nav.refresh();
  };
  return (
    <div className="standing">
      <div className="tab-label"><span>YOUR NAME HERE</span></div>
      <Meter label={<T k="liking">Respect</T>} value={r} tip="How well the street likes and trusts your outfit. Feasts and coal build it; beatings, shakedowns and takeovers wear it down. It moves what your places here earn by up to a fifth." />
      <Meter label={<T k="dread">Fear</T>} value={f} min={0} max={100} tip="How much the street dreads your outfit. It comes from violence and from the word going round. Fear keeps people paying but nobody loves a man for it." />
      {h.deeds?.map((d) => (
        <div key={d.key} className="deed">
          <Hover tip={d.hint}><button type="button" className="btn" disabled={!d.enabled} onClick={() => run(d.key)}>{d.label}{d.price ? ` · $${d.price.toLocaleString()}` : ''}</button></Hover>
          {d.reason && <span className="small muted"> {d.reason}</span>}
        </div>
      ))}
    </div>
  );
}

function HoodPanel({ h, m, venues, byId, marked, onClose }: { h: MapHood; m: MapView; venues: VenueView[]; byId: Map<number, OutfitRow>; marked?: string; onClose: () => void }) {
  const nav = useNav();
  const here = m.marks.filter((k) => k.hood === h.id && k.kind !== 'raid' && k.kind !== 'blood');
  return (
    <div className="hood-panel">
      <div className="hood-head">
        <h2>{h.name}</h2>
        <button className="btn" onClick={onClose} aria-label="Back to the legend">×</button>
      </div>
      <div className="small muted">{h.borough} · {WEALTH[h.wealth]} · {h.heritage.map((x) => HERITAGE_LABEL[x as Heritage] ?? x).join(', ')}{h.docks ? ' · the docks' : ''}{h.night ? ' · nightlife' : ''}</div>
      <div className="facts" style={{ marginTop: 10 }}>
        <dt><Hover tip="How hard the law is looking at this neighbourhood. It cuts what every place here earns (up to about a quarter at the worst) and above 55 raids come. It cools month by month if things stay quiet, and quiet men and quiet rackets add less.">Heat</Hover></dt><dd><span className={h.heat > 55 ? 'blood' : ''}>{h.heat > 55 ? 'raids coming' : h.heat > 30 ? 'watched' : h.heat > 10 ? 'noticed' : 'quiet'}</span>{h.heat > 15 && <> · <button type="button" className="plink" onClick={() => nav.go('law')}>cool it</button></>}</dd>
        {h.sentiment && <><dt><Hover tip="What the neighbourhood thinks of your outfit. Respect and fear are built by what your outfit does here, and fear comes from violence. Between them they move what your places here earn by up to a fifth either way.">The street</Hover></dt><dd>{h.sentiment.respect > 15 ? 'respects you' : h.sentiment.respect < -15 ? 'resents you' : 'neither loves nor hates you'}{h.sentiment.fear > 25 ? ', and fears you' : ''}{h.sentiment.does.map((t) => <span key={t} className="small muted block">{t}</span>)}</dd></>}
        {h.ears && <><dt><Hover tip="How well you hold this ground. It decides how much of what goes on here you hear about.">Your hold</Hover></dt><dd>{h.ears.word}{h.ears.why.length ? <span className="small muted"> ({h.ears.why.join(', ')})</span> : ''}<br /><span className="small muted">{h.ears.grade === 'dominion' ? 'You hear of plans while they are made, and can get in their way.' : h.ears.grade === 'medium' ? 'You hear most things while they happen, and can get in their way.' : h.ears.grade === 'foothold' ? 'You hear after the fact, and not always right. You cannot lift a hand here.' : h.ears.grade === 'thin' ? 'Only talk reaches you.' : 'Only the big things reach you, as news.'}</span></dd></>}
        {h.income !== undefined && <><dt><Hover tip="What your places here brought in last month.">Your takings</Hover></dt><dd>${h.income.toLocaleString()} last month</dd></>}
        {h.rivalIncome !== undefined && <><dt>Theirs</dt><dd>about ${h.rivalIncome.toLocaleString()}</dd></>}
        {h.friends && <><dt>Friends</dt><dd>{h.friends.map((f, i) => <span key={f.id}>{i > 0 && ', '}<PersonLink p={f} /></span>)}</dd></>}
        {h.rivals && <><dt>Rivals</dt><dd>{h.rivals.map((f, i) => <span key={f.id}>{i > 0 && ', '}<PersonLink p={f} /></span>)}</dd></>}
        <dt><Hover tip="Share of the places here. Presence is any at all, a foothold a quarter, control half, and dominion four in five. The more you hold, the more you hear of what happens here.">Held by</Hover></dt><dd>{h.control.length ? h.control.map((x, i) => { const o = byId.get(x.outfit); return <span key={x.outfit} className="held">{i > 0 && ' '}{o && <Swatch pattern={o.pattern} />} {o ? <OutfitName id={o.id} hood={h.id}>{o.name}</OutfitName> : 'an outfit'} ({LEVEL_WORD[x.level]})</span>; }) : 'nobody'}</dd>
      </div>
      <Standing h={h} />
      <div className="tab-label"><span>WHAT IS HAPPENING HERE</span><span>{here.length}</span></div>
      {here.length === 0 && <p className="small muted" style={{ margin: 0 }}>{h.ears && (h.ears.grade === 'none' || h.ears.grade === 'thin') ? 'Nothing has reached you from here. That is not the same as nothing happening.' : 'Nothing you know of.'}</p>}
      {here.map((k) => <OpBox key={k.id} mk={k} box={k.op !== undefined ? m.favours[k.op] : undefined} picked={marked === k.id} />)}
      {here.some((k) => m.favours[k.op ?? -1]?.options.length) && <p className="small muted" style={{ marginTop: 6 }}>Men sent on a favour are tied up for a month. Rivals can do the same to you.</p>}
      <div className="tab-label"><span>PLACES OF BUSINESS</span><span>{venues.length}</span></div>
      {venues.map((v) => <VenueRow key={v.id} v={v} picked={marked === `v${v.id}`} />)}
    </div>
  );
}

/** The first sentence of a longer explanation: enough to tell a player what a period word means without opening anything. */
const firstSentence = (t: string) => { const m = /^(.+?[.!?])(\s|$)/.exec(t); return m ? m[1] : t; };

/** A run of names, the first few shown and the rest a click away. */
function Names({ list, limit = 6 }: { list: PersonRef[]; limit?: number }) {
  const [all, setAll] = useState(false);
  const shown = all ? list : list.slice(0, limit);
  return (
    <>
      {shown.map((p, i) => <span key={p.id}>{i > 0 && ', '}<PersonLink p={p} /></span>)}
      {list.length > limit && <> <button type="button" className="plink" onClick={() => setAll(!all)}>{all ? 'fewer' : `and ${list.length - limit} more`}</button></>}
    </>
  );
}

const TAKE_WORD = { yours: 'in your pocket', theirs: 'on another\'s payroll', nobody: 'nobody\'s' } as const;

function Stake({ o, hood }: { o: HubOutfit; hood: number }) {
  return (
    <div className={`stake${o.mine ? ' mine' : ''}`}>
      <div className="stake-head">
        <Swatch pattern={o.pattern} />
        <span><b><OutfitName id={o.id} hood={hood}>{cap(o.name)}</OutfitName></b>{o.mine && <span className="small muted"> (yours)</span>}<br />
          <span className="small muted">{o.venues > 0 ? `${o.venues} ${o.venues === 1 ? 'place' : 'places'} held here` : 'holds nothing here'} · {o.based > 0 ? `${o.based} ${o.based === 1 ? 'man lives' : 'men live'} here` : 'nobody lives here'}</span></span>
      </div>
      {o.leaders.length > 0 && <p className="small stake-line"><b className="cond">The big men.</b> <Names list={o.leaders} /></p>}
      {o.men.length > 0 && <p className="small stake-line"><b className="cond">{o.mine ? 'Your men.' : 'Men you know of.'}</b> <Names list={o.men} /></p>}
      {o.hidden > 0 && <p className="small muted stake-line">{o.men.length + o.leaders.length > 0 ? `And ${o.hidden} more` : `${o.hidden} ${o.hidden === 1 ? 'man' : 'men'}`}, nobody you could put a name to.</p>}
    </div>
  );
}

function ShopRow({ s }: { s: HubShop }) {
  const nav = useNav();
  return (
    <div className={`shop${s.closed ? ' closed' : ''}`}>
      <div className="venue-top"><span className="vname">{cap(s.name)}</span></div>
      <div className="small ink2">{cap(s.kindLabel)} on {s.street}{s.closed ? ' · padlocked' : ''}</div>
      <div className="small muted">
        {s.proprietor ? <>Kept by <PersonLink p={s.proprietor} />{s.family && <>, of <button type="button" className="plink" onClick={() => nav.go('house', s.family!.id)}>the {s.family.name}s</button></>}</> : 'Nobody keeps it just now'}
        {' · '}{s.pays ? <>{s.ours ? <b className="blood">pays you</b> : <>pays {s.pays}</>}</> : 'pays nobody'}
      </div>
    </div>
  );
}

/** Click a neighbourhood and see who matters in it: the law, the outfits and their men, the people who mean you harm, the shops and the families behind them. */
/** Takes the player to an official's desk on Seats of Power (or the Yard, for the prisons), open, and scrolled to. */
function useToDesk() {
  const nav = useNav();
  return (id: number, inst: string) => {
    const yard = inst === 'prison';
    nav.go(yard ? 'yard' : 'seats');
    if (!yard) setFolds([inst === 'police' ? 'seats.police' : `seats.${inst}`], false);
    window.setTimeout(() => document.getElementById(`${yard ? 'man' : 'desk'}-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 400);
  };
}

function HoodHubView({ hub }: { hub: HoodHub }) {
  const toDesk = useToDesk();
  const here = hub.outfits.length;
  return (
    <section className="hub" aria-label={`Who matters in ${hub.name}`}>
      <div className="hub-head"><h2>Who matters in {hub.name}</h2><span className="small muted">{hub.borough}</span></div>
      <div className="hub-grid">
        <div className="hub-col">
          <div className="tab-label"><span>THE LAW HERE</span><span>the precinct is {hub.law.cover.word}</span></div>
          {hub.law.seats.length === 0 && <p className="muted small">No official sits for these streets alone. The city\'s big seats cover them all the same.</p>}
          {hub.law.seats.map((x) => (
            <div key={x.id} className="law-row">
              <div><span className="small muted">{x.title}</span><br /><PersonLink p={x.holder} />{' '}<Hover tip={`Opens ${x.holder.first} ${x.holder.last}'s desk, where you can see what he wants and what you can do about him.`}><button type="button" className="plink small" onClick={() => toDesk(x.id, x.inst)}>his desk</button></Hover></div>
              <span className={`take ${x.take}`}>{x.take === 'yours' ? `yours${x.pay ? `, $${x.pay.toLocaleString()} a month` : ''}` : x.take === 'theirs' ? `${x.by ?? 'another outfit'}\'s` : TAKE_WORD.nobody}</span>
            </div>
          ))}
          <p className="small" style={{ marginTop: 8 }}>
            <b className="cond">The beat.</b>{' '}
            {hub.law.beat.count === 0 ? 'No patrolman lives on these streets.' : <>{hub.law.beat.count} {hub.law.beat.count === 1 ? 'patrolman walks' : 'patrolmen walk'} it{hub.law.beat.named.length > 0 && <>: <Names list={hub.law.beat.named} limit={4} />{hub.law.beat.count > hub.law.beat.named.length ? ' and others' : ''}</>}.</>}
          </p>
        </div>
        <div className="hub-col">
          <div className="tab-label"><span>WHO HAS A STAKE</span><span>{here} {here === 1 ? 'outfit' : 'outfits'}</span></div>
          {here === 0 && <p className="muted small">Nobody has a stake here yet. It is up for anyone with the nerve, and a few friends with bats.</p>}
          {hub.outfits.map((o) => <Stake key={o.id} o={o} hood={hub.id} />)}
        </div>
        <div className="hub-col">
          <div className="tab-label"><span>WHO MEANS YOU HARM HERE</span><span>{hub.opps.length}</span></div>
          {hub.opps.length === 0 && <p className="muted small">Nobody who lives here has anything against you that you know of. Give it a month.</p>}
          {hub.opps.map((x) => (
            <div key={x.ref.id} className="opp">
              <div><PersonLink p={x.ref} /> <span className={`take ${x.level === 'grudge' ? 'nobody' : 'theirs'}`}>{x.level === 'nemesis' ? 'sworn against you' : x.level === 'rival' ? 'a rival' : 'a grudge'}</span></div>
              {x.line && <div className="small ink2">{x.line}</div>}
              <div className="small muted">{x.ref.role}, {x.ref.house} house</div>
            </div>
          ))}
        </div>
      </div>
      <Fold id="c.shops" title={`SHOPS AND THE FAMILIES BEHIND THEM`} aside={`${hub.shops.length} in ${hub.name}`}>
        {hub.shops.length === 0 && <p className="muted small">No shops to speak of.</p>}
        <div className="grid2">{hub.shops.map((x) => <ShopRow key={x.id} s={x} />)}</div>
      </Fold>
    </section>
  );
}

const GROUPS = [
  { key: 'heads', title: 'HEADS OF OUTFITS', blurb: 'The house of the man who runs each outfit.' },
  { key: 'tied', title: 'FAMILIES WITH MEN IN AN OUTFIT', blurb: 'Brothers, sons and cousins in somebody\'s outfit, whoever heads it.' },
  { key: 'civilian', title: 'CIVILIAN FAMILIES', blurb: 'Outside the life: the shopkeepers, the parish, the precinct. They keep the places that pay the envelopes.' },
] as const;

/** The families of note, in three groups, narrowed to the neighbourhood that is open on the map. */
function Families({ houses, sel, hoodName, hoodNames, onAll }: { houses: CityHouse[]; sel?: number; hoodName?: string; hoodNames: string[]; onAll: () => void }) {
  const [more, setMore] = useState<Record<string, number>>({});
  const here = sel === undefined ? houses : houses.filter((h) => h.hoods.includes(sel));
  return (
    <>
      <div className="tab-label"><span>THE FAMILIES OF NOTE</span><span>{sel === undefined ? `${houses.length} in the city` : `${here.length} living in ${hoodName}`}</span></div>
      {sel !== undefined && <p className="small muted" style={{ marginTop: 0 }}>Only the families with people living in {hoodName}. <button type="button" className="plink" onClick={onAll}>Show the whole city</button></p>}
      {GROUPS.map((g) => {
        const list = here.filter((h) => h.group === g.key);
        const limit = more[g.key] ?? 24;
        return (
          <Fold key={g.key} id={`c.fam.${g.key}`} title={g.title} aside={list.length}>
            <p className="small muted" style={{ marginTop: 0 }}>{g.blurb}</p>
            {list.length === 0 && <p className="muted small">{sel === undefined ? 'None.' : `None live in ${hoodName}.`}</p>}
            <FamilyCards list={list.slice(0, limit)} hoodNames={hoodNames} showHoods={sel === undefined} />
            {list.length > limit && <button type="button" className="btn" style={{ marginTop: 10 }} onClick={() => setMore({ ...more, [g.key]: limit + 24 })}>Show {Math.min(24, list.length - limit)} more of {list.length - limit}</button>}
          </Fold>
        );
      })}
    </>
  );
}

function FamilyCards({ list, hoodNames, showHoods }: { list: CityHouse[]; hoodNames: string[]; showHoods: boolean }) {
  const nav = useNav();
  return (
    <div className="grid2">
      {list.map((h) => (
        <button key={h.id} className="outfit-card" style={{ textAlign: 'left' }} onClick={() => nav.go('house', h.id)}>
          <b className="cond" style={{ fontSize: 18 }}>The {h.name}s</b>
          <span className="small muted">{h.members} living{h.head ? ` · head: ${h.head.first} ${h.head.last}` : ''}</span>
          {h.outfits.length > 0 && <span className="small ink2">{h.group === 'heads' ? `Runs ${h.outfits[0]}` : `With ${h.outfits.join(', ')}`}{h.group === 'heads' && h.outfits.length > 1 ? `; also with ${h.outfits.slice(1).join(', ')}` : ''}</span>}
          {h.shops.length > 0 && <span className="small ink2">Keeps {h.shops.slice(0, 2).join(' and ')}{h.shops.length > 2 ? ` and ${h.shops.length - 2} more` : ''}</span>}
          {showHoods && h.hoods.length > 0 && <span className="small muted">Lives in {h.hoods.slice(0, 2).map((x) => hoodNames[x]).filter(Boolean).join(' and ')}{h.hoods.length > 2 ? ' and elsewhere' : ''}</span>}
        </button>
      ))}
    </div>
  );
}

export function VenueRow({ v, showHood, picked }: { v: VenueView; showHood?: boolean; picked?: boolean }) {
  const nav = useNav();
  const row = { id: v.id, name: v.name, hood: v.hood, hoodName: v.hoodName, kind: v.kind, street: v.street };
  return (
    <div id={`venue-${v.id}`} className={`venue${v.ours ? ' ours' : ''}${v.closed ? ' closed' : ''}${picked ? ' picked' : ''}`}>
      <div className="venue-top">
        <span className="vname">{nav.screen === 'city' ? cap(v.name) : <PlaceLink hood={v.hood} venue={row}>{cap(v.name)}</PlaceLink>}</span>
        <Hover className="tier term" tip="How much the place can earn">{TIER[v.tier]}</Hover>
      </div>
      <div className="small ink2">{v.kindLabel} on {v.street}{showHood ? <>, <PlaceLink hood={v.hood}>{v.hoodName}</PlaceLink></> : ''}{v.front ? ' · a front' : ''}{v.closed ? ' · padlocked' : ''}</div>
      <div className="small muted">
        {v.ownerName ? <>{cap(v.ownerName)}{v.racketLabel ? <>: <Hover tip={<>{v.racketTold} See <T k="rackets">rackets</T>.</>}>{v.racketLabel}</Hover></> : ''}</> : 'Pays nobody.'}
        {v.manager && <> · run by <PersonLink p={v.pit ?? v.manager} />{v.pit && <>, <T k="pitboss">pit boss</T></>}</>}
        {v.earned !== undefined && v.earned > 0 && <> · ${v.earned.toLocaleString()} last month{v.run?.should ? `, about $${v.run.should.toLocaleString()} in an ordinary one` : ''}</>}
        {v.heat > 30 && <span className="blood"> · hot</span>}
        {v.heat > 30 && v.ours && <> · <button type="button" className="plink" onClick={() => nav.go('law')}>cool it</button></>}
      </div>
      {v.notes && v.notes.length > 0 && <div className="small venue-notes">{cap(v.notes.join(' · '))}</div>}
      {v.run && <PlaceRun v={v} run={v.run} />}
      {v.actions.length > 0 && <BizButtons list={v.run ? v.actions.filter((a) => a.key !== 'take_over_running') : v.actions} compact />}
    </div>
  );
}
