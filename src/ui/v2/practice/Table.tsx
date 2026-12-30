// The room over the bakery, with people in it: an agreement being argued over, one being read out years afterwards, or nine people of whom
// six will sit. Whoever is on the other side fills the set, and the paper is on the page. The sim knows what's coming and how much the other
// side minds. This only shows what they say, and what their faces do.
import { useState, type ReactNode } from 'react';
import type { tableView } from '../../../sim/v2/practice/view';
import type { Page } from '../../../sim/v2/named';
import { Hover, money, typo } from '../../components';
import { cap, count, W } from '../bits';
import { room } from '../../stage/room';
import { Chambers, JuryRoom, Opposite } from '../lives/scene';
import { Stage, StAnswer, StAnswers, StBar, StCame, StCard, StPaper, StPips, StSaid, StSeats, StTold, StWord, usePlay, Waiting, type Playing, type StageProps } from '../stage/Stage';
import './practice.css';

type Any = Page<NonNullable<ReturnType<typeof tableView>>>;
type Paper = Extract<Any, { kind: 'table' }>;
type Reading = Extract<Any, { kind: 'reading' }>;
type Panel = Extract<Any, { kind: 'panel' }>;
type With<V> = Omit<Playing<Any>, 'v'> & { v: V };

export function PracticeOverlay() {
  const { v, ...s } = usePlay<Any>({ page: 'practicetable', act: 'practice' });
  if (v === undefined) return <Waiting />;
  if (!v) return null;
  return v.kind === 'table' ? <Agree key={v.id} v={v} {...s} /> : v.kind === 'reading' ? <Read key={v.id} v={v} {...s} /> : <Jury key={v.id} v={v} {...s} />;
}
/** What was said last. The other side is in quotation marks already. */
const Says = ({ t, as, who }: { t: string; as: string; who?: string }) => (as === 'foe' ? <StSaid key={t} who={who}>{t}</StSaid> : <StTold key={t}>{t}</StTold>);
const full = (p?: { first: string; last: string }) => (p ? `${p.first} ${p.last}` : 'Somebody');
/** A line of the agreement, and what it's about. */
const Clause = ({ l, on, side, gone }: { l: { key: string; label: string; tip: string; t: string }; on?: () => void; side?: ReactNode; gone?: boolean }) => <div className="pt-line"><div><Hover tip={<><h5>{typo(l.label)}</h5><div>{typo(l.tip)}</div></>}>{typo(l.label)}</Hover>{side}</div><StPaper onPick={on} gone={gone}>{l.t}</StPaper></div>;

// ---------------------------------------------------------------- the agreement

