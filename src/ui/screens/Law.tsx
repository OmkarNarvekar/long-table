// The Department: how much trouble he's in and what can be done about it, and the police themselves. The second edition's page
// (v2/Law.tsx) is made of the same parts under three tabs. The first edition has them one under another.
import { useState, type ReactNode } from 'react';
import type { CaseRow, LawView, PrecautionView } from '../../sim/view3';
import type { CoolOffer } from '../../sim/coolheat';
import type { ChainView } from '../../sim/chainview';
import type { ForceView } from '../../sim/force/view';
import { Fold, Hover, Linked, Loading, money, T, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { KV, Nothing, Notice, PageHead, Section, Strip, Sub, type Fact } from '../kit';
import { Face, fullName, Name, Names, PersonRow, PickPeople } from '../people';
import { chanceOf, Tick } from '../sheet';
import { Deeds, type Deed } from './house/Deeds';
import { Choices, deskId, Desks } from './Desk';
import './law.css';

export { Choices, Desk } from './Desk';

const first = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const cap1 = first;
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
export interface Cause { k: string; n: number; word: string; tip: ReactNode }

/** One stair, five steps, and he is on one of them. What has put him there is named under it, the loudest first. */
export function Ladder({ f, v, more = [], rows }: { f: ForceView; v: LawView; more?: Cause[]; rows?: Fact[] }) {
  const s = f.stand; if (!s) return null;
  const causes: Cause[] = [
    { k: 'your own name', n: v.heat, word: v.heatWord, tip: 'How much the law is looking at you, and not at the rest of them.' }, ...more,
    { k: 'the papers', n: v.outrage, word: v.outrageWord, tip: 'How loud the city is about the killing. When it’s furious, every killing is front-page news.' },
  ].filter((x) => x.n >= 20).sort((a, b) => b.n - a.n);
  return (
    <div className={`dp-ladder${s.rung >= 3 ? ' high' : ''}`}>
      <div className="dp-stair" role="img" aria-label={`${s.rungs[s.rung]}: step ${s.rung + 1} of ${s.rungs.length}`}>{s.rungs.map((r, i) => <span key={r} className={i === s.rung ? 'on' : i < s.rung ? 'past' : ''}><i style={{ height: 24 + i * 32 }} /><b>{r}</b></span>)}</div>
      <div>
        <p>{typo(s.line)}</p>
        {(s.calm || s.sore) && <p className="ink2">{typo(`${s.calm}${s.sore ? ` ${s.sore}` : ''}`)}</p>}
        <p className="ink2">{causes.length ? <>What they’ve heard is {causes.map((c, i) => <span key={c.k}>{i === 0 ? '' : i === causes.length - 1 ? ' and ' : ', '}<Hover tip={<><h5>{typo(c.k.charAt(0).toUpperCase() + c.k.slice(1))}</h5><div>{typo(c.word.charAt(0).toUpperCase() + c.word.slice(1)).replace(/[.]?$/, '.')} {typo(c.tip as string)} <span className="muted">{Math.round(c.n)} of 100.</span></div></>}>{typo(c.k)}</Hover></span>)}.</> : 'Nothing much has been heard of you.'}</p>
        {rows && <KV rows={rows} />}
      </div>
    </div>
  );
}

const Case = ({ c }: { c: CaseRow }) => (
  <article className={`dp-case${c.you ? ' you' : ''}`}>
    <header><h3>{typo(c.agency)}{c.enterprise && <span className="tag">the whole family in one case</span>}</h3><span>{c.phase}, since {c.started}</span></header>
    <p>{typo(first(/[.?!]$/.test(c.why.trim()) ? c.why : `${c.why}.`))}{c.lead && <> <Name p={c.lead} /> leads it.</>}</p>
    {c.targets.length > 0 && <p>They’re looking at <Names list={c.targets} max={6} />.</p>}
    <p className="ink2">{c.sources ? `${many(c.sources, 'person', 'people')} talking to them` : 'Nobody is talking to them yet'}{c.wiretap ? `. ${typo(c.wiretap)}` : ''}{c.trial ? `. The trial is in ${c.trial}` : ''}.</p>
    {c.strength && <p className="blood">{typo(c.strength)}</p>}
    {c.defendants.map((d) => <p key={d.ref.id} className="dp-def"><span><Name p={d.ref} />, {typo(d.charge)}</span>{d.verdict && <b>{d.verdict}{d.years ? `, ${many(d.years, 'year')}` : ''}</b>}</p>)}
  </article>
);
export function Files({ v }: { v: LawView }) {
  const him = v.cases.some((c) => c.you);
  return (
    <Section title="Open files" id="dept.files" aside={v.cases.length || undefined}>
      {(v.reform || v.fed) && <Notice tone="law">{[v.reform, v.fed].filter(Boolean).join(' ')}</Notice>}
      {v.cases.length ? <div className={`dp-cases${him ? '' : ' far'}`}>{v.cases.map((c) => <Case key={c.id} c={c} />)}</div> : <Nothing>No investigation that your people know about.</Nothing>}
    </Section>
  );
}

/** Whose word it was: the man his orders go through, who could name him, and how far up they have asked. */
export function Chain({ v }: { v: ChainView }) {
  const nav = useNav(), [picking, setPicking] = useState(false);
  const hand = async (id?: number) => { const r = await sim.command<string>({ c: 'hand', id }); setPicking(false); if (r) nav.toast(r); nav.refresh(); };
  if (!v.rank && !v.names.length && !v.you.length && !v.trails.length && !v.carrying && !v.carries.length) return null;
  const asking = v.trails.filter((t) => !t.over).length;
  return (
    <Fold id="dept.chain" title="Whose word" tone={asking ? 'blood' : undefined} shut={!asking} aside={asking ? 'they’re asking' : v.names.length ? `${v.names.length} could name you` : 'nobody could name you'}>
      {v.trails.map((t, i) => (
        <div key={i} className={`dp-trail${t.over ? ' over' : ''}`}>
          <h3><T k="chain">Up the chain</T>: {typo(t.what)}</h3>
          <div>{t.path.map((p, k) => <span key={p.ref.id}>{k > 0 && <i>told by</i>}<Face p={p.ref} size="s" name={p.you ? 'You' : 'last'} mark={p.spoke ? 'talked' : undefined} /></span>)}</div>
          <p>{typo(t.line)}</p>
        </div>
      ))}
      {v.rank && <>
        <Sub aside={<>{v.hand && <button type="button" className="plink" onClick={() => void hand()}>Do without</button>}{v.could.length > 0 && <button type="button" className="plink" aria-expanded={picking} onClick={() => setPicking(!picking)}>{picking ? 'Leave it' : v.hand ? 'Change' : 'Name one'}</button>}</>}><T k="righthand">Right hand</T></Sub>
        {v.hand ? <PersonRow p={v.hand.ref} line={<>Since {v.hand.since}. <T k="muddle">{v.hand.muddle} in 100 passed on wrong</T>.</>} /> : !picking && <Nothing>{`Nobody. You give your orders yourself. ${v.want ?? ''}`}</Nothing>}
        {picking && <PickPeople label="Right hand" list={v.could.map((p) => ({ p: p.ref, line: p.note.charAt(0).toUpperCase() + p.note.slice(1) }))} on={v.hand?.ref.id} onPick={(id) => void hand(id)} />}
      </>}
      {v.carrying && <p className="dp-say">You carry the word of <Name p={v.carrying} />. You’re the <T k="righthand">right hand</T>.</p>}
      {v.names.length > 0 && <><Sub><T k="cannameyou">Who can name you</T></Sub>{v.names.map((r) => <PersonRow key={r.ref.id} p={r.ref} note={r.note} line={r.list} end={r.word} tone={r.bad ? 'blood' : undefined} />)}</>}
      {v.you.length > 0 && <><Sub tip="The people who gave you the word for something. If the law ever turns you, these are the names they want.">Whom you can name</Sub>{v.you.map((r) => <PersonRow key={r.ref.id} p={r.ref} line={r.list} />)}</>}
      {v.carries.length > 0 && <><Sub><T k="carrying">Doing your years</T></Sub>{v.carries.map((r) => <PersonRow key={r.ref.id} p={r.ref} line={`${r.what}, until ${r.until}`} end={`${money(r.pay)} a month${r.missed ? `, ${r.missed} missed` : ''}`} tone={r.missed ? 'blood' : undefined} />)}</>}
    </Fold>
  );
}

/** What makes them look away now, and is paid once. A place or a street is chosen after what is done to it. */
export function Cooling({ v }: { v: LawView }) {
  const nav = useNav(), cool = async (x: CoolOffer, title: string) => { const r = await sim.command<string>({ c: 'cool', key: x.key, target: x.target }); nav.refresh(); if (r) nav.letter({ title, text: r, art: x.key === 'trip' ? 'piers' : 'envelope', stamp: 'THE DEPARTMENT' }); };
  const live = v.cool.filter((x) => x.enabled || !/cool enough/.test(x.reason ?? '')), keys = [...new Set(live.map((x) => x.key))];
  const ONE: Record<string, [string, RegExp]> = { scrub: ['Scrub a place', /^Scrub /], street: ['Spend on the street', /^Spend on the street in /] };
  const list = keys.map((key): Deed => {
    const all = live.filter((x) => x.key === key), x = all[0], one = ONE[key], odds = x.odds >= 1 ? undefined : chanceOf(x.odds);
    const tip = x.odds >= 1 ? 'It can’t go wrong.' : `About ${Math.round(x.odds * 100)} in 100. A friend in the Department raises it. When it fails, the money is gone.`;
    if (!one) return { key, label: x.label, hint: x.hint, tip, price: x.cost, odds, off: x.enabled ? undefined : x.reason, go: () => cool(x, x.label) };
    return { key, label: one[0], hint: key === 'scrub' ? x.hint.replace(/^[^.]*\. /, '') : x.hint, tip, odds, subs: all.map((y) => ({ key: String(y.target), label: y.label.replace(one[1], ''), hint: [key === 'scrub' ? y.hint.split('.')[0] : '', money(y.cost)].filter(Boolean).join(' · '), off: y.enabled ? undefined : y.reason })), go: (a) => { const y = all.find((q) => String(q.target) === a); return y && cool(y, y.label); } };
  });
  return (
    <Section title="Cooling off" id="dept.fire" tip="Heat fades by itself, and faster if you keep your head down. These work now and are paid once. The ones that lean on a policeman can go wrong, and each can be done only now and again.">
      {list.length ? <div className="dp-deeds"><Deeds list={list} /></div> : <Nothing>Nobody is looking hard enough to be worth paying.</Nothing>}
    </Section>
  );
}
export function HeadDown({ v }: { v: LawView }) {
  const nav = useNav(), turn = async (p: PrecautionView) => { const r = await sim.command<string>({ c: 'precaution', key: p.key, on: !p.on }); if (r) nav.toast(r); nav.refresh(); }, on = v.precautions.filter((p) => p.on);
  return (
    <Fold id="dept.head" title="Every month" aside={on.length ? `${money(on.reduce((a, p) => a + p.price, 0))} a month` : 'nothing in place'} shut>
      <div className="dp-ticks">{v.precautions.map((p) => <Tick key={p.key} on={p.on} set={() => void turn(p)} say={<Hover tip={<><h5>{typo(p.label)}</h5><div>{typo(p.blurb)}</div></>}>{typo(p.label)}</Hover>} hint={p.effect} end={`${money(p.price)} a month`} off={!p.enabled && !p.on ? p.reason : undefined} />)}</div>
    </Fold>
  );
}
const Dated = ({ rows }: { rows: { when: string; text: string }[] }) => <ul className="dp-dated">{rows.map((l, i) => <li key={i}><span><Linked text={l.text} /></span><time>{l.when}</time></li>)}</ul>;
export function Known({ v }: { v: LawView }) {
  return (
    <>
      {v.rats.length > 0 && <Fold id="dept.rats" title="Who was talking" aside={v.rats.length} shut>{v.rats.map((r) => <PersonRow key={r.ref.id} p={r.ref} line={r.outfit} end={r.status} />)}</Fold>}
      {v.scandals.length > 0 && <Fold id="dept.heads" title="Scandals" aside={v.scandals.length} shut><Dated rows={v.scandals.map((s) => ({ when: s.date, text: s.text }))} /></Fold>}
    </>
  );
}

/** The police themselves: the biggest outfit in the city, and whoever in it has something to do with him. */
export function Precincts({ f, extra }: { f: ForceView; extra?: Parameters<typeof Desks>[0]['extra'] }) {
  const { spot } = useNav(), far = spot?.findIndex((s) => f.rest.some((r) => deskId(r.id) === s)) ?? -1;
  // a captain with none of his ground here has no card: a link to him opens the list he's on
  if (far >= 0) spot![far] = 'dept.rest';
  // the ones who can be asked about, or have something started about them, get a card
  const known = f.rest.filter((r) => r.who && Object.keys(extra?.(r.id)?.more ?? {}).length > 0);
  const first = [...f.ground].sort((a, b) => Number(!!b.flag) - Number(!!a.flag) || Number(!!b.flag?.soon) - Number(!!a.flag?.soon));
  return (
    <>
      <Strip items={[
        { k: 'Policemen', v: f.size.men, tone: 'law', tip: 'They have a boss, and captains with ground of their own. You can hit them. You can’t beat them. They’re the biggest outfit in the city, and they were here first.' },
        { k: f.size.name, v: String(f.size.yours), tone: 'brass' },
        { k: 'Goes up their stairs', v: `${f.size.pad} a month`, tip: 'What every outfit in the city pays them between them, as near as anybody can count it.' },
      ]} />
      {f.shut && <Notice tone="calm">{f.shut}</Notice>}
      {f.left && <Notice tone="calm">{f.left}</Notice>}
      {f.squad && <Notice tone="law">{f.squad}</Notice>}
      {f.hunt && <Section title="A dead policeman" id="dept.hunt" aside={f.hunt.since}>
        <div className="dp-hunt"><h3>{typo(f.hunt.title)}</h3><p>{typo(`${f.hunt.line} ${f.hunt.raids}`)}</p></div>
        {f.hunt.choices.length > 0 && <div className="dp-deeds"><Choices list={f.hunt.choices} title="The dead policeman" /></div>}
      </Section>}
      {f.race && <Section title="Who gets the chair" id="dept.race" aside={many(f.race.days, 'day')}>
        <p className="dp-say">{typo(`${f.race.line}${f.race.no ? ` ${f.race.no}` : ''}`)}</p>
        <div className="dp-race">{f.race.men.map((x) => (
          <article key={x.id} className={x.yours ? 'yours' : ''}>
            <PersonRow p={x.who} note={x.yours ? 'yours' : undefined} line={typo(`${x.called}, ${x.side}. ${x.money}.`)} end={`${x.chance}%`}><span className="dp-bar"><i style={{ width: `${x.chance}%` }} /></span></PersonRow>
            {x.choices.length > 0 && <div className="dp-deeds"><Choices list={x.choices} title={x.called} /></div>}
          </article>
        ))}</div>
      </Section>}
      {first.length > 0 && <Section title="Your ground" id="dept.ground"><Desks list={first} extra={extra} /></Section>}
      <Section title="Downtown" id="dept.down">
        {f.chair && <p className="dp-say"><Name p={f.chair.who} as={f.chair.called} />. {typo(f.chair.line)}</p>}
        <div className="dp-sides">{f.sides.map((s) => <span key={s.key} className={f.chair?.side === s.key ? 'on' : ''}><Hover tip={<><h5>{s.name}</h5><div>{typo(s.lives)} {f.chair?.side === s.key && 'The commissioner is one of them.'}</div></>}>{s.name}</Hover><b aria-label={many(s.n, 'desk')}>{Array.from({ length: s.n }, (_, i) => <i key={i} />)}{!s.n && 'none'}</b></span>)}</div>
        <Desks list={f.downtown} extra={extra} />
      </Section>
      {f.rest.length > 0 && <Fold id="dept.rest" title="The other precincts" aside={f.rest.length} shut>
        {known.length > 0 && <Desks list={known.map((r) => ({ id: r.id, house: r.house, called: fullName(r.who!), who: r.who, side: cap1([r.side, r.area].filter(Boolean).join(', ')), quirk: '', home: false, rows: [], notes: [], groups: [] }))} extra={extra} />}
        <div className="dp-rest">{f.rest.filter((r) => !known.includes(r)).map((r) => r.who ? <PersonRow key={r.id} p={r.who} face={false} note={r.side} line={[r.house, r.area].filter(Boolean).join(', ')} /> : <p key={r.id} className="nothing">{typo(`Nobody has ${r.house}.`)}</p>)}</div>
      </Fold>}
      {(f.log.length > 0 || f.wall.length > 0) && <Fold id="dept.log" title="What you’ve heard" aside={f.log[0]?.when} shut>
        <Dated rows={f.log} />
        {f.wall.length > 0 && <><Sub>The wall at headquarters</Sub><Dated rows={f.wall} /></>}
      </Fold>}
    </>
  );
}

export function LawScreen() {
  const v = useQuery<LawView>({ q: 'law' }), f = useQuery<ForceView>({ q: 'force' });
  if (!v || !f) return <Loading what="Reading the case files" />;
  return (
    <div className="dp">
      <PageHead title="The Department" art="court" />
      <Ladder f={f} v={v} />
      {v.trouble.map((t, i) => <Notice key={i}>{t}</Notice>)}
      <Files v={v} /><Cooling v={v} /><HeadDown v={v} /><Chain v={v.chain} /><Known v={v} />
      <Precincts f={f} />
    </div>
  );
}
