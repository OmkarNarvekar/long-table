// The Yard page while the player is doing time. It is one prison: the yard and who holds it, the rooms and who runs them, his life on the
// other side of the wall, and his own time. `HourCard` is the hour itself, over the page, with the clock stopped.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { PenView } from '../../sim/pen/view';
import type { Role } from '../../sim/pen/people';
import type { CrewKey, Spot } from '../../sim/pen/types';
import type { YardView } from '../../sim/view3';
import type { BizView } from '../../sim/viewtypes';
import { sim } from '../client';
import { Fold, Hover, typo, useNav, useSpot } from '../components';
import { useQuery } from '../hooks';
import { CREW, PrisonCut, ROOM_OF, YardMap, type Where, type YardMan } from '../PenScene';
import { play } from '../sound';
import { Gauge, KV, Nothing, Notice, PageHead, Price, Section, Seg, Strip, Sub, Tabs } from '../kit';
import { Name, PersonRow } from '../people';
import { Answer, Answers, Foot, Sheet, Tick } from '../sheet';
import { Books, Cards, Everybody, Here, Mine, Rounds, TimeFacts } from './Rooms';
import { useWaitingTab } from './Desk';
import './yard.css';

type You = NonNullable<YardView['you']>;
type Tab = 'yard' | 'rooms' | 'out' | 'time';
const send = (key: string) => sim.command<string>({ c: 'pen', key });
const Chip = ({ c }: { c: CrewKey }) => <i className="pen-chip" style={{ background: CREW[c] }} aria-hidden="true" />;
const Tip = ({ h, children, tip }: { h: string; tip: ReactNode; children?: ReactNode }) => <Hover tip={<><h5>{typo(h)}</h5><div>{typeof tip === 'string' ? typo(tip) : tip}</div></>}>{children ?? h}</Hover>;
const Do = ({ label, hint, off, hard, days, on, go }: { label: string; hint?: string; off?: string; hard?: boolean; days?: number; on?: boolean; go: () => void }) => <button type="button" className={`act${hard ? ' hard' : ''}${on ? ' current' : ''}`} disabled={off !== undefined} onClick={go}><span className="l">{typo(label)}</span>{(off ?? hint) && <span className="h">{typo(off ?? hint!)}</span>}{!!days && off === undefined && <Price more={days === 1 ? '1 day' : `${days} days`} />}</button>;

const CARTONS = 'Cigarettes are the money in here. Four will buy a man for a night, and two will turn the tower\'s head for ten minutes. The dice, the laundry and a line from outside bring them in.';
const KEYS = 'Hold three of the six places when the bell goes and it\'s your yard. You get more juice, more fear and three cartons, and it lasts about four months, or until you hold it again.';
const step = (n: number, words: string[]) => words[Math.min(words.length - 1, Math.floor(n / (100.01 / words.length)))];

