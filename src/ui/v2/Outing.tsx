// A job, played out on the night: who comes and how it's done, then whatever happens, an hour at a time.
import type { outingView } from '../../sim/v2/outing';
import { sim } from '../client';
import { Hover, money, typo, useNav } from '../components';
import { Seg } from '../kit';
import { PickOne, Tick } from '../sheet';
import { cap, count, usePage, W } from './bits';
import { DeskOverlay } from './books/Desk';
import { PracticeOverlay } from './practice/Table';
import { LivingOverlay } from './lives/Now';
import { BigDay } from './bigday/BigDay';
import { TapeOverlay } from './tape/Reels';
import { DinnerOverlay } from './dinner/Table';
import { JoiningTable } from './joining/Table';
import { VigilOverlay } from './vigils/Vigil';
import { NightCourt } from './bail/Night';
import { CourtOverlay } from './court/Court';
import type { Brief } from './menu';
import { BoardPage, BoardSet, boardStrip, boardTable, listed, pointed } from './Plays';
import { NightOverlay } from './Night';
import { Stage, StAnswer, StAnswers, StBar, StCame, StHours, StLog, StMet, StSeats, StStreet, StTold, usePlay, Waiting, type StageFoot } from './stage/Stage';

type V = NonNullable<ReturnType<typeof usePage<NonNullable<ReturnType<typeof outingView>>>>>;
const NIGHT = ['six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'one', 'two', 'three', 'four', 'five', 'six'], DAY = ['nine', 'ten', 'eleven', 'noon', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const END: Record<string, string> = { clean: 'It went the way you said it would', messy: 'It\'s done, and somebody heard', failed: 'You came home with nothing', busted: 'It went as badly as it can', off: 'You called it off', later: 'Not tonight' };
const RISK_TIP = 'How rough it gets for whoever is there if it goes wrong.';

export const TonightOverlay = () => { const b = sim.latest?.ext as Brief | undefined; return b?.court ? <CourtOverlay /> : b?.tape ? <TapeOverlay /> : b?.joining ? <JoiningTable /> : b?.dinner ? <DinnerOverlay /> : b?.vigil ? <VigilOverlay /> : b?.bigday ? <BigDay /> : b?.bail ? <NightCourt /> : b?.out ? <OutingOverlay /> : b?.vote ? <LivingOverlay page="firmnow" act="firm" /> : b?.living?.open ? <LivingOverlay /> : b?.practice?.open ? <PracticeOverlay /> : b?.books?.open ? <DeskOverlay /> : <NightOverlay />; };

