// Somebody with a desk: a policeman, a judge, a warden, a man inside. The same card and the same four words for what can be done about
// any of them (Terms, Give, Ask, Against), on The Department, Seats of Power and The Yard.
//
//   <Desks list={ds} cmd="force" />          the cards, side by side. One is open at a time, and the open one takes the whole row
//   <Desk d={d} cmd="office" at={key} setAt={f} more={{ ask: acts }} refs={refs} />     one of them. `more` is deeds of the second edition's
//   <Choices list seat title cmd />          a list of things that can be done, on its own
//   A link leads to a card by its seat, `desk-12`, or a man inside by his own number, `man-34`.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Choice, DeskView } from '../../sim/force/view';
import { Hover, T, typo, useNav, WhosIn } from '../components';
import { sim } from '../client';
import { Swatch } from '../citymap';
import { Badge, Gauge, Nothing, Price, setTabsNow, tabsNow, useTab } from '../kit';
import { PersonCard } from '../people';
import { chanceOf } from '../sheet';
import './desk.css';

/** The picture on the letter that comes back, by what was done. */
const ART: Record<string, string> = {
  'help:dinner': 'table', 'help:name': 'badge', 'help:buy': 'envelope', 'help:free': 'door', 'help:coach': 'papers', club: 'stage', in: 'papers', take: 'table',
  care: 'bars', guard: 'bars', 'give:go': 'bars', 'give:rent': 'door', 'give:call': 'door', 'give:best': 'court', 'give:local': 'court', 'give:bail': 'court', 'give:board': 'court', 'give:appeal': 'court',
  'ask:strike': 'piers', 'ask:rectory': 'stage', 'ask:pulpit': 'stage', 'ask:peace': 'table', 'ask:load': 'truck', 'ask:hearing': 'court', 'ask:pardon': 'court', 'ask:evidence': 'court', 'ask:free': 'court', 'ask:print': 'paper', 'ask:kill': 'paper', 'ask:ruin': 'paper', 'move:own': 'stage',
  terms: 'table', give: 'envelope', ask: 'telephone', hunt: 'street', race: 'stage',
  'move:dig': 'car', 'move:squeeze': 'paper', 'move:tale': 'telephone', 'move:moved': 'stage', 'move:ruin': 'paper', 'move:shame': 'street', 'move:hurt': 'alley', 'move:kill': 'alley',
};
export type Cmd = 'force' | 'office' | 'yard' | 'placed';
type Group = DeskView['groups'][number]['key'];
const STAMP: Record<Cmd, string> = { force: 'THE DEPARTMENT', office: 'SEATS OF POWER', yard: 'THE YARD', placed: 'YOUR PEOPLE' };
const WANTS: Record<Cmd, string> = { force: 'wantsarrest', office: 'wantsoffice', yard: 'wantsman', placed: 'thelist' };
/** Where a card is on the page. A man inside and a seat can have the same number. */
export const deskId = (id: number, man?: boolean) => `${man ? 'man' : 'desk'}-${id}`;

/** A chance as the sim says it, in the words that there are for one. */
const PLAIN: Record<string, string> = { 'near certain': 'as good as done', 'good odds': 'likely', 'even odds': 'better than even', 'long odds': 'a long shot', 'a long shot': 'next to none' };
export function oddsOf(s?: string): { word?: string; tip?: string } { const n = parseFloat(s ?? ''); return !s ? {} : Number.isFinite(n) ? { word: chanceOf(n / 100), tip: `About ${Math.round(n)} in 100.` } : { word: PLAIN[s] ?? s }; }

/** Goes to a part of the page when a link leads to it, once. `open` is whatever has to be done first. */
export function useCome(id: string, open?: () => void) {
  const { spot } = useNav(), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const i = spot?.indexOf(id) ?? -1; if (i < 0) return;
    spot!.splice(i, 1); open?.();
    const go = () => box.current?.scrollIntoView({ block: 'center' }), t = [60, 300].map((n) => window.setTimeout(go, n)); go();
    return () => t.forEach((n) => window.clearTimeout(n));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spot, id]);
  return box;
}

const met: Record<string, number> = {};
/** The tab of a page, which is the one where people are waiting the first time that he looks in on a day when any are. */
export function useWaitingTab<K extends string>(page: string, first: K, where: K, n = 0): [K, (k: K) => void] {
  useState(() => { const d = sim.latest?.day ?? 0; if (n && met[page] !== d) { met[page] = d; setTabsNow({ ...tabsNow(), [page]: where }); } });
  return useTab<K>(page, first);
}

