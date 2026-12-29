import { useEffect, useState } from 'react';
import type { Decision } from '../../sim/types';
import type { DecisionView } from '../../sim/viewtypes';
import { sim } from '../client';
import { play } from '../sound';
import { BLANK, Named, T, type StoryLetter, useNav, WhosIn } from '../components';
import { JOB_ART, Vignette } from '../art';


function artFor(d: Decision): string {
  const c = d.ctx ?? {};
  if (typeof c.art === 'string') return c.art;
  // the work has the picture of its kind of job
  return (typeof c.cat === 'string' && JOB_ART[c.cat]) || 'paper';
}

/** A letter that has been answered, and what came of it. */
export type Answered = { d: DecisionView; result: string };

export function DecisionCard({ d, done, setDone }: { d: DecisionView; done?: Answered; setDone: (a: Answered | undefined) => void }) {
  const nav = useNav();
  // The letter that was answered stays on the desk, with what came of it, until the player says "Go on": the next letter
  // in the pile (it may already be waiting) must not take its place before the outcome has been read. The page keeps hold of
  // it (App.tsx), because the last letter in the pile is gone from the desk the moment it is answered.
  const [sending, setSending] = useState(false);
  const shown = done?.d ?? d;
  const choose = async (key: string) => {
    if (sending || done) return;
    play('choose');
    setSending(true);
    const asked = d;
    const r = await sim.command<string>({ c: 'decide', id: asked.id, key });
    setSending(false);
    const off = asked.kind === 'score_word' && key === 'open';   // straight to the plan, and nothing to read first
    if (key === 'corner' && !r) nav.go('rackets');   // the letter only said that there was something to see to
    if (off) { nav.score(Number(asked.ctx.job)); sim.command({ c: 'read' }); }
    if (r && !off) setDone({ d: asked, result: r }); else nav.refresh();
  };
  const goOn = () => { setDone(undefined); sim.command({ c: 'read' }); nav.refresh(); };
  // A letter is answered by clicking an answer, and by nothing else: no stray key, and no click beside the paper, can answer
  // it for the player (the speed keys 1 to 5 used to pick the matching option). Once it is answered, Enter reads on.
  useEffect(() => {
    if (!done) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); goOn(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <div className="veil" role="dialog" aria-modal="true" aria-labelledby="dec-title">
      <div className="letter">
        <Vignette k={artFor(shown)} />
        <div className="stamp"><span>{typeof shown.ctx?.stamp === 'string' ? shown.ctx.stamp : 'A MATTER'}</span><span>{sim.latest?.dateLong}</span></div>
        <h2 id="dec-title">{shown.title}</h2>
        <div className="body">{(() => { const seen = new Set<number>(); return shown.text.split('\n\n').map((p, i) => <p key={i}><Named text={p} who={(shown as DecisionView).who} seen={seen} /></p>); })()}{BLANK.test(shown.text) && <p className="small muted"><T k="blank">The blanks</T> are words that you don't know yet.</p>}</div>
        {!done && <WhosIn cast={shown.cast} />}
        {!done && (
          <div className="opts">
            {shown.options.map((o, i) => (
              <button key={o.key} className="opt" disabled={o.off || sending} onClick={() => choose(o.key)}>
                <span className="type muted" style={{ marginRight: 8 }}>{i + 1}</span>{o.label}{o.req && <span className="req">{o.req}</span>}
                {o.hint && <span className="hint">{o.hint}</span>}
                {o.facts && (
                  <span className="facts-line">
                    {o.facts.odds !== undefined && <span><b>{o.facts.odds} in 100</b>{o.facts.basis ? `, ${o.facts.basis}` : ''}.</span>}
                    {o.facts.good && <span><i>{o.facts.odds === undefined ? "Then:" : "If it holds:"}</i> {o.facts.good}.</span>}
                    {o.facts.bad && <span><i>If it does not:</i> {o.facts.bad}.</span>}
                    {o.facts.because && <span className="because">{o.facts.because}</span>}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        {done && (
          <>
            <div className="result">{done.result.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}</div>
            <div style={{ marginTop: 14, textAlign: 'right' }}><button className="btn primary" autoFocus onClick={goOn}>Go on</button></div>
          </>
        )}
      </div>
    </div>
  );
}

/** What happened when the player did something: a letter in the middle of the page, closed with its button, Enter or Escape. */
export function StoryCard({ l, onClose }: { l: StoryLetter; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); onClose(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="veil" role="dialog" aria-modal="true" aria-labelledby="story-title">
      <div className="letter story">
        <Vignette k={l.art} />
        <div className="stamp"><span>{l.stamp ?? 'YOUR OWN HAND'}</span><span>{sim.latest?.dateLong}</span></div>
        <h2 id="story-title">{l.title}</h2>
        <div className="body">{l.text.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}</div>
        <div style={{ marginTop: 14, textAlign: 'right' }}><button className="btn primary" autoFocus onClick={onClose}>Go on</button></div>
      </div>
    </div>
  );
}
