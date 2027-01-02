// The mirror: the player as he is, or in whatever he's pointing at, before he has paid for it. Something cut for somebody else is shown on
// somebody else, if there's anybody at home that it would fit.
import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Sort } from '../../../sim/v2/own/types';
import { SPOT } from '../../../sim/v2/own/spots';
import type { PersonRef } from '../../../sim/viewtypes';
import { Hover, Portrait, typo } from '../../components';
import { W } from '../bits';
import type { Page } from '../../../sim/v2/named';
import type { OwnView } from '../../../sim/v2/own/view';

export interface Tried { k: string; n: string; sort: Sort; sex?: string; fits: boolean }
type V = Page<OwnView>;
interface Mirror { sorts: Map<string, Sort>; me?: PersonRef; kin: PersonRef[]; point(x?: Tried): void; hold(x: Tried, on: boolean): void; now?: Tried }
const Ctx = createContext<Mirror | undefined>(undefined);
export const useMirror = () => useContext(Ctx);

/** Who it would be on, and that person with it on. Nobody, if it isn't a thing that's worn or that could be in a picture. */
function on(m: Mirror, x: Tried): PersonRef | undefined {
  const spot = SPOT[x.sort], who = x.fits ? m.me : m.kin.find((p) => p.sex === x.sex && p.age >= 16); if (!spot || !who?.face) return undefined;
  const rest = (list?: string[]) => list?.filter((k) => { const s = m.sorts.get(k); return !s || SPOT[s] !== spot; });
  return { ...who, face: { ...who.face, on: [x.k, ...(rest(who.face.on) ?? [])] } };
}
const said = (m: Mirror, x: Tried, p: PersonRef) => { const s = SPOT[x.sort]!, you = p.id === m.me?.id, name = you ? 'You' : p.first; return `${name}, ${['left', 'right', 'one', 'other'].includes(s) ? 'with' : 'wearing'} the ${x.n.charAt(0).toLowerCase()}${x.n.slice(1)}`; };

export function Glass({ v, children }: { v: V; children: ReactNode }) {
  const [at, setAt] = useState<Tried>(), [kept, setKept] = useState<Tried>(), now = at ?? kept;
  const sorts = new Map<string, Sort>(v.sorts.flatMap((s) => s.things.map((x) => [x.k, s.key as Sort] as const)));
  const m: Mirror = { sorts, me: v.refs[v.me], kin: v.kin.map((q) => v.refs[q.id]).filter((p): p is PersonRef => !!p), point: setAt, hold: (x, yes) => setKept((was) => (yes ? x : was?.k === x.k ? undefined : was)), now };
  const p = now && on(m, now), l = v.looks;
  return (
    <Ctx.Provider value={m}>
      <div className="own-room">
        <figure className={`own-glass${p ? ' trying' : ''}`}>
          {m.me && <Portrait p={p ?? m.me} size={264} show={p && now ? [now.k] : undefined} />}
          <figcaption aria-live="polite">{p && now ? typo(said(m, now, p)) : <W k="ownglass">As you are</W>}</figcaption>
          {l.done.map((x) => <p key={x.label} className="own-look"><Hover tip={<><h5>{x.label}</h5><div>{typo(x.tip)}</div><div>It adds 5 to what you show.</div></>}>{x.label}</Hover></p>)}
          {!l.done.length && l.near.map((x) => <p key={x.label} className="own-look near"><W k="ownlook">One thing short of</W> {typo(x.label.charAt(0).toLowerCase() + x.label.slice(1))}: a {typo(x.want)}</p>)}
        </figure>
        <div className="own-side">{children}</div>
      </div>
    </Ctx.Provider>
  );
}
/** The same mirror, inside the ticket, where the screen is too narrow for the big one to be in sight. */
export function Hand({ x }: { x: Tried }) { const m = useMirror(), p = m && on(m, x); return m && p ? <figure className="own-hand"><Portrait p={p} size={160} show={[x.k]} /><figcaption>{typo(said(m, x, p))}</figcaption></figure> : null; }
