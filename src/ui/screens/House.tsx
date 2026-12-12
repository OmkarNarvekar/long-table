import type { HouseView, TreeNode } from '../../sim/viewtypes';
import { Loading, money, PersonLink, Portrait, T, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';

export function HouseScreen({ id }: { id?: number }) {
  const nav = useNav();
  const h = useQuery<HouseView>({ q: 'house', id });
  if (!h) return <Loading what="Opening the family book" />;
  const mine = h.id === sim.latest?.player?.houseId;
  const gens = new Map<number, TreeNode[]>();
  for (const n of h.members) { if (!gens.has(n.gen)) gens.set(n.gen, []); gens.get(n.gen)!.push(n); }
  const order = [...gens.keys()].sort((a, b) => a - b);
  const openFeuds = h.feuds.filter((f) => f.ended === undefined);
  const oldFeuds = h.feuds.filter((f) => f.ended !== undefined);
  return (
    <div>
      <div className="type muted">THE HOUSE OF</div>
      <h1>{h.name}</h1>
      <p className="ink2">Founded {h.founded}.{h.motto ? ` “${h.motto}”` : ''} {mine ? 'Your blood, your debts, your grievances.' : ''} Money in the house: {money(h.wealth)}.</p>
      {mine && <p className="small">The family keeps <T k="telling">the Telling</T>: at Easter and Christmas, you decide whether the old story is told again.</p>}

      <div className="tab-label"><span>THE FAMILY</span><span>{h.members.filter((m) => m.ref.alive).length} living</span></div>
      <div className="tree">
        {order.map((g) => {
          const list = gens.get(g)!.sort((a, b) => a.born - b.born);
          const shown = new Set<number>();
          const units: TreeNode[][] = [];
          for (const n of list) {
            if (shown.has(n.ref.id)) continue;
            shown.add(n.ref.id);
            const sp = list.find((x) => x.ref.id === n.spouse && !shown.has(x.ref.id));
            if (sp) { shown.add(sp.ref.id); units.push([n, sp]); } else units.push([n]);
          }
          return (
            <div key={g}>
              <div className="gen-label">GENERATION {g + 1}</div>
              <div className="gen">
                {units.map((u) => (
                  <div key={u[0].ref.id} className="couple">
                    {u.map((n) => (
                      <button key={n.ref.id} className={`person-card ${n.player ? 'player' : ''} ${n.ref.alive ? '' : 'dead'}`} onClick={() => nav.go('dossier', n.ref.id)}>
                        <Portrait p={n.ref} size={34} />
                        <span>
                          <span className="n">{n.ref.first}{n.ref.nick ? ` “${n.ref.nick}”` : ''} {n.ref.last}</span><br />
                          <span className="s">{n.ref.alive ? `${n.ref.age}, ${n.ref.role}` : `died ${n.ref.died}`}{n.player ? ' · you' : ''}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="columns">
        <div>
          <div className="tab-label"><span>WHAT THE HOUSE REMEMBERS</span><span><T k="wound">grievances</T></span></div>
          {h.grievances.length === 0 && <p className="muted">Nothing that keeps anyone up at night. Yet.</p>}
          {h.grievances.slice(0, 14).map((g, i) => (
            <div key={i} className="mem wound">
              <span><PersonLink p={g.holder} /> remembers: <span className="ink2">{g.line}</span>{g.inherited && <span className="heard"> (handed down)</span>}</span>
              <span className="wt">{g.weight}</span>
            </div>
          ))}
        </div>
        <div>
          <div className="tab-label"><span><T k="feud">BLOOD FEUDS</T></span></div>
          {openFeuds.length === 0 && <p className="muted">No open feuds.</p>}
          {openFeuds.map((f) => (
            <div key={f.id} className="ledger-row"><span className="yr">{f.started}</span><span><b className="cond">The {f.other}s.</b> {f.cause.charAt(0).toUpperCase() + f.cause.slice(1)}. {f.deaths ? `${f.deaths} dead.` : ''}</span><span className="sz large">heat {f.heat}</span></div>
          ))}
          {oldFeuds.length > 0 && <p className="small muted" style={{ marginTop: 8 }}>Ended: {oldFeuds.map((f) => `the ${f.other}s (${f.started}–${f.ended}, ${f.endReason})`).join('; ')}.</p>}

          <div className="tab-label"><span><T k="favour">OWED TO THE HOUSE</T></span></div>
          {h.owedTo.length === 0 && <p className="muted">Nobody owes you anything.</p>}
          {h.owedTo.map((f) => <div key={f.id} className="ledger-row"><span className="yr">{f.year}</span><span>{f.debtor ? <PersonLink p={f.debtor} /> : `The ${f.debtorHouse}s`}: {f.what}</span><span className={`sz ${f.size}`}>{f.size}</span></div>)}
          <div className="tab-label"><span>OWED BY THE HOUSE</span></div>
          {h.owes.length === 0 && <p className="muted">You owe nobody. That is rarer than it sounds.</p>}
          {h.owes.map((f) => <div key={f.id} className="ledger-row"><span className="yr">{f.year}</span><span>{f.creditor ? <PersonLink p={f.creditor} /> : `The ${f.creditorHouse}s`}: {f.what}</span><span className={`sz ${f.size}`}>{f.size}</span></div>)}
        </div>
      </div>
    </div>
  );
}
