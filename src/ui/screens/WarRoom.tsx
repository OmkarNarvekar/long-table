// The War Room of the first edition, and the state's war on the family, which both editions show.
import type { CrackCard, WarAct, WarCard, WarResult, WarRoomView } from '../../sim/warroom';
import { sim } from '../client';
import { DeadList, Hover, Loading, PersonLink, typo, useNav } from '../components';
import { deedOf, Deeds } from '../Deeds';
import { useQuery } from '../hooks';
import { Gauge, Notice, PageHead, Seg, Sub, Tabs, useTab } from '../kit';
import { Name, PersonCard } from '../people';
import { PastWars } from './PastWars';
import '../war.css';

/** What the base game's own war orders do when they are given. */
export function useWar() {
  const nav = useNav();
  return (list: WarAct[]) => async (k: string) => {
    const a = list.find((x) => deedOf(x).key === k); if (!a) return;
    const r = await sim.command<WarResult>({ c: 'war', key: a.key, target: a.target, arg: a.arg }); nav.refresh();
    if (r) nav.letter({ title: r.ok ? r.title : a.label, text: r.job ? `${r.text}\n\nIt’s among your leads on The Work.` : r.text, art: r.art });
  };
}

const hoursWord = (h?: number) => (h === 1 ? 'One hour' : `${h ?? 2} hours`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n: number, w: string) => `${n} ${n === 1 ? w : `${w}s`}`;

function Act({ a, onAct, full }: { a: WarAct; onAct: (a: WarAct) => void; full?: boolean }) {
  return (
    <button className={`act${a.hard ? ' hard' : ''}${a.current ? ' current' : ''}`} disabled={!a.enabled} title={a.enabled ? `${a.hint} ${hoursWord(a.hours)}.` : a.reason} onClick={() => onAct(a)}>
      <span className="l">{a.current ? '✓ ' : ''}{a.label}</span>
      {full && <span className="h">{a.enabled || a.current ? a.hint : a.reason}</span>}
    </button>
  );
}

/** A tug of war: the middle is nobody's; right is ours, left is theirs. */
function Tug({ ours }: { ours: number }) {
  const n = Math.max(-100, Math.min(100, ours));
  const style = n >= 0 ? { left: '50%', width: `${n / 2}%` } : { left: `${50 + n / 2}%`, width: `${-n / 2}%` };
  return <span className={`tug${n < 0 ? ' theirs' : ''}`} aria-label={`${n >= 0 ? 'Our way' : 'Their way'} by ${Math.abs(n)}`}><i style={style} /></span>;
}

