import { useState } from 'react';
import type { BizView, FamilyView, OutfitRow } from '../../sim/viewtypes';
import type { Delegation } from '../../sim/types';
import { Fold, Hover, Loading, money, PersonLink, T, useNav } from '../components';
import { sim } from '../client';
import { useQuery } from '../hooks';
import { Swatch } from '../citymap';
import { Organisation, TightWord } from './OrgChart';
import { Factions } from './Factions';
import { PlanMove } from './Move';
import { Gripes } from './Gripes';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const RANK: Record<string, string> = { boss: 'the boss', underboss: 'the underboss', consigliere: 'the consigliere', capo: 'a capo', soldier: 'a soldier', associate: 'an associate', none: 'not in the life' };

/** Moves on a place are planned first: who goes, and who gets it. */
const PLANNED = new Set(['shakedown', 'takeover', 'hijack', 'bombing']);

/** Buttons for business actions. They cost an evening, like dealing with a person does. */
export function BizButtons({ list, compact }: { list: BizView[]; compact?: boolean }) {
  const nav = useNav();
  const [result, setResult] = useState<string>();
  const [move, setMove] = useState<BizView>();
  const run = async (a: BizView) => {
    if (PLANNED.has(a.key)) { setMove(a); return; }
    if (a.key === 'callin') { setResult(await sim.command<string>({ c: 'place', id: a.target, set: 'callin' })); nav.refresh(); return; }
    const msg = await sim.command<string>({ c: 'biz', key: a.key, target: a.target });
    setResult(msg);
    nav.refresh();
  };
  return (
    <>
      <div className={compact ? 'actions compact' : 'actions'}>
        {list.map((a) => (
          <button key={a.key + a.target} className={`act${a.key === 'declare_war' || a.key === 'bombing' || a.key === 'takeover' ? ' hard' : ''}`} disabled={!a.enabled} onClick={() => run(a)} title={a.reason}>
            <span className="l">{a.label}</span>{!compact && <span className="h">{a.enabled ? a.hint : a.reason}</span>}
          </button>
        ))}
      </div>
      {result && <div className="notice">{result}</div>}
      {move && <PlanMove move={move.key} venue={move.target} onClose={() => setMove(undefined)} />}
    </>
  );
}

const DELEGATES: { key: keyof Delegation; label: string; who: string; ranks?: string[]; not?: string }[] = [
  { key: 'table', label: 'The Sunday table', who: 'Your consigliere hears the petitions and puts men up to be made, ruling the way you would.', ranks: ['boss', 'capo'], not: 'Comes to you once you sit at a table of your own, as a capo or the boss.' },
  { key: 'street', label: 'The street', who: 'Your underboss picks the season\'s work: takeovers, shakedowns, fronts, the kick-up.', ranks: ['boss'], not: 'Only the boss decides this.' },
  { key: 'war', label: 'Wars', who: 'Your underboss sends the men out, digs in when it goes badly, and decides when to sit down.' },
  { key: 'factions', label: 'Factions', who: 'Your underboss answers the men who come to the table with demands, and invitations to join a side are turned down for you.' },
  { key: 'commission', label: 'The Commission', who: 'Your consigliere votes your seat.', ranks: ['boss'], not: 'Only a boss with a seat votes.' },
  { key: 'notices', label: 'News and results', who: 'Reports of jobs done and news of the family go to the chronicle without stopping the clock.' },
];
const PRESETS: { label: string; set: Partial<Record<keyof Delegation, boolean>> }[] = [
  { label: 'Run it all myself', set: { table: false, street: false, war: false, factions: false, commission: false, notices: false } },
  { label: 'Hand off the small things', set: { table: true, notices: true, commission: true, street: false, war: false, factions: false } },
  { label: 'Everything but war and peace', set: { table: true, street: true, factions: true, commission: true, notices: true, war: false } },
  { label: 'Let the family run itself', set: { table: true, street: true, war: true, factions: true, commission: true, notices: true } },
];

