// The favour book and word of trouble, as rows of The Ledger.
import { useState } from 'react';
import type { ActionOpt, ActionView, DebtView, TroubleView } from '../../sim/viewtypes';
import { cap1, Hover, T, useNav } from '../components';
import { sim } from '../client';
import { PersonRow } from '../people';
import { Answer, Answers } from '../sheet';

/** The choices of one action, laid out like the answers to a letter. */
function Ways({ a, target }: { a: ActionView; target: number }) {
  const nav = useNav();
  const run = async (o: ActionOpt) => {
    const r = await sim.command<{ ok: boolean; text: string }>({ c: 'act', key: a.key, target, opt: o.key });
    if (r?.ok && r.text) nav.letter({ title: o.label, text: r.text, art: 'envelope', stamp: a.key === 'callin' ? 'A DEBT CALLED IN' : 'A GOOD TURN' });
    else { if (r?.text) nav.toast(r.text); nav.refresh(); }
  };
  return <Answers keys={false}>{(a.opts ?? []).map((o) => <Answer key={o.key} say={o.label} hint={o.hint} off={o.enabled ? undefined : o.reason ?? true} price={{ odds: o.odds, more: o.stat }} onPick={() => void run(o)} />)}</Answers>;
}

const SIZE: Record<string, string> = { small: 'Small', large: 'Large', life: 'A life' };
/** One line of the book: who, what was done, and what it is good for. */
export function DebtRow({ d }: { d: DebtView }) {
  const [open, setOpen] = useState(false), by = `${d.year}${d.until ? `. It’s good until ${d.until}` : ''}.`;
  const row = <>
    {open && d.act && d.who && <Ways a={d.act} target={d.who.id} />}
    {d.act && d.who && <button type="button" className="plink" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Leave it in the book' : 'Call it in'}</button>}
  </>;
  const size = <T k="favour">{SIZE[d.size] ?? cap1(d.size)}</T>;
  return d.who
    ? <PersonRow p={d.who} note={by} line={d.line} end={size} tone={d.size === 'small' ? undefined : 'blood'}>{d.does && !open && <p className="lg-hint">{d.does}</p>}{row}</PersonRow>
    : <p className="lg-line">{d.line} {by} {size}</p>;
}

const left = (days: number) => (days <= 3 ? 'Days left' : days <= 10 ? 'A week left' : days <= 24 ? 'Two or three weeks left' : 'A month or more');
/** Somebody's bad week, as it reached the player, and what he could do about it. */
export function TroubleRow({ t }: { t: TroubleView }) {
  const [open, setOpen] = useState(false), all = t.act?.opts ?? [], can = all.filter((o) => o.enabled).length;
  return (
    <PersonRow p={t.who} line={t.line} end={left(t.days)} tone={t.days <= 10 ? 'blood' : undefined}>
      {open && t.act && <Ways a={t.act} target={t.who.id} />}
      {all.length ? <button type="button" className="plink" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Leave it' : can ? `${can} ${can === 1 ? 'way' : 'ways'} to help` : 'What it would take'}</button>
        : !t.mine && <Hover tip="You’d have to know somebody who could do something about it.">Out of your reach</Hover>}
    </PersonRow>
  );
}