export function WarRoomScreen() {
  const nav = useNav();
  const [tab, setTab] = useTab<'now' | 'past'>('war', 'now');
  const v = useQuery<WarRoomView>({ q: 'war' });
  if (!v) return <Loading what="Unfolding the map on the table" />;
  const onAct = async (a: WarAct) => {
    const r = await sim.command<WarResult>({ c: 'war', key: a.key, target: a.target, arg: a.arg });
    if (!r) { nav.refresh(); return; }
    if (!r.ok) { nav.toast(r.text); nav.refresh(); return; }
    nav.letter({ title: r.title, text: r.job ? `${r.text}\n\nYou will find it on The Work.` : r.text, art: r.art, stamp: r.stamp });
  };
  return (
    <div className="war-room">
      <PageHead art="cards" line={v.you.line} tip="A war is fought over neighbourhoods, one corner at a time, and decided by who is still standing. A crackdown is a war with the state: a named man, a task force, and a budget that lasts as long as the newspapers stay angry. What you can do about either depends on where you sit at the table."
        tabs={<Tabs label="Which wars" on={tab} set={setTab} list={[{ key: 'now', label: 'Now' }, { key: 'past', label: 'Past' }]} />} />
      {tab === 'past' ? <PastWars /> : <>
      <div className="ledger-top">
        <div className="big-number"><span className="k">You are</span><span className="v cover-word">{v.you.rank}</span>{v.you.outfit && <span className="small muted">with {v.you.outfit}</span>}</div>
        <div className="big-number"><span className="k">Hours left today</span><span className="v">{v.you.hours}</span></div>
        <div className="big-number"><span className="k"><Hover tip="How much the law is looking at you.">Your heat</Hover></span><span className="v">{v.you.heat}</span></div>
        <div className="big-number"><span className="k">Where you sleep</span><span className="v cover-word">{v.you.hiding ? 'elsewhere' : 'at home'}</span>{v.you.hidingUntil && <span className="small muted">until {v.you.hidingUntil}</span>}</div>
      </div>
      {v.you.actions.length > 0 && <div className="actions">{v.you.actions.map((a) => <Act key={a.key} a={a} onAct={onAct} full />)}</div>}

      {v.wars.map((war) => <War key={war.id} war={war} onAct={onAct} />)}
      {v.crackdowns.map((cd) => <section key={cd.id} className="crack-card"><div className="tab-label law"><span>{cd.name}</span><span>{cd.level === 'federal' ? 'federal' : 'the city'}</span></div><Crackdown cd={cd} /></section>)}

      <div className="columns">
        <div>
          <div className="tab-label"><span>OTHER WARS IN THE CITY</span></div>
          {v.city.wars.length === 0 && <div className="muted small">Nobody else is shooting. For now.</div>}
          {v.city.wars.map((x, i) => (
            <div key={i} className="mem"><span><b className="cond">{x.a}</b> against <b className="cond">{x.b}</b><div className="small muted">{x.word}</div></span><span className="wt">since {x.since} · {x.dead} dead</span></div>
          ))}
        </div>
        <div>
          <div className="tab-label"><span>THE STATE'S OTHER WARS</span></div>
          {v.city.crackdowns.length === 0 && <div className="muted small">Nobody downtown has anyone else's name on a door, or a brick through a window.</div>}
          {v.city.crackdowns.map((x, i) => (
            <div key={i} className="mem"><span><b className="cond">{x.name}</b> against {x.target}<div className="small muted">{x.level === 'federal' ? 'Federal.' : 'The city.'} Its will: {x.will}.</div></span><span className="wt">since {x.since}</span></div>
          ))}
        </div>
      </div>

      {v.history.length > 0 && (
        <>
          <div className="tab-label"><span>OLD CRACKDOWNS</span><span>what the family remembers</span></div>
          {v.history.map((h, i) => <div key={i} className="clip"><div className="when"><span>{h.date}</span></div>{h.text}</div>)}
        </>
      )}
      </>}
    </div>
  );
}

function War({ war, onAct }: { war: WarCard; onAct: (a: WarAct) => void }) {
  return (
    <section className="war-card">
      <div className="tab-label blood"><span>THE WAR WITH {war.other.toUpperCase()}</span><span>since {war.since} · {war.months} {war.months === 1 ? 'month' : 'months'}</span></div>
      <div className="war-head">
        <div><span className="k">Our dead</span><span className="v">{war.dead.ours}</span>{war.leaders.ours > 0 && <span className="small blood">{war.leaders.ours} of them leaders</span>}</div>
        <div><span className="k">Theirs</span><span className="v">{war.dead.theirs}</span>{war.leaders.theirs > 0 && <span className="small">{war.leaders.theirs} of them leaders</span>}</div>
        <div className="why small">{war.declaredByUs ? 'We started it' : 'They started it'}: {war.cause}. {cap(war.other)} {war.otherKind ? `is ${war.otherKind}; ` : ''}the word is they are {war.theirs}.</div>
      </div>

      <div className="tab-label blood"><span>THE DEAD OF THIS WAR</span><span>{war.fallen.ours.length + war.fallen.theirs.length} named</span></div>
      <div className="columns">
        <div><div className="tab-label"><span>OURS</span></div><DeadList rows={war.fallen.ours} empty="Nobody of ours yet." /></div>
        <div><div className="tab-label"><span>THEIRS</span></div><DeadList rows={war.fallen.theirs} empty="Nobody of theirs yet." /></div>
      </div>

      <div className="tab-label"><span>HOW WE FIGHT IT</span><span>{war.postureWord}</span></div>
      <div className="actions">{war.postures.map((a) => <Act key={a.key} a={a} onAct={onAct} full />)}</div>
      {war.actions.length > 0 && <div className="actions" style={{ marginTop: 8 }}>{war.actions.map((a) => <Act key={a.key} a={a} onAct={onAct} full />)}</div>}

      <div className="tab-label"><span>THE FRONTS</span><span>their side ◂ ▸ our side</span></div>
      {war.fronts.length === 0 && <div className="muted small">No ground in dispute yet.</div>}
      {war.fronts.map((f) => (
        <div key={f.hoodId} className={`front-row ${f.state}`}>
          <div className="who"><b className="cond">{f.hood}</b><div className="small muted">since {f.since}</div></div>
          {f.state === 'open' ? <Tug ours={f.ours} /> : <span className="front-done small">{f.word}</span>}
          <span className="small front-word">{f.state === 'open' ? f.word : ''}</span>
          <div className="actions compact">{f.actions.map((a) => <Act key={a.key} a={a} onAct={onAct} />)}</div>
        </div>
      ))}

      <div className="columns">
        <div>
          <div className="tab-label"><span>THEIR LEADERS</span><span>who is where</span></div>
          {war.hunted.length === 0 && <div className="muted small">Nobody worth the trouble.</div>}
          {war.hunted.map((h) => (
            <div key={h.ref.id} className={`hunt-row ${h.state}`}>
              <div><PersonLink p={h.ref} /> <span className="small muted">{h.ref.role}</span><div className="small">{h.line}</div></div>
              <div className="actions compact">{h.actions.map((a) => <Act key={a.key} a={a} onAct={onAct} />)}</div>
            </div>
          ))}
        </div>
        <div>
          <div className="tab-label"><span>OURS IN HIDING</span></div>
          {war.hidden.length === 0 && <div className="muted small">Everybody is sleeping at home.</div>}
          {war.hidden.map((h) => <div key={h.ref.id} className="mem"><span><PersonLink p={h.ref} /></span><span className={`wt${h.found ? ' blood' : ''}`}>{h.found ? 'they know where' : 'safe, for now'}</span></div>)}
          <div className="tab-label"><span>THE WAR, MONTH BY MONTH</span></div>
          {war.diary.length === 0 && <div className="muted small">Nothing yet. It will come.</div>}
          {war.diary.map((d, i) => <div key={i} className="clip"><div className="when"><span>{d.date}</span></div>{d.text}</div>)}
        </div>
      </div>
    </section>
  );
}

const FRONT_TAG: Record<string, string> = { street: 'The street', shadow: 'The shadows', state: 'Downtown' };

/** The state's war on the family: who leads it, how much heart it has left, and what can be done about it from this chair. */
export function Crackdown({ cd }: { cd: CrackCard }) {
  const run = useWar(), us = cd.level === 'federal' ? 'agents' : 'detectives', c = cd.counts, now = cd.stances.find((a) => a.current), him = cd.lead && cd.actions.filter((a) => a.key === 'tail' || a.key === 'lead'), rest = cd.actions.filter((a) => !him?.includes(a));
  const toll = [plural(c.raids, 'raid'), plural(c.arrests, 'arrest'), c.shootouts > 0 && plural(c.shootouts, 'gunfight'), c.dead > 0 && `${c.dead} of yours shot down`, c.copsDead > 0 && `${c.copsDead} of theirs killed`].filter(Boolean).join(', ');
  return (
    <div className="war-crack">
      <div className="columns">
        <PersonCard p={cd.lead} name={cd.lead ? undefined : 'Nobody leads it'} top={cap(cd.leadTitle)} quirk={cd.leadLine} press="What to do about him" deeds={him && him.length > 0 && <Deeds list={him.map(deedOf)} run={run(him)} />} />
        <div className="war-gauges">
          <Gauge label="Its will" n={cd.will} tone="law" word={cap(cd.willWord)} tip="How much heart it has left. It fades unless the papers feed it, and the crackdown collapses when it runs out." />
          <Gauge label="Scalps" n={(cd.scalps / Math.max(1, cd.appetite)) * 100} tone="blood" word={`${cd.scalps} of ${cd.appetite}`} tip="What it has taken so far, against the number it wants. When it has them, it is satisfied and ends." />
          <Gauge label="The street" n={cd.street} word={cap(cd.streetWord)} tip="How close the two sides are to shooting." />
          <p className="war-line">{typo(cap(cd.why))}. {toll}, since {cd.started}.</p>
        </div>
      </div>
      {cd.inside && !cd.force.some((f) => f.inside) && <Notice tone="brass">You have a man inside: <Name p={cd.inside} quiet />. He calls before they come.</Notice>}
      {cd.stances.length > 0 ? <div className="war-how"><Seg label="The word to the family" on={now?.key} set={(k) => { const a = cd.stances.find((x) => x.key === k); if (a) void run([a])(deedOf(a).key); }} list={cd.stances.map((a) => ({ k: a.key, l: a.label, tip: a.hint, off: a.enabled || a.current ? undefined : a.reason }))} /></div> : cd.stance && <p className="war-line">The family is {cd.stance}.</p>}
      <Deeds wide list={rest.map(deedOf)} run={run(rest)} />
      <div className="columns">
        <div>
          <Sub aside={cd.force.length || undefined}>The task force</Sub>
          {!cd.known && <p className="nothing">{cd.unknownForce ? `${cd.unknownForce} ${us}, and you don’t know their names.` : 'Nobody you can name.'}</p>}
          {cd.force.map((f) => f.ref && <PersonCard key={f.ref.id} p={f.ref} line={f.inside ? 'Yours. He calls before they come.' : undefined} quirk={f.weakness ? `${cap(f.weakness)}.` : undefined} deeds={f.actions.length > 0 && <Deeds list={f.actions.map(deedOf)} run={run(f.actions)} />} />)}
          <Sub>Witnesses</Sub>
          {cd.witnesses.length === 0 && <p className="nothing">Nobody is talking to them that you know of.</p>}
          {cd.witnesses.map((x) => <PersonCard key={x.ref.id} p={x.ref} line={x.actions.length ? cap(x.ref.role) : `Only a child. You leave ${x.ref.sex === 'f' ? 'her' : 'him'} alone.`} deeds={x.actions.length > 0 && <Deeds list={x.actions.map(deedOf)} run={run(x.actions)} />} />)}
        </div>
        <div>
          {cd.rivals.length > 0 && <><Sub tip="An address in an envelope with no name on it. Feeding a family to the government is the one thing that the others never forgive.">Who else they’d like</Sub>
            {cd.rivals.map((r) => <div key={r.id} className="war-row"><div><b>{cap(typo(r.name))}</b><span>{cap(r.kind)}.</span></div>{r.fed ? <i>given</i> : <Deeds list={r.actions.map((a) => ({ ...deedOf(a), label: 'Give them up', hint: '' }))} run={run(r.actions)} />}</div>)}</>}
          <Sub>So far</Sub>
          {cd.log.map((l, i) => <div key={i} className="war-day"><Hover tip={FRONT_TAG[l.front]}>{l.date}</Hover>{typo(l.text)}</div>)}
        </div>
      </div>
    </div>
  );
}
