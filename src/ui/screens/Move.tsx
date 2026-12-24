// The planning table for a move on a place: who goes in first, who watches the street, who stays to run it, and the odds.
import { useState } from 'react';
import type { MoveView, Part } from '../../sim/moves';
import type { MoveParts } from '../../sim/types';
import { Hover, Sheet, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';

const STAT: Record<Part, { key: 'nerve' | 'discretion' | 'acumen'; word: string }> = {
  front: { key: 'nerve', word: 'nerve' }, door: { key: 'discretion', word: 'discretion' }, stay: { key: 'acumen', word: 'head for money' },
};
const ODDS_TIP = 'The man who goes in first counts most: his nerve is the force of the attack, and for a shakedown his presence too. Each other man in the plan adds a little, an empty place takes something off, and men who have worked together before add a bit more. A takeover is set against the man who runs the place (his nerve), how well it is guarded, and the strength of the outfit behind it. Going tonight, or a leak, costs a little.';
const WILL = { yes: 'will come', maybe: 'might come', no: 'will not come' } as const;

/** The planning table for a move on a place: one man to each part, and the odds as he is put there. */
export function PlanMove({ move, venue, onClose }: { move: string; venue: number; onClose: () => void }) {
  const nav = useNav();
  const [parts, setParts] = useState<MoveParts>(() => ({ front: sim.latest?.player?.id }));
  const [tonight, setTonight] = useState(false);
  const m = useQuery<MoveView>({ q: 'move', key: move, venue, parts, tonight });
  const now = tonight && !!m?.tonight;
  const set = (k: Part, raw: string) => setParts((cur) => {
    const n: MoveParts = { ...cur };
    const id = raw ? Number(raw) : undefined;
    // one man, one part: giving him a second takes him off the first
    if (id !== undefined) for (const x of Object.keys(n) as Part[]) if (n[x] === id) delete n[x];
    if (id === undefined) delete n[k]; else n[k] = id;
    return n;
  });
  const go = async () => {
    const r = await sim.command<string>({ c: 'move', key: move, venue, parts, tonight: now });
    onClose();
    nav.letter({ title: m?.title ?? 'It is set', text: r || 'It is set.', art: 'alley', stamp: 'THE STREET' });
  };
  const hours = sim.latest?.player?.ap ?? 0;
  return (
    <Sheet><div className="veil" role="dialog" aria-modal="true" aria-labelledby="move-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="letter plan">
        <div className="stamp"><span>THE STREET</span><span>{sim.latest?.dateLong}</span></div>
        {!m ? <div className="muted">Asking around…</div> : (
          <><div className="plan-body">
            <h2 id="move-title">{m.title}: {m.place}</h2>
            <p className="ink2">{m.line}</p>
            {m.tonight && (
              <label className="notice tonight">
                <input type="checkbox" checked={tonight} onChange={(e) => setTonight(e.target.checked)} />
                <span><b>Go tonight.</b> {m.tonight.line}</span>
              </label>
            )}
            <div className="plan-grid">
              <div>
                <div className="tab-label"><Hover tip={ODDS_TIP}><span>THE ODDS</span></Hover></div>
                <div className="odds-box">
                  <div className="big">{m.odds.word}</div>
                  <div className="small muted">about {Math.round(m.odds.p * 100)} in 100{m.men.some((x) => x.word !== 'yes' && (parts.front === x.ref.id || parts.door === x.ref.id || (parts.stay === x.ref.id && x.stayWord !== 'yes'))) ? ', if they all come' : ''}</div>
                  <dl className="facts small">
                    <dt><Hover tip="Whether word gets out. It goes by the discretion of the man watching the street: 12 or more and nobody will hear, 7 or more and word may get out, below that it likely will. With nobody watching it is worst.">Talk</Hover></dt><dd>{m.odds.talk}</dd>
                    <dt><Hover tip="How much notice the street takes. Same rule as talk: it goes by the discretion of the man watching the street.">Heat</Hover></dt><dd>{m.odds.heat}</dd>
                  </dl>
                  {m.odds.notes.length > 0 && <ul className="notes">{m.odds.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
                </div>
              </div>
              <div>
                <div className="tab-label"><span>WHO DOES WHAT</span></div>
                {m.parts.map((p) => {
                  const s = STAT[p.key];
                  const at = parts[p.key];
                  const chosen = m.men.find((x) => x.ref.id === at);
                  const word = (x: MoveView['men'][number]) => (p.key === 'stay' ? x.stayWord : x.word);
                  const men = m.men.slice().sort((a, b) => Number(word(a) === 'no') - Number(word(b) === 'no') || b[s.key] - a[s.key]);
                  return (
                    <div key={p.key} className="move-part">
                      <label><b>{p.label}</b>
                        <select className="wide" value={at ?? ''} onChange={(e) => set(p.key, e.target.value)}>
                          <option value="">Nobody</option>
                          <option value={m.you.ref.id}>You · {s.word} {m.you[s.key]}</option>
                          {men.map((x) => <option key={x.ref.id} value={x.ref.id}>{x.ref.first} {x.ref.last} · {s.word} {x[s.key]} · {WILL[word(x)]}</option>)}
                        </select>
                      </label>
                      <div className="oh">{p.hint}</div>
                      {chosen && <div className="small ink2">{chosen.ref.first}: {[chosen.rel, chosen.jobs ? `${chosen.jobs} ${chosen.jobs === 1 ? 'job' : 'jobs'} with you` : '', chosen.why].filter(Boolean).join(', ')}.{chosen.minds ? <> While {chosen.ref.sex === 'f' ? 'she' : 'he'}'s out, {chosen.minds} looks after itself, and earns less.</> : ''}</div>}
                      {chosen?.knows && <div className={`small ${chosen.knows.tongue === 'talks' ? 'blood' : 'muted'}`}>{chosen.ref.first} knows about {chosen.knows.list}, and {chosen.knows.word}.</div>}
                    </div>
                  );
                })}
                {m.men.length === 0 && <p className="small muted">There is nobody you can call on just now. You can go alone.</p>}
              </div>
            </div></div>
            <div className="plan-foot">
              <span className="muted small">{m.enabled ? `It takes ${m.hours} hours of today, ${now ? 'and it will be over by morning' : 'and a month or more to come off'}.` : m.reason}</span>
              <button className="btn" onClick={onClose}>Not yet</button>
              <button className="btn primary" disabled={!m.enabled || hours < m.hours} onClick={go}>{now ? 'Go tonight' : 'Send them'}</button>
            </div>
          </>
        )}
      </div>
    </div></Sheet>
  );
}