function OutingOverlay() {
  const nav = useNav(), { v, go: send, busy } = usePlay<V>({ page: 'outing', act: 'outing' });
  if (v === undefined) return <Waiting />;
  if (!v) return null;
  const go = async (k: string) => { const r = await send<string>(k, k === 'go' ? 'shut' : 'ask'); if (r) nav.toast(r); if (k === 'done' || k === 'back') nav.refresh(); }, say = (k: string) => () => void go(k);
  const w = v.who, d = v.doing, b = v.play?.board, last = v.stage === 'morning', met = d?.who === undefined ? undefined : v.refs[d.who], opts = d?.opts.filter((o) => !b || listed(b, o)) ?? [];
  const foot: StageFoot = w ? { go: { label: 'Go', on: say('go'), off: w.have < w.hours && `It takes ${count(w.hours, 'hour')}, and you have ${w.have}`, hint: `${count(w.hours, 'hour')} of the ${w.have} you have` }, more: <Odds w={w} />, quiet: { label: 'Not yet', on: say('back') } }
    : last ? { go: { label: 'Go to bed', on: say('done') } }
    : { leave: { on: say('auto'), tip: 'Everything from here to the morning is done the sensible way: the best chance each time, and home at the first sign of trouble.' } };
  const need = w && (w.need[1] === 0 ? 'One-man work' : `${w.need[0] === w.need[1] ? w.need[0] : w.need[0] ? `${w.need[0]} to ${w.need[1]}` : `Up to ${w.need[1]}`} besides you`);
  return (
    <Stage title={v.label} sub={v.kind ? <Hover tip={v.kind.tip}>{v.kind.label}, {v.hood}</Hover> : v.hood} view={`${v.stage}${v.log.length}${d?.text ?? ''}`} busy={busy} foot={foot} tall={pointed(b) || !!w}
      strip={<><StHours list={v.dark ? NIGHT : DAY} at={v.hour} />{!w && !last && <StBar label={<W k="nightnoise">Noise</W>} n={v.noise} low={v.noise >= 50} word={v.noiseLine} />}</>}
      end={need ?? (b ? boardStrip(b) : v.worth !== undefined ? <>About <b>{money(v.worth)}</b> in your hands</> : undefined)} table={boardTable(b)}
      set={b ? <BoardSet v={v} busy={busy} go={(k) => void go(k)} /> : <>
        <StStreet hour={v.hour} of={12} men={w || met ? 0 : 1 + v.crew.length} seed={v.day + v.job} day={!v.dark} />
        {w && <StSeats hats label="Who’s coming" on={w.men.filter((m) => m.in).map((m) => m.id)} onPick={(id) => void go(`man:${id}`)} list={w.men.map((m) => ({ p: v.refs[m.id], name: <Hover className="plain-tip" tip={<><h5>{m.roles.join(', ') || 'No trade yet'}</h5><div>{typo(m.why)}</div></>}>{v.refs[m.id]?.first}</Hover>, note: m.word === 'yes' ? m.roles.join(', ') || 'no trade yet' : <span className={m.word === 'no' ? 'blood' : ''}>{m.word === 'maybe' ? 'might not come' : typo(m.why)}</span>, off: m.word === 'no' && !m.in }))} />}
        <StMet p={met} />
      </>}>
      {w && <Who v={v} go={(k) => void go(k)} />}
      {d && <>
        <StTold>{[d.title, d.text].filter(Boolean).join('\n\n')}</StTold>
        {met && <p className="ink2">{met.first} {met.last}. {d.past ? <><Hover tip="What you’ve done before is remembered, and it changes how this goes.">You’ve met.</Hover> {typo(d.past)}</> : 'You’ve never met.'}{d.wary && <span className="blood"> You’ve been to talk about it, and it went badly. You’re expected.</span>}</p>}
        {d.seen && <p className="ink2"><Hover tip="You went to look beforehand, so everything you try here has a better chance.">You knew about this one.</Hover></p>}
        {b && <BoardPage v={v} />}
        {opts.length > 0 && <StAnswers>{opts.map((o) => <StAnswer key={o.key} say={o.label} hint={o.hint} off={o.block} busy={busy} onPick={say(o.key)} price={o.odds ? { odds: o.odds } : undefined} />)}</StAnswers>}
      </>}
      {v.goods && <><StTold>{`${v.dark ? 'It’s all on the cellar floor.' : 'You’ve got it.'}\n\nIt’s worth about ${money(v.goods.worth)} to somebody.`}</StTold>
        <StAnswers>{v.goods.rows.map((x) => <StAnswer key={x.who} say={`${v.refs[x.who] ? `${v.refs[x.who].first} ${v.refs[x.who].last}` : 'Somebody'}, ${x.label.toLowerCase()}`} hint={x.line} off={x.block} busy={busy} onPick={say(`buyer:${x.who}`)} price={{ more: `${money(x.pays)} tonight` }} />)}
          <StAnswer say="Put it in the cellar" tip="It keeps in there until nobody is looking for it, and then it sells for more." hint="Under the coal. Nobody gets paid until it’s sold." busy={busy} onPick={say('sit')} /></StAnswers></>}
      {v.split && <><StTold>{v.split.crew ? 'Everybody’s looking at it, and then at you.' : 'It’s only you, and it.'}</StTold>
        {(v.split.tip || v.split.up) && <div>
          {v.split.tip && <Tick on={v.split.tip.on} set={say('tip')} say={`See that ${v.refs[v.split.tip.by]?.first ?? 'whoever told you'} gets ${v.split.tip.ask}`} hint={<><W k="told">Who told you</W> about it, and is waiting to hear.</>} />}
          {v.split.up && <Tick on={v.split.up.on} set={say('short')} say={`Tell ${v.refs[v.split.up.by]?.first ?? 'them'} that it was half as much`} hint={<>Their part comes out of what you say. <Hover tip="About one time in four somebody has done the sum already. Then they remember it.">They may know better.</Hover></>} />}</div>}
        <StAnswers>{(v.split.crew ? [['even', 'The same for everybody', 'Nobody complains, and nobody writes home about it.'], ['big', 'More for them', 'You take less. Good people hear about that, and come.'], ['small', 'More for you', 'It’s your job, and your neck. They’ll remember who counted it.']] : [['even', 'Go home', 'By the back way.']]).map(([k, l, hint]) => <StAnswer key={k} say={l} hint={hint} busy={busy} onPick={say(k)} />)}</StAnswers></>}
      {last && <><StTold>{[END[v.end ?? ''] ?? 'Morning', v.story].filter(Boolean).join('.\n\n')}</StTold>
        {(v.take > 0 || v.held) && <p>{v.held && !v.marks.some((m) => /gave you/.test(m)) ? <>Worth about <b>{money(v.take)}</b>, when it’s sold.</> : <>It came to <b>{money(v.take)}</b>.</>}</p>}
        {v.marks.map((m, i) => <StCame key={i}>{m}</StCame>)}</>}
      {!w && <StLog list={v.log} max={last ? 9 : 3} />}
    </Stage>
  );
}