export interface PenProps { v?: PenView; you: You; line: ReactNode; kicker: string; act: (b: BizView) => Promise<unknown>; go: (sec: string) => Promise<unknown>; prisons: ReactNode; ours: ReactNode }
/** `v` is missing for somebody who is only waiting on a trial: he has the rooms, and no crew, no chairs and no yard of his own. */
export function PenPage({ v, you, line, kicker, act: inside, go, prisons, ours }: PenProps) {
  const nav = useNav(), [busy, setBusy] = useState(false), pl = you.place, live = !!v?.fix && v.fix.phase !== 'done';
  const [tab, setTab] = useWaitingTab<Tab>('pen', v ? 'yard' : 'rooms', 'rooms', live ? 1 : 0);
  const act = async (key: string) => { if (busy) return ''; setBusy(true); try { const r = await send(key); nav.refresh(); return r; } finally { setBusy(false); } };
  useSpot(['done', 'block'], () => setTab('rooms'));
  const p: P | undefined = v && { v, act, busy };
  return (
    <div className="pen">
      <PageHead title="The Yard" kicker={kicker} line={line} art="bars" tip="In here, juice is everything: who you are, who you know, and who’d hurt somebody for you. It’s earned by acts with something at stake, and it can be lost. Where you’re standing is where you can do things, and walking costs nothing."
        tabs={<Tabs label="The Yard" on={tab} set={setTab} list={[...(v ? [{ key: 'yard' as Tab, label: 'The yard' }] : []), { key: 'rooms', label: 'The rooms', n: live ? 1 : 0, soon: live && v!.fix!.left <= 2 }, ...(v ? [{ key: 'out' as Tab, label: 'Outside', n: v.out.minder?.canTell ? 1 : 0 }] : []), { key: 'time', label: 'Your time' }]} />} />
      {pl && <Strip items={[
        { k: 'Juice', v: pl.juiceWord, tip: <>Your standing inside. <span className="muted">{pl.juice} of 100.</span></> },
        { k: 'They’re afraid of you', v: step(pl.fear, ['not at all', 'a little', 'most of them', 'all of them']), tip: <>The more of it, the less likely a man is to try you. <span className="muted">{pl.fear} of 100.</span></> },
        { k: 'The guards', v: step(pl.scrut, ['look past you', 'look twice', 'watch you', 'follow you']), tone: pl.scrut >= 50 ? 'law' : undefined, tip: <>How closely you’re watched. <span className="muted">{pl.scrut} of 100.</span></> },
        { k: 'The block', v: pl.lock !== 'normal' ? pl.lock : step(pl.tension, ['quiet', 'restless', 'tight', 'about to go']), tone: pl.tension >= 75 || pl.lock !== 'normal' ? 'blood' : undefined, tip: <>How close the place is to boiling over. The higher it stands, the likelier the trouble and the sharper the guards. <span className="muted">{pl.tension} of 100.</span></> },
        v && { k: 'Cartons', v: v.smokes, tip: CARTONS }, v && { k: 'Chairs', v: `${v.chairs.used} of ${v.chairs.of}`, tip: 'Three men can eat at your table. Nobody touches a man who does, so a chair is a thing you can give. Once it’s given, it’s gone until he has done what you asked.' },
      ]} />}
      {(v?.hole || pl?.holeUntil) && <Notice>{`You’re in the hole${pl?.holeUntil ? ` until ${pl.holeUntil}` : ''}. Nobody can get at you, and you can’t get at anything.`}</Notice>}
      {pl && <Cards pl={pl} acts={you.actions} act={inside} />}
      {tab === 'yard' && p ? <YardTab {...p} you={you} inside={inside} go={go} /> : tab === 'out' && p ? <><OutTab {...p} />{ours}{prisons}</> : tab === 'time' ? (
        <div className="yd-two"><div>{p && <Auto {...p} />}<Rounds r={you.rounds} /></div><div><TimeFacts you={you} />{!v && <>{ours}{prisons}</>}</div></div>
      ) : <RoomsTab v={v} act={act} busy={busy} you={you} inside={inside} go={go} />}
    </div>
  );
}
interface P { v: PenView; act: (key: string) => Promise<string>; busy: boolean }

