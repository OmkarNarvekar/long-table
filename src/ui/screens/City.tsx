import type { CityView } from '../../sim/viewtypes';
import { Loading, PersonLink, T, useNav } from '../components';
import { useQuery } from '../hooks';

export function CityScreen() {
  const nav = useNav();
  const c = useQuery<CityView>({ q: 'city' });
  if (!c) return <Loading what="Unfolding the map" />;
  return (
    <div>
      <h1>New Harrow</h1>
      <p className="ink2">Five boroughs and the people who run them. The engraved street map, turf and rackets arrive with the next layer; for now, the city is its families.</p>

      <div className="tab-label"><span>THE OUTFITS</span></div>
      <div className="grid2">
        {c.outfits.filter((o) => !o.dissolved).map((o) => (
          <div key={o.id} className="outfit-card">
            <h3>{o.name.replace(/^the /, 'The ')}</h3>
            <div className="small">{o.boss ? <>Boss: <PersonLink p={o.boss} /></> : 'No boss'}</div>
            <div className="small muted">{o.members} in the life · {o.turf.join(', ')}</div>
          </div>
        ))}
      </div>
      {c.outfits.some((o) => o.dissolved) && <p className="small muted" style={{ marginTop: 8 }}>Gone: {c.outfits.filter((o) => o.dissolved).map((o) => o.name).join(', ')}.</p>}

      <div className="tab-label"><span><T k="feud">OPEN BLOOD FEUDS</T></span></div>
      {c.feuds.length === 0 && <p className="muted">The city is, for the moment, at peace with itself.</p>}
      {c.feuds.map((f, i) => <div key={i} className="ledger-row"><span className="yr">{f.started}</span><span>The {f.a}s and the {f.b}s{f.deaths ? `, ${f.deaths} dead` : ''}</span><span className="sz large">heat {f.heat}</span></div>)}

      <div className="tab-label"><span>THE BOROUGHS</span></div>
      <div className="columns">
        {c.boroughs.map((b) => (
          <div key={b.name} className="borough">
            <h3>{b.name}</h3>
            {b.hoods.map((h) => (
              <div key={h.id} className="hood-row"><span>{h.name}</span><span className="small ink2">{h.outfits.length ? h.outfits.join(', ') : <i className="muted">nobody's</i>}</span><span className="small muted">{'£'.repeat(0)}{['', 'poor', 'working', 'decent', 'comfortable', 'rich'][h.wealth]}</span></div>
            ))}
          </div>
        ))}
      </div>

      <div className="tab-label"><span>THE FAMILIES OF NOTE</span></div>
      <div className="grid2">
        {c.houses.slice(0, 30).map((h) => (
          <button key={h.id} className="outfit-card" style={{ textAlign: 'left' }} onClick={() => nav.go('house', h.id)}>
            <b className="cond" style={{ fontSize: 18 }}>The {h.name}s</b>
            <span className="small muted">{h.members} living{h.civilian ? ' · outside the life' : ''}{h.head ? ` · head: ${h.head.first} ${h.head.last}` : ''}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
