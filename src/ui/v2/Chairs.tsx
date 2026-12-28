// The Chairs: what every boss and captain makes of the city, as far as you've found out, who has agreed what with whom, and what's in your coat.
import { useState } from 'react';
import type { chairsView } from '../../sim/v2/chairs/page';
import { Hover, Linked, Loading, money, PersonLink, Portrait, typo } from '../components';
import { OwnChair } from './High';
import { Acts, cap, count, Log, usePage, W } from './bits';

type V = NonNullable<ReturnType<typeof usePage<ReturnType<typeof chairsView>>>>;
const join = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export function V2Chairs() {
  const [who, setWho] = useState<number>();
  const v = usePage<ReturnType<typeof chairsView>>('chairs', { who });
  if (v === undefined) return <Loading what="Pulling up a chair" />;
  if (v === null) return null;
  return (
    <div className="v2-chairs-page">
      <header className="corner-head"><div><h1>The chairs</h1><p className="ink2">The city, as each of them sees it. You know what you've been told.</p></div></header>
      <OwnChair v={v} />
      {v.errands.length > 0 && <><div className="tab-label"><span><W k="coat">IN YOUR COAT</W></span><span>{v.carried ? `${count(v.carried, 'letter')} carried` : ''}</span></div><div className="desk-grid v2-grid">{v.errands.map((e) => <Letter key={e.id} e={e} v={v} />)}</div></>}
      {v.wars.length > 0 && <Wars v={v} />}
      {v.mine.length > 0 && <><div className="tab-label"><span><W k="understanding">WHAT YOU'VE AGREED</W></span></div><ul className="v2-pacts">{v.mine.map((p) => <li key={p.key}><PactLine p={p} v={v} /><Acts list={p.acts} refs={v.refs} art="envelope" /></li>)}</ul></>}
      {v.secrets.length > 0 && <><div className="tab-label"><span><W k="secretpact">WHAT NOBODY KNOWS THAT YOU KNOW</W></span></div><ul className="v2-pacts">{v.secrets.map((p) => <li key={p.key}><PactLine p={p} v={v} /></li>)}</ul></>}
      {v.chair ? <><div className="tab-label"><span><W k="chair">FROM WHOSE CHAIR</W></span></div>
        <div className="v2-chairs">
          <ul className="v2-sitters">{v.chairs.map((s) => { const p = v.refs[s.id]; return p && <li key={s.id} className={s.isBoss ? '' : 'cap'}><button aria-current={v.chair!.id === s.id} onClick={() => setWho(s.id)}><Portrait p={p} size={s.isBoss ? 34 : 26} /><span>{p.first} {p.last}<small>{s.isBoss ? cap(s.of) : 'captain'}{s.war && s.isBoss ? ', at war' : ''}</small></span></button></li>; })}</ul>
          <Chair v={v} />
        </div></> : <p className="muted">There isn't a boss in the city worth the name.</p>}
    </div>
  );
}

function Chair({ v }: { v: V }) {
  const c = v.chair!, p = v.refs[c.id];
  return <section>
    <div className="v2-chair-head">{p && <Portrait p={p} size={64} />}<div><h2 style={{ margin: 0 }}>{p && <PersonLink p={p} />}</h2><div className="small muted">{c.isBoss ? `The boss of ${c.of}` : <><W k="captainwants">A captain</W> with {c.of}</>}, {c.age}. They're {c.size}{c.wars.length ? `, and at war with ${join(c.wars)}` : ''}.{c.inside ? ' In prison.' : ''}</div>{c.bent && <div className="small">{typo(c.bent)}</div>}{c.broke > 0 && <div className="small blood">Has broken {c.broke === 1 ? 'an understanding' : count(c.broke, 'understanding')} in the last ten years.</div>}</div></div>
    <dl className="v2-rows">{c.rows.map((r) => <div key={r.key}><dt><Hover tip={<><h5>{r.label}</h5><div>{typo(r.tip)}</div></>}>{r.label}</Hover></dt>{r.text ? <dd className={r.old ? 'old' : ''}><Linked text={typo(r.text)} /><div className="small muted">{cap(r.how ?? '')}, {r.when}.{r.old ? <> <W k="stale">It may have changed</W>.</> : ''}</div></dd> : <dd className="none">You don't know.</dd>}</div>)}
      {c.border && <div><dt>On the quiet</dt><dd><Linked text={typo(c.border)} /></dd></div>}</dl>
    {c.pacts.length > 0 && <><div className="tab-label"><span><W k="understanding">AGREED</W></span></div><ul className="v2-pacts">{c.pacts.map((q) => <li key={q.key}><PactLine p={q} v={v} /></li>)}</ul></>}
    <Acts list={c.acts} refs={v.refs} art="street" />
    {c.did.length > 0 && <><div className="tab-label"><span>WHAT HAS BEEN DONE, AND WHY</span></div><Log rows={c.did.map((d) => ({ d: d.d, t: `${d.t.replace(/\.$/, '')}. ${d.why ?? 'You don\'t know why.'}` }))} refs={v.refs} /></>}
  </section>;
}
const PactLine = ({ p, v }: { p: V['secrets'][number]; v: V }) => <span><Hover tip={<><h5>{p.label}</h5><div>{typo(p.tip)}</div></>}>{p.label}</Hover>. <Linked text={typo(p.text)} />, until {p.until}.{p.by !== undefined && v.refs[p.by] ? <span className="small muted"> <PersonLink p={v.refs[p.by]} /> gave {v.refs[p.by].sex === 'f' ? 'her' : 'his'} word for it.</span> : null}{p.secret && <span className="small muted"> <W k="secretpact">Nobody knows</W>.</span>}</span>;

function Letter({ e, v }: { e: V['errands'][number]; v: V }) {
  const a = v.refs[e.from], b = v.refs[e.who];
  return <article className="desk v2-card v2-going">
    <header>{a && <Portrait p={a} size={52} />}<div><div className="t">{cap(e.fromOf ?? '')}, to {e.toOf}</div><div className="n">For {b ? `${b.first} ${b.last}` : 'somebody'}</div><div className="small muted">From {a && <PersonLink p={a} />}. {e.days ? `${count(e.days, 'day')} left` : 'Today'}. {money(e.pay)}.</div></div></header>
    <p>{e.inside ? <Linked text={typo(e.inside)} /> : 'One sheet of paper, folded twice.'}{e.torn && <> <W k="torn">Torn</W>.</>}{e.bent && ` You've made it ${e.bent === 'sweet' ? 'kinder' : 'an insult'}.`}</p>
    {e.lose && v.refs[e.lose.by] && <p className="small"><PersonLink p={v.refs[e.lose.by]} /> would pay you {money(e.lose.pay)} if it never got there.</p>}
    <Acts list={e.acts} refs={v.refs} art="envelope" />
  </article>;
}
function Wars({ v }: { v: V }) {
  return <><div className="tab-label"><span><W k="warsides">THE WARS, AND WHO IS IN THEM</W></span></div><ul className="v2-pacts">{v.wars.map((q) => <li key={q.id}><b>{cap(join(q.left))}</b> against <b>{join(q.right)}</b>, over {q.over}. {q.months ? count(q.months, 'month') : 'It has just begun'}, {q.dead ? `${q.dead} dead` : 'and nobody dead yet'}.{q.selling.length > 0 && ` ${cap(join(q.selling))} ${q.selling.length === 1 ? 'is' : 'are'} selling to both.`}</li>)}</ul></>;
}
