// The favour book and word of trouble, as rows: used by the Ledger and the House page.
import { useState } from 'react';
import type { ActionOpt, ActionView, DebtView, TroubleView } from '../../sim/viewtypes';
import { PersonLink, useNav } from '../components';
import { sim } from '../client';

const SIZE: Record<string, string> = { small: 'small', large: 'large', life: 'a life' };

/** The choices of one action, laid out like the answers to a letter. */
function Ways({ a, target }: { a: ActionView; target: number }) {
  const nav = useNav();
  const run = async (o: ActionOpt) => {
    const r = await sim.command<{ ok: boolean; text: string }>({ c: 'act', key: a.key, target, opt: o.key });
    if (r?.ok && r.text) nav.letter({ title: o.label, text: r.text, art: 'envelope', stamp: a.key === 'callin' ? 'A DEBT CALLED IN' : 'A GOOD TURN' });
    else { if (r?.text) nav.toast(r.text); nav.refresh(); }
  };
  return (
    <span className="debt-ways">
      {(a.opts ?? []).map((o) => (
        <button key={o.key} className="act" disabled={!o.enabled} onClick={() => run(o)}>
          <span className="l">{o.label}</span>
          <span className="h">{o.enabled ? o.hint : o.reason}</span>
          {o.enabled && <span className="h debt-stat">{[o.stat, o.odds].filter(Boolean).join(' · ')}</span>}
        </button>
      ))}
    </span>
  );
}

/** One line of the book: when, who, what was done, and what it is good for. */
export function DebtRow({ d }: { d: DebtView }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="ledger-row debt">
      <span className="yr">{d.year}</span>
      <span>
        {d.who ? <PersonLink p={d.who} /> : 'Somebody'}. <span className="ink2">{d.line}</span>
        {d.does && !open && <span className="small muted debt-does">{d.does}</span>}
        {d.act && d.who && <span className="debt-does"><button className="plink" onClick={() => setOpen(!open)}>{open ? 'Leave it in the book' : 'Call it in'}</button></span>}
        {open && d.act && d.who && <Ways a={d.act} target={d.who.id} />}
      </span>
      <span className={`sz ${d.size}`}>{SIZE[d.size] ?? d.size}{d.until ? <><br /><span className="debt-until">to {d.until}</span></> : null}</span>
    </div>
  );
}

const left = (days: number) => (days <= 3 ? 'Days left' : days <= 10 ? 'About a week left' : days <= 24 ? 'Two or three weeks left' : 'A month or more left');

/** Somebody's bad week, as it reached the player, and what he could do about it. */
export function TroubleRow({ t }: { t: TroubleView }) {
  const [open, setOpen] = useState(false);
  const can = t.act?.opts?.filter((o) => o.enabled).length ?? 0;
  return (
    <div className="ledger-row word">
      <span>
        <PersonLink p={t.who} />. <span className="ink2">{t.line}</span>
        <span className="small muted debt-does">{left(t.days)}.</span>
        {open && t.act && <Ways a={t.act} target={t.who.id} />}
      </span>
      {t.act?.opts?.length
        ? <button className="plink" onClick={() => setOpen(!open)}>{open ? 'Leave it' : can ? `${can} ${can === 1 ? 'way' : 'ways'} to help` : 'What it would take'}</button>
        : <span className="sz">{t.mine ? 'yours' : 'out of your reach'}</span>}
    </div>
  );
}
