// What the Corner and its rackets are pressed with: everything that the sim offers as a `Choice`, and the people it offers it about.
import { useState } from 'react';
import type { Choice, DeskView } from '../../../sim/force/view';
import { Hover, typo, useNav, WhosIn } from '../../components';
import { sim } from '../../client';
import { Gauge } from '../../kit';
import { PersonCard } from '../../people';
import { chanceOf } from '../../sheet';
import { Deeds, type Deed } from '../house/Deeds';
import '../corner.css';

export type Cmd = 'corner' | 'racket';
export type Card = Omit<DeskView, 'sideKey'>;
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** "62%" in the words that there are for a chance. */
export const oddsWord = (s?: string) => { const n = parseFloat(s ?? ''); return s === undefined ? undefined : Number.isFinite(n) ? chanceOf(n / 100) : s; };
const chanceTip = (s?: string) => (s && Number.isFinite(parseFloat(s)) ? `About ${Math.round(parseFloat(s))} in 100.` : undefined);

/** Sends a deed, and what came of it is a letter. Without a title nothing is said. */
export function useSend(cmd: Cmd) {
  const nav = useNav(), [busy, setBusy] = useState(false);
  const send = async (key: string, title?: string, arg?: string, art = 'bar', seat?: number) => {
    if (busy) return '';
    setBusy(true);
    try {
      const r = await sim.command<string>({ c: cmd, key, seat, arg });
      nav.refresh();
      if (r && title) nav.letter({ title, text: r, art, stamp: 'THE CORNER' });
      return r;
    } finally { setBusy(false); }
  };
  return { send, busy };
}
const deed = (x: Choice, go: Deed['go']): Deed => ({
  key: x.key, label: x.label, hint: x.hint, tip: chanceTip(x.odds), hours: x.hours, price: x.price, odds: oddsWord(x.odds), off: x.block, hard: x.hard, go,
  subs: x.subs?.map((s) => ({ key: s.key, label: s.label, hint: s.hint })),
});

export function Do({ list, title, cmd = 'corner', off, seat }: { list: Choice[]; title: string; cmd?: Cmd; off?: boolean; seat?: number }) {
  const { send } = useSend(cmd);
  return off ? null : <Deeds list={list.map((x) => deed(x, (arg) => send(x.key, title, arg, undefined, seat)))} />;
}

interface WhoProps { cmd?: Cmd; off?: boolean; open?: boolean }
/** Somebody with something to say for himself, and everything that can be done about him in one list. */
export function Who({ d, cmd = 'corner', off, open }: WhoProps & { d: Card }) {
  const all = off ? [] : d.groups.flatMap((g) => g.choices), flag = d.flag && `${d.flag.text}${d.flag.due ? `, by ${d.flag.due}` : ''}`;
  return (
    <div id={`desk-${d.id}`} className="who-card">
      <PersonCard p={d.who} top={d.house} name={d.who ? undefined : d.called} line={d.side} flag={flag} soon={d.flag?.soon} open={open} press={d.flag ? 'See to it' : 'What to do'} quirk={d.quirk || undefined}
        rows={d.rows.map((r) => ({ k: r.tip ? <Hover tip={r.tip}>{r.k}</Hover> : r.k, v: r.v, tone: r.tone }))} deeds={all.length ? <Do list={all} title={d.called} cmd={cmd} seat={d.id} /> : undefined}>
        <WhosIn cast={d.cast?.filter((x) => x.ref.id !== d.who?.id)} />
        {d.trust && <Gauge label="With you" n={d.trust.n} word={d.trust.word} tip={d.trust.tip} />}
        {d.notes.map((n, i) => <p key={i} className="who-note">{typo(n)}</p>)}
      </PersonCard>
    </div>
  );
}
export const Whos = ({ list, ...rest }: WhoProps & { list: Card[] }) => <div className="who-cards">{list.map((d) => <Who key={d.id} d={d} {...rest} />)}</div>;

/** A line for each thing that happened, with its date at the end. */
export const Past = ({ rows }: { rows: { d: string; t: string }[] }) => <ul className="rk-past">{rows.map((x, i) => <li key={i}><span>{typo(x.t)}</span><time>{x.d}</time></li>)}</ul>;
