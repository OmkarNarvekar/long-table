import { useMemo, useState } from 'react';
import type { CityView, MapHood, MapView, OutfitRow, TimesView, VenueView } from '../../sim/viewtypes';
import { Hover, Loading, PersonLink, T, useNav } from '../components';
import { useQuery } from '../hooks';
import { boroughPaths, hoodCells, mainlandPath } from '../map';
import { BizButtons } from './Family';
import { HERITAGE_LABEL } from '../../sim/data/names';
import type { Heritage } from '../../sim/types';

const BOROUGH_LABELS: { name: string; x: number; y: number; rot?: number }[] = [
  { name: 'Northmoor', x: 800, y: 17 }, { name: 'Ashgrove', x: 994, y: 305, rot: 90 }, { name: 'Kingsferry', x: 735, y: 698 },
  { name: 'Sorrel Island', x: 318, y: 712 }, { name: 'Battery Isle', x: 512, y: 300, rot: -73 },
];
const LEVEL_OPACITY: Record<string, number> = { presence: 0.28, foothold: 0.5, control: 0.78, dominion: 1 };
const LEVEL_WORD: Record<string, string> = { presence: 'a presence', foothold: 'a foothold', control: 'control', dominion: 'dominion' };
const WEALTH = ['', 'poor', 'working', 'decent', 'comfortable', 'rich'];
const TIER = ['', 'I', 'II', 'III'];

/** Hatching, one per outfit, the way a period map would show holdings. Pattern 0 is always yours. */
export function HatchDefs() {
  const line = (d: string, cls = 'h') => <path d={d} className={cls} />;
  return (
    <defs>
      <pattern id="water" width="6" height="6" patternUnits="userSpaceOnUse">{line('M0,3H6', 'w')}</pattern>
      <pattern id="shore" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".55" className="dot" /></pattern>
      <pattern id="hp0" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" className="mine-bg" />{line('M0,0V5', 'mine')}</pattern>
      <pattern id="hp1" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">{line('M0,0V6')}</pattern>
      <pattern id="hp2" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">{line('M0,0V6')}</pattern>
      <pattern id="hp3" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">{line('M0,0V7')}{line('M0,0H7')}</pattern>
      <pattern id="hp4" width="6" height="6" patternUnits="userSpaceOnUse">{line('M0,3H6')}</pattern>
      <pattern id="hp5" width="6" height="6" patternUnits="userSpaceOnUse">{line('M3,0V6')}</pattern>
      <pattern id="hp6" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.1" className="dotf" /></pattern>
      <pattern id="hp7" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">{line('M0,0V9')}<circle cx="5" cy="4.5" r="1" className="dotf" /></pattern>
    </defs>
  );
}

export function Swatch({ pattern, size = 18 }: { pattern: number; size?: number }) {
  return (
    <svg width={size} height={size} className="swatch" aria-hidden><HatchDefs /><rect width={size} height={size} fill={`url(#hp${pattern})`} className="swatch-box" /></svg>
  );
}

