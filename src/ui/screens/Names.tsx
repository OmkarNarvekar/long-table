// The people who pay at a place, by name: the shopkeepers on a round, or the ones who owe. One table for both, because the sim says what each
// kind is called and what can be done about it (sim/lists).
import { useState } from 'react';
import type { ListView } from '../../sim/lists/list';
import type { PersonRef } from '../../sim/viewtypes';
import { Hover, money, PersonLink } from '../components';
import { Choices, Level } from './PlaceBooks';

const LIKE = 'Out of 100. It goes up when you call on them, let them off, or ask for less, and down when you lean on them or ask for more. Left alone, it drifts back to the middle. Somebody who likes you pays when it isn\'t easy to.';
const FEAR = 'Out of 100. It goes up when you lean on them, and wears off by itself. Somebody who is afraid pays, and somebody who is afraid and doesn\'t like you talks.';
const LATE = 'Months in a row without paying. The take allows for some of that already. After five they are gone for good, or after three if they\'re asked for all they can bear.';
const CALL = 'An hour. They like you better for it, more so if you\'re good company, and it can stop them talking to somebody. Once in two months is enough.';
const LEAN = 'An hour. They\'re more afraid of you, and count as a month less behind. They like you less, and the place draws more heat.';
const pc = (n: number) => `${n > 0 ? '+' : n < 0 ? '\u2212' : ''}${Math.abs(n)}`;

export function Names({ v, refs, off, act }: { v: ListView; refs: Record<number, PersonRef>; off: boolean; act: (key: string) => void }) {
  const [open, setOpen] = useState<number>(), [sure, setSure] = useState(false);
  const turn = (id: number) => { setSure(false); setOpen(open === id ? undefined : id); };
  return (
    <>
      <div className="tab-label"><span><Hover tip={v.tip}>{v.title}</Hover></span><span><Hover tip="What they do to the place's take, against an ordinary list. It's on the sum too."><span>{v.pct === 0 ? 'as usual' : `${pc(v.pct)}% on the take`}</span></Hover></span></div>
      {v.friends && <p className="small"><Hover tip="They like you well enough, taken together, to tell you who has been asking questions. The place loses a few points of heat every month that it stays so."><span>They look out for you.</span></Hover></p>}
      {v.unread && <p className="small muted">Nobody has written the names down yet. You'll have them at the end of the month.</p>}
      {!v.unread && v.xs.length === 0 && <p className="small muted">Nobody. A place like this lives off people, and it has to have some.</p>}
      {v.xs.map((x) => (
        <div key={x.id} className="payer">
          <div className="payer-h">
            <span className="who">{refs[x.id] && <PersonLink p={refs[x.id]} />} <span className="small muted">{x.about}</span></span>
            <Hover tip={<><h5>Will they pay this month?</h5>{x.off !== undefined ? <div>Not until you say. You've let them off for about {x.off} more week{x.off === 1 ? '' : 's'}.</div> : x.why.map((y, i) => <div key={i} className="small" style={{ marginTop: 4 }}><b>{pc(y.n)}</b> {y.t}. <span className="muted">{y.tip}</span></div>)}</>}><span className="num">{x.off !== undefined ? 'let off' : `${money(x.pays)}, ${x.will}%`}</span></Hover>
            <button type="button" className="plink small" aria-expanded={open === x.id} onClick={() => turn(x.id)}>{open === x.id ? 'Close' : 'See to it'}</button>
          </div>
          {(x.late > 0 || x.talks) && <div className="small blood">{x.late > 0 && <Hover tip={LATE}><span>{x.late} month{x.late > 1 ? 's' : ''} behind.</span></Hover>} {x.talks && <Hover tip="Somebody with a notebook buys the coffee. The place gets hotter every month that it goes on. It stops when they like you better, or are off your list."><span>Talking to somebody.</span></Hover>}</div>}
          {open === x.id && (
            <div className="payer-b">
              <Level label="Likes you" now={x.like} plain={44} tip={LIKE} />
              <Level label="Fears you" now={x.fear} plain={30} tip={FEAR} />
              <Choices head="What they're asked for" tip="It changes what they pay, how likely they are to find it, and what they think of you a year from now." xs={v.asks.map((a, n) => ({ key: n, label: a.label, hint: a.hint, on: x.ask === n }))} pick={(n) => act(`ask:${x.id}:${n}`)} off={off} />
              <div className="hs-h"><Hover tip={<><h5>What you can do</h5><div><b>Call on them.</b> {CALL}</div><div style={{ marginTop: 4 }}><b>Lean on them.</b> {LEAN}</div><div style={{ marginTop: 4 }}><b>{v.words.off}.</b> {v.words.offTip}</div><div style={{ marginTop: 4 }}><b>{v.words.drop}.</b> {v.words.dropTip}</div></>}><span>What you can do</span></Hover></div>
              <div className="actions compact">
                <button type="button" className="btn" disabled={off || !!x.bar} onClick={() => act(`call:${x.id}`)}>Call on them</button>
                <button type="button" className="btn" disabled={off || !!x.bar} onClick={() => act(`lean:${x.id}`)}>Lean on them</button>
                <button type="button" className="btn" disabled={off || x.off !== undefined} onClick={() => act(`off:${x.id}`)}>{v.words.off}</button>
                {sure ? <button type="button" className="btn blood" onClick={() => { setSure(false); setOpen(undefined); act(`drop:${x.id}`); }}>Yes, {v.words.drop.charAt(0).toLowerCase() + v.words.drop.slice(1)}</button> : <button type="button" className="btn" disabled={off} onClick={() => setSure(true)}>{v.words.drop}</button>}
              </div>
              {x.bar && <p className="small muted">{x.bar}</p>}
            </div>
          )}
        </div>
      ))}
      <div className="tab-label"><span><Hover tip={`${v.words.add}: an hour. ${v.words.addTip} There's room for ${v.most} names at a place of this size. These are the ones who could be asked this month, and next month there will be others.`}>WHO ELSE THERE IS</Hover></span><span>{v.xs.length} of {v.most}</span></div>
      {v.full ? <p className="small muted">That's as many as a place this size can keep up with.</p> : v.could.length === 0 ? <p className="small muted">{v.words.none}</p> : v.could.map((x) => (
        <div key={x.id} className="hs-fit"><span>{refs[x.id] && <PersonLink p={refs[x.id]} />} <span className="small muted">{x.about}</span></span><span className="hs-do"><button type="button" className="btn" disabled={off} onClick={() => act(`add:${x.id}`)}>{v.words.add}</button></span></div>
      ))}
      {v.log.length > 0 && <><div className="tab-label"><span>LATELY</span></div>{v.log.map((l, i) => <p key={i} className="small ink2">{l.t}</p>)}</>}
    </>
  );
}
