import type { CrackCard, WarAct, WarCard, WarResult, WarRoomView } from '../../sim/warroom';
import { DeadList, Hover, Loading, T, PersonLink, useNav } from '../components';
import { useState } from 'react';
import { useQuery } from '../hooks';
import { PastWars } from './PastWars';
import { sim } from '../client';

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
  const [past, setPast] = useState(false);
  const v = useQuery<WarRoomView>({ q: 'war' });
  if (!v) return <Loading what="Unfolding the map on the table" />;
  const onAct = async (a: WarAct) => {
    const r = await sim.command<WarResult>({ c: 'war', key: a.key, target: a.target, arg: a.arg });
    if (!r) { nav.refresh(); return; }
    if (!r.ok) { nav.toast(r.text); nav.refresh(); return; }
    nav.letter({ title: r.title, text: r.job ? `${r.text}\n\nYou will find it on The Work.` : r.text, art: r.art, stamp: r.stamp });
  };
  const quiet = !v.wars.length && !v.crackdowns.length;
  return (
    <div className="war-room">
      <div className="filters" role="tablist" aria-label="Which wars">
        <button role="tab" aria-selected={!past} className={past ? '' : 'on'} onClick={() => setPast(false)}>Now</button>
        <button role="tab" aria-selected={past} className={past ? 'on' : ''} onClick={() => setPast(true)}>Past wars{v.past ? ` (${v.past})` : ''}</button>
      </div>
      {past ? <PastWars /> : <>
      <h1>The War Room</h1>
      <p className="ink2">A war is fought over neighbourhoods, one corner at a time, and decided by who is still standing. A crackdown is a war with the state: a named man, a task force, and a budget that lasts as long as the newspapers stay angry. Both are fought in the street and in the shadows. What you can do about either depends on where you sit at the table.</p>
      <div className="ledger-top">
        <div className="big-number"><span className="k">You are</span><span className="v cover-word">{v.you.rank}</span>{v.you.outfit && <span className="small muted">with {v.you.outfit}</span>}</div>
        <div className="big-number"><span className="k">Hours left today</span><span className="v">{v.you.hours}</span></div>
        <div className="big-number"><span className="k"><Hover tip="How much the law is looking at you.">Your heat</Hover></span><span className="v">{v.you.heat}</span></div>
        <div className="big-number"><span className="k">Where you sleep</span><span className="v cover-word">{v.you.hiding ? 'elsewhere' : 'at home'}</span>{v.you.hidingUntil && <span className="small muted">until {v.you.hidingUntil}</span>}</div>
      </div>
      <div className={`notice${quiet ? ' calm' : ''}`}>{v.you.line}</div>
      {v.you.actions.length > 0 && <div className="actions">{v.you.actions.map((a) => <Act key={a.key} a={a} onAct={onAct} full />)}</div>}

      {v.wars.map((war) => <War key={war.id} war={war} onAct={onAct} />)}
      {v.crackdowns.map((cd) => <Crackdown key={cd.id} cd={cd} onAct={onAct} />)}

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

const FRONT_TAG: Record<string, string> = { street: 'the street', shadow: 'the shadows', state: 'downtown' };

function Crackdown({ cd, onAct }: { cd: CrackCard; onAct: (a: WarAct) => void }) {
  return (
    <section className="crack-card">
      <div className="tab-label law"><span>{cd.name.toUpperCase()}</span><span>{cd.level === 'federal' ? 'federal' : 'the city'} · since {cd.started}</span></div>
      <div className="small ink2">{cd.why}.</div>
      <div className="crack-lead">
        {cd.lead && <div><span className="small muted">Led by the {cd.leadTitle}</span><div className="cond big"><PersonLink p={cd.lead} /></div><div className="small">{cd.leadLine}</div></div>}
        <div className="will">
          <span className="k"><Hover tip="How much heart the crackdown has left. It fades unless the papers feed it, and the crackdown collapses when it runs out.">Its will</Hover></span>
          <span className="op-bar"><i style={{ width: `${cd.will}%` }} /></span>
          <span className="small">{cd.willWord}</span>
        </div>
        <div className="will">
          <span className="k"><Hover tip="What it has taken so far, against the number it wants. When it has them, it is satisfied and ends.">Scalps</Hover></span>
          <span className="op-bar scalps"><i style={{ width: `${Math.min(100, (cd.scalps / Math.max(1, cd.appetite)) * 100)}%` }} /></span>
          <span className="small">{cd.scalps} of the {cd.appetite} it needs</span>
        </div>
        <div className="will"><span className="k">The street</span><span className="small">{cd.streetWord}</span></div>
      </div>
      <div className="small muted">{plural(cd.counts.raids, 'raid')}, {plural(cd.counts.arrests, 'arrest')}{cd.counts.shootouts ? `, ${plural(cd.counts.shootouts, 'gunfight')}` : ''}{cd.counts.dead ? `, ${cd.counts.dead} of ours shot down` : ''}{cd.counts.copsDead ? `, ${cd.counts.copsDead} of theirs killed` : ''}.{cd.stance ? ` We are ${cd.stance}.` : ''}{cd.inside ? '' : ''}</div>
      {cd.inside && <div className="notice">You have a man inside: <PersonLink p={cd.inside} />. He calls before they come.</div>}

      {cd.stances.length > 0 && (
        <>
          <div className="tab-label"><span>THE WORD TO THE FAMILY</span></div>
          <div className="actions">{cd.stances.map((a) => <Act key={a.key} a={a} onAct={onAct} full />)}</div>
        </>
      )}
      <div className="tab-label"><span>WHAT YOU CAN DO</span></div>
      <div className="actions">{cd.actions.map((a) => <Act key={a.key} a={a} onAct={onAct} full />)}</div>

      <div className="columns">
        <div>
          <div className="tab-label"><span>THE TASK FORCE</span></div>
          {!cd.known && <div className="fogged">{cd.unknownForce ? `${cd.unknownForce} ${cd.level === 'federal' ? 'agents' : 'detectives'} whose names you do not know.` : 'Nobody you can name.'}</div>}
          {cd.force.map((f) => (
            <div key={f.ref?.id} className="hunt-row">
              <div>{f.ref && <PersonLink p={f.ref} />}{f.inside && <span className="tag blood">ours</span>}{f.weakness && <div className="small">{f.weakness[0].toUpperCase() + f.weakness.slice(1)}.</div>}</div>
              <div className="actions compact">{f.actions.map((a) => <Act key={a.key} a={a} onAct={onAct} />)}</div>
            </div>
          ))}
          <div className="tab-label"><span>WITNESSES</span></div>
          {cd.witnesses.length === 0 && <div className="muted small">Nobody is talking to them that you know of. Silence in this city is never empty.</div>}
          {cd.witnesses.map((x) => (
            <div key={x.ref.id} className="hunt-row">
              <div><PersonLink p={x.ref} /> <span className="small muted">{x.ref.role}</span></div>
              <div className="actions compact">{x.actions.map((a) => <Act key={a.key} a={a} onAct={onAct} />)}</div>
            </div>
          ))}
          {cd.rivals.length > 0 && (
            <>
              <div className="tab-label"><span>WHO ELSE THEY MIGHT LIKE</span></div>
              {cd.rivals.map((r) => (
                <div key={r.id} className="hunt-row">
                  <div><b className="cond">{cap(r.name)}</b><span className="small muted">, {r.kind}</span>{r.fed && <span className="tag law">given</span>}</div>
                  <div className="actions compact">{r.actions.map((a) => <Act key={a.key} a={a} onAct={onAct} />)}</div>
                </div>
              ))}
            </>
          )}
        </div>
        <div>
          <div className="tab-label"><span>THE CRACKDOWN, AS IT GOES</span></div>
          {cd.log.map((l, i) => <div key={i} className={`clip log-${l.front}`}><div className="when"><span>{l.date}</span><span>{FRONT_TAG[l.front]}</span></div>{l.text}</div>)}
        </div>
      </div>
    </section>
  );
}