const SOUND: Record<string, string> = { easy: 'page', hard: 'shut', digs: 'heart', no: 'fall', given: 'ask', stands: 'slam' };
function Agree({ v, go: send, home, wait, touch, quake, busy }: With<Paper>) {
  const [open, setOpen] = useState<string>(), [slow, setSlow] = useState(false), [word, setWord] = useState<string>(), held = busy || slow;
  const foe = v.refs[v.foe.id], client = v.refs[v.client.id], other = v.refs[v.other.id], head = v.heads.find((h) => h.key === open), line = v.lines.find((l) => l.key === open);
  const go = async (arg: unknown, then?: (r: { how?: string } | undefined) => Promise<void> | void) => { if (held) return; setSlow(true); try { await then?.(await send<{ how?: string }>(arg, '')); } finally { setSlow(false); } };
  const put = (h: string, l: string) => go({ k: 'put', h, l }, (r) => { setOpen(undefined); room.play(SOUND[r?.how ?? ''] ?? 'page'); if (r?.how === 'digs' || r?.how === 'stands') quake(); });
  const point = (h: string) => go({ k: 'point', h }, async (r) => { if (r?.how !== 'caught') { room.play('fall'); return; } setWord('That isn’t what we said'); room.play('slam'); quake(); await wait(500); room.play('win'); await wait(1300); setWord(undefined); });
  const base: Omit<StageProps, 'set'> = { title: v.label, sub: `For ${full(client)}, ${v.year}`, busy: held, className: 'pt', onTouch: touch, end: <><b>{money(v.stake)}</b> hangs on it</>, strip: <StBar label={<W k="prpatience">Patience</W>} n={v.temper} low={v.temper < 25} word={v.temperWord} /> };
  if (v.stage === 'over') return <Stage {...base} view="over" table="" set={<><Chambers /><Opposite label="Your client" p={client} mood={v.won ? 'warm' : 'grief'} stamp={v.won ? 'Signed' : 'Not signed'} tone={v.won ? 'good' : 'bad'} /></>} foot={{ go: { label: v.won ? 'Put it in the drawer' : 'Straighten the chairs', on: () => void home() } }}><StTold>{v.ends ?? ''}</StTold>{v.gains.map((g) => <StCame key={g} good={v.won}>{g}</StCame>)}</Stage>;
  const copy = v.stage === 'copy', left = v.heads.filter((h) => !h.settled).length;
  return (
    <Stage {...base} view={open ?? v.said?.t ?? v.stage} over={word && <StWord good>{word}</StWord>} onEscape={() => setOpen(undefined)} table={!v.solo && other ? <StCard>For {full(other)}</StCard> : ''}
      set={<><Chambers /><Opposite label="Across the table" p={foe} mood={word ? 'afraid' : v.foe.mood} note={v.foe.nature ? <Hover tip={<div>{typo(v.foe.tip ?? '')}</div>}>{typo(v.foe.nature)}</Hover> : v.foe.met} /></>}
      foot={head ? { quiet: { label: 'Leave it as it is', on: () => setOpen(undefined) } } : { go: copy ? { label: 'Pass them the pen', hint: v.caught ? 'It says what you agreed, now.' : 'It’s what it says that counts, after this.', on: () => void go('sign', () => room.play('gavel')) } : { label: 'Have it typed out', hint: left === v.heads.length ? 'All of it is what they want.' : left ? `${cap(count(left, 'line'))} you haven’t touched.` : 'You’ve been through all of it.', on: () => void go('copy', () => room.play('page')) },
        walk: { on: () => void go('walk', () => room.play('shut')), sure: 'Send everybody home, with nothing signed?', tip: 'Nothing would be signed, and people would hear that they walked out.' } }}>
      {head && line ? <><header><h3>{typo(line.label)}</h3><p>{typo(line.tip)}</p></header>
        <StAnswers label="What it should say">{head.choices.map((c) => <StAnswer key={c.key} say={<span className="pt-type">{typo(c.t)}</span>} hint={c.on ? 'As it stands' : c.asks === 0 ? 'What they wrote' : c.asks === 1 ? 'Asks a little of them' : 'Asks a lot of them'} state={c.on ? 'kept' : undefined} busy={held} onPick={() => void put(head.key, c.key)} />)}</StAnswers></>
      : <>{v.said ? <Says t={v.said.t} as={v.said.as} who={full(foe)} /> : <StTold>{v.first ? `${v.what}\n\nThis is what the other side has written, and all of it suits them. Any line can be changed. Every change costs you some of their patience, and more if it’s one that they’re afraid of.` : v.what}</StTold>}
        {copy && <p><W k="prcopy">The fair copy</W> has come back from the typist. {v.first ? 'Read it once more, and sign.' : 'If there’s a line that isn’t the one you agreed, put your finger on it.'}</p>}
        {v.heard.map((t) => <StCame key={t}>{t}</StCame>)}
        {v.lines.map((l) => { const h = v.heads.find((x) => x.key === l.key)!; return <Clause key={l.key} l={l} side={h.settled && !copy ? <b className={l.theirs ? '' : 'won'}>{l.theirs ? 'Theirs' : 'Yours'}</b> : undefined} on={() => { if (held) return; if (copy) void point(l.key); else { room.play('ask'); setOpen(l.key); } }} />; })}
        {!copy && (v.asks > 0 || !v.sweet) && <><div className="tab-label"><span><W k="prfinds">BEFORE YOU PUSH</W></span><span>{v.asks ? `${count(v.asks, 'question')} left` : 'Nothing left to ask'}</span></div>
          <StAnswers label="Before you push" cols={2} keys={false}>{v.finds.filter((f) => !f.done).map((f) => <StAnswer key={f.key} say={f.label} tip={f.tip} off={v.asks < 1} busy={held} onPick={() => void go({ k: 'find', h: f.key }, () => room.play('ask'))} />)}{!v.sweet && <StAnswer say={v.sweetLabel} tip={v.sweetHint} busy={held} onPick={() => void go('sweet', () => room.play('page'))} />}</StAnswers></>}</>}
    </Stage>
  );
}

