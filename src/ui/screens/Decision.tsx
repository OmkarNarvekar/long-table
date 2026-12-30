import { useEffect, useRef, useState } from 'react';
import type { Decision, DecisionFacts } from '../../sim/types';
import type { DecisionView } from '../../sim/viewtypes';
import { sim } from '../client';
import { play } from '../sound';
import { BLANK, cap1, Named, T, typo, type StoryLetter, useNav } from '../components';
import { JOB_ART } from '../art';
import { PersonRow } from '../people';
import { Answer, Answers, chanceOf, Foot, liftPrice, Sheet } from '../sheet';

function artFor(d: Decision): string {
  const c = d.ctx ?? {};
  if (typeof c.art === 'string') return c.art;
  // the work has the picture of its kind of job
  return (typeof c.cat === 'string' && JOB_ART[c.cat]) || 'paper';
}

/** The stamp has the day on it, so the writing doesn't say the month again. */
const DATED = /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{4}\. /;
/** The paragraphs of a letter. An opening quote hangs in the margin, so that the big letter is a letter. */
function Reads({ text, who }: { text: string; who?: DecisionView['who'] }) {
  const seen = new Set<number>();
  return <div className="reads capped">{typo(text.replace(DATED, '')).split('\n\n').map((p, i) => { const quoted = i === 0 && p.startsWith('“'); return <p key={i}>{quoted && <span className="hang">“</span>}<Named text={i ? p : cap1(quoted ? p.slice(1) : p)} who={who} seen={seen} link fmt={typo} /></p>; })}</div>;
}

/** What an answer rests on: the chance is in the price, and this is what it does one way and the other. */
const Stakes = ({ f }: { f: DecisionFacts }) => (f.good || f.bad || f.because ? (
  <span className="stakes">
    {f.good && <span><i>{f.odds === undefined ? 'Then' : 'If it holds'}</i>{typo(f.good)}.</span>}
    {f.bad && <span><i>If it doesn’t</i>{typo(f.bad)}.</span>}
    {f.because && <span>{typo(f.because)}</span>}
  </span>
) : null);

/** A letter that has been answered, with what was said, and what came of it. */
export type Answered = { d: DecisionView; key: string; result: string };

export function DecisionCard({ d, done, setDone }: { d: DecisionView; done?: Answered; setDone: (a: Answered | undefined) => void }) {
  const nav = useNav();
  // The letter that was answered stays on the desk, with what came of it, until the player says "Go on": the next letter
  // in the pile (it may already be waiting) must not take its place before the outcome has been read. The page keeps hold of
  // it (App.tsx), because the last letter in the pile is gone from the desk the moment it is answered.
  const [sent, setSent] = useState<{ id: number; key: string }>();
  const shown = done?.d ?? d, kept = done?.key ?? (sent?.id === shown.id ? sent.key : undefined);
  const outcome = useRef<HTMLDivElement>(null);
  useEffect(() => { outcome.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [done]);
  const choose = async (key: string) => {
    if (sent?.id === d.id || done) return;
    play('choose');
    setSent({ id: d.id, key });
    const asked = d;
    const r = await sim.command<string>({ c: 'decide', id: asked.id, key });
    const off = asked.kind === 'score_word' && key === 'open';   // straight to the plan, and nothing to read first
    if (key === 'corner' && !r) nav.go('rackets');   // the letter only said that there was something to see to
    if (off) { nav.score(Number(asked.ctx.job)); sim.command({ c: 'read' }); }
    if (r && !off) setDone({ d: asked, key, result: r }); else { setSent(undefined); nav.refresh(); }
  };
  const goOn = () => { setDone(undefined); setSent(undefined); sim.command({ c: 'read' }); nav.refresh(); };
  return (
    <Sheet key={shown.id} letter owed art={artFor(shown)} kicker={typeof shown.ctx?.stamp === 'string' ? shown.ctx.stamp : 'A MATTER'} aside={sim.latest?.dateLong} title={shown.title}
      foot={done && <Foot><button type="button" className="btn primary" autoFocus onClick={goOn}>Go on</button></Foot>}>
      <Reads text={shown.text} who={shown.who} />
      {BLANK.test(shown.text) && <p className="small muted"><T k="blank">The blanks</T> are words that you don’t know yet.</p>}
      {!!shown.cast?.length && <div className="in-this"><h4 className="sub"><T k="whosin">Who’s in this</T></h4>{shown.cast.map((r) => <PersonRow key={r.ref.id} p={r.ref} line={r.line} />)}</div>}
      <Answers>
        {shown.options.map((o) => {
          const say = liftPrice(o.label), hint = liftPrice(o.hint ?? ''), f = o.facts;
          return (
            <Answer key={o.key} say={say.text} hint={hint.text} off={o.off ? o.req ?? true : undefined} state={!kept ? undefined : kept === o.key ? 'kept' : 'gone'} onPick={() => void choose(o.key)}
              price={{ money: say.money ?? hint.money, odds: f?.odds !== undefined ? chanceOf(f.odds / 100) : undefined, why: f?.odds !== undefined ? `${f.odds} in 100${f.basis ? `, ${f.basis}` : ''}.` : undefined, more: o.off ? undefined : o.req }}>
              {f && !o.off && <Stakes f={f} />}
            </Answer>
          );
        })}
      </Answers>
      {done && <div className="reads came-of" ref={outcome} role="status">{typo(done.result).split('\n\n').map((p, i) => <p key={i}>{p}</p>)}</div>}
    </Sheet>
  );
}

/** What happened when the player did something: a letter in the middle of the page, put away with its button, Enter or Escape. */
export function StoryCard({ l, onClose }: { l: StoryLetter; onClose: () => void }) {
  return (
    <Sheet letter art={l.art ?? 'paper'} kicker={l.stamp ?? 'YOUR OWN HAND'} aside={sim.latest?.dateLong} title={l.title} onClose={onClose}
      foot={<Foot><button type="button" className="btn primary" autoFocus onClick={onClose}>Go on</button></Foot>}>
      <Reads text={l.text} />
    </Sheet>
  );
}
