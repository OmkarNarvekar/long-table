// The Yard page while the player is doing time: the yard and who holds it, the thing he is trying to get done and the men it goes
// through, and who plays what when he would sooner not. `HourCard` is the hour itself, over the page, with the clock stopped.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { PenView } from '../../sim/pen/view';
import type { Role } from '../../sim/pen/people';
import type { CrewKey, Spot } from '../../sim/pen/types';
import { sim } from '../client';
import { Fold, Hover, PersonLink, useNav, useSpot } from '../components';
import { useQuery } from '../hooks';
import { CREW, PrisonCut, YardMap, type YardMan } from '../PenScene';
import { play } from '../sound';

type Tab = 'yard' | 'done' | 'out' | 'block' | 'time';
const keep: { tab: Tab } = { tab: 'yard' };
const send = (key: string) => sim.command<string>({ c: 'pen', key });
const Chip = ({ c }: { c: CrewKey }) => <i className="pen-chip" style={{ background: CREW[c] }} aria-hidden="true" />;
const Tip = ({ h, children, tip }: { h: string; tip: ReactNode; children?: ReactNode }) => <Hover tip={<><h5>{h}</h5><div>{tip}</div></>}>{children ?? h}</Hover>;

const CARTONS = 'Cigarettes are the money in here. Four will buy a man for a night, and two will turn the tower\'s head for ten minutes. The dice, the laundry and a line from outside bring them in.';
const KEYS = 'Hold three of the six places when the bell goes and it\'s your yard. You get more juice, more fear and three cartons, and it lasts about four months, or until you hold it again.';

export function PenPage({ v, block, rounds, facts }: { v: PenView; block: ReactNode; rounds: ReactNode; facts: ReactNode }) {
  const nav = useNav(), [tab, setTab] = useState<Tab>(keep.tab), [busy, setBusy] = useState(false); keep.tab = tab;
  const act = async (key: string) => { if (busy) return ''; setBusy(true); try { const r = await send(key); nav.refresh(); return r; } finally { setBusy(false); } };
  const live = v.fix && v.fix.phase !== 'done', mine = v.spots.filter((s) => s.held === 'me').length;
  const TABS: [Tab, string, string?][] = [['yard', 'The yard'], ['done', 'Get it done', live ? (v.fix!.phase === 'week' ? String(v.fix!.left) : '!') : undefined], ['out', 'Outside', v.out.minder?.canTell ? '!' : undefined], ['block', 'The block'], ['time', 'Autoplay']];
  useSpot(TABS.map(([k]) => k), setTab);
  return (
    <div className="pen">
      <div className="pen-stats">
        <span><Tip h="Cartons" tip={CARTONS} /> <b>{v.smokes}</b></span>
        <span><Tip h="Places" tip="The six places to stand in the yard. Each one you hold gives you something every month." /> <b>{mine} of 6</b></span>
        <span><Tip h="Chairs" tip="Three men can eat at your table. Nobody touches a man who does, so a chair is a thing you can give. Once it's given, it's gone until he has done what you asked." /> <b>{v.chairs.used} of {v.chairs.of}</b></span>
        {v.keys && <span><Tip h="You have the keys" tip={KEYS} /></span>}
        {v.rooms.map((r) => <span key={r.k}><Tip h={r.name} tip={`${r.tip}${r.half ? ' You share this one, so it pays you less.' : ''}`} /> <b>{r.half ? 'shared' : 'yours'}</b></span>)}
      </div>
      <nav className="corner-tabs" role="tablist" aria-label="The Yard">
        {TABS.map(([k, l, n]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}{n && <em>{n}</em>}</button>)}
      </nav>
      {v.hole && <p className="notice">You're in the hole. Nobody can get at you, and you can't get at anything.</p>}
      {tab === 'yard' && <YardTab v={v} act={act} busy={busy} />}
      {tab === 'done' && <DoneTab v={v} act={act} busy={busy} />}
      {tab === 'out' && <OutTab v={v} act={act} busy={busy} />}
      {tab === 'block' && block}
      {tab === 'time' && <><Auto v={v} act={act} busy={busy} />{facts}{rounds}</>}
    </div>
  );
}
interface P { v: PenView; act: (key: string) => Promise<string>; busy: boolean }

