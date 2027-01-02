// Two people at a table. The sit-down is one sheet of paper: who he is and how he is taking it on the left, what has been
// said on the right, and under it what the player could say next. Asking for something opens the sheet of his reasons.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { TalkMove } from '../../sim/types';
import type { AskView, PersonRef, TalkView } from '../../sim/viewtypes';
import { sim } from '../client';
import { play } from '../sound';
import { Hover, LookLine, T, typo, useNav } from '../components';
import { PLACE_ART } from '../art';
import { Gauge, Nothing } from '../kit';
import { Name, Sitter } from '../people';
import { Answer, Answers, Foot, liftPrice, Sheet, Tick } from '../sheet';
import '../talk.css';

const HOW: Record<string, string> = { well: 'It went well.', cool: 'It was civil.', badly: 'It went badly.' };
const LEFT = ['The cups are empty.', 'Time for one more thing.', 'Time for two more things.', 'Time for three more things.', 'There is time yet.', 'There is plenty of time.'];

/** What has been said, the newest at the foot of it. Whoever speaks has his name beside it; the room has none. */
export function Said({ lines, from, className = '' }: { lines: { by: 'you' | 'him' | 'room'; who?: string; text: string }[]; from: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    // the first new line at the top when there is more than a boxful of them, the bottom otherwise
    const first = el.children[from] as HTMLElement | undefined;
    el.scrollTop = from === 0 ? 0 : first ? Math.min(first.offsetTop - el.offsetTop - 8, el.scrollHeight) : el.scrollHeight;
  }, [lines.length, from]);
  return (
    <div className={`tk-said ${className}`} ref={box} aria-live="polite">
      {lines.map((l, i) => <p key={i} className={`${l.by}${i >= from ? ' new' : ''}`}>{l.by !== 'room' && <span className="by">{l.by === 'you' ? 'You' : l.who}</span>}<span>{typo(l.by === 'him' ? `"${l.text}"` : l.text)}</span></p>)}
    </div>
  );
}
/** Something that could be said or done to a person, out of the simulation's list. */
export function MoveAnswer({ m, busy, onPick }: { m: TalkMove; busy?: boolean; onPick: () => void }) {
  const say = liftPrice(m.label), hint = liftPrice(m.hint ?? '');
  return <Answer say={say.text} hint={hint.text} off={m.off ? m.req ?? true : undefined} hard={m.tone === 'hard' && !m.subs?.length} price={{ money: say.money ?? hint.money, more: m.off ? undefined : m.req }} busy={busy} onPick={onPick} />;
}

