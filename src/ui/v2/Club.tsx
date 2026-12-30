// The house your outfit lives in, cut open: the boss and the Office at the top, the club under them, the street at the bottom. Corner boys
// have a step. Everybody is in it. The lamp over a man says how he is, and it says so in words only when somebody points at it.
import type { ReactNode } from 'react';
import type { clubView, CrewAt, Sitting } from '../../sim/v2/clubhouse';
import type { PersonRef } from '../../sim/viewtypes';
import { Hover, typo } from '../components';
import { PersonTip, Sitter } from '../people';
import { cap, count, W } from './bits';
import { OutfitName } from './Outfits';

export type Club = NonNullable<ReturnType<typeof clubView>>;
type Refs = Record<number, PersonRef>;
interface Room { r: Refs; on?: number; pick: (id: number) => void; /** Corner boys go by first names. */ first: boolean; /** Surnames that two of them have. */ twice: Set<string> }

const Hat = () => <svg className="cl-hat" viewBox="0 0 40 20" width="34" height="17" aria-hidden="true"><path d="M1 17Q8 13 9 12L11 4Q15 1 19 3 25 1 29 4L31 12Q33 14 39 16 28 20 20 19 10 20 1 17Z" /><path className="band" d="M9 12Q20 15 31 12L30.4 9Q20 12 9.7 9Z" /></svg>;
/** An empty chair, seen from the table. */
const Chair = ({ size }: { size: number }) => <svg className="cl-chair" viewBox="0 0 48 58" width={size} height={size * 1.2} aria-hidden="true"><path d="M11 8V56M37 8V56M11 12H37M11 24H37M8 38H40V43H8Z" /></svg>;
/** The back of a chair with somebody in it who has stopped facing the table. */
const Back = () => <svg className="cl-back" viewBox="0 0 48 34" aria-hidden="true"><path d="M3 2H45V34H40V8H34V34H30V8H18V34H14V8H8V34H3Z" /></svg>;
const Man = ({ how }: { how: string }) => <svg className={how} viewBox="0 0 16 40" width="11" height="28" aria-hidden="true"><path d="M3 40 4 18Q2 9 8 8 14 9 12 18L13 40H9L8 25 7 40Z" /><path d="M0 3.5H16L13 1.5H12L11-1H5L4 1.5H3Z" transform="translate(0 1)" /><circle cx="8" cy="5.5" r="3" /></svg>;

function Seat({ s, big, room }: { s: Sitting; big?: boolean; room: Room }) {
  const p = s.id !== undefined ? room.r[s.id] : undefined, size = big ? 62 : 48, what: ReactNode = s.what === 'The Pencil' ? <W k="pencil">The Pencil</W> : s.what;
  const cls = `cl-seat ${s.lamp}${big ? ' big' : ''}${s.me ? ' me' : ''}${s.line ? ' line' : ''}${s.turned ? ' turned' : ''}${room.on !== undefined && room.on === s.id ? ' on' : ''}`;
  if (!p) return <div className={`${cls} bare`}><span className="lamp" aria-hidden="true" /><span className="pic"><Chair size={size} /></span>{what && <small>{what}</small>}</div>;
  const name = s.me ? 'You' : room.first ? p.first : room.twice.has(p.last) ? `${p.first[0]}. ${p.last}` : p.last;
  return (
    <div className={cls}>
      <span className="lamp" aria-hidden="true" />
      <Hover className="cl-hold" tip={() => <><PersonTip p={p} />{!s.me && <div className="cl-why">{typo(s.why)}</div>}{s.wants && <div className={s.soon ? 'blood' : 'brass'}>{typo(s.wants)}</div>}</>}>
        <button type="button" aria-pressed={room.on === s.id} aria-label={`${p.name}. ${s.me ? '' : s.why}${s.wants ? ` ${s.wants}` : ''}`} onClick={() => room.pick(p.id)}>
          <span className="pic">{s.hat ? <><Chair size={size} /><Hat /></> : <Sitter p={p} size={size} />}{s.turned && !s.hat && <Back />}{s.wants && <i className={`cl-note${s.soon ? ' soon' : ''}`} aria-hidden="true" />}</span><b>{name}</b>
        </button>
      </Hover>
      {what && <small>{what}</small>}
    </div>
  );
}

const SHOWN = 12;
/** Men standing about. The ones with something against somebody stand in the dark, and the ones who aren't here are only an outline. */
function Men({ men, tail }: { men: CrewAt['men']; tail?: string }) {
  if (!men.n) return null;
  const how = [...Array<string>(men.n - men.sore - men.gone).fill('ok'), ...Array<string>(men.sore).fill('sore'), ...Array<string>(men.gone).fill('gone')], shown = men.n > SHOWN + 1 ? how.filter((_, i) => i % Math.ceil(men.n / SHOWN) === 0).slice(0, SHOWN) : how;
  return <Hover className="cl-men" tip={<>{count(men.n, 'man', 'men')}{tail ?? ''}.{men.sore > 0 && ` ${men.sore} of them ${men.sore === 1 ? 'isn’t' : 'aren’t'} happy.`}{men.gone > 0 && ` ${men.gone} ${men.gone === 1 ? 'is' : 'are'} away or inside.`}</>}>{shown.map((h, i) => <Man key={i} how={h} />)}{men.n > shown.length && <em>{men.n}</em>}</Hover>;
}
function Crew({ k, you, room }: { k: CrewAt; you?: Sitting; room: Room }) {
  return <div className="cl-crew"><div className="cl-lead"><Seat s={k} room={room} />{k.me2 && you && <Seat s={you} room={room} />}</div><Men men={k.men} /></div>;
}
const Stairs = ({ lit }: { lit?: boolean }) => <svg className={`cl-stairs${lit ? ' lit' : ''}`} viewBox="0 0 40 100" preserveAspectRatio="none" aria-hidden="true"><path d="M4 100V86H12V72H20V58H28V44H36V30H28V18H20V8H12V0" vectorEffect="non-scaling-stroke" /></svg>;