export function Autopilot({ rank }: { rank: string }) {
  const nav = useNav();
  const [d, setD] = useState<Delegation>(() => ({ ...(sim.latest?.player?.delegate ?? {}) }));
  const set = async (x: Partial<Delegation>) => {
    setD((cur) => { const n = { ...cur }; for (const [k, v] of Object.entries(x)) { if (v) n[k as keyof Delegation] = true; else delete n[k as keyof Delegation]; } return n; });
    await sim.command({ c: 'delegate', set: x });
    nav.refresh();
  };
  return (
    <div className="autopilot">
      <p className="small ink2">Hand parts of the business to your people. They decide as the AI would decide for a man of your temperament, and the chronicle records who answered in your name. You can take anything back at any time.</p>
      <div className="presets" style={{ marginBottom: 10 }}>
        {PRESETS.map((p) => <button key={p.label} className="btn" onClick={() => set(p.set)}>{p.label}</button>)}
      </div>
      {DELEGATES.map((x) => {
        const off = !!x.ranks && !x.ranks.includes(rank);
        return (
          <label key={x.key} className={`toggle${off ? ' off' : ''}`}>
            <input type="checkbox" checked={!!d[x.key]} disabled={off} onChange={(e) => set({ [x.key]: e.target.checked })} />
            <span><b>{x.label}</b><br /><span className="small muted">{off ? x.not : x.who}</span></span>
          </label>
        );
      })}
    </div>
  );
}