export function CityScreen() {
  const nav = useNav();
  const m = useQuery<MapView>({ q: 'map' });
  const c = useQuery<CityView>({ q: 'city' });
  const [sel, setSel] = useState<number>();
  const cells = useMemo(() => hoodCells(), []);
  const boroughs = useMemo(() => boroughPaths(), []);
  if (!m) return <Loading what="Unfolding the map" />;
  const byId = new Map(m.outfits.map((o) => [o.id, o]));
  const hood = sel !== undefined ? m.hoods[sel] : undefined;
  return (
    <div>
      <h1>New Harrow</h1>
      <p className="ink2">Five boroughs, {m.hoods.length} neighbourhoods, and who holds them in {m.year}. Hatching shows the strongest outfit in each; the darker it is, the tighter their grip. Click a neighbourhood for its rackets.</p>
      <div className="map-layout">
        <div className="map-wrap">
          <svg viewBox="190 4 812 712" className="citymap" role="img" aria-label="Map of New Harrow">
            <HatchDefs />
            <rect width="1000" height="720" className="sea" />
            <rect width="1000" height="720" fill="url(#water)" className="sea-lines" />
            <path d={mainlandPath()} className="mainland" />
            <path d={mainlandPath()} fill="url(#shore)" />
            <text x="290" y="250" className="mainland-label">THE MAINLAND</text>
            {boroughs.map((b) => <path key={b.name} d={b.path} className="land" />)}
            {cells.map((cell) => {
              const h = m.hoods[cell.id];
              const top = h?.control[0];
              return (
                <Hover key={cell.id} as="g" tip={() => <HoodTip h={h} byId={byId} />}>
                  <g className={`cell${sel === cell.id ? ' sel' : ''}${h.heat > 55 ? ' hot' : ''}`} onClick={() => setSel(cell.id)} role="button" aria-label={h.name}>
                    <path d={cell.path} className="cell-bg" />
                    {top && <path d={cell.path} fill={`url(#hp${top.pattern})`} style={{ opacity: LEVEL_OPACITY[top.level] ?? 0.3 }} />}
                    {h.control[1] && h.control[1].share >= 0.25 && <path d={cell.path} fill={`url(#hp${h.control[1].pattern})`} style={{ opacity: 0.22 }} />}
                    <path d={cell.path} className="cell-line" />
                  </g>
                </Hover>
              );
            })}
            {boroughs.map((b) => <path key={b.name + 'o'} d={b.path} className="shoreline" />)}
            {cells.map((cell) => {
              const h = m.hoods[cell.id];
              return <text key={cell.id} x={cell.label[0]} y={cell.label[1]} className={`hood-label${m.playerHood === cell.id ? ' home' : ''}`}>{h.name}</text>;
            })}
            {BOROUGH_LABELS.map((b) => <text key={b.name} x={b.x} y={b.y} transform={b.rot ? `rotate(${b.rot} ${b.x} ${b.y})` : undefined} className="borough-label">{b.name.toUpperCase()}</text>)}
            <g className="compass" transform="translate(965,640)"><path d="M0,-26L5,0L0,26L-5,0Z" /><text y="-31">N</text></g>
          </svg>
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
  return (
    <section className="times" aria-label="The times">
      <div className="tab-label"><span>THE TIMES</span><span>{t.name}, {t.from} to {t.to}</span></div>
      <p className="times-line">{t.line}</p>
      <ul className="times-changes">{t.changes.map((c, i) => <li key={i}>{c}</li>)}</ul>
      <div className="small muted" style={{ margin: '12px 0 2px' }}>How each outfit means to meet them</div>
      {t.stances.map((x) => (
        <div key={x.outfit} className={`ledger-row${x.mine ? ' mine' : ''}`}>
          <span className="yr">{x.since}</span>
          <span>{x.mine ? <b>{cap(x.name)}</b> : cap(x.name)}</span>
          <span className="ink2 times-stance">{x.short}</span>
        </div>
      ))}
      {t.past.length > 1 && (
        <p className="small ink2" style={{ marginTop: 10 }}>
          Your family, era by era: {t.past.map((p, i) => <span key={p.era}>{i ? '; ' : ''}{p.name}, <i>{p.label}</i>{p.misread ? <span className="blood"> (misread)</span> : ''}</span>)}.
        </p>
      )}
    </section>
  );
}

function HoodTip({ h, byId }: { h: MapHood; byId: Map<number, OutfitRow> }) {
  return (
    <>
      <h5>{h.name}</h5>
      <div className="small muted">{h.borough} · {WEALTH[h.wealth]}{h.docks ? ' · the docks' : ''}{h.night ? ' · nightlife' : ''}</div>
      {h.control.length === 0 && <div className="small" style={{ marginTop: 4 }}>Nobody's. {h.venues} places of business, all paying nobody.</div>}
      {h.control.slice(0, 4).map((x) => <div key={x.outfit} className="row"><span>{byId.get(x.outfit)?.name ?? 'an outfit'}</span><span>{LEVEL_WORD[x.level]}</span></div>)}
      {h.heat > 30 && <div className="small blood" style={{ marginTop: 4 }}>{h.heat > 55 ? 'The precinct is under pressure to be seen doing something.' : 'The precinct is paying attention.'}</div>}
    </>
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