export function ClubHouse({ v, r, on, pick }: { v: Club; r: Refs; on?: number; pick: (id: number) => void }) {
  const last = [...v.top, ...v.up, ...v.hall, ...v.capos].flatMap((s) => (s.id !== undefined && r[s.id] ? [r[s.id].last] : []));
  const room: Room = { r, on, pick, first: v.tier === 4, twice: new Set(last.filter((x, i) => last.indexOf(x) !== i)) }, lit = (xs: Sitting[]) => xs.some((s) => s.line), has = { top: lit(v.top), up: lit(v.up), hall: lit(v.hall) || v.lost.some((l) => l.me2), street: lit(v.capos) || !!v.you };
  // the stairs are lit from the floor that the player is on up to the boss's
  const at = v.leads ? -1 : has.street ? 3 : has.hall ? 2 : has.up ? 1 : 0, way = (n: number) => at > 0 && n <= at;
  const floor = (n: number, cls: string, tag: ReactNode, body: ReactNode) => <div className={`cl-floor ${cls}`}><span className="tag">{tag}</span><div className="cl-room">{body}</div>{v.tier < 4 && (n > 0 || at > 0) ? <Stairs lit={way(n)} /> : null}</div>;
  return (
    <figure className={`cl-house night t${v.tier}`} aria-label={`${v.name}, floor by floor`}>
      {v.tier < 4 && <div className="roof" aria-hidden="true" />}
      {v.top.length > 0 && floor(0, 'top', <Hover tip="Where it’s decided. The boss has the underboss at one hand and the consigliere at the other.">The back room</Hover>, v.top.map((s, i) => <Seat key={s.id ?? `t${i}`} s={s} big={s.what === 'The boss'} room={room} />))}
      {v.up.length > 0 && floor(1, 'up', <W k="upstairs">Upstairs</W>, v.up.map((s, i) => <Seat key={s.id ?? `u${i}`} s={s} room={room} />))}
      {v.tier < 4 && floor(2, 'hall', v.place ? cap(v.place) : 'The front room', <>
        {v.hall.map((s) => <Seat key={s.id} s={s} room={room} />)}
        {v.more && <div className="cl-crew"><Men men={v.more} tail=" with nobody over them" /></div>}
        {v.lost.map((l) => <div key={l.who} className="cl-crew"><div className="cl-lead"><div className={`cl-seat out left${on === l.who ? ' on' : ''}`}><span className="lamp" aria-hidden="true" /><Hover className="cl-hold" tip={`${l.name} is dead, and nobody has been given his chair. ${count(l.men.n, 'man', 'men')} of his still come and sit round it.`}><button type="button" aria-pressed={on === l.who} aria-label={`${l.name}’s empty chair`} onClick={() => pick(l.who)}><span className="pic"><Chair size={48} /><Hat /></span><b>{l.name}’s</b></button></Hover></div>{l.me2 && v.you && <Seat s={v.you} room={room} />}</div><Men men={l.men} /></div>)}
        {!v.hall.length && !v.lost.length && !v.more && <p>Two old men and a card table. Everybody else is out working.</p>}</>)}
      <div className={`cl-floor street${v.tier === 4 ? ' step' : ''}`}><span className="tag">{v.tier === 4 ? `The step, ${v.hood}` : 'The street'}</span>
        <div className="cl-room">{v.tier === 4 ? v.step.map((s, i) => <Seat key={s.id ?? `s${i}`} s={i === 0 && s.me ? { ...s, what: '' } : s} big={i === 0} room={room} />) : v.capos.map((k) => <Crew key={k.id} k={k} you={v.you} room={room} />)}
          {v.tier === 4 && v.more && <div className="cl-crew"><Men men={v.more} /></div>}
          {v.tier < 4 && !v.capos.length && <p>No capos yet. Everybody comes straight to the boss.</p>}</div>
        {v.tier < 4 && (at > 0 || v.tier <= 2) ? <Stairs lit={way(3)} /> : null}
        {v.gangs.length > 0 && <div className="cl-kerb"><span className="tag"><W k="patron">Across the street</W></span><div>{v.gangs.map((g) => <OutfitName key={g.gang} id={g.gang}>{cap(g.name)}</OutfitName>)}</div></div>}
      </div>
    </figure>
  );
}