export function FamilyScreen() {
  const nav = useNav();
  const f = useQuery<FamilyView>({ q: 'family' });
  if (!f) return <Loading what="Counting heads" />;
  const o = f.outfit;
  const handedOff = Object.values(sim.latest?.player?.delegate ?? {}).filter(Boolean).length;
  return (
    <div>
      {o ? (
        <>
          <h1>{cap(o.name)}</h1>
          <p className="ink2">{cap(o.kind_label)}, founded {o.founded}. You are {o.you.rank === 'none' ? RANK.none : o.you.titleNote ? <Hover tip={<><h5>{cap(o.you.title)}</h5><div>{o.you.titleNote}</div></>}>{o.you.title}</Hover> : o.you.title}{o.you.capo ? <>, in <PersonLink p={o.you.capo} />'s crew</> : ''}.{o.mattresses ? ' The men are at the mattresses.' : ''}</p>
          <div className="family-top">
            <dl className="facts">
              <dt><T k="boss">Boss</T></dt><dd>{o.boss ? <PersonLink p={o.boss} /> : 'nobody'}</dd>
              {o.underboss && <><dt><T k="underboss">Underboss</T></dt><dd><PersonLink p={o.underboss} /></dd></>}
              {o.consigliere && <><dt><T k="consigliere">Consigliere</T></dt><dd><PersonLink p={o.consigliere} /></dd></>}
              {o.crew && <><dt>Your crew</dt><dd><TightWord t={o.crew.tight} /></dd></>}
              <dt>Men</dt><dd>{o.members}{o.kind === 'family' ? `, ${o.made} of them made` : ''}</dd>
              <dt>Places</dt><dd>{o.venues}</dd>
              <dt><T k="kickup">Kick-up</T></dt><dd>{o.kickup}% of what every racket and job earns, after the man who runs it takes his cut, goes up the stairs to the family's stash</dd>
              {o.cash !== undefined && <><dt>The stash</dt><dd>{money(o.cash)} dirty, {money(o.clean ?? 0)} clean</dd></>}
              {o.goal && <><dt>This season</dt><dd>{o.goal}</dd></>}
              {o.kind === 'family' && <><dt><T k="made">The books</T></dt><dd>{o.booksOpen ? 'open: men can be made' : 'closed: nobody is being made'}</dd></>}
              <dt>Narcotics</dt><dd>{o.narcotics ? 'in the trade' : 'forbidden'}</dd>
              {o.seat && <><dt><T k="commission">Commission</T></dt><dd>a seat at the table</dd></>}
            </dl>
            {o.income && o.income.length > 1 && <Spark values={o.income} />}
          </div>

          {o.oath && (
            <Fold id="f.oath" title="THE OATH" aside={o.oath.ready ? 'you are ready' : `${o.oath.checks.filter((k) => !k.ok).length} still wanting`}>
              <p className="small ink2">Nobody is made because a number got high enough. Five things have to be true on the night.{o.oath.voucher && <> {o.oath.checks.find((k) => k.key === 'sponsor')?.ok ? 'Speaking for you:' : 'The man who would have to speak for you:'} <PersonLink p={o.oath.voucher} />.</>}</p>
              <div className="oath">
                {o.oath.checks.map((k) => (
                  <div key={k.key} className={`oath-row${k.ok ? ' ok' : ''}`}>
                    <span className="tick" role="img" aria-label={k.ok ? 'done' : 'not yet'}>{k.ok ? '✓' : '·'}</span>
                    <b>{k.label}</b>
                    <span className="small ink2">{k.note}</span>
                  </div>
                ))}
              </div>
            </Fold>
          )}

          <Fold id="f.org" title="THE ORGANISATION" aside={`${o.members} men`}>
            <Organisation />
          </Fold>

          <Gripes />

          {f.business.length > 0 && <><div className="tab-label"><span>THE BUSINESS</span><span>evenings left this month: {sim.latest?.player?.ap ?? 0}</span></div><BizButtons list={f.business} /></>}

          <Fold id="f.auto" title="WHO RUNS WHAT" shut aside={handedOff ? `${handedOff} handed off` : 'all yours'}>
            <Autopilot rank={o.you.rank} />
          </Fold>

          <Factions list={o.factions} past={o.past} />

          {o.wars.length > 0 && (
            <>
              <div className="tab-label"><span>AT WAR</span></div>
              {o.wars.map((x) => <div key={x.id} className="ledger-row"><span className="yr">{x.since}</span><span>With {x.other}, over {x.cause}. We have lost {x.ours}; they have lost {x.theirs}.</span><span className="sz large">war</span></div>)}
            </>
          )}

          {o.ops.length > 0 && (
            <>
              <div className="tab-label"><span>WORK IN HAND</span></div>
              {o.ops.map((x) => <div key={x.id} className="op-row"><span>{x.text}{x.mine ? ' (yours)' : ''}</span><span className="op-bar"><i style={{ width: `${x.progress}%` }} /></span></div>)}
            </>
          )}
        </>
      ) : (
        <>
          <h1>Outside the life</h1>
          <p className="ink2">You answer to nobody, which also means nobody takes the bullet for you.</p>
          <Fold id="f.org" title="THE ORGANISATIONS" aside={`${f.others.length} outfits`}>
            <Organisation />
          </Fold>
          {f.business.length > 0 && <BizButtons list={f.business} />}
        </>
      )}

      {f.commission && (
        <>
          <div className="tab-label"><span>THE COMMISSION</span><span>since {f.commission.formed}</span></div>
          <p className="small ink2">The seats: {f.commission.seats.map((s) => s.name + (s.chair ? ' (the chair)' : '')).join(', ')}. The books are {f.commission.booksOpen ? 'open' : 'closed'}. Narcotics are {f.commission.narcotics === 'banned' ? 'forbidden to the families' : 'tolerated'}.</p>
          {f.commission.votes.map((v, i) => <div key={i} className="ledger-row"><span className="yr">{v.year}</span><span>To {v.motion}: {v.ayes} for, {v.nays} against.</span><span className={`sz${v.passed ? ' large' : ''}`}>{v.passed ? 'carried' : 'failed'}</span></div>)}
        </>
      )}

      <div className="tab-label"><span>THE OTHER OUTFITS</span></div>
      <div className="outfits">
        {f.others.map((x) => <OutfitCard key={x.id} o={x} />)}
      </div>
      {f.dead.length > 0 && <p className="small muted" style={{ marginTop: 12 }}>Gone: {f.dead.map((d) => `${d.name} (${d.founded} to ${d.ended})`).join(', ')}.</p>}
      <p className="small muted" style={{ marginTop: 12 }}><button className="plink" onClick={() => nav.go('city')}>See the map</button> for who holds which streets.</p>
    </div>
  );
}

function OutfitCard({ o }: { o: OutfitRow }) {
  return (
    <div className={`outfit-card${o.atWarWithYou ? ' war' : ''}`}>
      <div className="oc-head"><Swatch pattern={o.pattern} /><h3>{cap(o.name)}</h3></div>
      <div className="small">{o.boss ? <>Boss: <PersonLink p={o.boss} /></> : 'No boss'}{o.parent ? <span className="muted"> · split from {o.parent}</span> : ''}</div>
      <div className="small muted">
        <Hover tip={<><h5>Strength</h5><div>Men, made men, the places they hold and the money behind them. A rough count of what they could do to you.</div></>}><span className="term">strength {o.strength}</span></Hover>
        {' '}· {o.members} men · {o.venues} places · since {o.founded}{o.seat ? ' · Commission seat' : ''}
      </div>
      {o.turf.length > 0 && <div className="small muted">{o.turf.slice(0, 4).join(', ')}{o.turf.length > 4 ? ` and ${o.turf.length - 4} more` : ''}</div>}
      {o.atWarWithYou && <div className="small blood">At war with you.</div>}
      {o.actions.length > 0 && <BizButtons list={o.actions} compact />}
    </div>
  );
}

/** Twelve months of takings, as a row of ruled bars. */
export function Spark({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  return (
    <div className="spark" aria-label="Takings, last twelve months">
      <div className="spark-bars">{values.map((v, i) => <i key={i} style={{ height: `${Math.max(2, (v / max) * 100)}%` }} title={money(v)} />)}</div>
      <div className="small muted">takings, last {values.length} months · {money(values[values.length - 1] ?? 0)} last month</div>
    </div>
  );
}
