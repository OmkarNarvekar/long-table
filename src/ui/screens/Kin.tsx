// Two sections of the House page: who comes after the player, and the families his is married to. And the table a match is
// bargained over.
import { useState } from 'react';
import type { HeirCard, KinView, MatchView, UnionCard } from '../../sim/kinview';
import type { MatchTerms } from '../../sim/types';
import { money, PersonLink, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { Sub } from '../kit';
import { Face, Name, PickPeople } from '../people';
import { Chance, chanceOf, Foot, PickOne, Sheet, Table, Tick } from '../sheet';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function Kin() {
  const nav = useNav();
  const v = useQuery<KinView | null>({ q: 'kin' });
  const [match, setMatch] = useState<number>();
  if (!v) return null;
  const run = async (c: 'heir' | 'kin', key: string, target: number, title: string) => {
    const r = await sim.command<string>({ c, key, target });
    nav.letter({ title, text: r || 'It is done.', art: 'table', stamp: 'THE FAMILY' });
    nav.refresh();
  };
  return (
    <>
      <Heir h={v.heir} run={(key, target, title) => run('heir', key, target, title)} />
      <section aria-label="Family by marriage">
        <div className="tab-label"><span>FAMILY BY MARRIAGE</span><span>{v.unions.length ? `${v.unions.length} ${v.unions.length === 1 ? 'house' : 'houses'}` : 'no other house'}</span></div>
        <p className="small ink2" style={{ marginTop: 0 }}>A marriage into another house cools what is between your outfits and gives you somebody to ask. It wears thin when you ask too often, and thinner when somebody is killed.</p>
        {v.unions.length === 0 && <p className="muted">Your house is not married to anybody who matters.</p>}
        {v.unions.map((u) => <InLaws key={u.id} u={u} run={(key, title) => run('kin', key, u.id, title)} />)}
        {v.promised.map((m) => (
          <div key={m.id} className="other-row">
            <div className="who"><PersonLink p={m.ours} /> is promised to <PersonLink p={m.theirs} /><div className="small ink2">The wedding is in {m.when}. {m.terms}{m.against ? ` ${m.ours.first} does not want it.` : ''}</div></div>
            <div className="do"><span className="small muted">Calling it off shames their family in front of everybody.</span><button className="btn off" onClick={() => run('kin', 'break', m.id, 'The wedding is off')}>Call it off</button></div>
          </div>
        ))}
        {v.matchable.length > 0 && (
          <div className="kin-match"><span className="small ink2">Not married:</span>
            {v.matchable.map((m) => <button key={m.ref.id} className="btn" onClick={() => setMatch(m.ref.id)}>Find {m.you ? 'yourself' : m.ref.first} a match</button>)}
          </div>
        )}
      </section>
      {match !== undefined && <MatchTable kid={match} onClose={() => setMatch(undefined)} />}
    </>
  );
}

const STANDS = { heir: 'with your heir', other: 'with', self: 'for himself', open: 'not saying' } as const;

function Heir({ h, run }: { h: HeirCard; run: (key: string, target: number, title: string) => void }) {
  const [pick, setPick] = useState('');
  const [teach, setTeach] = useState('');
  const who = h.open.find((x) => String(x.ref.id) === pick);
  const teacher = h.teachers.find((x) => String(x.ref.id) === teach);
  const them = h.named?.sex === 'f' ? 'her' : 'him';
  const behind = h.table.filter((t) => t.stands === 'heir').length;
  return (
    <section aria-label="Who comes after you">
      <div className="tab-label"><span>WHO COMES AFTER YOU</span><span>{h.named ? h.word : 'nobody named'}</span></div>
      {h.named ? (
        <p style={{ marginTop: 0 }}><PersonLink p={h.named} />, your {h.kin}, since {h.since}. {h.bar ? <span className="blood">{h.bar} As it stands, the chair would go to somebody else.</span> : h.boss ? <span className="ink2">{h.table.length ? `${behind || 'None'} of the ${h.table.length} at the table would stand up for ${them}.` : 'There is nobody else at the table to ask.'}{h.stay + h.go.length > 0 ? ` ${h.stay || 'None'} of the ${h.stay + h.go.length} officials you pay would go on taking it from ${them}.` : ''}</span> : <span className="ink2">You do not hold the chair, so the table has no say in it: what is yours goes to {them}.</span>}</p>
      ) : (
        <p className="ink2" style={{ marginTop: 0 }}>You have not said. {h.fallback ? <>If you died tonight it would be <PersonLink p={h.fallback} />, and nobody at the table would be bound by it.</> : 'If you died tonight there would be nobody.'}</p>
      )}
      <div className="heir-do">
        {h.open.length > 0 && (
          <label><b>{h.named ? 'Name somebody else' : 'Say who it is'}</b>
            <span className="row">
              <select className="wide" value={pick} onChange={(e) => setPick(e.target.value)}>
                <option value="">Choose from the house</option>
                {h.open.map((x) => <option key={x.ref.id} value={x.ref.id}>{x.ref.first} {x.ref.last} · {x.line}</option>)}
              </select>
              <button className="btn" disabled={!who} onClick={() => { if (who) { run('name', who.ref.id, `${who.ref.first} is the one`); setPick(''); } }}>Name {who ? who.ref.first : 'one'}</button>
            </span>
            <span className="small muted">{h.named ? `${h.named.first} will not forget it.` : 'Whoever thought it would be them will hear about it before supper.'}</span>
          </label>
        )}
        {h.named && (h.learning ? (
          <div><b>Learning</b><span className="row"><span>With <PersonLink p={h.learning.ref} /> until {h.learning.until}.</span><button className="btn" onClick={() => run('recall', 0, `${h.named!.first} comes home`)}>Bring {them} home</button></span></div>
        ) : (
          <label><b>Send {them} to learn</b>
            <span className="row">
              <select className="wide" value={teach} disabled={!!h.teachBar || !h.teachers.length} onChange={(e) => setTeach(e.target.value)}>
                <option value="">Choose who teaches {them}</option>
                {h.teachers.map((x) => <option key={x.ref.id} value={x.ref.id}>{x.ref.first} {x.ref.last} · {x.line}</option>)}
              </select>
              <button className="btn" disabled={!teacher || !!h.teachBar} onClick={() => { if (teacher) { run('send', teacher.ref.id, `${h.named!.first} goes to ${teacher.ref.first} ${teacher.ref.last}`); setTeach(''); } }}>Send {them}</button>
            </span>
            <span className="small muted">{h.teachBar ?? (h.teachers.length ? 'Fourteen months, 1h of yours. The teacher ends up behind the pupil, mostly.' : 'There is nobody at the table free to do it.')}</span>
          </label>
        ))}
      </div>
      {h.named && h.table.length > 0 && (
        <div className="heir-table">
          {h.table.map((t) => (
            <div key={t.ref.id} className="ledger-row">
              <span className="yr">{t.ref.rank}</span>
              <span><PersonLink p={t.ref} /> is {t.stands === 'self' && t.ref.sex === 'f' ? 'for herself' : STANDS[t.stands]}{t.stands === 'other' ? ` ${t.other}` : ''}: {t.why}.</span>
              <button className="plink small" disabled={!!t.bar} title={t.bar ?? 'An evening with the two of them. 2h.'} onClick={() => run('round', t.ref.id, `An evening with ${t.ref.first} ${t.ref.last}`)}>{t.bar ? 'not now' : `bring ${h.named!.first} round (2h)`}</button>
            </div>
          ))}
        </div>
      )}
      {h.go.length > 0 && <p className="small ink2">Would stop taking the envelope: {h.go.map((p, i) => <span key={p.id}>{i ? ', ' : ''}<PersonLink p={p} /></span>)}.</p>}
      <div className="heir-table">{h.passed.map((p) => (
        <div key={p.ref.id} className="ledger-row"><span className="yr">passed over</span><span><PersonLink p={p.ref} />. {p.line}</span>
          <button className="plink small" disabled={!!p.crewBar} title={p.crewBar} onClick={() => run('crew', p.ref.id, `A crew for ${p.ref.first}`)}>{p.crewBar ?? 'give a crew'}</button></div>
      ))}</div>
    </section>
  );
}

function InLaws({ u, run }: { u: UnionCard; run: (key: string, title: string) => void }) {
  const [key, setKey] = useState('');
  const a = u.asks.find((x) => x.key === key) ?? u.asks.find((x) => x.enabled) ?? u.asks[0];
  return (
    <div className="other-row">
      <div className="who">
        The {u.house}s{u.outfit ? ` of ${u.outfit}` : ''}: <b>{u.word}</b>
        <div className="small ink2"><PersonLink p={u.ours} /> and <PersonLink p={u.theirs} />, since {u.since}.{u.head ? <> <PersonLink p={u.head} /> speaks for them.</> : ''}{u.pact ? ' Each has promised to stand with the other.' : ''}</div>
        <div className="hold" role="img" aria-label={`The marriage holds ${u.hold} in 100`}><i style={{ width: `${u.hold}%` }} /></div>
        {u.log.slice(0, 2).map((l, i) => <div key={i} className="small muted">{l.date}. {l.text}</div>)}
      </div>
      {a && (
        <div className="do">
          <select value={a.key} onChange={(e) => setKey(e.target.value)} aria-label={`What to ask of the ${u.house}s`}>
            {u.asks.map((x) => <option key={x.key} value={x.key}>{x.label}{x.enabled ? '' : ' (not now)'}</option>)}
          </select>
          <button className="btn" disabled={!a.enabled} onClick={() => run(a.key, `You asked the ${u.house}s`)}>Ask</button>
          <div className="small muted">{a.enabled ? `${a.hint} About ${Math.round(a.odds * 100)} in 100.` : a.reason}</div>
        </div>
      )}
    </div>
  );
}

/** The table a match is made at: who, and what goes with it, and what the other family makes of it as the offer changes. */
function MatchTable({ kid, onClose }: { kid: number; onClose: () => void }) {
  const nav = useNav();
  const [other, setOther] = useState<number>();
  const [t, setT] = useState<MatchTerms>({ cash: 0 });
  const m = useQuery<MatchView | null>({ q: 'match', mine: kid, other, terms: t });
  const go = async () => {
    if (!m?.other) return;
    const r = await sim.command<string>({ c: 'match', mine: kid, other: m.other.id, terms: t });
    onClose();
    nav.letter({ title: `${m.you ? 'You' : m.kid.first} and ${m.other.first} ${m.other.last}`, text: r || 'It is said.', art: 'church', stamp: 'THE FAMILY' });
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