/** The reason most of a list can't be done, when it is one reason: it is said once, over the list. */
function shared(list: Choice[]) { const n = new Map<string, number>(); for (const x of list) if (x.block) n.set(x.block, (n.get(x.block) ?? 0) + 1); return [...n].find(([, k]) => k >= 3)?.[0]; }

/** Things that can be done. One that needs a name or a price opens and asks for it. One that can't be taken back is pressed twice. */
export function Choices({ list, seat, title, cmd = 'force' }: { list: Choice[]; seat?: number; title: string; cmd?: Cmd }) {
  const nav = useNav(), [open, setOpen] = useState<string>(), [arg, setArg] = useState<string>(), [sure, setSure] = useState<string>(), [busy, setBusy] = useState(false);
  useEffect(() => { if (!sure) return; const off = (e: PointerEvent) => { if (!(e.target as Element).closest?.('.sure')) setSure(undefined); }; window.addEventListener('pointerdown', off); return () => window.removeEventListener('pointerdown', off); }, [sure]);
  const send = async (x: Choice, a?: string, pay?: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await sim.command<string>({ c: cmd, key: x.key, seat, arg: a, pay });
      setOpen(undefined); setArg(undefined); setSure(undefined);
      nav.refresh();
      if (r) nav.letter({ title, text: r, art: ART[x.key] ?? ART[x.key.split(':')[0]] ?? 'envelope', stamp: STAMP[cmd] });
    } finally { setBusy(false); }
  };
  const asks = (x: Choice) => !!x.subs?.length || (x.pays?.length ?? 0) > 0, last = (x: Choice, mark: string, go: () => void) => (x.hard && sure !== mark ? setSure(mark) : go());
  const press = (x: Choice) => { if (asks(x)) { setOpen(open === x.key ? undefined : x.key); setArg(undefined); } else last(x, x.key, () => void send(x)); };
  const once = shared(list), shown = once ? list.filter((x) => x.block !== once) : list;
  return (
    <>
      {once && <Nothing>{once}</Nothing>}
      {shown.length > 0 && <div className="choices">{shown.map((x) => {
        const on = open === x.key, which = !!x.subs?.length && arg === undefined, name = x.subs?.find((s) => s.key === arg)?.label, asked = sure === x.key, odds = oddsOf(x.odds);
        const small = (k: string, label: string, hint: string | undefined, off: boolean, go: () => void, ends: boolean) => { const mark = `${x.key}/${k}`, twice = sure === mark; return <button type="button" key={k} className={`btn${x.hard ? ' blood' : ''}${twice ? ' sure' : ''}`} disabled={off || busy} onClick={() => (ends ? last(x, mark, go) : go())}><span>{twice ? `${typo(label)}. Sure?` : typo(label)}{hint && <i>{typo(hint)}</i>}</span></button>; };
        return (
          <div key={x.key} className={`choice${on ? ' on' : ''}`}>
            <button type="button" className={`act${x.hard ? ' hard' : ''}${asked ? ' sure' : ''}`} disabled={!!x.block || busy} aria-expanded={asks(x) ? on : undefined} onClick={() => press(x)}>
              <span className="l">{asked ? `${typo(x.label)}? There’s no going back.` : odds.tip ? <Hover tip={odds.tip}>{typo(x.label)}</Hover> : typo(x.label)}{asks(x) && !x.block ? '…' : ''}</span>
              <span className="h">{typo(x.block ?? x.hint)}</span>
              {!x.block && <Price hours={x.hours} money={x.price} odds={odds.word} />}
            </button>
            {on && which && <div className="pick">{x.subs!.map((s) => small(s.key, s.label, s.hint, false, () => (x.pays?.length ? setArg(s.key) : void send(x, s.key)), !x.pays?.length))}</div>}
            {on && !which && <div className="pick"><span className="k">{typo(name ? `${name}. Paid how?` : 'Paid how?')}</span>{x.pays!.map((p) => small(p.key, p.label, p.block, !!p.block, () => void send(x, arg, p.key), true))}</div>}
          </div>
        );
      })}</div>}
    </>
  );
}