export function TalkCard() {
  const nav = useNav();
  const [v, setV] = useState<TalkView | null>();
  const [picking, setPicking] = useState<TalkMove>();
  const [asking, setAsking] = useState(false);
  const [from, setFrom] = useState(0);
  const [busy, setBusy] = useState(false);
  const reload = async (before?: number) => { const r = await sim.query<TalkView | null>({ q: 'talk' }); if (before !== undefined) setFrom(before); setV(r); };
  useEffect(() => { reload(0); }, []);
  if (!v) return null;

  const say = async (key: string, sub?: string) => {
    if (busy) return;
    setBusy(true);
    play('choose');
    const before = v.lines.length;
    try { await sim.command({ c: 'say', key, sub }); await reload(before); } finally { setPicking(undefined); setBusy(false); }
  };
  const move = (m: TalkMove) => { if (m.key === 'ask' && !v.waiting) setAsking(true); else if (m.subs?.length) setPicking(m); else say(m.key); };
  const close = async () => { await sim.command({ c: 'talk_close' }); nav.refresh(); };
  const him = v.who.sex === 'f' ? 'her' : 'him', he = v.who.sex === 'f' ? 'She' : 'He';
  const list = picking ? picking.subs! : v.offer;
  return (
    <Sheet size="l" className="talk" owed art={PLACE_ART[v.place]} kicker={v.at} aside={sim.latest?.dateLong} label={`Sitting down with ${v.who.first} ${v.who.last}`}
      foot={v.done ? <Foot><button type="button" className="btn primary" autoFocus onClick={close}>Go on</button></Foot>
        : <Foot say={`${LEFT[Math.min(LEFT.length - 1, v.left)]}${v.private ? '' : ' There are other people in the room.'}`} quiet={<button type="button" className="plink" disabled={busy} onClick={() => say('up')}>{v.waiting ? 'Get up without answering' : `Thank ${him} and get up`}</button>} />}>
      <div className="talk-who">
        <Sitter p={v.who} size={132} live />
        <div>
          <h2><Name p={v.who} /></h2>
          <p className="small ink2">{v.who.age}, {v.who.post}{v.who.kin ? `, your ${v.who.kin}` : ''}</p>
          <LookLine p={v.who} />
          <p className="small ink2">{typo(v.stand)}</p>
        </div>
        {!v.done && <div className="talk-mood">
          <Gauge label={<T k="guard">Guard</T>} n={v.guard} word={v.guardWord} />
          <Gauge label={<T k="temper">Temper</T>} n={v.temper} word={v.temperWord} tone={v.temper >= 38 ? 'blood' : undefined} />
        </div>}
      </div>
      <div className="talk-main">
        <Said lines={v.lines.map((l) => ({ ...l, who: v.who.first }))} from={from} />
        {v.done ? (
          <div className="talk-end">
            {v.how && <p className={`big${v.how === 'badly' ? ' blood' : ''}`}>{HOW[v.how]}</p>}
            {v.got.length > 0 && <ul>{v.got.map((g, i) => <li key={i}>{typo(g)}</li>)}</ul>}
          </div>
        ) : (
          <>
            {(picking || v.waiting || v.came) && <p className="talk-ask"><span>{picking ? `${typo(picking.label)}.` : v.waiting ? `${he} is waiting for an answer.` : `${he} asked for this.`}</span>{picking && <button type="button" className="plink" onClick={() => setPicking(undefined)}>Something else</button>}</p>}
            <Answers key={picking?.key ?? ''} cols={2}>{list.map((m) => <MoveAnswer key={m.key} m={m} busy={busy} onPick={() => (picking ? void say(picking.key, m.key) : move(m))} />)}</Answers>
          </>
        )}
      </div>
      {asking && <AskSheet id={v.who.id} who={v.who} inTalk onClose={async (did) => { const n = v.lines.length; setAsking(false); if (did) await reload(n); }} />}
    </Sheet>
  );
}

const VERDICT: Record<AskView['verdict'], string> = { yes: 'would say yes', near: 'could be turned', no: 'would say no' };

