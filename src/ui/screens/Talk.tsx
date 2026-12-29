// Two people at a table. The sit-down is one sheet of paper: who he is and how he is taking it on the left, what has been
// said on the right, and under it what the player could say next. Asking for something opens the sheet of his reasons.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { TalkMove, TalkTone } from '../../sim/types';
import type { AskView, TalkView } from '../../sim/viewtypes';
import { sim } from '../client';
import { play } from '../sound';
import { Portrait, Sheet, T, useNav, LookLine } from '../components';
import { PLACE_ART, Vignette } from '../art';

const TONE: Record<TalkTone, string> = { soft: 'kind', ask: 'ask', give: 'give', biz: 'business', hard: 'lean', out: '' };
const HOW: Record<string, string> = { well: 'It went well.', cool: 'It was civil.', badly: 'It went badly.' };
const LEFT = ['The cups are empty.', 'Time for one more thing.', 'Time for two more things.', 'Time for three more things.', 'There is time yet.', 'There is plenty of time.'];

/** How shut he is, or how sore: ten small strokes and a word. */
function Strokes({ label, n, word, bad }: { label: ReactNode; n: number; word: string; bad?: boolean }) {
  const on = Math.max(0, Math.min(10, Math.round(n / 10)));
  return (
    <div className={`strokes${bad ? ' bad' : ''}`}>
      <span className="lab">{label}</span>
      <span className="bars" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < on ? 'on' : ''} />)}</span>
      <span className="word">{word}</span>
    </div>
  );
}

