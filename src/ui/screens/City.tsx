import { useState } from 'react';
import type { CityView, MapHood, MapView, OutfitRow, TimesView, VenueView } from '../../sim/viewtypes';
import { Fold, Hover, Loading, PersonLink, T, useNav } from '../components';
import { useQuery } from '../hooks';
import { CityMap, LEVEL_WORD, Swatch, WEALTH } from '../citymap';
import { BizButtons } from './Family';
import { HERITAGE_LABEL } from '../../sim/data/names';
import type { Heritage } from '../../sim/types';

const TIER = ['', 'I', 'II', 'III'];

export function CityScreen() {
  const nav = useNav();
  const m = useQuery<MapView>({ q: 'map' });
  const c = useQuery<CityView>({ q: 'city' });
  const [sel, setSel] = useState<number>();
  if (!m) return <Loading what="Unfolding the map" />;
  const byId = new Map(m.outfits.map((o) => [o.id, o]));
  const hood = sel !== undefined ? m.hoods[sel] : undefined;
  return (
    <div>
      <h1>New Harrow</h1>
      <p className="ink2">Five boroughs, {m.hoods.length} neighbourhoods, and who holds them in {m.year}. Hatching shows the strongest outfit in each; the darker it is, the tighter their grip. Click a neighbourhood for its rackets.</p>
      <div className="map-layout">
        <div className="map-wrap">
          <CityMap m={m} byId={byId} sel={sel} onSel={setSel} />
        </div>
        <div className="map-side">
          {hood ? <HoodPanel h={hood} venues={m.venuesByHood[hood.id] ?? []} byId={byId} onClose={() => setSel(undefined)} /> : <Legend m={m} />}
        </div>
      </div>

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
          {c.feuds.map((f, i) => <div key={i} className="ledger-row"><span className="yr">{f.started}</span><span>The {f.a}s and the {f.b}s{f.deaths ? `, ${f.deaths} dead` : ''}</span><span className="sz large">heat {f.heat}</span></div>)}
          <div className="tab-label"><span>THE FAMILIES OF NOTE</span></div>
          <div className="grid2">
            {c.houses.slice(0, 30).map((h) => (
              <button key={h.id} className="outfit-card" style={{ textAlign: 'left' }} onClick={() => nav.go('house', h.id)}>
                <b className="cond" style={{ fontSize: 18 }}>The {h.name}s</b>
                <span className="small muted">{h.members} living{h.civilian ? ' · outside the life' : ''}{h.head ? ` · head: ${h.head.first} ${h.head.last}` : ''}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The era, what it changed, and how every outfit in the city has chosen to meet it. */
function Times({ t }: { t: TimesView }) {
  const seen = new Set<string>();
  const words = t.stances.filter((x) => { if (seen.has(x.key) || !x.gloss) return false; seen.add(x.key); return true; });
  return (
    <section className="times" aria-label="The times">
      <Fold id="c.times" title="THE TIMES" aside={`${t.name}, ${t.from} to ${t.to}`}>
        <p className="times-line">{t.line}</p>
        <ul className="times-changes">{t.changes.map((c, i) => <li key={i}>{c}</li>)}</ul>
        <div className="small muted" style={{ margin: '12px 0 2px' }}>How each outfit means to meet them</div>
        {t.stances.map((x) => (
          <div key={x.outfit} className={`ledger-row${x.mine ? ' mine' : ''}`}>
            <span className="yr">{x.since}</span>
            <span>{x.mine ? <b>{cap(x.name)}</b> : cap(x.name)}</span>
            <Hover className="ink2 times-stance term" tip={<><h5>{cap(x.short)}</h5><div className="small"><i>{x.label}</i></div><div style={{ marginTop: 6 }}>{x.gloss}</div><div className="small muted" style={{ marginTop: 6 }}>In the game: {x.hint}</div></>}>{x.short}</Hover>
          </div>
        ))}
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
          <span><b>{cap(o.name)}</b><br /><span className="small muted">{o.venues} {o.venues === 1 ? 'place' : 'places'} · {o.members} men{o.seat ? ' · a seat at the Commission' : ''}{o.atWarWithYou ? ' · at war with you' : ''}</span></span>
        </div>
      ))}
      <p className="small muted" style={{ marginTop: 10 }}>A dashed red edge means the precinct is under pressure there. Raids follow.</p>
    </div>
  );
}

function HoodPanel({ h, venues, byId, onClose }: { h: MapHood; venues: VenueView[]; byId: Map<number, OutfitRow>; onClose: () => void }) {
  return (
    <div className="hood-panel">
      <div className="hood-head">
        <h2>{h.name}</h2>
        <button className="btn" onClick={onClose} aria-label="Back to the legend">×</button>
      </div>
      <div className="small muted">{h.borough} · {WEALTH[h.wealth]} · {h.heritage.map((x) => HERITAGE_LABEL[x as Heritage] ?? x).join(', ')}{h.docks ? ' · the docks' : ''}{h.night ? ' · nightlife' : ''}</div>
      <div className="facts" style={{ marginTop: 10 }}>
        <dt>Heat</dt><dd><span className={h.heat > 55 ? 'blood' : ''}>{h.heat > 55 ? 'raids coming' : h.heat > 30 ? 'watched' : h.heat > 10 ? 'noticed' : 'quiet'}</span></dd>
        {h.sentiment && <><dt>The street</dt><dd>{h.sentiment.respect > 15 ? 'respects you' : h.sentiment.respect < -15 ? 'resents you' : 'neither loves nor hates you'}{h.sentiment.fear > 25 ? ', and fears you' : ''}</dd></>}
        <dt>Held by</dt><dd>{h.control.length ? h.control.map((x) => `${byId.get(x.outfit)?.name ?? 'an outfit'} (${LEVEL_WORD[x.level]})`).join('; ') : 'nobody'}</dd>
      </div>
      <div className="tab-label"><span>PLACES OF BUSINESS</span><span>{venues.length}</span></div>
      {venues.map((v) => <VenueRow key={v.id} v={v} />)}
    </div>
  );
}

export function VenueRow({ v, showHood }: { v: VenueView; showHood?: boolean }) {
  return (
    <div className={`venue${v.ours ? ' ours' : ''}${v.closed ? ' closed' : ''}`}>
      <div className="venue-top">
        <span className="vname">{cap(v.name)}</span>
        <span className="tier" title="How much the place can earn">{TIER[v.tier]}</span>
      </div>
      <div className="small ink2">{v.kindLabel} on {v.street}{showHood ? `, ${v.hoodName}` : ''}{v.front ? ' · a front' : ''}{v.closed ? ' · padlocked' : ''}</div>
      <div className="small muted">
        {v.ownerName ? <>{cap(v.ownerName)}{v.racketLabel ? `: ${v.racketLabel}` : ''}</> : 'Pays nobody.'}
        {v.manager && <> · run by <PersonLink p={v.manager} /></>}
        {v.earned !== undefined && v.earned > 0 && <> · ${v.earned.toLocaleString()} last month</>}
        {v.heat > 30 && <span className="blood"> · hot</span>}
      </div>
      {v.actions.length > 0 && <BizButtons list={v.actions} compact />}
    </div>
  );
}