/** Ask him for something: what he weighs, with the numbers, and what the player could put on the table to tip it. */
export function AskSheet({ id, who, start, sub: startSub, inTalk, onClose }: { id: number; who?: PersonRef; start?: string; sub?: string; inTalk?: boolean; onClose: (did: boolean) => void }) {
  const nav = useNav();
  const [list, setList] = useState<TalkMove[]>();
  const [key, setKey] = useState<string | undefined>(start);
  const [sub, setSub] = useState<string | undefined>(startSub);
  const [on, setOn] = useState<string[]>([]);
  const [v, setV] = useState<AskView | null>();
  const [busy, setBusy] = useState(false);
  useEffect(() => { let live = true; sim.query<TalkMove[]>({ q: 'asks', id }).then((r) => { if (live) setList(r); }); return () => { live = false; }; }, [id]);
  useEffect(() => {
    if (!key) { setV(undefined); return; }
    let live = true;
    sim.query<AskView | null>({ q: 'ask', id, key, sub, on }).then((r) => { if (live) setV(r); });
    return () => { live = false; };
  }, [id, key, sub, on]);
  const def = list?.find((a) => a.key === key);
  const toggle = (k: string) => setOn((xs) => (xs.includes(k) ? xs.filter((x) => x !== k) : [...xs.filter((x) => !(k.startsWith('cash') && x.startsWith('cash'))), k]));
  const go = async () => {
    if (!v || busy) return;
    setBusy(true);
    play('choose');
    try {
      const r = await sim.command<{ ok: boolean; text: string; yes?: boolean }>({ c: 'ask', who: id, key: v.key, sub: v.sub, on });
      if (!r.ok) { nav.toast(r.text); return; }
      if (!inTalk) nav.letter({ title: `You asked ${v.who.first} to ${v.label}`, text: r.text, art: r.yes ? 'table' : 'door', stamp: r.yes ? `${v.who.sex === 'f' ? 'SHE' : 'HE'} SAID YES` : `${v.who.sex === 'f' ? 'SHE' : 'HE'} SAID NO` });
      onClose(true);
    } finally { setBusy(false); }
  };
  const x = v?.who ?? who, he = x?.sex === 'f' ? 'She' : 'He', him = x?.sex === 'f' ? 'her' : 'him', shut = () => onClose(false);
  if (!key) return (
    <Sheet kicker="Asking" title="What is it you want?" onClose={shut}>
      {list && !list.length && <Nothing>There’s nothing you could ask for just now.</Nothing>}
      <Answers>{list?.map((a) => <MoveAnswer key={a.key} m={{ ...a, subs: undefined, tone: undefined }} onPick={() => { setKey(a.key); setSub(a.subs?.find((s) => !s.off)?.key); setOn([]); }} />)}</Answers>
    </Sheet>
  );
  if (!v) return <Sheet kicker="Asking" label="Asking for something" onClose={shut}><p className="muted">Thinking about it…</p></Sheet>;
  return (
    <Sheet kicker={`What ${he} weighs`} title={`Ask ${him} to ${v.label}`} onClose={shut} className="asking"
      foot={<Foot price={{ hours: v.hours }} say={v.block} quiet={!start && <button type="button" className="plink" onClick={() => { setKey(undefined); setOn([]); }}>Something else</button>}>
        <button type="button" className="btn primary" disabled={!!v.block || busy} onClick={go}>Ask {him}</button>
      </Foot>}>
      {def?.subs && def.subs.length > 1 && <div className="ask-about" role="group" aria-label="About">{def.subs.map((s) => <button key={s.key} type="button" className="btn" aria-pressed={s.key === v.sub} disabled={s.off} title={s.off ? s.req : undefined} onClick={() => { setSub(s.key); setOn([]); }}>{typo(s.label)}</button>)}</div>}
      {v.what && <p className="ink2">{typo(v.what)}</p>}
      <div className="weigh">
        {v.notes.map((n, i) => <div key={i} className={n.n < 0 ? 'against' : 'for'}><span>{n.tip ? <Hover className="term" tip={typo(n.tip)}>{typo(n.text)}</Hover> : typo(n.text)}</span><b>{signed(n.n)}</b></div>)}
        {v.hidden > 0 && <div className="hid"><span>{v.hidden === 1 ? 'Something else' : `${v.hidden} other things`} that you don’t know about</span><b>?</b></div>}
        {on.map((k) => { const s = v.sweets.find((q) => q.key === k); return s ? <div key={k} className="for put"><span>{typo(s.label)}</span><b>{signed(s.n)}</b></div> : null; })}
        <div className="sum"><span>{he} {VERDICT[v.verdict]}{v.known ? '' : ', as far as you can tell'}.{v.tip && <small>{typo(v.tip)}</small>}</span><b className={v.total < 0 ? 'blood' : ''}>{signed(v.total)}</b></div>
      </div>
      {v.sweets.length > 0 && <>
        <h4 className="sub">What you could put on the table with it</h4>
        {v.sweets.map((s) => (
          <Tick key={s.key} on={on.includes(s.key)} set={() => toggle(s.key)} say={s.label} hint={s.hint} off={s.off ? s.req ?? true : undefined} end={signed(s.n)} />
        ))}
      </>}
    </Sheet>
  );
}
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