export function TalkCard() {
  const nav = useNav();
  const [v, setV] = useState<TalkView | null>();
  const [picking, setPicking] = useState<TalkMove>();
  const [asking, setAsking] = useState(false);
  const [from, setFrom] = useState(0);
  const [busy, setBusy] = useState(false);
  const said = useRef<HTMLDivElement>(null);
  const reload = async (before?: number) => { const r = await sim.query<TalkView | null>({ q: 'talk' }); if (before !== undefined) setFrom(before); setV(r); };
  useEffect(() => { reload(0); }, []);
  useLayoutEffect(() => { const el = said.current; if (el) el.scrollTop = el.scrollHeight; }, [v?.lines.length, picking]);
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
  return (
    <div className="veil" role="dialog" aria-modal="true" aria-labelledby="talk-who">
      <div className="letter talk">
        <Vignette k={PLACE_ART[v.place]} />
        <div className="stamp"><span>{v.at.toUpperCase()}</span><span>{sim.latest?.dateLong}</span></div>
        <div className="talk-grid">
          <div className="talk-who">
            <Portrait p={v.who} size={132} live />
            <h2 id="talk-who">{v.who.first} {v.who.last}</h2>
            <div className="small muted">{v.who.age}, {v.who.role}{v.who.kin ? `, your ${v.who.kin}` : ''}</div>
            <LookLine p={v.who} />
            <p className="small ink2">{v.stand}</p>
            {!v.done && <>
              <Strokes label={<T k="guard">Guard</T>} n={v.guard} word={v.guardWord} />
              <Strokes label={<T k="temper">Temper</T>} n={v.temper} word={v.temperWord} bad={v.temper >= 38} />
              <p className="small muted talk-left">{LEFT[Math.min(LEFT.length - 1, v.left)]}{!v.private && ' There are other people in the room.'}</p>
            </>}
          </div>
          <div className="talk-main">
            <div className="talk-said" ref={said} aria-live="polite">
              {v.lines.map((l, i) => (
                <p key={i} className={`${l.by}${i >= from ? ' new' : ''}`}>
                  {l.by !== 'room' && <span className="by">{l.by === 'you' ? 'You' : v.who.first}</span>}
                  <span>{l.by === 'him' ? `“${l.text}”` : l.text}</span>
                </p>
              ))}
            </div>
            {v.done ? (
              <div className="talk-end">
                {v.how && <p className={`cond big${v.how === 'badly' ? ' blood' : ''}`}>{HOW[v.how]}</p>}
                {v.got.length > 0 && <ul>{v.got.map((g, i) => <li key={i}>{g}</li>)}</ul>}
                <div className="talk-foot"><span /><button className="btn primary" autoFocus onClick={close}>Go on</button></div>
              </div>
            ) : picking ? (
              <>
                <div className="talk-ask"><b>{picking.label}.</b> <button className="plink small" onClick={() => setPicking(undefined)}>Something else</button></div>
                <div className="talk-moves">
                  {picking.subs!.map((s) => (
                    <button key={s.key} className="opt" disabled={s.off || busy} onClick={() => say(picking.key, s.key)}>
                      <span>{s.label}{s.req && <span className="req">{s.req}</span>}</span>{s.hint && <span className="hint">{s.hint}</span>}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                {v.waiting && <div className="talk-ask"><b>{he} is waiting for an answer.</b></div>}
                <div className="talk-moves">
                  {v.offer.map((m) => (
                    <button key={m.key} className={`opt${m.tone === 'hard' ? ' hard' : ''}`} disabled={m.off || busy} onClick={() => move(m)}>
                      <span>{m.label}{m.req && <span className="req">{m.req}</span>}</span>{!v.waiting && m.tone && TONE[m.tone] && <span className="tone">{TONE[m.tone]}</span>}{m.hint && <span className="hint">{m.hint}</span>}
                    </button>
                  ))}
                </div>
                <div className="talk-foot"><span className="small muted">{v.came ? `${he} asked for this.` : ''}</span><button className="plink" disabled={busy} onClick={() => say('up')}>{v.waiting ? 'Get up without answering' : `Thank ${him} and get up`}</button></div>
              </>
            )}
          </div>
        </div>
      </div>
      {asking && <AskSheet id={v.who.id} inTalk onClose={async (did) => { const n = v.lines.length; setAsking(false); if (did) await reload(n); }} />}
    </div>
  );
}

const VERDICT: Record<AskView['verdict'], [string, string]> = {
  yes: ['would say yes', ''], near: ['is not far from yes', 'He can be turned.'], no: ['would say no', ''],
};

/** Ask him for something: what he weighs, with the numbers, and what the player could put on the table to tip it. */
export function AskSheet({ id, start, sub: startSub, inTalk, onClose }: { id: number; start?: string; sub?: string; inTalk?: boolean; onClose: (did: boolean) => void }) {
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
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(false); } };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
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
  const he = v?.who.sex === 'f' ? 'She' : 'He', him = v?.who.sex === 'f' ? 'her' : 'him';
  return (
    <Sheet><div className="veil over" role="dialog" aria-modal="true" aria-label="Asking for something" onClick={(e) => { if (e.target === e.currentTarget) onClose(false); }}>
      <div className="letter asksheet">
        <div className="stamp"><span>{key ? 'WHAT HE WEIGHS'.replace('HE', v?.who.sex === 'f' ? 'SHE' : 'HE') : 'ASKING'}</span><button className="plink" onClick={() => onClose(false)}>Not today</button></div>
        {!key && <>
          <h2>What is it you want?</h2>
          {list && !list.length && <p className="muted">There is nothing you could ask for just now.</p>}
          <div className="opts">
            {list?.map((a) => (
              <button key={a.key} className="opt" disabled={a.off} onClick={() => { setKey(a.key); setSub(a.subs?.find((s) => !s.off)?.key); setOn([]); }}>
                {a.label}{a.req && <span className="req">{a.req}</span>}{a.hint && <span className="hint">{a.hint}</span>}
              </button>
            ))}
          </div>
        </>}
        {key && v && <>
          <h2>Ask {him} to {v.label}</h2>
          {def?.subs && def.subs.length > 1 && (
            <label className="ask-sub"><span className="small muted">About</span>
              <select className="wide" value={v.sub ?? ''} onChange={(e) => { setSub(e.target.value); setOn([]); }}>
                {def.subs.map((s) => <option key={s.key} value={s.key} disabled={s.off}>{s.label}{s.off && s.req ? `  · ${s.req}` : ''}</option>)}
              </select>
            </label>
          )}
          {v.what && <p className="small ink2">{v.what}</p>}
          <div className="weigh">
            {v.notes.map((n, i) => <div key={i} className={n.n < 0 ? 'against' : 'for'}><span>{n.text}</span><b>{n.n > 0 ? '+' : ''}{n.n}</b></div>)}
            {v.hidden > 0 && <div className="hid"><span>{v.hidden === 1 ? 'Something else' : `${v.hidden} other things`} that you do not know about</span><b>?</b></div>}
            {on.map((k) => { const s = v.sweets.find((q) => q.key === k); return s ? <div key={k} className="for put"><span>{s.label}</span><b>+{s.n}</b></div> : null; })}
            <div className="sum"><span>{he} {VERDICT[v.verdict][0]}{v.known ? '' : ', as far as you can tell'}.</span><b className={v.total < 0 ? 'blood' : ''}>{v.total > 0 ? '+' : ''}{v.total}</b></div>
          </div>
          {v.sweets.length > 0 && <>
            <h4 className="who-h">What you could put on the table with it</h4>
            {v.sweets.map((s) => (
              <label key={s.key} className={`sweet${s.off ? ' off' : ''}`}>
                <input type="checkbox" checked={on.includes(s.key)} disabled={s.off} onChange={() => toggle(s.key)} />
                <span>{s.label}{(s.req ?? s.hint) && <span className="small muted">{s.req ?? s.hint}</span>}</span><b>+{s.n}</b>
              </label>
            ))}
          </>}
          {v.block && <p className="blood small">{v.block}</p>}
          <div className="talk-foot">
            {start ? <span /> : <button className="plink" onClick={() => { setKey(undefined); setOn([]); }}>Something else</button>}
            <button className="btn primary" disabled={!!v.block || busy} onClick={go}>Ask {him}{v.hours ? ` · ${v.hours}h` : ''}</button>
          </div>
        </>}
      </div>
    </div></Sheet>
  );
}
