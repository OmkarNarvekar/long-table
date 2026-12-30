// The people who pay at a place, by name: the shopkeepers on a round, or the ones who owe. One table for both, because the sim says what each
// kind is called and what can be done about it (sim/lists).
import { useState } from 'react';
import type { ListView } from '../../sim/lists/list';
import type { PersonRef } from '../../sim/viewtypes';
import { Fold, Hover, money, typo } from '../components';
import { Nothing, Section } from '../kit';
import { PersonRow, PickPeople } from '../people';
import { Deeds } from './house/Deeds';
import { Choices, Level } from './PlaceBooks';

const LIKE = 'It goes up when you call on them, let them off, or ask for less, and down when you lean on them or ask for more. Left alone, it drifts back to the middle. Somebody who likes you pays when it isn’t easy to.';
const FEAR = 'It goes up when you lean on them, and wears off by itself. Somebody who is afraid pays, and somebody who is afraid and doesn’t like you talks.';
const LATE = 'Months in a row without paying. The take allows for some of that already. After five they are gone for good, or after three if they’re asked for all they can bear.';
const pc = (n: number) => `${n > 0 ? '+' : n < 0 ? '\u2212' : ''}${Math.abs(n)}`;
const willWord = (n: number) => (n >= 90 ? 'will pay' : n >= 70 ? 'should pay' : n >= 45 ? 'may pay' : 'won’t pay');

export function Names({ v, refs, off, act }: { v: ListView; refs: Record<number, PersonRef>; off: boolean; act: (key: string) => void }) {
  const [open, setOpen] = useState<number>(), [adding, setAdding] = useState(false), could = v.could.filter((x) => refs[x.id]);
  return (
    <Section title={v.title.charAt(0) + v.title.slice(1).toLowerCase()} tip={v.tip} aside={<Hover tip="What they do to the place’s take, against an ordinary list. It’s on the sum too.">{v.pct === 0 ? 'As usual' : `${pc(v.pct)}% on the take`}</Hover>}>
      {v.friends && <p className="rk-hint"><Hover tip="They like you well enough, taken together, to tell you who has been asking questions. The place loses a few points of heat every month that it stays so.">They look out for you.</Hover></p>}
      {v.unread ? <Nothing>Nobody has written the names down yet. You’ll have them at the end of the month.</Nothing> : v.xs.length === 0 && <Nothing>Nobody. A place like this lives off people, and it has to have some.</Nothing>}
      {v.xs.map((x) => refs[x.id] && (
        <PersonRow key={x.id} p={refs[x.id]} line={x.about} tone={x.late > 0 ? 'blood' : undefined}
          end={<Hover tip={<><h5>Will they pay this month?</h5>{x.off !== undefined ? <div>Not until you say. You’ve let them off for about {x.off} more week{x.off === 1 ? '' : 's'}.</div> : <><div>About {x.will} in 100.</div>{x.why.map((y, i) => <div key={i}><b>{pc(y.n)}</b> {y.t}. <span className="muted">{y.tip}</span></div>)}</>}</>}>{x.off !== undefined ? 'let off' : `${money(x.pays)}, ${willWord(x.will)}`}</Hover>}>
          {(x.late > 0 || x.talks) && <span className="rk-need">{x.late > 0 && <Hover tip={LATE}>{x.late} month{x.late > 1 ? 's' : ''} behind.</Hover>} {x.talks && <Hover tip="Somebody with a notebook buys the coffee. The place gets hotter every month that it goes on. It stops when they like you better, or are off your list.">Talking to somebody.</Hover>}</span>}
          <button type="button" className="plink" aria-expanded={open === x.id} onClick={() => setOpen(open === x.id ? undefined : x.id)}>{open === x.id ? 'Leave it' : 'See to it'}</button>
          {open === x.id && (
            <div className="rk-payer">
              <Level label="Likes you" now={x.like} plain={44} tip={LIKE} />
              <Level label="Fears you" now={x.fear} plain={30} tip={FEAR} />
              <Choices head="What they’re asked for" tip="It changes what they pay, how likely they are to find it, and what they think of you a year from now." xs={v.asks.map((a, n) => ({ key: n, label: a.label, hint: a.hint, on: x.ask === n }))} pick={(n) => act(`ask:${x.id}:${n}`)} off={off} />
              <Deeds list={[
                { key: 'call', label: 'Call on them', hint: 'They like you better for it, and it can stop them talking to somebody.', hours: 1, off: off ? '' : x.bar, go: () => act(`call:${x.id}`) },
                { key: 'lean', label: 'Lean on them', hint: 'They’re more afraid of you, and a month less behind. The place draws more heat.', hours: 1, off: off ? '' : x.bar, go: () => act(`lean:${x.id}`) },
                { key: 'off', label: v.words.off, hint: v.words.offTip, off: off || x.off !== undefined ? '' : undefined, go: () => act(`off:${x.id}`) },
                { key: 'drop', label: v.words.drop, hint: v.words.dropTip, hard: true, off: off ? '' : undefined, go: () => { setOpen(undefined); act(`drop:${x.id}`); } },
              ]} />
            </div>
          )}
        </PersonRow>
      ))}
      {!v.unread && (v.full || !could.length ? <p className="rk-hint">{typo(v.full ? 'That\'s as many as a place this size can keep up with.' : v.words.none)}</p> : <>
        <button type="button" className="plink" disabled={off} aria-expanded={adding} onClick={() => setAdding(!adding)}>{adding ? 'Leave it' : `Who else there is: ${v.xs.length} of ${v.most}`}</button>
        {adding && <><p className="rk-hint">{typo(`${v.words.add}: an hour. ${v.words.addTip}`)}</p><PickPeople label={v.words.add} list={could.map((x) => ({ p: refs[x.id], line: x.about, end: v.words.add }))} onPick={(id) => { setAdding(false); act(`add:${id}`); }} /></>}
      </>)}
      {v.log.length > 0 && <Fold id="names.log" title="Lately" shut>{v.log.map((l, i) => <p key={i} className="rk-line">{typo(l.t)}</p>)}</Fold>}
    </Section>
  );
}
