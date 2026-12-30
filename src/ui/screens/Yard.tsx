import type { RoundsView, YardView } from '../../sim/view3';
import type { BizView } from '../../sim/viewtypes';
import type { OutsideView } from '../../sim/yard/view';
import { Fold, Hover, Loading, PersonLink, T, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { Callers, Choices, Desk } from './Law';
import type { PenView } from '../../sim/pen/view';
import { PenPage } from './Pen';

const ART: Record<string, string> = { yard: 'bars', job: 'bars', recruit: 'bars', hit_inside: 'alley', word_out: 'telephone', parole: 'court', escape: 'bars' };

/** Rounds: the days inside on their own. Everything it does is set here. */
function Rounds({ r, refresh }: { r: RoundsView; refresh: () => void }) {
  const set = async (c: Record<string, unknown>) => { await sim.command({ c: 'rounds', ...c } as never); refresh(); };
  return (
    <div className="rounds">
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
          <span><PersonLink p={x.ref} /> <span className="muted small">{[x.note, x.custom ? '' : 'as it stands'].filter(Boolean).join(', ')}</span></span>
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

const Meter = ({ label, n, word, tip }: { label: string; n: number; word?: string; tip?: string }) => (
  <div className="pen-meter"><span className="muted small">{tip ? <Hover tip={tip}>{label}</Hover> : label}</span><span className="juice"><i style={{ width: `${Math.min(100, n)}%` }} /></span><span className="small">{word ?? Math.round(n)}</span></div>
);

/** The prison as a place: a strip of sections, the one you are standing in, and what is live there. */
function Place({ v, act, go }: { v: NonNullable<YardView['you']>; act: (b: BizView) => void; go: (sec: string) => void }) {
  const pl = v.place!;
  const here = v.actions.filter((b) => b.key !== 'thread_pick');
  return (
    <>
      {pl.riot && <div className="fogged">The place is on fire. Every section is shut and every man in here is doing one of five things.</div>}
      {pl.cards.map((cd) => (
        <div key={cd.name} className="panel card">
          <h3>{cd.name}</h3>
          <p className="ink2 small">{cd.text}</p>
          <div className="muted small">{cd.due}</div>
          <div className="actions" style={{ marginTop: 6 }}>
            {cd.options.map((o) => (
              <button key={o.target} className={`act${o.hard ? ' hard' : ''}`} disabled={!o.enabled} onClick={() => act({ key: 'thread_pick', target: o.target, label: cd.name, hint: o.hint, enabled: true })} title={o.enabled ? o.hint : o.reason}>
                <span className="l">{o.label}</span><span className="h">{o.enabled ? o.hint : o.reason}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      {pl.threats.length > 0 && <div className="fogged">{pl.threats.map((t, i) => <div key={i}>{t}</div>)}</div>}
      {pl.news.length > 0 && <div className="small ink2" style={{ margin: '6px 0' }}>{pl.news.map((t, i) => <div key={i} style={{ opacity: i === 0 ? 1 : 0.65 }}>{t}</div>)}</div>}
      <div className="pen-meters">
        <Meter label="Juice" tip="Your standing inside. It is earned by acts with something at stake, and it can be lost." n={pl.juice} word={pl.juiceWord} />
        <Meter label="Fear" tip="How afraid the yard is of you. The more of it, the less likely a man is to try you." n={pl.fear} />
        <Meter label="Watched" tip="How closely the guards are watching this place." n={pl.scrut} />
        <Meter label="Block tension" tip="How close the block is to boiling over. The higher it stands, the likelier the trouble and the sharper the guards." n={pl.tension} word={pl.lock !== 'normal' ? pl.lock : undefined} />
      </div>
      <div className="tab-label"><span>THE PRISON</span><span>{pl.holeUntil ? `in the hole until ${pl.holeUntil}` : 'where you are is where you act'}</span></div>
      <div className="secstrip">
        {pl.sections.map((s) => (
          <button key={s.key} type="button" className={`secbtn${s.you ? ' here' : ''}${s.mine ? ' ours' : ''}${s.shut ? ' shut' : ''}`} disabled={s.shut || s.key === 'hole' || !!pl.holeUntil} onClick={() => go(s.key)} title={s.blurb}>
            <span className="l">{s.name}</span>
            <span className="h">{s.shut ? 'shut' : s.holder ? (s.mine ? 'yours' : s.holder) : 'nobody holds it'} · {s.here} here</span>
          </button>
        ))}
      </div>
      <div className="panel secpanel">
        <h3>{pl.atName}</h3>
        <p className="ink2 small">{pl.blurb}</p>
        {(() => { const s = pl.sections.find((x) => x.you); return s && (
          <dl className="facts small">
            <dt>Held by</dt><dd>{s.holder ? (s.mine ? 'your people' : s.holder) : 'nobody'}{s.mine || !s.holder ? ` · your weight here ${s.yours}` : ''}</dd>
            <dt>The guards</dt><dd>{s.scrut}</dd>
            {s.goods.length > 0 && <><dt>What moves</dt><dd>{s.goods.map((g) => `${g.name} (${g.price})`).join(', ')}</dd></>}
          </dl>
        ); })()}
        <div className="actions" style={{ marginTop: 8 }}>
          {here.length === 0 && <div className="muted small">Nothing to do here but be seen.</div>}
          {here.map((b) => (
            <button key={`${b.key}-${b.target}`} className={`act${b.hard ? ' hard' : ''}`} disabled={!b.enabled} onClick={() => act(b)} title={b.enabled ? b.hint : b.reason}>
              <span className="l">{b.label}</span><span className="h">{b.enabled ? b.hint : b.reason}</span>
            </button>
          ))}
        </div>
        {pl.here.length > 0 && (
          <>
            <div className="tab-label"><span>IN HERE NOW</span><span>by juice</span></div>
            {pl.here.map((x) => (
              <div key={x.ref.id} className="mem"><span><PersonLink p={x.ref} /> <span className="muted small">{x.crime}{x.side ? `, ${x.side === 'ours' ? 'one of ours' : x.side}` : ''}</span></span><span className="wt">juice {x.juice}</span></div>
            ))}
          </>
        )}
      </div>
      {pl.marks.length > 0 && <Fold id="yard-marks" title="MARKED MEN" aside="who is about to be made an example of" shut>{pl.marks.map((k) => <div key={k.name} className="mem"><span>{k.name} <span className="muted small">{k.saved ? 'somebody stood beside him' : `${k.by} mean to make an example of him`}</span></span></div>)}</Fold>}
      <Fold id="yard-books" title="THE BOOKS" aside="schemes, debts and what things cost" shut>
        {pl.pipe && <div className="mem"><span>A line in: {pl.pipe}</span></div>}
        {pl.schemes.map((s) => <div key={s.name} className="mem"><span>{s.name} <span className="muted small">next: {s.step}</span></span><span className="wt">{s.wait}</span></div>)}
        {pl.owes.map((t) => <div key={t} className="mem"><span>You owe {t}</span></div>)}
        {pl.owed.map((t) => <div key={t} className="mem"><span>{t}</span></div>)}
        <div className="small muted" style={{ marginTop: 6 }}>Prices today: {pl.prices.map((p) => `${p.name} ${p.word}`).join(', ')}.</div>
      </Fold>
      <Fold id="yard-cars" title="THE CARS" aside="who runs what" shut>
        {pl.cars.map((c) => (
          <div key={c.key} className="mem"><span>{c.name}{c.mine ? ' (yours)' : ''} <span className="muted small">{c.boss ? `shot caller ${c.boss}` : ''}{c.holds.length ? `, holds ${c.holds.join(', ')}` : ', holds nothing'}</span></span><span className="wt">{c.men} {c.men === 1 ? 'man' : 'men'}, weight {c.power}</span></div>
        ))}
      </Fold>
      <Fold id="yard-staff" title="THE GUARDS" aside="who walks which door" shut>
        {pl.staff.map((g) => (
          <div key={g.name} className="mem"><span>{g.name} <span className="muted small">{g.trait}, walks {g.post}{g.owner ? `, paid by ${g.owner}` : ''}</span></span></div>
        ))}
      </Fold>
    </>
  );
}

/** The Yard from the street: his men in there, what each is asking for, and the people who hold the keys. */
function Outside({ v }: { v: OutsideView }) {
  const theirs = v.men.filter((d) => d.groups.length > 0), rest = v.men.filter((d) => !d.groups.length);
  return (
    <>
      <Callers id="yard.wants" list={v.wants} fold={(x) => (x.man ? 'yard.men' : 'yard.keys')} />
      {v.shut && <div className="notice">{v.shut}</div>}
      <Fold id="yard.men" title="YOUR MEN INSIDE" aside={theirs.length ? `${theirs.length}` : 'nobody'}>
        <p className="small muted"><T k="yourmen">Your men</T> do easier time when somebody remembers them, and they talk less.</p>
        {theirs.length > 0 ? <div className="desks">{theirs.map((d) => <Desk key={d.id} d={d} cmd="yard" />)}</div> : <div className="muted small">Nobody who would look to you is inside.</div>}
        {rest.length > 0 && <div className="tab-label"><span>OTHERS YOU KNOW IN THERE</span></div>}
        {rest.map((d) => <div key={d.id} className="mem"><span>{d.who && <PersonLink p={d.who} />} <span className="muted small">{d.house}. {d.side}</span></span><span className="wt">{d.rows[0].k.toLowerCase()} {d.rows[0].v}</span></div>)}
      </Fold>
      {v.officials.length > 0 && (
        <Fold id="yard.keys" title="WHO HOLDS THE KEYS" tone="law" aside={`${v.officials.filter((d) => d.yours).length} of ${v.officials.length} in your pocket`}>
          <p className="small muted"><T k="keyholders">The wardens, the guard captains and the parole board</T>. They're on the Seats of Power page too.</p>
          <div className="desks">{v.officials.map((d) => <Desk key={d.id} d={d} cmd="office" tone={d.yours ? ' ours' : d.theirs ? ' theirs' : ' open'} />)}</div>
        </Fold>
      )}
      {v.guards.map((g) => (
        <Fold key={g.key} id={`yard.guards.${g.key}`} title={`THE GUARDS AT ${g.name.toUpperCase()}`} aside={`${g.rows.filter((r) => r.line === 'yours').length} on your side`}>
          <p className="small muted"><T k="screws">The men who walk the doors</T>, where your people are.</p>
          <div className="screws">
            {g.rows.map((r) => (
              <div key={r.id} className="screw">
                <div><b>{r.name}</b> <span className="muted small">{r.trait}, walks {r.post}</span>{r.line && <span className={`tag${r.line === 'yours' ? ' blood' : ''}`}>{r.line}</span>}</div>
                {r.choice && <Choices list={[r.choice]} title={r.name} cmd="yard" />}
              </div>
            ))}
          </div>
        </Fold>
      ))}
      {v.log.length > 0 && <Fold id="yard.log" title="WHAT YOU'VE HEARD" aside={v.log[0].when} shut>{v.log.map((l, i) => <div key={i} className="mem"><span className="small">{l.text}</span><span className="wt">{l.when}</span></div>)}</Fold>}
    </>
  );
}

export function YardScreen() {
  const nav = useNav();
  const v = useQuery<YardView>({ q: 'yard' });
  const out = useQuery<OutsideView>({ q: 'outside' });
  const pen = useQuery<PenView | null>({ q: 'pen' });
  if (!v || !out) return <Loading what="Counting heads" />;
  const go = async (sec: string) => { await sim.command({ c: 'prisonGo', sec } as never); nav.refresh(); };
  const act = async (b: BizView) => {
    const r = await sim.command<string>({ c: 'inside', key: b.key, target: b.target });
    if (!r) { nav.refresh(); return; }
    nav.letter({ title: b.label, text: r, art: ART[b.key] ?? 'bars', stamp: 'THE YARD' });
  };
  const prisons = (
    <>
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

      {v.you && <div className="tab-label"><span>YOUR PEOPLE INSIDE</span></div>}
      {v.you && v.ours.length === 0 && <div className="muted small">Nobody you know is inside.</div>}
      {v.you && v.ours.map((x) => (
        <div key={x.ref.id} className="mem"><span><PersonLink p={x.ref} /> <span className="muted small">{x.prison}, {x.crime}</span></span><span className="wt">{x.pretrial ? `trial ${x.until}` : `out ${x.until}`}</span></div>
      ))}
    </>
  );
  return (
    <div className="yard">
      <h1>The Yard</h1>
      {pen && v.you ? <p className="ink2">{v.you.prison}, for {v.you.crime}. Out {v.you.until}{v.you.parole ? <>, and the <T k="parole">board</T> in {v.you.parole}</> : v.you.board ? <>, and the <T k="parole">parole board</T> will hear you now</> : null}.</p> : <p className="ink2">Halloran Island for the ones waiting on a trial or doing short time, Coldwater for the long stretches, and the federal pen once the government takes an interest. Inside, juice is everything: who you are, who you know, who will hurt somebody for you. The kitchen and the laundry are where things move.</p>}
      {v.you && (() => {
        const you = v.you, facts = (
          <dl className="facts small">
            <dt>Charged with</dt><dd>{you.crime}</dd>
            <dt>Since</dt><dd>{you.since}</dd>
            <dt>{you.pretrial ? 'Trial' : 'Out'}</dt><dd>{you.until}</dd>
            {(you.parole || you.board) && <><dt><T k="parole">Parole</T></dt><dd>{you.parole ?? 'the board will hear you now'}</dd></>}
            <dt><T k="juice">Juice</T></dt><dd><span className="juice"><i style={{ width: `${Math.min(100, you.juice)}%` }} /></span> {you.juice}</dd>
            {you.job && <><dt>Works</dt><dd>the {you.job}</dd></>}
          </dl>
        );
        const place = you.place && <Place v={you} act={act} go={go} />, rounds = <Fold id="yard-rounds" title="ROUNDS" aside={you.rounds.on ? 'on' : 'off'} shut><Rounds r={you.rounds} refresh={nav.refresh} /></Fold>;
        const all = you.inmates.length > 0 && (
            <Fold id="yard-all" title="EVERYONE IN HERE WITH YOU" aside="by juice" shut>
              {you.inmates.map((x) => (
                <div key={x.ref.id} className="mem"><span><PersonLink p={x.ref} /> <span className="muted small">{x.crime}{x.side ? `, ${x.side === 'ours' ? 'one of ours' : x.side}` : ''}{x.tag ? `, ${x.tag}` : ''}</span></span><span className="wt">juice {x.juice}</span></div>
              ))}
            </Fold>
          );
        return pen ? <PenPage v={pen} block={<>{place}{all}{prisons}</>} rounds={rounds} facts={<div className="panel">{facts}</div>} /> : (
          <div className="panel inside"><h3>{you.pretrial ? `Held at ${you.prison}, waiting on a trial` : `Doing time at ${you.prison}`}</h3>{facts}{place}{rounds}{all}</div>
        );
      })()}
      {!v.you && <p className="ink2">You are on the outside. Keep it that way, and say a prayer for the lawyer.</p>}
      {!v.you && <Outside v={out} />}

      {!(pen && v.you) && prisons}
    </div>
  );
}
