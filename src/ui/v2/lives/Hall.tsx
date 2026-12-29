// The hall's page: the tin, and every place where somebody has asked him what he's going to do about it.
import type { HALL } from '../../../sim/v2/lives/hall/hall';
import { Hover, money, PersonLink, Portrait, typo } from '../../components';
import { Acts, count, Gauge, W } from '../bits';
import type { PageOf } from './Living';

type V = PageOf<typeof HALL.page>;
export function HallPage({ v }: { v: V }) {
  const r = v.refs;
  return <>
    <dl className="v2-need"><div><dt><W k="hatin">In the tin</W></dt><dd>{money(v.tin)}</dd></div><div><dt><W k="hadues">Dues</W></dt><dd>{money(v.dues)} a month, from {count(v.members, 'person', 'people')}</dd></div><div><dt>It pays you</dt><dd>{money(v.wage)} a month</dd></div>{v.won + v.lost > 0 && <div><dt>Strikes</dt><dd>{v.won} won, {v.lost} lost</dd></div>}</dl>
    {v.friend && r[v.friend.boss] && <p className="notice"><PersonLink p={r[v.friend.boss]} /> has got a copy of the list, and a very good chair.</p>}
    <Acts list={v.acts} refs={r} art="table" />
    {v.works.map((x) => <article key={x.k} className={`desk v2-card lv-works${x.shut ? ' shut' : ''}`}>
      <header>{r[x.owner.id] && <Portrait p={r[x.owner.id]} size={56} />}<div><div className="t">{typo(x.label.charAt(0).toUpperCase() + x.label.slice(1))}, {typo(x.hood)}</div><div className="n">{typo(x.name)}</div><div className="small muted">Belongs to {r[x.owner.id] && <PersonLink p={r[x.owner.id]} />}{x.nature && <>. <Hover tip={x.natureTip}>{x.nature}</Hover></>}</div></div></header>
      {x.shut ? <p className="lv-bad">Shut, {x.shut}.</p> : <>
        <p className="quirk">{typo(x.t)}</p>
        <div className="v2-gauges"><Gauge label={<W k="hasore">How angry they are</W>} n={x.sore} tone={x.sore > 60 ? 'blood' : undefined} word={x.sore < 40 ? 'They wouldn\'t come out yet' : x.sore > 70 ? 'They\'re only waiting to be asked' : 'They\'d come out'} /></div>
        <dl><div><dt>{count(x.n, 'person', 'people')}</dt><dd>{x.signed ? `With you since ${x.signed}` : 'Not signed'}</dd></div>{x.terms.length > 0 && <div><dt>You got them</dt><dd>{x.terms.map((t) => typo(t.charAt(0).toLowerCase() + t.slice(1))).join('; ')}</dd></div>}<div><dt><W k="hasoup">Soup in the tin for</W></dt><dd>{count(x.weeks, 'week')}</dd></div></dl>
        <div className="small muted"><W k="haleads">The ones that the others listen to</W></div>
        <div className="v2-mates">{x.leads.map((l) => r[l.id] && <div key={l.id}><Portrait p={r[l.id]} size={40} /><div><PersonLink p={r[l.id]} /><div className="small muted">{l.n} behind {r[l.id].sex === 'f' ? 'her' : 'him'}. {typo(l.nerve)}</div></div></div>)}</div>
        <Acts list={x.acts} refs={r} art="street" /></>}
    </article>)}
  </>;
}