/** With nobody out there, each crew is drawn standing about at the places it holds. */
function standing(v: PenView): YardMan[] {
  let id = 0;
  return v.crews.flatMap((c) => { const his = v.spots.filter((s) => s.held === c.k); if (!his.length) return []; return [{ n: c.boss, back: undefined }, ...c.men].filter((m) => !m.back).map((m, i) => ({ id: id++, n: m.n, c: c.k, at: his[i % his.length].k, boss: i === 0, hurt: false })); });
}
function YardTab({ v, act, busy, you, inside, go }: P & { you: You; inside: (b: BizView) => Promise<unknown>; go: (sec: string) => Promise<unknown> }) {
  const names = Object.fromEntries(v.crews.map((c) => [c.k, c.name])) as Record<CrewKey, string>, mine = v.spots.filter((s) => s.held === 'me').length, pl = you.place, out = pl?.sections.find((s) => s.key === 'yard');
  return (
    <div className="pen-two">
      <figure className="pen-fig"><YardMap men={standing(v)} spots={v.spots} names={names} />
        <figcaption>{v.keys ? <><Tip h="You have the keys" tip={KEYS}>It’s your yard</Tip>. For now.</> : 'Four crews, six places, and one man with a rifle.'}</figcaption></figure>
      <div>
        <Do label="Go out for the hour" hint="Played ten minutes at a time. You can do this once a month without being asked." off={v.walk ?? (busy ? '' : undefined)} go={() => void act('walk')} />
        <Section title="The crews" tip="Every man in here stands with somebody. A crew with a grudge against you comes for your places, and in the end for you. Taking their places and their rooms makes it worse, and it fades a little every month." aside={`${mine} of the 6 places yours`}>
          {v.crews.map((c) => { const his = v.spots.filter((s) => s.held === c.k); return (
            <div key={c.k} className="yd-crew"><Chip c={c.k} /><div>
              <b>{c.ref && c.k !== 'me' ? <><Name p={c.ref} />’s men</> : c.name}</b>{c.mood && <span className={c.hot >= 5 ? 'blood' : 'ink2'}> {typo(c.mood.replace(c.boss, '').trim())}{c.owed ? ', and you owe him one' : ''}</span>}
              <p>{c.men.length ? <>With {c.k === 'me' ? 'you' : 'him'}: {c.men.map((m, i) => <span key={i} className={m.back ? 'muted' : ''}>{i ? ', ' : ''}{m.ref ? <Name p={m.ref} quiet /> : m.n}{m.back ? ` (away until ${m.back})` : ''}</span>)}. </> : ''}{his.length ? <>{his.length === 1 ? 'Holds ' : 'Hold '}{his.map((s, i) => <span key={s.k}>{i ? ', ' : ''}<Tip h={s.name.replace(/^./, (x) => x.toUpperCase())} tip={s.tip}>{s.name}</Tip></span>)}.</> : 'No place in the yard.'}</p>
            </div></div>); })}
          {v.spots.some((s) => !s.held) && <p className="yd-line">Nobody’s: {v.spots.filter((s) => !s.held).map((s, i) => <span key={s.k}>{i ? ', ' : ''}<Tip h={s.name.replace(/^./, (x) => x.toUpperCase())} tip={s.tip}>{s.name}</Tip></span>)}.</p>}
        </Section>
        {pl && out && !out.you && (<Section title="Over by the wall"><p className="yd-line">You’re indoors. {!out.shut && !pl.holeUntil && <button type="button" className="plink" onClick={() => void go('yard')}>Walk out there</button>}</p></Section>)}
      </div>
      <div className="yd-all">
        {pl && out?.you && <Here you={you} act={inside} />}
        {v.log.length > 0 && <Fold id="pen-log" title="What has happened" aside={v.log[0].d} shut><ul className="dp-dated">{v.log.map((l, i) => <li key={i}><span>{typo(l.t)}</span><time>{l.d}</time></li>)}</ul></Fold>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the rooms, and what has to go through them

function RoomsTab({ v, act, busy, you, inside, go }: Omit<P, 'v'> & { v?: PenView; you: You; inside: (b: BizView) => Promise<unknown>; go: (sec: string) => Promise<unknown> }) {
  const pl = you.place, f = v?.fix, at = pl?.sections.find((s) => s.you)?.key, live = !!f && f.phase !== 'done';
  const [sel, setSel] = useState<Where | undefined>(() => (live ? f!.need[0] : at ? ROOM_OF[at] : undefined)), [said, setSaid] = useState<{ r: Where; t: string }>();
  const k = v?.keepers.find((x) => x.role === sel), week = f?.phase === 'week', night = f?.phase === 'night' || f?.phase === 'end', sec = pl?.sections.find((s) => ROOM_OF[s.key] === sel && !(v && s.key === 'yard')), can = (s?: { shut: boolean; key: string }) => !!s && !s.shut && s.key !== 'hole' && !pl?.holeUntil;
  // on a phone the picture is above the words: when it starts to move, he should be looking at it
  const fig = useRef<HTMLElement>(null), moving = f?.phase === 'night';
  useEffect(() => { if (moving) fig.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [moving]);
  const deal = async (r: Role, key: string) => { play('choose'); const t = await act(`deal:${r}:${key}`); setSaid({ r, t }); };
  const pick = (w: Where) => { setSel(w); setSaid(undefined); const s = pl?.sections.find((x) => ROOM_OF[x.key] === w); if (can(s) && !s!.you) void go(s!.key); };
  const others = pl?.sections.filter((s) => s.key !== 'hole' && (!v || s.key !== 'yard')) ?? [];
  return (
    <>
      <div className={v ? 'pen-two' : ''}>
        {v ? <figure className="pen-fig" ref={fig}><PrisonCut v={v} pl={pl} sel={sel} onPick={pick} />
          <figcaption>{night ? (f!.at === 'stairs' ? 'It’s on the stairs, and somebody has stopped it.' : 'It’s moving.') : week ? 'It has to go through the rooms with a brass edge.' : 'Every room has somebody who runs it.'}</figcaption></figure>
          : <Seg label="Where you are" on={at} set={(key) => { setSel(ROOM_OF[key]); void go(key); }} list={others.map((s) => ({ k: s.key, l: s.name.replace(/^The /, ''), tip: s.blurb, off: s.shut ? 'It’s shut.' : pl?.holeUntil ? 'You’re in the hole.' : undefined }))} />}
        <div aria-live="polite">
          {night && f && <Section title={f.title} aside={f.phase === 'end' ? 'the end of it' : 'tonight'}>
            {f.out.map((t, i) => <p key={i} className="ink2">{typo(t)}</p>)}{f.lines.map((t, i) => <p key={`l${i}`} className="pen-say">{typo(t)}</p>)}
            <div className="choices">{f.opts.map((o) => <Do key={o.key} label={o.label} hint={o.hint} off={o.block ?? (busy ? '' : undefined)} go={() => { play('choose'); void act(`on:${o.key}`); }} />)}</div>
          </Section>}
          {week && f && <Section title={f.title} aside={`before ${f.due}`}>
            <p className="yd-line">{typo(f.news)}</p>
            <p className="yd-line"><Tip h="What it wins" tip="If every man it goes through does his part, you choose how to finish it: loudly, quietly, or by sharing it. Loud wins more and makes an enemy.">Wins</Tip> {typo(f.win.replace(/^The /, 'the '))}. <Tip h="Days" tip="Each man you go to see takes a day, whatever you say to him. When the days run out you can still go ahead, but anybody you haven’t squared may stop it.">Days left</Tip>: <span className="pen-days" role="img" aria-label={`${f.left} of ${f.of}`}>{Array.from({ length: f.of }, (_, i) => <i key={i} className={i < f.left ? 'on' : ''} />)}</span></p>
            <ol className="yd-chain">{f.need.map((r) => { const x = v!.keepers.find((q) => q.role === r)!; return <li key={r}><button type="button" aria-pressed={sel === r} onClick={() => pick(r)}><b>{x.n}</b> {typo(x.room.toLowerCase())}<span className={x.stk === 'scared' ? 'blood' : x.stk === 'owes' || x.stk === 'friend' ? 'good' : ''}>{typo(x.st ?? 'not squared')}</span></button></li>; })}</ol>
            <div className="yd-tonight"><Do label="Tonight’s the night" hint="Send it through, with whoever you’ve got." off={busy ? '' : undefined} go={() => void act('night')} /><Do label="Do it the way you usually would" hint="You see who you’d normally see, and it plays itself." off={busy ? '' : undefined} go={() => void act('myway')} /></div>
          </Section>}
          {f?.phase === 'done' && <Section title={f.title} aside={f.won ? 'done' : 'it went wrong'}><p className="pen-say">{typo(f.lines[0])}</p></Section>}
          {!night && k && <Section title={k.room} aside={k.st}>
            <p className="yd-line"><b>{k.n}</b>. {typo(k.job)}. <Tip h="What he’s good for" tip={`Once he’s with you, he ${k.does}. That can settle what somebody else wants.`}>He {typo(k.does)}</Tip>.</p>
            <p className="yd-line ink2">{typo(k.look)}</p>
            {week && said?.r === k.role && <p className="pen-say">{typo(said.t)}</p>}
            {k.want && <p className="yd-line">{typo(k.want)}</p>}
            {k.deals.length > 0 && <div className="choices">{k.deals.map((d) => <Do key={d.key} label={d.label} hint={d.hint} hard={d.key === 'scare'} days={1} off={d.block ?? (busy ? '' : undefined)} go={() => void deal(k.role, d.key)} />)}</div>}
          </Section>}
          {!night && sel && k && !sec && <Nothing>There’s nothing else for you to do in there.</Nothing>}
          {!night && sec && !sec.you && !can(sec) && <Nothing>{`${sec.name} is shut.`}</Nothing>}
          {v && !live && <Section title="What you could get done" tip="Choose one, then go and see the men it has to go through. Each of them wants something, and some of them can settle what another one wants." id="pen.done">
            {v.menu.length === 0 && <Nothing>Nothing this month.</Nothing>}
            <div className="choices">{v.menu.map((g) => <Do key={g.k} label={g.title} hint={`${g.win}. ${g.pays}`} off={v.hole ? 'You’re in the hole.' : busy ? '' : undefined} go={() => void act(`goal:${g.k}`)} />)}</div>
          </Section>}
          {v && v.rooms.length > 0 && <Section title="What you run">{v.rooms.map((r) => <p key={r.k} className="yd-line yours"><Tip h={r.name} tip={`${r.tip}${r.half ? ' You share this one, so it pays you less.' : ''}`} />{r.half ? ', shared' : ''}</p>)}</Section>}
        </div>
      </div>
      {!night && pl && (sec?.you || (!v && !sec)) && <Here you={you} act={inside} />}
      {pl && <><Mine pl={pl} /><Books pl={pl} /><Everybody you={you} /></>}
    </>
  );
}

// ---------------------------------------------------------------- the other side of the wall

function OutTab({ v, act, busy }: P) {
  const o = v.out, m = o.minder, [way, setWay] = useState<string>();
  return (
    <div className="yd-two">
      <Section title="Your chair" tip="Somebody can mind your corner while you’re in here. He sees the people who come to your table and he answers for your places, in his own way. The longer you’re gone, the more of it he thinks of as his.">
        {m ? (
          <>
            <PersonRow p={m.ref} line={<>Sitting in it. <Tip h={m.way} tip={m.hint}>{m.told ? 'Told to do it' : 'Does it'}: {typo(m.way.toLowerCase())}</Tip>.</>} />
            <Gauge label="How much of it he thinks is his" n={m.own} word={m.word} tone={m.own >= 60 ? 'blood' : undefined} tip="It goes up every month, and faster with a greedy man. Give him the chair on visiting day and it comes down. If it’s high on the day you get out, he may not want to stand up." />
            {m.canTell && <><Sub>You’ve just seen each other. How should it be done?</Sub><div className="choices">{o.ways.map((w) => <Do key={w.k} label={w.label} hint={w.hint} on={way === w.k} off={busy ? '' : undefined} go={() => { setWay(w.k); void act(`way:${w.k}`); }} />)}</div></>}
            {m.log.length > 0 && <><Sub>What you hear</Sub><ul className="dp-dated">{m.log.map((l, i) => <li key={i}><span>{typo(l.t)}</span><time>{l.d}</time></li>)}</ul></>}
          </>
        ) : <Nothing>It’s empty. The people who were waiting for you are still waiting.</Nothing>}
      </Section>
      <Section title="Visiting day" tip="It comes round about every two months, and there’s one chair. Whoever you gave it to is who you’ll find at the gate.">
        <KV rows={o.visits.map((x) => ({ k: <Tip h={x.label} tip={x.tip} />, v: x.n === 0 ? 'Not yet' : x.n === 1 ? 'Once' : x.n === 2 ? 'Twice' : `${x.n} times` }))} />
        {o.home && o.missed >= 2 && <p className="yd-line blood">{typo(o.home)} {o.missed === 2 ? 'has been sent home twice' : `has been sent home ${o.missed} times`} running.</p>}
        <Sub tip="If somebody has told you what’s coming, you see what every crew means to do for the first twenty minutes of your next hour in the yard.">What you’ve heard</Sub>
        <p className="yd-line">{typo(o.heard ? 'You know what they mean to do, the next time you go out.' : o.friend ? `${o.friend} hears things, and he’d tell you. Ask him when you’re called out to the yard.` : 'Nothing. A friend among the guards, the orderlies or the chapel would tell you for nothing. Two cartons would ask somebody else.')}</p>
      </Section>
    </div>
  );
}

// ---------------------------------------------------------------- who plays what

type Way = 'all' | 'biz' | 'back' | 'none';
const WAYS: { k: Way; l: string; tip: string; biz: 'me' | 'auto'; danger: 'me' | 'auto' }[] = [
  { k: 'all', l: 'Everything', tip: 'You do the business, and you go out into the yard yourself.', biz: 'me', danger: 'me' }, { k: 'biz', l: 'The business', tip: 'You do the business. The yard looks after itself.', biz: 'me', danger: 'auto' },
  { k: 'back', l: 'The yard', tip: 'You go out into the yard. The business looks after itself.', biz: 'auto', danger: 'me' }, { k: 'none', l: 'Nothing', tip: 'All of it goes the way you usually are, and you read about it.', biz: 'auto', danger: 'auto' },
];
function Auto({ v, act, busy }: P) {
  const on = WAYS.find((x) => x.biz === v.biz && x.danger === v.danger)!;
  return (
    <Section title="What you see to yourself" tip="Whatever you leave goes the way you usually are. It never kills anybody, informs, starts a war or goes over the wall.">
      <Seg label="What you see to yourself" on={on.k} busy={busy} set={(k) => { const w = WAYS.find((x) => x.k === k)!; void act(`biz:${w.biz}`).then(() => act(`danger:${w.danger}`)); }} list={WAYS} />
      <p className="yd-line">{on.tip}</p>
      {v.danger === 'auto' && <Tick on={v.wake} set={() => void act('wake')} say="Stop and ask when your life’s in it" />}
    </Section>
  );
}

// ---------------------------------------------------------------- the hour

export function HourCard() {
  const nav = useNav(), v = useQuery<PenView>({ q: 'pen' }), h = v?.hour, [sel, setSel] = useState<number>(), [rush, setRush] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { if (h && sel !== undefined && !h.men.some((m) => m.id === sel && !m.hurt)) setSel(undefined); }, [h, sel]);
  if (!v || !h) return null;
  const act = async (key: string) => { if (busy) return; setBusy(true); try { play('choose'); const r = await send(key); if (r) nav.toast(r); nav.refresh(); } finally { setBusy(false); } };
  const pass = async () => {
    if (busy) return; setSel(undefined);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && h.intents.length) { setBusy(true); setRush(true); await new Promise((r) => window.setTimeout(r, 620)); setBusy(false); }
    setBusy(true); try { await send('pass'); nav.refresh(); await new Promise((r) => window.setTimeout(r, 60)); } finally { setRush(false); setBusy(false); }
  };
  const mine = h.men.filter((m) => m.c === 'me' && !m.hurt && m.at !== 'gone'), man = h.men.find((m) => m.id === sel), you = h.men.find((m) => m.c === 'me' && m.boss)!;
  const spot = (k: Spot) => { if (sel === undefined || h.over || man?.at === k) return; const id = sel; setSel(undefined); act(`send:${id}:${k}`); };
  const down = h.hurtNext.map((id) => h.men.find((m) => m.id === id)!).filter((m) => m.c === 'me'), first = h.round === 1 && h.orders === 3 && !h.over;
  const name = (c: CrewKey) => h.names[c].replace(/'s men$/, ''), cap = (t: string) => t.replace(/^./, (x) => x.toUpperCase());
  const says = down.length ? `As it stands, ${down.some((m) => m.boss) ? 'you go' : `${down.map((m) => m.n).join(' and ')} ${down.length === 1 ? 'goes' : 'go'}`} down.` : 'As it stands, none of yours gets hurt.';
  return (
    <Sheet size="l" className="hour" owed tall kicker="The yard" title={h.over ? 'The bell' : h.round === h.rounds ? 'The last ten minutes' : `The ${['first', 'second', 'third', 'fourth'][h.round - 1]} ten minutes`}
      foot={h.over ? <Foot><button type="button" className="btn primary" autoFocus disabled={busy} onClick={() => act('in')}>Go in</button></Foot> : (
        <Foot say={<span role="status" className={down.length ? 'blood' : ''}>{says}</span>} quiet={<><button type="button" className="plink" disabled={busy} onClick={() => act('leaveit')}>Let it play out</button><button type="button" className="btn" disabled={busy || !h.undo} onClick={() => act('undo')}>Take it back</button></>}>
          <button type="button" className="btn primary" disabled={busy} onClick={pass}>Let ten minutes go by</button>
        </Foot>
      )}>
      <div className="hour-map">
        <YardMap men={h.men} spots={h.spots} names={h.names} intents={h.intents} hurtNext={h.hurtNext} sel={h.over ? undefined : sel} rush={rush} strikes={h.strikes} blind={h.blind} onMan={h.over ? undefined : (id) => setSel(sel === id ? undefined : id)} onSpot={h.over ? undefined : spot} />
        <p className="hour-crews">{(['me', 'a', 'b', 'c'] as CrewKey[]).map((c) => <span key={c}><Chip c={c} />{h.names[c]}{h.pact === c ? ', with you' : ''}</span>)}</p>
        <Strip items={[
          { k: 'Words', tip: 'You can do three things every ten minutes: send a man somewhere, push a crew off a place, or have a word with somebody. Standing still costs nothing.', v: <span className="pen-days" role="img" aria-label={`${h.orders} of 3 left`}>{[0, 1, 2].map((i) => <i key={i} className={i < h.orders ? 'on' : ''} />)}</span> },
          { k: 'Places', tip: KEYS, v: `${h.holds} of 3`, word: h.holds >= 3 ? 'it’s your yard' : undefined },
          { k: 'Cartons', tip: CARTONS, v: h.cartons },
          { k: 'The tower', tip: 'Every fight that somebody loses is a mark against the yard. On the second mark everybody is told to get down. On the third he fires, and whoever started it goes to the hole.', v: h.blind ? 'looking away' : `${h.strikes} of 3`, tone: !h.blind && h.strikes >= 2 ? 'blood' : undefined },
        ]} />
      </div>
      <div className="hour-side">
        {h.over ? <>{h.log.map((e, i) => <p key={i} className={`pen-ev ${e.c ?? ''}`}>{typo(e.t)}</p>)}{h.over.text.map((t, i) => <p key={`o${i}`} className="hour-end">{typo(t)}</p>)}</> : (
          <>
            {h.heard && <p className="small"><Tip h="You were told" tip="For the first twenty minutes you can see what every crew means to do, as you would from the bench.">You were told what’s coming</Tip>.</p>}
            {h.league && <p className="small blood"><Tip h="They've made it up" tip="You've had the keys too long. These two crews have stopped fighting each other, and they're both looking at you. Turn either boss on somebody and it falls apart.">{h.league} are standing together</Tip>.</p>}
            {first && <p className="ink2">{typo(h.why)} The arrows are what they mean to do in the next ten minutes. Choose one of your men, then a place, and he’ll walk there.</p>}
            {h.log.map((e, i) => <p key={i} className={`pen-ev ${e.c ?? ''}`}>{typo(e.t)}</p>)}
            <Sub tip="From the bench you can see what every crew is up to. Without it you only see what is coming at you. It will happen exactly like this unless you do something about it. A man with as many friends beside him as there are men coming is left alone.">What they mean to do</Sub>
            {!h.intents.length && <p className="ink2">Nothing. Everybody is looking at the sky.</p>}
            {h.intents.map((i, j) => <p key={j} className={`pen-int${i.bad ? ' blood' : ''}`}><Chip c={i.c} />{typo(i.say)}</p>)}
            <Sub aside={man && <button type="button" className="plink" onClick={() => setSel(undefined)}>Somebody else</button>}>{man ? `Where ${man === you ? 'you go' : `${man.n} goes`}` : 'Your men'}</Sub>
            <div className="hour-pick" role="group" aria-label={man ? 'Where to' : 'Your men'}>
              {man ? h.spots.filter((s) => s.k !== man.at).map((s) => <button key={s.k} type="button" className="btn" disabled={busy} onClick={() => spot(s.k)}><Hover className="plain-tip" tip={<><h5>{cap(s.name)}</h5><div>{typo(s.tip)}</div></>}>{cap(s.name.replace(/^the /, ''))}</Hover><small>{s.held ? (s.held === 'me' ? 'yours' : name(s.held)) : 'nobody’s'}</small></button>)
                : mine.map((m) => <button key={m.id} type="button" className="btn" disabled={busy || h.orders < 1} onClick={() => setSel(m.id)}>{m === you ? 'You' : m.n}<small>{typo(h.spots.find((s) => s.k === m.at)?.name ?? '')}</small></button>)}
            </div>
            {!man && h.options.length > 0 && <Answers label="What you could do">{h.options.map((o) => <Answer key={o.id} say={<>{o.who && <Chip c={o.who} />}{typo(o.label)}{o.who && <i> to {name(o.who)}</i>}</>} hint={o.hint} off={o.off || undefined} busy={busy} onPick={() => void act(`do:${o.id}`)} />)}</Answers>}
            {!man && !h.options.some((o) => o.who) && <p className="ink2 small">Send yourself to where a boss is standing, and you can have a word with him.</p>}
          </>
        )}
      </div>
    </Sheet>
  );
}