/** With nobody out there, each crew is drawn standing about at the places it holds. */
function standing(v: PenView): YardMan[] {
  let id = 0;
  return v.crews.flatMap((c) => { const his = v.spots.filter((s) => s.held === c.k); if (!his.length) return []; return [{ n: c.boss, back: undefined }, ...c.men].filter((m) => !m.back).map((m, i) => ({ id: id++, n: m.n, c: c.k, at: his[i % his.length].k, boss: i === 0, hurt: false })); });
}
function YardTab({ v, act, busy }: P) {
  const names = Object.fromEntries(v.crews.map((c) => [c.k, c.name])) as Record<CrewKey, string>;
  return (
    <div className="pen-two">
      <figure className="pen-fig"><YardMap men={standing(v)} spots={v.spots} names={names} />
        <figcaption>{v.keys ? 'It\'s your yard. For now.' : 'Four crews, six places, and one man with a rifle.'}</figcaption></figure>
      <div>
        <button className="act pen-go" disabled={!!v.walk || busy} onClick={() => act('walk')}><span className="l">Go out into the yard</span><span className="h">{v.walk ?? 'One hour, played ten minutes at a time. You can do this once a month without being asked.'}</span></button>
        <div className="tab-label"><span><Tip h="THE CREWS" tip="Every man in here stands with somebody. A crew with a grudge against you comes for your places, and in the end for you. Taking their places and their rooms makes it worse, and it fades a little every month." /></span></div>
        {v.crews.map((c) => (
          <div key={c.k} className="pen-crew"><Chip c={c.k} /><div>
            <b>{c.ref && c.k !== 'me' ? <><PersonLink p={c.ref} />'s men</> : c.name}</b>{c.mood && <span className={`small${c.hot >= 5 ? ' blood' : ' muted'}`}> {c.mood}{c.owed ? ', and you owe him one' : ''}</span>}
            <div className="small">{c.men.map((m, i) => <span key={i} className={m.back ? 'muted' : ''}>{i ? ', ' : ''}{m.ref ? <PersonLink p={m.ref} /> : m.n}{m.back ? ` (away until ${m.back})` : ''}</span>)}</div>
          </div></div>
        ))}
        <div className="tab-label"><span>THE PLACES</span></div>
        <div className="pen-places">{v.spots.map((s) => <span key={s.k}><Chip c={s.held ?? 'me'} /><Tip h={s.name.replace(/^./, (x) => x.toUpperCase())} tip={s.tip}>{s.name.replace(/^the /, '').replace(/^./, (x) => x.toUpperCase())}</Tip> <span className="muted small">{s.by}</span></span>)}</div>
        {v.log.length > 0 && <Fold id="pen-log" title="WHAT HAS HAPPENED" aside={v.log[0].d}>{v.log.map((l, i) => <div key={i} className="mem"><span className="small">{l.t}</span><span className="wt">{l.d}</span></div>)}</Fold>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- getting something done

function DoneTab({ v, act, busy }: P) {
  const f = v.fix, [sel, setSel] = useState<Role | undefined>(f?.need[0]), [said, setSaid] = useState<{ r: Role; t: string }>();
  const k = v.keepers.find((x) => x.role === sel), week = f?.phase === 'week', night = f?.phase === 'night' || f?.phase === 'end';
  // on a phone the picture is above the words: when it starts to move, he should be looking at it
  const fig = useRef<HTMLElement>(null), moving = f?.phase === 'night';
  useEffect(() => { if (moving) fig.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [moving]);
  const deal = async (r: Role, key: string) => { play('choose'); const t = await act(`deal:${r}:${key}`); setSaid({ r, t }); };
  return (
    <div className="pen-two">
      <figure className="pen-fig" ref={fig}><PrisonCut v={v} sel={sel} onPick={(r) => { setSel(r); setSaid(undefined); }} />
        <figcaption>{night ? (f!.at === 'stairs' ? 'It\'s on the stairs, and somebody has stopped it.' : 'It\'s moving.') : f && week ? 'The rooms with a gold edge are the ones that it has to go through.' : 'Tap a room to see who runs it.'}</figcaption></figure>
      <div aria-live="polite">
        {night && f && (
          <section className="pen-night">
            <div className="tab-label"><span>{f.title.toUpperCase()}</span><span>{f.phase === 'end' ? 'the end of it' : 'tonight'}</span></div>
            {f.out.map((t, i) => <p key={i} className="ink2">{t}</p>)}{f.lines.map((t, i) => <p key={`l${i}`} className="pen-say">{t}</p>)}
            <div className="actions">{f.opts.map((o) => <button key={o.key} className="act" disabled={!!o.block || busy} onClick={() => { play('choose'); act(`on:${o.key}`); }}><span className="l">{o.label}</span><span className="h">{o.block ?? o.hint}</span></button>)}</div>
          </section>
        )}
        {week && f && (
          <section>
            <div className="tab-label"><span>{f.title.toUpperCase()}</span><span>before {f.due}</span></div>
            <p>{f.news}</p>
            <p className="small"><Tip h="What it wins" tip="If every man it goes through does his part, you choose how to finish it: loudly, quietly, or by sharing it. Loud wins more and makes an enemy.">Wins</Tip> <b>{f.win}</b>. <Tip h="Days" tip="Each man you go to see takes a day, whatever you say to him. When the days run out you can still go ahead, but anybody you haven't squared may stop it.">Days left</Tip>: <span className="pen-days" aria-label={`${f.left}`}>{Array.from({ length: f.of }, (_, i) => <i key={i} className={i < f.left ? 'on' : ''} />)}</span></p>
            <ol className="pen-chain">{f.need.map((r) => { const x = v.keepers.find((q) => q.role === r)!; return <li key={r}><button className="plink" onClick={() => { setSel(r); setSaid(undefined); }}>{x.n}</button>, {x.room.toLowerCase()} <span className={`small ${x.stk === 'owes' || x.stk === 'friend' ? 'pen-good' : x.stk === 'scared' ? 'blood' : 'muted'}`}>{x.st ?? 'hasn\'t been squared'}</span></li>; })}</ol>
          </section>
        )}
        {!f || f.phase === 'done' ? (
          <section>
            {f && <><div className="tab-label"><span>{f.title.toUpperCase()}</span><span>{f.won ? 'done' : 'it went wrong'}</span></div><p className="pen-say">{f.lines[0]}</p></>}
            <div className="tab-label"><span><Tip h="WHAT YOU COULD DO" tip="Pick one, then go and see the men it has to go through. Each of them wants something, and some of them can settle what another one wants." /></span></div>
            {v.menu.length === 0 && <p className="muted">Nothing this month.</p>}
            <div className="actions">{v.menu.map((g) => <button key={g.k} className="act" disabled={v.hole || busy} onClick={() => act(`goal:${g.k}`)}><span className="l">{g.title}</span><span className="h">{g.win}. {g.pays}</span></button>)}</div>
          </section>
        ) : null}
        {k && !night && (
          <section className="pen-keeper">
            <div className="tab-label"><span>{k.room.toUpperCase()}</span><span>{k.st ?? ''}</span></div>
            <p><b>{k.n}</b>. {k.job}. <Tip h="What he's good for" tip={`Once he's with you, he ${k.does}. That can settle what somebody else wants.`}>He {k.does}</Tip>.</p>
            <p className="ink2">{k.look}</p>
            {week && said?.r === k.role && <p className="pen-say">{said.t}</p>}
            {k.want && <p>{k.want}</p>}
            {k.deals.length > 0 && <div className="actions">{k.deals.map((d) => <button key={d.key} className={`act${d.key === 'scare' ? ' hard' : ''}`} disabled={!!d.block || busy} onClick={() => deal(k.role, d.key)}><span className="l">{d.label}</span><span className="h">{d.block ?? d.hint}</span></button>)}</div>}
          </section>
        )}
        {week && <div className="actions pen-tonight"><button className="act current" disabled={busy} onClick={() => act('night')}><span className="l">Tonight's the night</span><span className="h">Send it through, with whoever you've got.</span></button><button className="act" disabled={busy} onClick={() => act('myway')}><span className="l">Do it the way you usually would</span><span className="h">You see who you'd normally see, and it plays itself.</span></button></div>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the other side of the wall

function OutTab({ v, act, busy }: P) {
  const o = v.out, m = o.minder;
  return (
    <div className="pen-two">
      <section>
        <div className="tab-label"><span><Tip h="YOUR CHAIR" tip="Somebody can mind your corner while you're in here. He sees the people who come to your table and he answers for your places, in his own way. The longer you're gone, the more of it he thinks of as his." /></span></div>
        {m ? (
          <>
            <p><PersonLink p={m.ref} /> is sitting in it.</p>
            <p className="small"><Tip h="How much of it is his" tip="It goes up every month, and faster with a greedy man. Give him the chair on visiting day and it comes down. If it's high on the day you get out, he may not want to stand up.">{m.word}</Tip>.</p>
            <div className="pen-own" role="img" aria-label={`${m.own} of 100`}><i style={{ width: `${m.own}%` }} /></div>
            <p className="small"><Tip h={m.way} tip={m.hint}>{m.told ? 'The way you told him to do it' : 'His own way of doing it'}</Tip>: <b>{m.way}</b></p>
            {m.canTell && <><p className="small">You've just seen each other. How should it be done?</p><div className="pen-men">{o.ways.map((w) => <button key={w.k} type="button" disabled={busy} onClick={() => act(`way:${w.k}`)}>{w.label}<small>{w.hint}</small></button>)}</div></>}
            {m.log.length > 0 && <><div className="tab-label"><span>WHAT YOU HEAR</span></div>{m.log.map((l, i) => <div key={i} className="mem"><span className="small">{l.t}</span><span className="wt">{l.d}</span></div>)}</>}
          </>
        ) : <p className="muted">It's empty. The people who were waiting for you are still waiting.</p>}
      </section>
      <section>
        <div className="tab-label"><span><Tip h="VISITING DAY" tip="It comes round about every two months, and there's one chair. Whoever you gave it to is who you'll find at the gate." /></span></div>
        <table className="pen-visits"><tbody>{o.visits.map((x) => <tr key={x.label}><td><Tip h={x.label} tip={x.tip} /></td><td>{x.n === 0 ? 'not yet' : x.n === 1 ? 'once' : x.n === 2 ? 'twice' : `${x.n} times`}</td></tr>)}</tbody></table>
        {o.home && o.missed >= 2 && <p className="blood small">{o.home}, has been sent home {o.missed === 2 ? 'twice' : `${o.missed} times`} running.</p>}
        <div className="tab-label"><span><Tip h="WHAT YOU'VE HEARD" tip="If somebody has told you what's coming, you see what every crew means to do for the first twenty minutes of your next hour in the yard." /></span></div>
        <p>{o.heard ? 'You know what they mean to do, the next time you go out.' : o.friend ? `${o.friend} hears things, and he'd tell you. Ask him when you're called out to the yard.` : 'Nothing. A friend among the guards, the orderlies or the chapel would tell you for nothing. Two cartons would ask somebody else.'}</p>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------- who plays what

function Auto({ v, act, busy }: P) {
  const M: [string, 'me' | 'auto', 'me' | 'auto', string][] = [
    ['Play it all', 'me', 'me', 'You do the business, and you go out into the yard yourself.'], ['Run the empire', 'me', 'auto', 'You do the business. The yard plays itself.'],
    ['Watch my back', 'auto', 'me', 'You play the yard. The business looks after itself.'], ['Do my time', 'auto', 'auto', 'It all plays itself, in your usual manner, and you read about it.'],
  ];
  const set = async (b: string, d: string) => { await act(`biz:${b}`); await act(`danger:${d}`); };
  return (
    <section>
      <div className="tab-label"><span><Tip h="WHO PLAYS IT" tip="Left to itself, it plays the way you usually are. It never kills anybody, informs, starts a war or goes over the wall." /></span></div>
      <div className="actions">{M.map(([l, b, d, h]) => <button key={l} className={`act${v.biz === b && v.danger === d ? ' current' : ''}`} aria-pressed={v.biz === b && v.danger === d} disabled={busy} onClick={() => set(b, d)}><span className="l">{l}</span><span className="h">{h}</span></button>)}</div>
      {v.danger === 'auto' && <label className="pen-wake"><input type="checkbox" checked={v.wake} onChange={() => act('wake')} /> Stop and ask me when my life's in it</label>}
    </section>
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
  return (
    <div className="veil pen-veil" role="dialog" aria-modal="true" aria-labelledby="hour-title">
      <div className="letter pen-hour">
        <div className="pen-hour-head">
          <h2 id="hour-title">{h.over ? 'The bell' : h.round === h.rounds ? 'Last ten minutes' : `Yard time, ${['the first', 'the second', 'the third', 'the fourth'][h.round - 1]} ten minutes`}</h2>
          <div className="pen-stats">
            <span><Tip h="Words" tip="You can do three things every ten minutes: send a man somewhere, push a crew off a place, or have a word with somebody. Standing still costs nothing." /> <span className="pen-days">{[0, 1, 2].map((i) => <i key={i} className={i < h.orders ? 'on' : ''} />)}</span></span>
            <span><Tip h="Places" tip={KEYS} /> <b>{h.holds}{h.holds >= 3 ? ', and that\'s the yard' : ' of 3'}</b></span>
            <span><Tip h="Cartons" tip={CARTONS} /> <b>{h.cartons}</b></span>
            <span><Tip h="The tower" tip="Every fight that somebody loses is a mark against the yard. On the second mark everybody is told to get down. On the third he fires, and whoever started it goes to the hole." /> <b>{h.blind ? 'looking away' : `${h.strikes} of 3`}</b></span>
          </div>
        </div>
        <div className="pen-two">
          <figure className="pen-fig"><YardMap men={h.men} spots={h.spots} names={h.names} intents={h.intents} hurtNext={h.hurtNext} sel={h.over ? undefined : sel} rush={rush} strikes={h.strikes} blind={h.blind} onMan={h.over ? undefined : (id) => setSel(sel === id ? undefined : id)} onSpot={h.over ? undefined : spot} />
            <figcaption className="pen-legend">{(['me', 'a', 'b', 'c'] as CrewKey[]).map((c) => <span key={c}><Chip c={c} />{h.names[c]}{h.pact === c ? ', with you' : ''}</span>)}</figcaption></figure>
          <div className="pen-side">
            {h.over ? (
              <>
                {h.log.map((e, i) => <p key={i} className={`pen-ev ${e.c ?? ''}`}>{e.t}</p>)}
                {h.over.text.map((t, i) => <p key={`o${i}`} className="pen-say">{t}</p>)}
                <button className="act current pen-go" disabled={busy} onClick={() => act('in')}><span className="l">Go in</span></button>
              </>
            ) : (
              <>
                {h.heard && <p className="small pen-good"><Tip h="You were told" tip="For the first twenty minutes you can see what every crew means to do, as you would from the bench.">You were told what's coming</Tip>.</p>}
                {h.league && <p className="small blood"><Tip h="They've made it up" tip="You've had the keys too long. These two crews have stopped fighting each other, and they're both looking at you. Turn either boss on somebody and it falls apart.">{h.league} are standing together</Tip>.</p>}
                {first && <p className="ink2">{h.why} The arrows are what they mean to do in the next ten minutes. Tap one of your men, then tap a place, and he'll walk there.</p>}
                {h.log.length > 0 && <div className="pen-log">{h.log.map((e, i) => <p key={i} className={`pen-ev ${e.c ?? ''}`}>{e.t}</p>)}</div>}
                <div className="tab-label"><span><Tip h="WHAT THEY MEAN TO DO" tip="From the bench you can see what every crew is up to. Without it you only see what is coming at you. It will happen exactly like this unless you do something about it. A man with as many friends beside him as there are men coming is left alone." /></span></div>
                {h.intents.length === 0 && <p className="muted">Nothing. Everybody is looking at the sky.</p>}
                {h.intents.map((i, j) => <p key={j} className={`pen-int${i.bad ? ' blood' : i.known ? '' : ' muted'}`}><Chip c={i.c} />{i.say}</p>)}
                <div className="pen-men" role="group" aria-label="Your men">{mine.map((m) => <button key={m.id} type="button" className={sel === m.id ? 'on' : ''} aria-pressed={sel === m.id} disabled={busy || h.orders < 1} onClick={() => setSel(sel === m.id ? undefined : m.id)}>{m.n}<small>{h.spots.find((s) => s.k === m.at)?.name}</small></button>)}</div>
                {man && <><p className="small">Where does {man === you ? 'the boss' : man.n} go?</p><div className="pen-men">{h.spots.filter((s) => s.k !== man.at).map((s) => <button key={s.k} type="button" onClick={() => spot(s.k)}>{s.name}<small>{s.held ? (s.held === 'me' ? 'yours' : h.names[s.held]) : 'nobody'}</small></button>)}</div></>}
                {!man && !h.options.some((o) => o.who) && <p className="muted small">Send yourself to where a boss is standing, and you can have a word with him.</p>}
                {!man && h.options.length > 0 && <div className="actions">{h.options.map((o) => <button key={o.id} className={`act${o.id.startsWith('push') ? ' hard' : ''}`} disabled={o.off || busy} onClick={() => act(`do:${o.id}`)}><span className="l">{o.who && <Chip c={o.who} />}{o.label}</span><span className="h">{o.who ? `To ${h.names[o.who].replace(/'s men$/, '')}. ` : ''}{o.hint}</span></button>)}</div>}
                <div className="pen-foot">
                  <p className={`pen-next${down.length ? ' blood' : ''}`} role="status">{down.length ? `As it stands, ${down.some((m) => m.boss) ? 'you go' : `${down.map((m) => m.n).join(' and ')} ${down.length === 1 ? 'goes' : 'go'}`} down.` : 'As it stands, none of yours gets hurt.'}</p>
                  <button className="act current" disabled={busy} onClick={pass}><span className="l">Let ten minutes go by</span></button>
                  <button className="act" disabled={busy || !h.undo} onClick={() => act('undo')}><span className="l">Take it back</span></button>
                  <button className="plink" disabled={busy} onClick={() => act('leaveit')}>Play the rest for me</button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