// ---------------------------------------------------------------- the day that it's read out

const STAMP: Record<string, [string, boolean]> = { held: ['It says so', true], argued: ['Near enough', true], lost: ['It doesn’t say', false] };
function Read({ v, go: press, send, fresh, home, wait, touch, quake, busy }: With<Reading>) {
  const [slow, setSlow] = useState(false), [cut, setCut] = useState<{ t: string; word?: string; good?: boolean }>(), foe = v.refs[v.foe.id], client = v.refs[v.client.id], other = v.refs[v.other.id], last = v.says[v.says.length - 1], held = busy || slow;
  const lay = async (h: string, t: string) => {
    if (held) return; setSlow(true); room.music('');
    try {
      setCut({ t }); for (let i = 0; i < 2; i++) { room.play('heart'); await wait(720); }
      const r = await send({ k: 'lay', h }) as { how?: string } | undefined, s = STAMP[r?.how ?? ''];
      if (s) { room.play('slam'); quake(); setCut({ t, word: s[0], good: s[1] }); await wait(500); room.play(s[1] ? 'win' : 'lose'); await wait(1500); } else room.play('fall');
      await fresh(); room.music('hush');
    } finally { setCut(undefined); setSlow(false); }
  };
  const base: Omit<StageProps, 'set'> = { title: v.label, sub: v.signed === v.year ? `Signed this year, ${v.year}` : `Signed in ${v.signed}. It’s ${v.year} now`, busy: held, className: 'pt', onTouch: touch, end: <><b>{money(v.stake)}</b> hangs on it</>, strip: <StPips label={<W k="prtries">You can read out</W>} n={v.tries} of={2} /> };
  if (cut) return <Stage {...base} view="cut" table="" over={cut.word && <StWord good={cut.good}>{cut.word}</StWord>} set={<><Chambers /><Opposite label="Across the table" p={foe} mood={cut.word ? (cut.good ? 'grief' : 'haughty') : 'wary'} /></>}><StTold>You read it out.</StTold><StPaper on>{cut.t}</StPaper></Stage>;
  const over = v.stage === 'over', mercy = v.stage === 'mercy', lost = v.how === 'lost';
  if (over || mercy) return (
    <Stage {...base} view={v.stage} table="" set={<><Chambers /><Opposite label="Your client" p={client} mood={lost ? 'grief' : 'warm'} stamp={v.how === 'settled' ? 'Settled' : STAMP[v.how ?? '']?.[0]} tone={v.how === 'settled' ? undefined : lost ? 'bad' : 'good'} /></>} foot={mercy ? undefined : { go: { label: 'Put it back in the drawer', on: () => void home() } }}>
      {last && last.as !== 'foe' && <StTold>{last.t}</StTold>}{v.ends && <StTold>{v.ends}</StTold>}
      {mercy && <><div className="tab-label"><span>WHAT WILL YOU ASK FOR?</span></div><StAnswers label="What to ask for"><StAnswer say={`All of it: ${money(v.stake)}`} hint={`It’s what it says. ${full(other)} will have to find it.`} busy={held} onPick={() => void press('all', 'gavel')} /><StAnswer say={`Half of it: ${money(v.half)}`} hint={`Your client won’t like it, and ${full(other)} won’t forget it.`} busy={held} onPick={() => void press('half')} /></StAnswers></>}
      {over && v.gains.map((g) => <StCame key={g} good={lost ? undefined : true}>{g}</StCame>)}
    </Stage>);
  return (
    <Stage {...base} view={`${v.tries}`} table={<StCard>For {full(other)}</StCard>} set={<><Chambers /><Opposite label="Across the table" p={foe} mood={v.foe.mood} /></>}
      foot={{ go: { label: 'Meet them in the middle', sure: `Settle it for ${money(v.half)}?`, hint: v.crooked ? 'It’ll cost the family half of it.' : `It’ll cost ${client?.first ?? 'your client'} about ${money(v.half)}, and nobody will talk about it.`, on: () => void press('meet') } }}>
      <StTold>{v.comes}</StTold>{last && <Says t={last.t} as={last.as} who={full(foe)} />}
      <p>{v.first ? 'Which line of it answers them? Find it, and read it out.' : 'Which line of it answers them?'}</p>
      {v.lines.map((l) => <Clause key={l.key} l={l} gone={v.laid.includes(l.key)} on={() => void lay(l.key, l.t)} />)}
    </Stage>
  );
}

