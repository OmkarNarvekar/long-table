// Whatever is being played out by the hour, in one of the honest trades. The room is the same: whoever is in front of him, what's been said,
// and what he can do about it. Each trade draws its own middle.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { PersonRef } from '../../../sim/viewtypes';
import { sim } from '../../client';
import { typo, useNav } from '../../components';
import { Face, Pace, Top } from '../books/Desk';
import { room } from '../court/sound';
import '../court/court.css';
import '../books/books.css';
import '../bigday/bigday.css';
import './lives.css';
import { Morning, Run } from './BankNow';
import { Strike } from './HallNow';
import { Night } from './PressNow';
import { Vote } from '../firm/Vote';

export interface Now { kind: string; refs: Record<number, PersonRef> }
/** What every one of them is given: the view, a way to do something, and a way out. */
export interface Play<V> { v: V & { refs: Record<number, PersonRef> }; go: <R = unknown>(arg: unknown, noise?: string) => Promise<R | undefined>; home: () => Promise<void>; busy: boolean; pace: { current: Pace }; snd: ReactNode }
const PLAYS: Record<string, (p: Play<never>) => ReactNode> = { morning: Morning as never, run: Run as never, strike: Strike as never, night: Night as never, vote: Vote as never };
const LABEL: Record<string, string> = { morning: 'Tuesday morning', run: 'The day that they came for it', strike: 'The strike', night: 'The night desk', vote: 'The vote' }, TUNE: Record<string, string> = { run: 'press' };
/** The ones that are put on the stage, and bring their own frame. */
const STAGED = new Set(['morning']);
/** `page` is where to look, and `act` is who to tell. */
export function LivingOverlay({ page = 'livingnow', act = 'living' }: { page?: string; act?: string }) {
  const get = () => sim.query<Now | null>({ q: 'ext', page });
  const nav = useNav(), [v, setV] = useState<Now | null>(), [busy, setBusy] = useState(false), pace = useRef(new Pace()), root = useRef<HTMLElement>(null), live = useRef(true), [sound, setSound] = useState(room.on);
  const fresh = async () => { const x = await get(); if (live.current && x) setV(x); return x; };
  useEffect(() => { live.current = true; const p = pace.current = new Pace(); void get().then((x) => { if (!live.current) return; setV(x); if (x) room.music(TUNE[x.kind] ?? 'hush'); }); return () => { live.current = false; p.leave(); }; }, []);
  useEffect(() => { pace.current.floor = root.current; root.current?.focus({ preventScroll: true }); }, [!!v]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) e.stopImmediatePropagation(); }; window.addEventListener('keydown', key, true); return () => window.removeEventListener('keydown', key, true); }, []);
  if (v === undefined) return <div className="veil ct-veil" />;
  if (!v) return null;
  const go = async <R,>(arg: unknown, noise = 'page') => { if (busy) return undefined; setBusy(true); try { room.play(noise); const r = await sim.command<R>({ c: 'ext', act, arg }); await fresh(); return r; } finally { setBusy(false); } };
  const home = async () => { room.music(''); room.play('page'); await sim.command({ c: 'ext', act, arg: { do: 'home' } }); nav.refresh(); };
  const Play = PLAYS[v.kind], snd = <button className="ct-snd" aria-pressed={sound} onClick={() => setSound(room.toggle())}>{sound ? 'Sound on' : 'Sound off'}</button>;
  if (STAGED.has(v.kind)) return <Play v={v as never} go={go} home={home} busy={busy} pace={pace} snd={null} />;
  return <div className="veil ct-veil"><section ref={root} tabIndex={-1} className="ct bk bd lvn" role="dialog" aria-modal="true" aria-label={LABEL[v.kind] ?? 'Now'}><div className="bk-floor">{Play && <Play v={v as never} go={go} home={home} busy={busy} pace={pace} snd={snd} />}</div></section></div>;
}
export { Face, Top };
export const Paras = ({ t }: { t: string }) => <>{t.split('\n\n').map((x, i) => <p key={i}>{typo(x)}</p>)}</>;
/** One thing to do, as a button with a line under it. */
export const Opt = ({ l, h, off, on, act }: { l: ReactNode; h?: ReactNode; off?: boolean; on?: boolean; act: () => void }) => <button className="ct-opt" disabled={off} aria-pressed={on} onClick={act}><b>{typeof l === 'string' ? typo(l) : l}</b>{h && <small>{typeof h === 'string' ? typo(h) : h}</small>}</button>;
