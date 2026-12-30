// Two sections of the House page, who comes after the player and the families his is married to, and the table a match is bargained over.
import { useState } from 'react';
import type { HeirCard, KinView, MatchView } from '../../sim/kinview';
import type { MatchTerms } from '../../sim/types';
import { Hover, money, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { Gauge, KV, Nothing, Notice, Section, Sub } from '../kit';
import { Face, Name, Names, PersonRow, PickPeople } from '../people';
import { Chance, chanceOf, Foot, PickOne, Sheet, Table, Tick } from '../sheet';
import type { PersonRef } from '../../sim/viewtypes';
import { Deeds, type Deed } from './house/Deeds';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What is done about the family, and the letter that says how it went. */
export function useKin() {
  const nav = useNav();
  return async (c: 'heir' | 'kin' | 'biz', key: string, target: number, title: string) => {
    const r = await sim.command<string>({ c, key, target } as Parameters<typeof sim.command>[0]);
    nav.letter({ title, text: r || 'It is done.', art: 'table' });
    nav.refresh();
  };
}
/** What the second edition knows of the handing on: who has been told what, and what goes to whom. */
interface Handing { who?: number; named: boolean; ready: number; refs: Record<number, PersonRef>; piles: { label: string; line: string; how: string; n: string }[]; kind?: { how: string; line: string }; prep: { told: number; met: number; deeds: number }; acts: { key: string; label: string; hint: string; tip?: string; hours: number; price?: number; odds?: string; block?: string; hard?: boolean; subs?: { key: string; label: string; hint?: string }[] }[]; days?: { dad: number; day: number; signs: number } }

const UNNAMED = 'Say who comes after you first.';
const STANDS = { heir: 'With your heir', other: 'With', self: 'For himself', open: 'Not saying' } as const;
const some = (n: number, of: number) => `${n || 'None'} of the ${of}`;
export function Succession({ h }: { h: HeirCard }) {
  const nav = useNav(), run = useKin(), x = useQuery<Handing | null>({ q: 'ext', page: 'heirs' }) ?? undefined;
  const p = h.named ?? h.fallback, them = p?.sex === 'f' ? 'her' : 'him', he = p?.sex === 'f' ? 'She' : 'He';
  const doIt = (a: Handing['acts'][number]) => async (arg?: string) => { const r = await sim.command<string>({ c: 'ext', act: 'do', arg: { key: a.key, arg } }); nav.refresh(); if (r) nav.letter({ title: a.label, text: r, art: 'cards' }); };
  const deeds: (Deed | false)[] = [
    h.open.length > 0 && { key: 'name', label: h.named ? 'Name somebody else' : 'Say who it is', hint: h.named ? `${h.named.first} won’t forget it.` : 'Whoever thought it would be them will hear about it before supper.', subs: h.open.map((y) => ({ key: String(y.ref.id), label: y.ref.first, hint: cap(y.line), p: y.ref })), go: (id) => run('heir', 'name', Number(id), `${h.open.find((y) => String(y.ref.id) === id)?.ref.first} is the one`) },
    !!h.named && !h.learning && { key: 'send', label: `Send ${them} to learn`, hint: 'Fourteen months. The teacher ends up behind the pupil, mostly.', hours: 1, off: h.teachBar ?? (h.teachers.length ? undefined : 'Nobody at the table is free to do it.'), subs: h.teachers.map((y) => ({ key: String(y.ref.id), label: y.ref.first, hint: cap(y.line), p: y.ref })), go: (id) => run('heir', 'send', Number(id), `${h.named!.first} goes to be taught`) },
    !!h.learning && { key: 'recall', label: `Bring ${them} home`, hint: `${he} is with ${h.learning!.ref.first} ${h.learning!.ref.last} until ${h.learning!.until}.`, go: () => run('heir', 'recall', 0, `${h.named!.first} comes home`) },
    // nothing can be done for somebody who hasn't been named
    ...(x?.acts ?? []).filter((a) => p && (h.named || a.block !== UNNAMED)).map((a): Deed => ({ key: a.key, label: a.label, hint: a.hint, tip: a.tip ? <><h5>{typo(a.label)}</h5><div>{typo(a.tip)}</div></> : undefined, hours: a.hours, price: a.price, odds: a.odds, off: a.block, hard: a.hard, subs: a.subs, go: doIt(a) })),
  ];
  const dad = x?.days && x.refs[x.days.dad], stand = h.table.filter((t) => t.stands === 'heir').length;
  return (
    <Section id="heir" title="Who comes after you" tip="Money can be left to somebody. What people owe you passes only to whoever you told about it. The men, the corner and the chair were lent to you, and everybody decides again.">
      {x?.days && <Notice tone="brass">Day {x.days.day} of a hundred.{dad && <> <Name p={dad} /> is gone, and they’re all watching what you do.</>} {['Nobody has made up his mind.', 'One or two people have stopped saying “your father”.'][x.days.signs] ?? 'Most of them use your own name now.'}</Notice>}
      {p ? <PersonRow p={p} note={h.named ? `named in ${h.since}` : 'if it was tonight'} line={h.bar ? `${h.bar} The chair would go to somebody else.` : h.named ? cap(`your ${h.kin}, ${h.word}`) : 'You haven’t said, so nobody is bound by it.'} tone={h.bar ? 'blood' : undefined}>
        {x && x.who === p.id && <Gauge label="How ready" n={x.ready} tip={`It grows with age, with what ${he.toLowerCase()} can do, and with whoever has taught ${them}.`} word={x.prep.told + x.prep.met + x.prep.deeds > 0 ? [x.prep.told && `knows ${x.prep.told} of your debts`, x.prep.met && `has met ${x.prep.met} of your people`, x.prep.deeds && 'has done something alone'].filter(Boolean).join(', ') : undefined} />}
      </PersonRow> : <Nothing>If you died tonight there’d be nobody.</Nothing>}
      {x && <KV rows={x.piles.map((y) => ({ k: <Hover tip={<><h5>{y.label}</h5><div>{typo(y.line)}</div></>}>{y.label}</Hover>, v: <>{typo(y.n)}. <span className="muted">{typo(y.how)}</span></> }))} />}
      <Deeds list={deeds} />
      {h.table.length > 0 && h.named && <>
        <Sub aside={`${some(stand, h.table.length)} would stand up for ${them}`} tip="What each of the men who matter would say, if it was tonight. An evening with the two of them can change it.">Round the table</Sub>
        {h.table.map((t) => <PersonRow key={t.ref.id} p={t.ref} line={cap(`${t.why}.`)} end={t.stands === 'other' ? `With ${t.other}` : t.stands === 'self' && t.ref.sex === 'f' ? 'For herself' : STANDS[t.stands]} tone={t.stands === 'heir' ? 'brass' : t.stands === 'other' ? 'blood' : undefined}>{t.stands !== 'heir' && <button type="button" className="plink hs-round" disabled={!!t.bar} onClick={() => run('heir', 'round', t.ref.id, `An evening with ${t.ref.first} ${t.ref.last}`)}>{t.bar ? typo(t.bar) : `Bring ${h.named!.first} round, 2 hours`}</button>}</PersonRow>)}
      </>}
      {h.go.length > 0 && <p className="hs-line">{h.go.length === 1 ? 'One who takes your envelope would stop' : 'These would stop taking the envelope'}: <Names list={h.go} />.</p>}
      {h.passed.length > 0 && <><Sub>Passed over</Sub>{h.passed.map((y) => <PersonRow key={y.ref.id} p={y.ref} line={y.line}><button type="button" className="plink hs-round" disabled={!!y.crewBar} onClick={() => run('heir', 'crew', y.ref.id, `A crew for ${y.ref.first}`)}>{y.crewBar ? typo(y.crewBar) : 'Give a crew'}</button></PersonRow>)}</>}
    </Section>
  );
}

/** The houses that his is married into, and the weddings that have been promised. */
export function InLaws({ v }: { v: KinView }) {
  const run = useKin(), [open, setOpen] = useState<number>();
  if (!v.unions.length && !v.promised.length) return null;
  return (
    <Section title="Family by marriage" tip="A marriage into another house cools what is between your outfits, and gives you somebody to ask. It wears thin when you ask too often, and thinner when somebody is killed.">
      {v.unions.map((u) => <div key={u.id} className="hs-union">
        <div className="hs-pair"><Face p={u.ours} size="s" /><Face p={u.theirs} size="s" /></div>
        <div>
          <div className="nm">The {u.house}s{u.outfit ? <span className="note"> of {u.outfit}</span> : ''}</div>
          <Gauge label={<><Name p={u.ours} quiet /> and <Name p={u.theirs} quiet />, since {u.since}</>} n={u.hold} word={u.word} />
          <p className="hs-line">{u.head && <><Name p={u.head} /> speaks for them.</>}{u.pact ? ' Each has promised to stand with the other.' : ''}{u.log[0] ? ` ${u.log[0].text}` : ''}</p>
          {u.asks.length > 0 && <button type="button" className="btn" aria-expanded={open === u.id} onClick={() => setOpen(open === u.id ? undefined : u.id)}>Ask them for something</button>}
          {open === u.id && <Deeds list={u.asks.map((a) => ({ key: a.key, label: a.label, hint: a.hint, odds: chanceOf(a.odds), off: a.enabled ? undefined : a.reason, go: () => run('kin', a.key, u.id, `You asked the ${u.house}s`) }))} />}
        </div>
      </div>)}
      {v.promised.map((m) => <div key={m.id} className="hs-union">
        <div className="hs-pair"><Face p={m.ours} size="s" /><Face p={m.theirs} size="s" /></div>
        <div><p className="hs-line"><Name p={m.ours} /> is promised to <Name p={m.theirs} />. The wedding is in {m.when}. {typo(m.terms)}{m.against ? ` ${m.ours.first} doesn’t want it.` : ''}</p>
          <Deeds list={[{ key: 'break', label: 'Call it off', hint: 'It shames their family in front of everybody.', hard: true, go: () => run('kin', 'break', m.id, 'The wedding is off') }]} /></div>
      </div>)}
    </Section>
  );
}

/** The table a match is made at: who, and what goes with it, and what the other family makes of it as the offer changes. */
export function MatchTable({ kid, onClose }: { kid: number; onClose: () => void }) {
  const nav = useNav();
  const [other, setOther] = useState<number>();
  const [t, setT] = useState<MatchTerms>({ cash: 0 });
  const m = useQuery<MatchView | null>({ q: 'match', mine: kid, other, terms: t });
  const go = async () => {
    if (!m?.other) return;
    const r = await sim.command<string>({ c: 'match', mine: kid, other: m.other.id, terms: t });
    onClose();
    nav.letter({ title: `${m.you ? 'You' : m.kid.first} and ${m.other.first} ${m.other.last}`, text: r || 'It is said.', art: 'church' });
    nav.refresh();
  };
  const hours = sim.latest?.player?.ap ?? 0;
  if (!m) return <Sheet size="l" kicker="The family" label="A match" onClose={onClose}><p className="muted">Asking the aunts…</p></Sheet>;
  const title = `A match for ${m.you ? 'yourself' : m.kid.first}`, short = hours < m.hours;
  if (!m.others.length) return <Sheet size="s" kicker="The family" title={title} onClose={onClose}><p>There’s nobody of the right age in the other houses just now. Give it a year.</p></Sheet>;
  const cash = (n: number) => setT({ ...t, cash: Math.max(-m.most, Math.min(m.most, n)) }), step = (n: number, l: string) => <button type="button" className="btn" onClick={() => cash(t.cash + m.step * n)} aria-label={`${money(m.step * Math.abs(n))} ${n < 0 ? 'less' : 'more'}`}>{l}</button>;
  const term = (k: 'pact' | 'bury' | 'even') => ({ on: !!t[k], set: (on: boolean) => setT({ ...t, [k]: on || undefined }) });
  return (
    <Sheet size="l" kicker="The family" title={title} onClose={onClose}
      foot={<Foot price={{ hours: m.hours, odds: chanceOf(m.p) }} say={m.bar ?? (short ? 'You haven’t that many left today.' : undefined)} quiet={<button type="button" className="plink" onClick={onClose}>Not yet</button>}>
        <button type="button" className="btn primary" disabled={!!m.bar || short || !m.other} onClick={go}>Ask them</button>
      </Foot>}>
      <Table picks={(
        <>
          <PickPeople label="With" list={m.others.map((x) => ({ p: x.ref, line: x.line }))} on={m.other?.id} onPick={(id) => { setOther(id); setT({ ...t, even: undefined, bury: undefined, pact: undefined }); }} />
          <Sub tip="It changes hands on the day.">What goes with it</Sub>
          <div className="cash-step">{step(-5, '−5')}{step(-1, '−1')}<b>{t.cash > 0 ? `You pay ${money(t.cash)}` : t.cash < 0 ? `They pay ${money(-t.cash)}` : 'No money'}<small>You have {money(m.purse)}</small></b>{step(1, '+1')}{step(5, '+5')}</div>
          {m.pact && <Tick {...term('pact')} say="Stand with each other" hint="They're likelier to send men when you ask, and the marriage holds better." />}
          {m.quarrel && <Tick {...term('bury')} say="Bury what is between you" hint="It costs you something at the table. Most of the old grudge goes in the ground." />}
          {m.owed && <Tick {...term('even')} say="Forget what they owe you" hint={`They owe you ${m.owed}.`} />}
          {m.places.length > 0 && <><Sub>A place with it</Sub><PickOne label="A place with it" on={String(t.place ?? '')} set={(k) => setT({ ...t, place: k ? Number(k) : undefined })} list={[{ k: '', l: 'None' }, ...m.places.map((p) => ({ k: String(p.id), l: cap(p.name) }))]} /></>}
        </>
      )}>
        <div className="match-two"><Face p={m.kid} size="l" name={m.you ? 'You' : 'first'} /><Face p={m.other} size="l" name="first" /></div>
        <Chance p={m.p} word={m.word} tip="How the offer sits with the family of the one you ask for: what they think of you, what your name is worth, and what you put with it." say={m.elder && m.other && m.elder.id !== m.other.id ? <><Name p={m.elder} /> decides.</> : undefined} notes={m.notes} />
        {!m.you && m.will && <p className="small">{typo(`${m.kid.first} is ${m.will}.${m.against ? ' You can go ahead without that. It will be remembered, and the marriage will hold less.' : ''}`)}</p>}
      </Table>
    </Sheet>
  );
}
