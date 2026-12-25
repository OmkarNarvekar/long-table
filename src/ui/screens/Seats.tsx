import type { SeatsView } from '../../sim/view3';
import type { ForceView } from '../../sim/force/view';
import type { OfficeView } from '../../sim/office/view';
import { Fold, Hover, Loading, money, PersonLink, useNav } from '../components';
import { useQuery } from '../hooks';
import { Callers, Desk } from './Law';

/** The police, in short: the Department's own desks, with the Department's own buttons. */
function Police({ f }: { f: ForceView }) {
  const nav = useNav(), yours = [...f.ground, ...f.downtown].filter((d) => d.rows.some((r) => r.k === 'Takes' && r.v.endsWith('from you') && r.v !== 'Nothing from you')).length;
  return (
    <Fold id="seats.police" title="POLICE" tone="law" aside={`${yours ? `${yours} on your envelope` : 'none yours'}${f.wants.length ? `, ${f.wants.length} short of an arrest` : ''}`}>
      <p className="small muted">The captains on your ground and the men downtown. <button className="plink" onClick={() => nav.go('law')}>The Department has a page of its own</button>, with the case files and everything else.</p>
      {f.stand && (
        <div className="stand">
          <div className="rungs" role="img" aria-label={f.stand.rungs[f.stand.rung]}>{f.stand.rungs.map((r, i) => <span key={r} className={i === f.stand!.rung ? 'on' : i < f.stand!.rung ? 'past' : ''}>{r}</span>)}</div>
          <p>{f.stand.line} {f.stand.calm}</p>
        </div>
      )}
      {f.chair && <p className="small ink2"><b>{f.chair.called}.</b> {f.chair.line}</p>}
      {(f.hunt || f.race || f.squad) && <div className="notice law-notice">{[f.squad, f.hunt && `${f.hunt.title}.`, f.race && `The commissioner's chair is empty, and they are fighting over it.`].filter(Boolean).join(' ')} <button className="plink" onClick={() => nav.go('law')}>See to it at the Department</button></div>}
      <div className="desks">{[...f.ground, ...f.downtown].map((d) => <Desk key={d.id} d={d} />)}</div>
    </Fold>
  );
}

export function SeatsScreen() {
  const nav = useNav();
  const v = useQuery<SeatsView>({ q: 'seats' });
  const o = useQuery<OfficeView>({ q: 'offices' });
  const f = useQuery<ForceView>({ q: 'force' });
  if (!v || !o || !f) return <Loading what="Reading the city directory" />;
  const wanting = (inst: string) => o.insts.find((x) => x.key === inst)?.desks.filter((d) => d.flag).length ?? 0;
  return (
    <div className="seats">
      <h1>Seats of Power</h1>
      <p className="ink2">Every office in New Harrow has somebody in it, and everybody in one wants something. See to it and they remember. Pay them and they work for you by the month. Leave them alone and somebody else will not. The police are counted at <button className="plink" onClick={() => nav.go('law')}>the Department</button>, and the prisons at <button className="plink" onClick={() => nav.go('yard')}>the Yard</button>.</p>
      {o.shut && <div className="notice">{o.shut}</div>}
      <div className="ledger-top">
        <div className="big-number"><span className="k"><Hover tip="What your arrangements with these seats cost you each month. The police are not counted.">Cost</Hover></span><span className="v">{money(o.fees)}</span><span className="small muted">a month, police not counted</span></div>
        <div className="big-number"><span className="k"><Hover tip="What those arrangements brought you last month.">Brought</Hover></span><span className="v">{money(o.gain)}</span><span className="small muted">last month</span></div>
      </div>
      <h4 className="seats-cover">Who looks out for you</h4>
      <div className="ledger-top">
        {v.cover.map((c) => <div key={c.label} className="big-number"><span className="k">{c.label}</span><span className="v cover-word">{c.word}</span></div>)}
      </div>

      <Callers id="seats.wants" list={o.wants} fold={(x) => `seats.${x.inst}`} />
      {o.against.length > 0 && (
        <Fold id="seats.against" title="WHO COULD BE USED AGAINST YOU" tone="blood" aside={`${o.against.length}`}>
          {o.against.map((x, i) => <div key={i} className="mem"><span className="small"><b>{x.ref ? <PersonLink p={x.ref} as={x.who} /> : x.who}</b> could {x.could}.</span><span className="wt">paid by {x.by}</span></div>)}
        </Fold>
      )}

      {v.elections.length > 0 && (
        <Fold id="seats.votes" title="ELECTIONS" aside={`${v.elections.length}`}>
          {v.elections.map((e, i) => (
            <div key={i} className="election">
              <div><b className="cond">{e.office}</b> <span className="muted small">{e.date}</span></div>
              {e.candidates.map((c, j) => (
                <div key={j} className="cand-row">
                  <span>{c.ref ? <PersonLink p={c.ref} /> : 'A candidate'}{c.reformer && <span className="tag law">reform</span>}{c.backed && <span className="tag blood">your money</span>}</span>
                  <span className="op-bar"><i style={{ width: `${c.share}%` }} /></span>
                  <span className="num">{c.share}%</span>
                </div>
              ))}
            </div>
          ))}
        </Fold>
      )}

      {!o.shut && <Police f={f} />}
      {o.insts.map((inst) => (
        <Fold key={inst.key} id={`seats.${inst.key}`} title={inst.label.toUpperCase()} aside={`${inst.yours ? `${inst.yours} of ${inst.n} in your pocket` : `${inst.n} ${inst.n === 1 ? 'seat' : 'seats'}, none yours`}${wanting(inst.key) ? `, ${wanting(inst.key)} waiting on you` : ''}`}>
          <p className="small muted">{inst.blurb}</p>
          {inst.desks.length > 0 && <div className="desks">{inst.desks.map((d) => <Desk key={d.id} d={d} cmd="office" tone={d.yours ? ' ours' : d.theirs ? ' theirs' : ' open'} />)}</div>}
          {inst.rest.map((r) => <div key={r.id} className="mem"><span><b className="cond">{r.title}</b> {r.who ? <PersonLink p={r.who} /> : 'nobody'}</span><span className="wt">{r.line}</span></div>)}
        </Fold>
      ))}
      {o.log.length > 0 && (
        <Fold id="seats.log" title="WHAT YOU'VE HEARD" aside={o.log[0].when} shut>
          {o.log.map((l, i) => <div key={i} className="mem"><span className="small">{l.text}</span><span className="wt">{l.when}</span></div>)}
        </Fold>
      )}
    </div>
  );
}