const ORDER: Group[] = ['terms', 'give', 'ask', 'care', 'move'];
const NAME: Record<Group, string> = { terms: 'Terms', give: 'Give', ask: 'Ask', care: 'Look after', move: 'Against' };
export interface DeskProps {
  d: Omit<DeskView, 'sideKey'>; cmd?: Cmd;
  /** Which of the four is open, when something outside the card keeps it. */
  at?: string; setAt?: (key?: string) => void;
  /** More to do, under the word that it belongs to. */
  more?: Partial<Record<Group, ReactNode>>;
  rows?: { k: ReactNode; v: ReactNode; tone?: 'blood' | 'law' }[]; quirk?: ReactNode;
  lead?: boolean;
}
export function Desk({ d, cmd = 'force', at, setAt, more, rows, quirk, lead }: DeskProps) {
  const [own, setOwn] = useState<string>(), tab = setAt ? at : own, turn = setAt ?? setOwn, man = cmd === 'yard';
  const keys = ORDER.filter((k) => more?.[k] || d.groups.some((g) => g.key === k)), g = d.groups.find((x) => x.key === tab), open = !!tab && keys.includes(tab as Group);
  const box = useCome(deskId(d.id, man), () => { if (keys.includes('give') && d.flag) turn('give'); });
  return (
    <div ref={box} id={deskId(d.id, man)} className={`dk${open ? ' open' : ''}${d.yours ? ' yours' : ''}${lead ? ' lead' : ''}`}>
      <PersonCard p={d.who} dim={!d.who} name={d.who ? undefined : 'Nobody'} open soon={d.flag?.soon} quirk={quirk ?? (d.quirk || undefined)}
        top={d.does ? <Hover tip={<><h5>{typo(d.house)}</h5><div>{typo(d.does)}</div></>}>{typo(d.house)}</Hover> : d.house}
        line={<>{d.whose && <Swatch pattern={d.whose.pattern} size={12} />}{typo([d.side, d.area].filter(Boolean).join(' · '))}{d.clean && <span className="tag">can’t be bought</span>}</>}
        flag={d.flag && <><b><T k={WANTS[cmd]}>Wants</T></b><span>{typo(d.flag.text)}{d.flag.due && `, by ${d.flag.due}`}{d.flag.tie && <em>{typo(d.flag.tie)}</em>}</span></>}
        rows={[d.places ? { k: 'Yours here', v: d.places } : undefined, ...d.rows.map((r) => ({ k: r.tip ? <Hover tip={r.tip}>{r.k}</Hover> : r.k, v: r.v, tone: r.tone })), ...(rows ?? [])]}
        deeds={keys.length > 0 && <div className="desk-tabs dk-tabs">{keys.map((k) => <button key={k} type="button" className={`btn${tab === k ? ' on' : ''}${k === 'move' ? ' against' : ''}`} aria-expanded={tab === k} onClick={() => turn(tab === k ? undefined : k)}>{NAME[k]}{k === 'give' && d.flag && tab !== k ? <Badge n={1} soon={d.flag.soon} /> : null}</button>)}</div>}>
        <WhosIn cast={d.cast?.filter((x) => x.ref.id !== d.who?.id)} />
        {d.trust && <Gauge label="With you" n={d.trust.n} word={d.trust.word} tip={d.trust.tip} />}
        {d.notes.map((n, i) => <p key={i} className="dk-note">{typo(n)}</p>)}
      </PersonCard>
      {open && <div className="dk-does">{g && <Choices key={g.key} list={g.choices} seat={d.id} title={d.called} cmd={cmd} />}{more?.[tab as Group]}</div>}
    </div>
  );
}
const extraOf = (x: Pick<DeskProps, 'more' | 'rows' | 'quirk'> | undefined, d: Omit<DeskView, 'sideKey'>) => (x ? { ...x, quirk: d.quirk || x.quirk } : {});
export function Desks({ list, cmd, extra }: { list: Omit<DeskView, 'sideKey'>[]; cmd?: Cmd; extra?: (seat: number) => Pick<DeskProps, 'more' | 'rows' | 'quirk'> | undefined }) {
  const [at, setAt] = useState<{ id: number; key: string }>();
  return <div className="dk-grid">{list.map((d) => <Desk key={d.id} d={d} cmd={cmd} {...extraOf(extra?.(d.id), d)} at={at?.id === d.id ? at.key : undefined} setAt={(key) => setAt(key ? { id: d.id, key } : undefined)} />)}</div>;
}
