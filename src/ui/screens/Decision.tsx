import { useEffect, useState } from 'react';
import type { Decision } from '../../sim/types';
import { sim } from '../client';
import { useNav } from '../components';

const STAMPS: Record<string, string> = {
  kin_killed: 'A DEATH IN THE FAMILY', survived_attempt: 'AN ATTEMPT', beaten: 'A BEATING', insulted: 'IN PUBLIC', betrayed_spouse: 'AT HOME',
  affair_found: 'AT HOME', skim_found: 'THE ENVELOPES', plot_found: 'A WARNING', warned_of_plot: 'A WARNING', plot_betrayed: 'SOLD OUT',
  asked_to_join: 'A REQUEST', scheme_ready: 'READY', favour_called: 'A DEBT CALLED IN', favour_asked: 'A REQUEST', peace_offered: 'AN OFFER OF PEACE',
  new_boss: 'THE TABLE', promoted: 'THE TABLE', made: 'THE OATH', passed_over: 'THE TABLE', succession: 'THE HOUSE GOES ON', house_ended: 'THE END',
  telling: 'THE TELLING', upbringing: 'THE CHILDREN', marriage_offer: 'A MATCH', notice: 'NOTICE',
};

export function DecisionCard({ d }: { d: Decision }) {
  const nav = useNav();
  const [result, setResult] = useState<string>();
  const [chosen, setChosen] = useState<string>();
  useEffect(() => { setResult(undefined); setChosen(undefined); }, [d.id]);
  const choose = async (key: string) => {
    setChosen(key);
    const r = await sim.command<string>({ c: 'decide', id: d.id, key });
    if (r) setResult(r); else nav.refresh();
    if (!r) setChosen(undefined);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (chosen) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setResult(undefined); setChosen(undefined); nav.refresh(); } return; }
      const n = Number(e.key);
      if (n >= 1 && n <= d.options.length) { e.preventDefault(); choose(d.options[n - 1].key); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <div className="veil" role="dialog" aria-modal="true" aria-labelledby="dec-title">
      <div className="letter">
        <div className="stamp"><span>{STAMPS[d.kind] ?? 'A MATTER'}</span><span>{sim.latest?.dateLong}</span></div>
        <h2 id="dec-title">{d.title}</h2>
        <div className="body">{d.text.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}</div>
        {!chosen && (
          <div className="opts">
            {d.options.map((o, i) => (
              <button key={o.key} className="opt" onClick={() => choose(o.key)}>
                <span className="type muted" style={{ marginRight: 8 }}>{i + 1}</span>{o.label}{o.req && <span className="req">{o.req}</span>}
                {o.hint && <span className="hint">{o.hint}</span>}
              </button>
            ))}
          </div>
        )}
        {chosen && result && (
          <>
            <div className="result">{result}</div>
            <div style={{ marginTop: 14, textAlign: 'right' }}><button className="btn primary" autoFocus onClick={() => { setResult(undefined); setChosen(undefined); nav.refresh(); }}>Go on</button></div>
          </>
        )}
      </div>
    </div>
  );
}
