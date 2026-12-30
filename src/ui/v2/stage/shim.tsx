// The answers of a play, as they are in the sheets that every page is getting (src/ui/sheet.tsx). When that file has arrived, delete this one.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { oddsWord } from '../../../sim/v2/oddsword';
import { Hover, money as dollars, typo } from '../../components';

const set = (x: ReactNode) => (typeof x === 'string' ? typo(x) : x);
export interface PriceOf { hours?: number; money?: number; odds?: string | number; why?: ReactNode; more?: string }
function Cost({ hours, money, odds, why, more }: PriceOf) {
  const word = typeof odds === 'number' ? oddsWord(odds) : odds, said = [hours ? `${hours} ${hours === 1 ? 'hour' : 'hours'}` : '', money ? dollars(money) : '', word ? (why ? <Hover key="odds" tip={<div>{set(why)}</div>}>{word}</Hover> : word) : '', more ?? ''].filter(Boolean);
  return said.length ? <span className="price">{said.map((x, i) => <span key={i}>{i ? ' · ' : ''}{x}</span>)}</span> : null;
}
export function Answers({ label, cols = 1, keys = true, className = '', children }: { label?: string; cols?: 1 | 2; keys?: boolean; className?: string; children: ReactNode }) {
  return <div className={`answers${cols === 2 ? ' two' : ''}${keys ? ' keyed' : ''}${className ? ` ${className}` : ''}`} role="group" aria-label={label ?? 'What you could say'}>{children}</div>;
}
export interface AnswerProps { say: ReactNode; hint?: ReactNode; tip?: ReactNode; price?: PriceOf; off?: string | boolean; hard?: boolean; sure?: string; busy?: boolean; onPick?: () => void; children?: ReactNode }
export function Answer({ say, hint, tip, price, off, hard, sure, busy, onPick, children }: AnswerProps) {
  const [asked, setAsked] = useState(false), box = useRef<HTMLButtonElement>(null);
  // pressing anything else is a change of mind
  useEffect(() => {
    if (!asked) return undefined;
    const other = (e: Event) => { if (!box.current?.contains(e.target as Node)) setAsked(false); };
    window.addEventListener('pointerdown', other); window.addEventListener('focusin', other);
    return () => { window.removeEventListener('pointerdown', other); window.removeEventListener('focusin', other); };
  }, [asked]);
  const press = () => { if (busy) return; if (hard && !asked) { setAsked(true); return; } setAsked(false); onPick?.(); }, words = asked ? sure ?? 'There\'s no taking it back. Say it?' : say;
  return (
    <button ref={box} type="button" className={`opt${hard ? ' hard' : ''}${asked ? ' sure' : ''}`} disabled={!!off} aria-disabled={busy || undefined} onClick={press}>
      <span className="say">{tip && !asked ? <Hover tip={<div>{set(tip)}</div>}>{set(words)}</Hover> : set(words)}</span>
      {(typeof off === 'string' ? off : hint) && <span className="hint">{set(typeof off === 'string' && off ? off : hint)}</span>}
      {children}
      {!off && price && <Cost {...price} />}
    </button>
  );
}
