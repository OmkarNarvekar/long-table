// The house your outfit lives in, cut open: the boss and the Office at the top, the club under them, the street at the bottom.
// Corner boys have a step and a lamp. Floors are added as the outfit grows. Everybody in it can be pressed.
import type { ReactNode } from 'react';
import type { clubView } from '../../sim/v2/views';
import type { PersonRef } from '../../sim/viewtypes';
import { Hover, Portrait, useNav } from '../components';
import { cap, count, W } from './bits';

export type Club = NonNullable<ReturnType<typeof clubView>>;
type Refs = Record<number, PersonRef>;

function Seat({ p, what, me, big }: { p?: PersonRef; what: ReactNode; me?: boolean; big?: boolean }) {
  const nav = useNav();
  return (
    <div className={`v2-seat${p ? '' : ' empty'}${me ? ' me' : ''}${big ? ' big' : ''}`}>
      <span className="lamp" aria-hidden="true" />
      {p ? <button onClick={() => nav.go('dossier', p.id)} aria-label={p.name}><Portrait p={p} size={big ? 66 : 50} /><b>{me ? 'You' : p.last}</b></button> : <span className="chair" aria-hidden="true" />}
      <small>{what}</small>
    </div>
  );
}
const Man = () => <svg viewBox="0 0 16 40" width="11" height="28" aria-hidden="true"><path d="M3 40 4 18Q2 9 8 8 14 9 12 18L13 40H9L8 25 7 40Z" /><path d="M0 3.5H16L13 1.5H12L11-1H5L4 1.5H3Z" transform="translate(0 1)" /><circle cx="8" cy="5.5" r="3" /></svg>;
function Corner({ p, men, line, me }: { p?: PersonRef; men: number; line: string; me: boolean }) {
  return <div className="v2-lamp"><Seat p={p} me={me} what={line} /><div className="men" aria-label={count(men, 'man', 'men')}>{Array.from({ length: Math.min(10, men) }, (_, i) => <Man key={i} />)}{men > 10 && <span>+{men - 10}</span>}</div></div>;
}

export function ClubHouse({ v, r }: { v: Club; r: Refs }) {
  const is = (id?: number) => id !== undefined && id === v.me, big = v.tier <= 2;
  return (
    <figure className={`v2-club t${v.tier}`} aria-label={`${v.name}, floor by floor`}>
      {v.tier <= 3 && <div className="roof" aria-hidden="true" />}
      {v.tier <= 3 && (
        <div className="floor top"><span className="tag"><Hover tip="Where it's decided. The boss has the underboss at one hand and the consigliere at the other.">The back room</Hover></span>
          <Seat p={r[v.under!]} me={is(v.under)} what="Underboss" /><Seat p={r[v.boss!]} me={is(v.boss)} big what="The boss" />{(big || v.cons !== undefined) && <Seat p={r[v.cons!]} me={is(v.cons)} what="Consigliere" />}</div>
      )}
      {(big || v.desks.length > 0 || v.pencil !== undefined) && (
        <div className="floor desks-up"><span className="tag"><W k="upstairs">Upstairs</W></span>
          <Seat p={r[v.pencil!]} me={is(v.pencil)} what={<W k="pencil">The Pencil</W>} />
          {v.desks.map((d) => <Seat key={d.id} p={r[d.id]} me={is(d.id)} what={d.desk ?? 'No desk yet'} />)}
          {Array.from({ length: Math.min(4, v.empty) }, (_, i) => <Seat key={`e${i}`} what="An empty desk" />)}</div>
      )}
      {v.tier <= 3 && (
        <div className="floor hall"><span className="tag">{v.place ? cap(v.place) : 'The front room'}</span>
          {v.loose.map((id) => <Seat key={id} p={r[id]} me={is(id)} what="" />)}{!v.loose.length && <p>Two old men and a card table. Everybody else is out working.</p>}</div>
      )}
      <div className="floor pavement"><span className="tag">{v.tier === 4 ? `The step, ${v.hood}` : 'The street'}</span>
        {v.tier === 4 ? <>{<Seat p={r[v.boss!]} me={is(v.boss)} big what={is(v.boss) ? '' : 'Runs it'} />}{v.loose.filter((id) => id !== v.boss).map((id) => <Seat key={id} p={r[id]} me={is(id)} what="" />)}</>
          : v.capos.map((k) => <Corner key={k.id} p={r[k.id]} men={k.men} me={is(k.id)} line={k.hood} />)}
        {v.tier < 4 && !v.capos.length && <p>No capos yet. Everybody comes straight to the boss.</p>}
        {v.gangs.length > 0 && <div className="kerb"><span className="tag"><W k="patron">Gangs who answer here</W></span>{v.gangs.map((g) => <Hover key={g.gang} as="div" className="g" tip={`${count(g.men, 'of them', 'of them')}.${g.who !== undefined && r[g.who] ? ` They go to ${r[g.who].name}.` : ''}`}>{cap(g.name)}</Hover>)}</div>}
      </div>
    </figure>
  );
}
