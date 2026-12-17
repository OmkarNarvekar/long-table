import type { RoundsView, YardView } from '../../sim/view3';
import type { BizView } from '../../sim/viewtypes';
import { Loading, PersonLink, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';

const ART: Record<string, string> = { yard: 'bars', job: 'bars', recruit: 'bars', hit_inside: 'alley', word_out: 'telephone', parole: 'court', escape: 'bars' };

/** Rounds: the days inside on their own. Everything it does is set here. */
function Rounds({ r, refresh }: { r: RoundsView; refresh: () => void }) {
  const set = async (c: Record<string, unknown>) => { await sim.command({ c: 'rounds', ...c } as never); refresh(); };
  return (
    <div className="rounds">
      <div className="tab-label"><span>ROUNDS</span><span>{r.on ? 'on' : 'off'}</span></div>
      <p className="ink2 small">With the rounds on, each day the hours you have not spent are spent for you: one thing for yourself and one with one other man. It never fights, never goes over the wall, and hands the day back when something needs you: a letter, a hurt, a riot, the parole board, the gate.</p>
      {r.halt && <div className="fogged">{r.halt}</div>}
      <div className="actions" style={{ marginTop: 6 }}>
        <button className="act" onClick={() => set({ on: !r.on })}><span className="l">{r.on ? 'Rounds on. Turn them off' : 'Rounds off. Turn them on'}</span><span className="h">{r.on ? 'You take the days back.' : 'The days will be spent for you when the clock runs.'}</span></button>
      </div>
      <dl className="facts small" style={{ marginTop: 8 }}>
        <dt>Days go to</dt>
        <dd>
          <select className="btn" value={r.focus} onChange={(e) => set({ focus: e.target.value })} aria-label="Focus">
            {r.focuses.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
          </select>
          <span className="muted"> {r.focuses.find((f) => f.key === r.focus)?.hint}</span>
        </dd>
      </dl>
      <div className="tab-label"><span>HOW YOU TREAT THEM</span><span>treatment · priority</span></div>
      {r.people.map((x) => (
        <div key={x.ref.id} className="mem">
          <span><PersonLink p={x.ref} /> <span className="muted small">{x.note}{x.custom ? '' : ', as it stands'}</span></span>
          <span>
            <select className="btn" value={x.treat} onChange={(e) => set({ who: x.ref.id, treat: e.target.value })} aria-label={`Treatment of ${x.ref.name}`}>
              {r.treats.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
            </select>{' '}
            <select className="btn" value={x.pri} onChange={(e) => set({ who: x.ref.id, pri: Number(e.target.value) })} aria-label={`Priority of ${x.ref.name}`} disabled={x.treat === 'leave'}>
              <option value={3}>High</option><option value={2}>Normal</option><option value={1}>Low</option>
            </select>
          </span>
        </div>
      ))}
      {r.people.length === 0 && <div className="muted small">Nobody else is in here with you.</div>}
      {r.log.length > 0 && (
        <>
          <div className="tab-label"><span>WHAT THE ROUNDS DID</span></div>
          {r.log.map((l, i) => <div key={i} className="mem"><span>{l.text}</span><span className="wt">{l.head}</span></div>)}
        </>
      )}
    </div>
  );
}

export function YardScreen() {
  const nav = useNav();
  const v = useQuery<YardView>({ q: 'yard' });
  if (!v) return <Loading what="Counting heads" />;
  const act = async (b: BizView) => {
    const r = await sim.command<string>({ c: 'inside', key: b.key, target: b.target });
    if (!r) { nav.refresh(); return; }
    nav.letter({ title: b.label, text: r, art: ART[b.key] ?? 'bars', stamp: 'THE YARD' });
  };
  return (
    <div className="yard">
      <h1>The Yard</h1>
      <p className="ink2">Halloran Island for the ones waiting on a trial or doing short time, Coldwater for the long stretches, and the federal pen once the government takes an interest. Inside, juice is everything: who you are, who you know, who will hurt somebody for you. The kitchen and the laundry are where things move.</p>
      {v.you && (
        <div className="panel inside">
          <h3>{v.you.pretrial ? `Held at ${v.you.prison}, waiting on a trial` : `Doing time at ${v.you.prison}`}</h3>
          <dl className="facts small">
            <dt>Charged with</dt><dd>{v.you.crime}</dd>
            <dt>Since</dt><dd>{v.you.since}</dd>
            <dt>{v.you.pretrial ? 'Trial' : 'Out'}</dt><dd>{v.you.until}</dd>
            {v.you.parole && <><dt>Parole</dt><dd>{v.you.parole}</dd></>}
            <dt>Juice</dt><dd><span className="juice"><i style={{ width: `${Math.min(100, v.you.juice)}%` }} /></span> {v.you.juice}</dd>
            {v.you.job && <><dt>Works</dt><dd>the {v.you.job}</dd></>}
          </dl>
          <div className="actions" style={{ marginTop: 10 }}>
            {v.you.actions.map((b) => (
              <button key={`${b.key}-${b.target}`} className={`act${b.key === 'hit_inside' || b.key === 'escape' ? ' hard' : ''}`} disabled={!b.enabled} onClick={() => act(b)} title={b.enabled ? b.hint : b.reason}>
                <span className="l">{b.label}</span><span className="h">{b.enabled ? b.hint : b.reason}</span>
              </button>
            ))}
          </div>
          <Rounds r={v.you.rounds} refresh={nav.refresh} />
          {v.you.inmates.length > 0 && (
            <>
              <div className="tab-label"><span>IN HERE WITH YOU</span><span>by juice</span></div>
              {v.you.inmates.map((x) => (
                <div key={x.ref.id} className="mem"><span><PersonLink p={x.ref} /> <span className="muted small">{x.crime}{x.side ? `, ${x.side === 'ours' ? 'one of ours' : x.side}` : ''}{x.tag ? `, ${x.tag}` : ''}</span></span><span className="wt">juice {x.juice}</span></div>
              ))}
            </>
          )}
        </div>
      )}
      {!v.you && <div className="fogged">You are on the outside. Keep it that way, and say a prayer for the lawyer. The people below are the ones the city put away; some of them are yours.</div>}

      <div className="tab-label"><span>THE PRISONS</span></div>
      <div className="grid2">
        {v.prisons.map((p) => (
          <div key={p.key} className="outfit-card">
            <div className="crew-head"><span>{p.name}</span><span className="muted small">{p.total} inside{p.ours ? `, ${p.ours} ours` : ''}</span></div>
            <div className="small">Tension <span className="op-bar inline"><i style={{ width: `${Math.min(100, p.tension)}%` }} /></span>{p.riots ? ` · ${p.riots} ${p.riots === 1 ? 'riot' : 'riots'}` : ''}</div>
            <div className="small muted">Kitchen: {p.kitchen ?? 'nobody'} · Laundry: {p.laundry ?? 'nobody'}</div>
          </div>
        ))}
      </div>

      <div className="tab-label"><span>YOUR PEOPLE INSIDE</span></div>
      {v.ours.length === 0 && <div className="muted small">Nobody you know is inside.</div>}
      {v.ours.map((x) => (
        <div key={x.ref.id} className="mem"><span><PersonLink p={x.ref} /> <span className="muted small">{x.prison}, {x.crime}</span></span><span className="wt">{x.pretrial ? `trial ${x.until}` : `out ${x.until}`}</span></div>
      ))}
    </div>
  );
}
