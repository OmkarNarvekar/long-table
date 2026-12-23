import { useState, type ReactNode } from 'react';
import type { HouseView, TreeNode } from '../../sim/viewtypes';
import type { OtherSideView, OtherSideMember } from '../../sim/legit';
import { Loading, money, PersonLink, Portrait, T, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { Kin } from './Kin';
import { ToSee } from './Between';

const SIZE_RANK: Record<string, number> = { large: 3, medium: 2, small: 1 };
/** The weightiest first, then the newest. */
const byWeight = <T extends { size: string; year: number }>(xs: T[]) => xs.slice().sort((a, b) => (SIZE_RANK[b.size] ?? 0) - (SIZE_RANK[a.size] ?? 0) || b.year - a.year);

/** A long list that shows its first few rows, and the rest on request. */
function Capped<T>({ items, noun, cap = 10, children }: { items: T[]; noun: string; cap?: number; children: (x: T) => ReactNode }) {
  const [all, setAll] = useState(false);
  return (
    <>
      {(all ? items : items.slice(0, cap)).map(children)}
      {items.length > cap && <p className="small" style={{ margin: '6px 0 0' }}><button className="plink" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${items.length} ${noun}`}</button></p>}
    </>
  );
}

export function HouseScreen({ id }: { id?: number }) {
  const nav = useNav();
  const h = useQuery<HouseView>({ q: 'house', id });
  if (!h) return <Loading what="Opening the family book" />;
  const mine = h.id === sim.latest?.player?.houseId;
  const openFeuds = h.feuds.filter((f) => f.ended === undefined);
  const oldFeuds = h.feuds.filter((f) => f.ended !== undefined);
  return (
    <div>
      <div className="type muted">THE HOUSE OF</div>
      <h1>{h.name}</h1>
      <p className="ink2">Founded {h.founded}.{h.motto ? ` “${h.motto}”` : ''} {mine ? 'Your blood, your debts, your grievances.' : ''} Money in the house: {money(h.wealth)}.</p>
      {mine && <p className="small">The family keeps <T k="telling">the Telling</T>: at Easter and Christmas, you decide whether the old story is told again.</p>}

      {mine && <ToSee />}

      <div className="tab-label"><span>THE FAMILY</span><span>{h.members.filter((m) => m.ref.alive).length} living</span></div>
      <FamilyTree h={h} />

      {mine && <Kin />}
      {mine && <OtherSide />}

      <div className="columns">
        <div>
          <div className="tab-label"><span>WHAT THE HOUSE REMEMBERS</span><span><T k="wound">grievances</T></span></div>
          {h.grievances.length === 0 && <p className="muted">Nothing that keeps anyone up at night. Yet. Give the youngest a year.</p>}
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
          {oldFeuds.length > 0 && <p className="small muted" style={{ marginTop: 8 }}>Ended: {oldFeuds.map((f) => `the ${f.other}s (${f.started} to ${f.ended}, ${f.endReason})`).join('; ')}.</p>}

          <div className="tab-label"><span><T k="favour">OWED TO THE HOUSE</T></span></div>
          {h.owedTo.length === 0 && <p className="muted">Nobody owes you anything.</p>}
          <Capped items={byWeight(h.owedTo)} noun="favours owed to the house">
            {(f) => <div key={f.id} className="ledger-row"><span className="yr">{f.year}</span><span>{f.debtor ? <PersonLink p={f.debtor} /> : `The ${f.debtorHouse}s`}: {f.what}</span><span className={`sz ${f.size}`}>{f.size}</span></div>}
          </Capped>
          <div className="tab-label"><span>OWED BY THE HOUSE</span></div>
          {h.owes.length === 0 && <p className="muted">You owe nobody. That is rarer than it sounds, and a good deal lonelier.</p>}
          <Capped items={byWeight(h.owes)} noun="favours the house owes">
            {(f) => <div key={f.id} className="ledger-row"><span className="yr">{f.year}</span><span>{f.creditor ? <PersonLink p={f.creditor} /> : `The ${f.creditorHouse}s`}: {f.what}</span><span className={`sz ${f.size}`}>{f.size}</span></div>}
          </Capped>
        </div>
      </div>
    </div>
  );
}


/** The house as generations of couples, the way the family book draws it. */
export function FamilyTree({ h }: { h: HouseView }) {
  const nav = useNav();
  const gens = new Map<number, TreeNode[]>();
  for (const n of h.members) { if (!gens.has(n.gen)) gens.set(n.gen, []); gens.get(n.gen)!.push(n); }
  const order = [...gens.keys()].sort((a, b) => a - b);
  return (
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
  );
}

/** The other side of the family: the house outside the life, the careers it pays for, and the seats it comes to sit in. */
function OtherSide() {
  const v = useQuery<OtherSideView>({ q: 'otherside' });
  if (!v) return null;
  const any = v.members.length > 0 || v.seats.length > 0;
  return (
    <section aria-label="The other side of the family">
      <div className="tab-label"><span>THE OTHER SIDE OF THE FAMILY</span><span>{money(v.purse.wealth)} yours{v.purse.clean !== undefined ? ` · ${money(v.purse.clean)} clean in ${v.purse.outfit}` : ''}</span></div>
      <p className="small ink2" style={{ marginTop: 0 }}>The ones kept out of the life. A lawyer in the family becomes a judge in twenty years; a daughter married well sits at a councilman's table every Sunday. None of it is crime, and all of it is power.</p>
      {!any && <p className="muted">Nobody of the house is old enough yet.</p>}
      {v.seats.length > 0 && (
        <div style={{ marginBottom: 10 }}>
          {v.seats.map((s, i) => <div key={i} className="ledger-row"><span className="yr">seat</span><span><PersonLink p={s.holder} />, {s.title}</span><span className="sz">{s.how}</span></div>)}
        </div>
      )}
      {v.members.map((m) => <OtherRow key={m.ref.id} m={m} />)}
    </section>
  );
}

function OtherRow({ m }: { m: OtherSideMember }) {
  const nav = useNav();
  const open = m.actions.filter((a) => a.enabled);
  const [key, setKey] = useState<string>('');
  const [msg, setMsg] = useState<string>();
  // what is chosen, or else the first thing that can be done, or else the first thing that cannot, with its reason
  const chosen = m.actions.find((a) => a.key === key) ?? open[0] ?? m.actions[0];
  const run = async () => {
    if (!chosen) return;
    const r = await sim.command<string>({ c: 'biz', key: chosen.key, target: chosen.target });
    setMsg(r); setKey('');
    nav.refresh();
  };
  const status = m.seat ? `Holds a seat: ${m.seat}.`
    : m.career ? `${m.career.where.charAt(0).toUpperCase() + m.career.where.slice(1)}, since ${m.career.since}${m.career.next ? `; ${m.career.next}` : ''}.`
    : m.inLife ? 'In the life.' : m.legit ? 'Kept out of the life.' : m.age < 16 ? 'Too young to choose, yet.' : `A ${m.role}.`;
  return (
    <div className="other-row">
      <div className="who"><PersonLink p={m.ref} />, {m.age}<div className="small ink2">{status}{m.married ? ` Married to ${m.married}.` : ''}</div></div>
      {m.actions.length > 0 && (
        <div className="do">
          <select value={chosen?.key ?? ''} onChange={(e) => setKey(e.target.value)} aria-label={`What to do for ${m.ref.first}`}>
            {m.actions.map((a) => <option key={a.key} value={a.key} disabled={!a.enabled} title={a.enabled ? a.hint : a.reason}>{a.label}{a.enabled ? '' : ' (not now)'}</option>)}
          </select>
          <button className="btn" onClick={run} disabled={!chosen?.enabled}>Do it</button>
          {chosen && <div className="small muted">{chosen.enabled ? chosen.hint : chosen.reason}</div>}
        </div>
      )}
      {msg && <div className="notice" style={{ gridColumn: '1 / -1' }}>{msg}</div>}
    </div>
  );
}