/** What it comes to, which changes with everything that is chosen. */
const Odds = ({ w }: { w: NonNullable<V['who']> }) => (
  <p className="stg-comes"><b><Hover tip={w.notes.length ? <>{w.notes.map((n, i) => <div key={i}>{typo(n)}</div>)}</> : 'The way in, who comes, and how well you know the streets.'}>{cap(w.odds)}</Hover></b><span>{w.pay[1] <= 0 ? 'no money in it' : `${money(w.pay[0])} to ${money(w.pay[1])}`}</span><span><Hover tip={RISK_TIP}>risk</Hover>: {w.danger}</span></p>
);
/** Before anybody has gone: what is known, the way in, what the owners of the ground are told, and what care is taken. The men are in the set. */
function Who({ v, go }: { v: V; go: (k: string) => void }) {
  const w = v.who!, f = v.face;
  return <>
    {f && <StTold>{[f.line, f.how].filter(Boolean).join('\n\n')}</StTold>}
    {f && f.seen.length > 0 && <StCame label={<W k="scouting">What you know is coming</W>}>{f.seen.map((s) => <p key={s.title}><b>{typo(s.title)}</b>{s.id !== undefined && v.refs[s.id] && <>: {v.refs[s.id].first} {v.refs[s.id].last}</>}. {s.helps.length > 0 ? `You’d want somebody for ${s.helps.join(', or ')}.` : ''}</p>)}{f.more && <p className="small">There’s something else, and you haven’t seen it.</p>}</StCame>}
    {f && f.seen.length === 0 && f.more && <p className="blood">You haven’t been to look at it. Something is going to surprise you.</p>}
    <PickOne label="How it’s done" on={w.ways.find((a) => a.on)?.key} set={(k) => go(`way:${k}`)} list={w.ways.map((a) => ({ k: a.key, l: a.label, line: a.hint, off: a.block, end: a.cost ? money(a.cost) : undefined }))} />
    {w.roles.length > 0 && <p className="ink2">It wants {w.roles.map((r, i) => <span key={r.label}>{i ? ', ' : ''}<span className={r.missing ? 'blood' : ''}>{r.label}{r.missing ? ' (nobody yet)' : ''}</span></span>)}.</p>}
    {w.tell && <div className="stg-row"><span><W k="ground">What you tell {w.tell.them}</W></span><Seg label={`What you tell ${w.tell.them}`} on={w.tell.rows.find((a) => a.on)?.key} set={(k) => go(`tell:${k}`)} list={w.tell.rows.map((a) => ({ k: a.key, l: a.label, tip: <><div>{typo(a.hint)}</div>{a.tip && <div>{typo(a.tip)}</div>}</> }))} /></div>}
    {w.care.length > 0 && <div>{w.care.map((x) => <Tick key={x.key} on={x.on} off={x.off && x.hint} set={() => go(`care:${x.key}`)} say={<Hover tip={<div>{typo(x.hint)} It leaves the police with less to go on.</div>}>{x.label}</Hover>} end={[x.cost ? money(x.cost) : '', x.hours ? count(x.hours, 'more hour') : ''].filter(Boolean).join(' · ')} />)}</div>}
  </>;
}
