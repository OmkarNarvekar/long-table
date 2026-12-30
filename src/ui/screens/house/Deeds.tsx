// Things to do about one of the family, whatever command they go by. One that needs a name or a choice opens and asks for it, and one that
// can't be taken back is pressed twice.
import { useState, type ReactNode } from 'react';
import type { PersonRef } from '../../../sim/viewtypes';
import { Hover, typo } from '../../components';
import { Price } from '../../kit';
import { PickPeople } from '../../people';

export interface Sub { key: string; label: string; hint?: string; off?: string; p?: PersonRef }
export interface Deed { key: string; label: string; hint?: string; tip?: ReactNode; hours?: number; price?: number; odds?: string; off?: string; hard?: boolean; subs?: Sub[]; go: (arg?: string) => unknown }
const words = (s?: string) => (s ? typo(s) : undefined);

export function Deeds({ list }: { list: (Deed | false | undefined)[] }) {
  const [open, setOpen] = useState<string>(), [sure, setSure] = useState<string>(), [busy, setBusy] = useState(false);
  const shown = list.filter((d): d is Deed => !!d);
  if (!shown.length) return null;
  const go = async (d: Deed, arg?: string) => { if (busy) return; setBusy(true); setOpen(undefined); setSure(undefined); try { await d.go(arg); } finally { setBusy(false); } };
  return (
    <div className="choices">{shown.map((d) => {
      const on = open === d.key, asked = sure === d.key;
      return (
        <div key={d.key} className={`choice${on ? ' on' : ''}`}>
          <button type="button" className={`act${d.hard ? ' hard' : ''}${asked ? ' sure' : ''}`} disabled={d.off !== undefined || busy} aria-expanded={d.subs ? on : undefined} onBlur={() => setSure(undefined)} onClick={() => (d.subs ? setOpen(on ? undefined : d.key) : d.hard && !asked ? setSure(d.key) : void go(d))}>
            <span className="l">{asked ? `${typo(d.label)}? There’s no going back.` : d.tip ? <Hover tip={d.tip}>{typo(d.label)}</Hover> : typo(d.label)}{d.subs && d.off === undefined && !asked ? '…' : ''}</span>
            {(d.off ?? d.hint) && <span className="h">{words(d.off ?? d.hint)}</span>}
            {d.off === undefined && <Price hours={d.hours} money={d.price} odds={d.odds} />}
          </button>
          {on && d.subs && <div className="pick">{d.subs.every((x) => x.p) ? <PickPeople label={d.label} list={d.subs.map((x) => ({ p: x.p!, line: words(x.hint), off: x.off }))} onPick={(id) => void go(d, String(id))} />
            : d.subs.map((x) => <button key={x.key} type="button" className="btn" disabled={x.off !== undefined || busy} onClick={() => void go(d, x.key)}><span>{typo(x.label)}{(x.off ?? x.hint) && <i>{words(x.off ?? x.hint)}</i>}</span></button>)}</div>}
        </div>
      );
    })}</div>
  );
}