// ---------------------------------------------------------------- nine people and a clerk

function Jury({ v, go, home, busy, touch }: With<Panel>) {
  const [on, setOn] = useState<number>(), left = v.chairs.filter((x) => !x.home), sit = left.slice(0, 6), x = v.chairs.find((q) => q.id === on), p = x && v.refs[x.id], him = p?.sex === 'f' ? 'her' : 'him', over = v.stage === 'over', shown = over ? sit : v.chairs, asked = v.chairs.filter((q) => q.asked).length, sent = v.chairs.length - left.length;
  const pick = (id: number) => { room.play('blip', 260 + shown.findIndex((q) => q.id === id) * 30); setOn(on === id ? undefined : id); };
  return (
    <Stage title="Choosing the jury" sub={v.own ? `It’s about ${v.crime}, and it’s you` : `${full(v.refs[v.who])}, about ${v.crime}`} view={`${on ?? ''}${v.stage}`} busy={busy} className="pt pt-jury" tall onTouch={touch} onEscape={() => setOn(undefined)}
      strip={<><StPips label="Questions" n={v.asks} of={v.asks + asked} /><StPips label="You can send home" n={v.homes} of={v.homes + sent} /></>}
      set={<><JuryRoom /><StSeats label={over ? 'The six who will sit' : 'Who has been sent a letter'} on={on} onPick={pick} list={shown.map((q) => ({ p: v.refs[q.id], gone: q.home, note: q.home ? 'Gone home' : over || sit.includes(q) ? q.role : <span className="pt-spare">If there’s a chair</span>, mark: q.asked && !over ? <span className="pt-asked">Asked</span> : undefined }))} /></>}
      foot={{ go: over ? { label: 'Go home, and sleep', on: () => void home() } : { label: 'Let them swear', hint: 'The first six who are left.', on: () => { setOn(undefined); void go({ k: 'swear' }, 'gavel'); } }, quiet: p ? { label: 'Somebody else', on: () => setOn(undefined) } : undefined }}>
      {over && !p && <StTold>{v.ends ?? ''}</StTold>}
      {x && p ? <><header><h3>{full(p)}</h3>{!x.plain.startsWith(x.role) && <p className="pt-role">{typo(x.role)}</p>}</header><StTold>{x.plain}</StTold>{x.more && <StCame>{x.more}</StCame>}
        {!over && <StAnswers label={`What to do about ${p.first}`}><StAnswer say={`Ask ${him} something`} off={x.home ? `${p.first} has gone home.` : x.asked ? 'You’ve asked.' : v.asks < 1 && 'You’ve asked all that you’re allowed to.'} busy={busy} onPick={() => void go({ k: 'ask', id: x.id }, 'ask')} /><StAnswer say={`Send ${him} home`} hint="The next one moves up." off={x.home ? `${p.first} has gone home.` : v.homes < 1 && 'You can’t send home any more of them.'} busy={busy} onPick={() => void go({ k: 'home1', id: x.id }, 'shut')} /></StAnswers>}
        {over && v.price !== undefined && !x.home && <StAnswers><StAnswer say={`Go and see ${p.sex === 'f' ? 'her' : 'his'} mother`} hint={`It’s a crime, and ${p.first} will know your name for ever.`} hard sure="There’s no taking it back. Go?" price={{ money: v.price }} busy={busy} onPick={() => void go({ k: 'reach', id: x.id }, 'shut')} /></StAnswers>}</>
      : <p><W k="prjury">{over ? 'Your six' : 'Six of these will sit'}</W>. {over ? 'The other side has six of its own.' : 'The ones at the front sit first. If you send one home, the next one moves up.'}</p>}
    </Stage>
  );
}
