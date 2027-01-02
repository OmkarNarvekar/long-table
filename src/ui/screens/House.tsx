// The House. The family tree is the page: press a face, and what can be done about them opens under it. Beneath it are the questions that
// belong to nobody in particular: who comes after, who the family is married to, and what it can't forget.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { KinView } from '../../sim/kinview';
import type { OtherSideMember, OtherSideView } from '../../sim/legit';
import type { HouseView, TreeNode } from '../../sim/viewtypes';
import { Hover, Loading, money, T, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { Nothing, PageHead, Section } from '../kit';
import { Face, Names, PersonCard, PersonRow } from '../people';
import { InLaws, MatchTable, Succession, useKin } from './Kin';
import { ToSee } from './Between';
import { Deeds, type Deed } from './house/Deeds';
import './house/house.css';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function HouseScreen({ id }: { id?: number }) {
  const h = useQuery<HouseView>({ q: 'house', id });
  if (!h) return <Loading what="Opening the family book" />;
  return h.id === sim.latest?.player?.houseId ? <Mine h={h} /> : <Theirs h={h} />;
}
const Head = ({ h, line, mine }: { h: HouseView; line: ReactNode; mine?: boolean }) => <PageHead kicker={mine ? h.name : 'The house of'} title={mine ? 'The House' : h.name} line={line} art="church" />;
function Theirs({ h }: { h: HouseView }) {
  return <div className="hs-page"><Head h={h} line={`Founded ${h.founded}.${h.motto ? ` “${h.motto}”` : ''}`} /><FamilyTree h={h} /><div className="columns"><div><Wounds h={h} /></div><div><Feuds h={h} /></div></div></div>;
}
function Mine({ h }: { h: HouseView }) {
  const kin = useQuery<KinView | null>({ q: 'kin' }), side = useQuery<OtherSideView>({ q: 'otherside' });
  const [on, setOn] = useState<number>(), [match, setMatch] = useState<number>();
  const heir = kin?.heir.named?.id ?? kin?.heir.fallback?.id, seats = side?.seats ?? [], debts = h.owedTo.length + h.owes.length;
  return (
    <div className="hs-page">
      <Head mine h={h} line={<>Founded {h.founded}.{h.motto ? ` “${h.motto}”` : ''} There’s {money(h.wealth)} in the house, and the family keeps <T k="telling">the Telling</T>.</>} />
      <FamilyTree h={h} on={on} onPick={(p) => setOn(on === p ? undefined : p)} heir={heir} panel={(n) => <About key={n.ref.id} n={n} kin={kin} side={side} match={setMatch} shut={() => setOn(undefined)} />} />
      <div className="columns">
        <div>
          {kin && <Succession h={kin.heir} />}
          {kin && <InLaws v={kin} />}
          <Feuds h={h} />
          {debts > 0 && <Owes h={h} />}
        </div>
        <div>
          <ToSee />
          {seats.length > 0 && <Section title="In the family" aside={side?.purse.clean !== undefined ? `${money(side.purse.clean)} clean in ${side.purse.outfit}` : undefined} tip="Everybody in office who is one of yours, by blood, by marriage, or by what you paid for their schooling. The ones kept out of the life are worth as much as the ones in it.">{seats.map((s, i) => <PersonRow key={i} p={s.holder} line={cap(s.title)} end={s.how} />)}</Section>}
          <Wounds h={h} />
        </div>
      </div>
      {match !== undefined && <MatchTable kid={match} onClose={() => setMatch(undefined)} />}
    </div>
  );
}
/** The favours are in the Ledger. Here it is only how many. */
function Owes({ h }: { h: HouseView }) {
  const nav = useNav(), a = h.owedTo.length, b = h.owes.length;
  return <p className="hs-owes">{a ? `The house is owed for ${a === 1 ? 'one favour' : `${a} favours`}` : 'Nobody owes the house a favour'}, and {b ? `it owes ${b === 1 ? 'one' : b}` : 'it owes nobody'}. It’s all in <button type="button" className="plink" onClick={() => nav.go('ledger', undefined, ['owed'])}>The Ledger</button>.</p>;
}

/** What they do, who they're married to, and what can be done about them. */
function About({ n, kin, side, match, shut }: { n: TreeNode; kin?: KinView | null; side?: OtherSideView; match: (id: number) => void; shut: () => void }) {
  const nav = useNav(), run = useKin(), p = n.ref, id = p.id, m = side?.members.find((x) => x.ref.id === id), h = kin?.heir, open = h?.open.find((x) => x.ref.id === id), wed = kin?.matchable.find((x) => x.ref.id === id), out = kin?.promised.find((x) => x.ours.id === id);
  const schools = m?.actions.filter((a) => a.key.startsWith('lg_sponsor_')) ?? [], rest = m?.actions.filter((a) => !a.key.startsWith('lg_sponsor_')) ?? [], can = schools.filter((a) => a.enabled);
  const biz = (a: OtherSideMember['actions'][number]): Deed => ({ key: a.key, label: a.label, hint: a.hint, off: a.enabled ? undefined : a.reason, hours: a.hours, hard: a.hard, go: () => run('biz', a.key, a.target, `${p.first}. ${a.label.replace(/ \(.*/, '')}`) });
  const deeds: (Deed | false)[] = !p.alive ? [] : [
    !!open && { key: 'name', label: `Name ${p.first} to come after you`, hint: h!.named ? `${h!.named.first} won’t forget it.` : cap(open.line.split(', ').slice(2).join(', ')), go: () => run('heir', 'name', id, `${p.first} is the one`) },
    schools.length > 0 && { key: 'school', label: 'Pay for a career', hint: `Something respectable, for ${p.sex === 'f' ? 'her' : 'him'} and for you.`, off: can.length ? undefined : schools[0].reason, subs: schools.map((a) => ({ key: a.key, label: a.label, hint: a.hint, off: a.enabled ? undefined : a.reason })), go: (k) => { const a = schools.find((x) => x.key === k)!; return run('biz', a.key, a.target, `${p.first}. ${a.label.replace(/ \(.*/, '')}`); } },
    !!wed && { key: 'match', label: wed.you ? 'Find yourself a match' : `Find ${p.first} a match`, hint: 'In one of the other houses, and on terms.', go: () => match(id) },
    ...rest.map(biz),
    !!m?.back && { key: 'back', label: `Ask ${p.sex === 'f' ? 'her' : 'him'} into the outfit`, hint: `Opens ${p.sex === 'f' ? 'her' : 'his'} page, where you can ask ${p.sex === 'f' ? 'her' : 'him'} to come and work for you.`, go: () => nav.go('dossier', id) },
    !!out && { key: 'off', label: 'Call off the wedding', hint: `To ${out.theirs.first} ${out.theirs.last}, in ${out.when}. It shames their family.`, hard: true, go: () => run('kin', 'break', out.id, 'The wedding is off') },
  ];
  const c = m?.career, line = !p.alive ? `Died ${p.died}.` : m?.seat ? `${cap(m.seat)}.` : c ? `${cap(c.where)}, since ${c.since}${c.next ? `; ${c.next}` : ''}.` : m?.legit ? 'Kept out of the life.' : m && m.age < 16 ? 'Too young to choose, yet.' : `${p.age}, ${p.role}.`;
  const list = deeds.filter(Boolean);
  return (
    <div className="hs-about" role="region" aria-label={`${p.first} ${p.last}`}>
      <PersonCard p={p} lead line={typo(line)} end={<button type="button" className="plink" onClick={shut}>Close</button>}>
        {m?.back && <p className="hs-line"><T k="keptout">Out of the life</T>, but not for good.</p>}
        {m?.married && <p className="hs-line">Married to {m.married}.</p>}
        {list.length > 0 ? <Deeds list={deeds} /> : p.alive ? <Nothing>{n.player ? 'That’s you.' : 'There’s nothing to arrange for them this year.'}</Nothing> : null}
        <p className="hs-line"><button type="button" className="plink" onClick={() => nav.go('dossier', id)}>{p.sex === 'f' ? 'Her' : 'His'} file</button></p>
      </PersonCard>
    </div>
  );
}

/** One row for each thing that was done, and under it everybody who still has it by heart. */
const weighs = (n: number) => (n >= 60 ? 'won’t be forgiven' : n >= 30 ? 'heavy' : n >= 12 ? 'still sore' : 'fading');
function Wounds({ h }: { h: HouseView }) {
  const all = new Map<string, HouseView['grievances']>(), you = sim.latest?.player?.id;
  for (const g of h.grievances) { const k = `${g.subject.id}.${g.line.replace(/\b(his|her|your|their) (father|mother|brother|sister|son|daughter|husband|wife|uncle|aunt|cousin|nephew|niece|grand\w+)\b/g, '').split(' ').slice(0, 3).join(' ')}.${g.year}`; all.set(k, [...(all.get(k) ?? []), g]); }
  if (!all.size) return null;
  return (
    <Section title={<T k="wound">What the house remembers</T>}>{[...all].slice(0, 8).map(([k, gs]) => {
      const mine = gs.find((g) => g.holder.id === you), told = mine ?? gs[0], others = gs.filter((g) => g !== mine).map((g) => g.holder);
      return <PersonRow key={k} p={told.subject} line={cap(told.line)} end={<Hover tip={`How heavy it lies on them: ${Math.max(...gs.map((g) => g.weight))} of 100.`}>{weighs(Math.max(...gs.map((g) => g.weight)))}</Hover>}><p className="hs-line">{mine && (others.length ? 'You, ' : 'You remember it.')}{others.length > 0 && <><Names list={others} max={4} /> {others.length > 1 || mine ? 'remember' : 'remembers'} it.</>}</p></PersonRow>;
    })}</Section>
  );
}
function Feuds({ h }: { h: HouseView }) {
  const nav = useNav(), open = h.feuds.filter((f) => f.ended === undefined), old = h.feuds.filter((f) => f.ended !== undefined);
  if (!h.feuds.length) return null;
  const link = (f: HouseView['feuds'][number]) => <button type="button" className="plink" onClick={() => nav.go('house', f.otherId)}>{f.other}s</button>;
  return (
    <Section title={<T k="feud">Blood feuds</T>} tone={open.length ? 'blood' : undefined}>
      {open.map((f) => <div key={f.id} className="hs-feud"><b>The {link(f)}</b><span>Since {f.started}. {typo(`${cap(f.cause)}.`)}</span>{f.deaths > 0 && <em>{f.deaths} dead</em>}</div>)}
      {old.length > 0 && <p className="hs-line">Over: {old.map((f, i) => <span key={f.id}>{i > 0 && '; '}the {link(f)}, {f.started} to {f.ended}, {typo(f.endReason ?? '')}</span>)}.</p>}
    </Section>
  );
}

// ---------------------------------------------------------------- the tree

const born = (a: TreeNode, b: TreeNode) => a.born - b.born;
/** Couples, a row for each generation, and every child under the two it came from. */
function rowsOf(h: HouseView): TreeNode[][][] {
  const gens = new Map<number, TreeNode[]>();
  for (const n of h.members) gens.set(n.gen, [...(gens.get(n.gen) ?? []), n]);
  const place = new Map<number, number>();
  return [...gens.keys()].sort((a, b) => a - b).map((g) => {
    const list = gens.get(g)!.sort(born), seen = new Set<number>(), units: TreeNode[][] = [];
    const under = (n: TreeNode) => Math.min(place.get(n.father ?? -1) ?? 999, place.get(n.mother ?? -1) ?? 999);
    for (const n of list) {
      if (seen.has(n.ref.id)) continue; seen.add(n.ref.id);
      const sp = list.find((x) => x.ref.id === n.spouse && !seen.has(x.ref.id)); if (sp) seen.add(sp.ref.id);
      // the one who was born to it stands on the side of its own people
      units.push(sp ? (under(sp) < under(n) ? [sp, n] : [n, sp]) : [n]);
    }
    units.sort((a, b) => Math.min(...a.map(under)) - Math.min(...b.map(under)) || born(a[0], b[0]));
    units.forEach((u, i) => u.forEach((n) => place.set(n.ref.id, i)));
    return units;
  });
}
export function FamilyTree({ h, on, onPick, panel, heir }: { h: HouseView; on?: number; onPick?: (id: number) => void; panel?: (n: TreeNode) => ReactNode; heir?: number }) {
  const box = useRef<HTMLDivElement>(null), rows = rowsOf(h), [lines, setLines] = useState<{ d: string[]; w: number; h: number }>({ d: [], w: 0, h: 0 }), [wide, setWide] = useState(0);
  const sig = `${h.members.map((m) => `${m.ref.id}${m.ref.alive ? '' : 'x'}`).join()}|${on}`;
  useLayoutEffect(() => {
    const el = box.current!, inner = el.firstElementChild as HTMLElement;
    const draw = () => {
      const o = inner.getBoundingClientRect(), at = (id?: number) => { const f = id === undefined ? null : inner.querySelector(`[data-p="${id}"] .pic`); if (!f) return undefined; const r = f.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2, top: r.top - o.top, bottom: r.bottom - o.top }; };
      const kin = new Map<string, { x: number; y: number; kids: { x: number; y: number }[] }>();
      for (const n of h.members) {
        const f = at(n.father), m = at(n.mother), me = at(n.ref.id); if (!me || (!f && !m)) continue;
        const pair = f && m && Math.abs(f.top - m.top) < 4 && Math.abs(f.x - m.x) < 160, a = f ?? m!, key = `${n.father}.${n.mother}`;
        const from = kin.get(key) ?? { x: pair ? (f!.x + m!.x) / 2 : a.x, y: pair ? (a.top + a.bottom) / 2 : a.bottom, kids: [] };
        if (me.top > a.bottom) from.kids.push({ x: me.x, y: me.top }); kin.set(key, from);
      }
      const d = [...kin.values()].filter((k) => k.kids.length).map((k, i) => { const y = Math.min(...k.kids.map((c) => c.y)) - 14 - (i % 3) * 5; return `M${k.x} ${k.y}V${y}${k.kids.map((c) => `M${k.x} ${y}H${c.x}V${c.y}`).join('')}`; });
      setLines((was) => (was.d.join() === d.join() ? was : { d, w: inner.scrollWidth, h: inner.scrollHeight })); const pad = getComputedStyle(el); setWide(el.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight));
    };
    draw(); const r = new ResizeObserver(draw); r.observe(inner); r.observe(el); return () => r.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  // it opens on the player, wherever in a long row he is
  useLayoutEffect(() => { const el = box.current!, me = el.querySelector('[data-you]') as HTMLElement | null; if (me) el.scrollLeft = me.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft - el.clientWidth / 2; }, [h.id]);
  return (
    <div className="hs-tree" ref={box}>
      <div className="in">
        <svg className="lines" width={lines.w} height={lines.h} aria-hidden="true">{lines.d.map((d, i) => <path key={i} d={d} />)}</svg>
        {rows.map((units, g) => {
          const pick = panel && units.flat().find((n) => n.ref.id === on);
          return (
            <div key={g} className="gen-row">
              <div className="row-in">{units.map((u) => <div key={u[0].ref.id} className={`pair${u.length > 1 ? ' two' : ''}`}>{u.map((n) => (
                <span key={n.ref.id} data-p={n.ref.id} data-you={n.player || undefined} className={n.player ? 'you' : ''}><Face p={n.ref} name={n.player ? 'You' : 'first'} note={n.ref.alive ? (n.ref.id === heir ? 'next' : String(n.ref.age)) : undefined} turned={!n.ref.alive} on={on === n.ref.id} onPick={onPick ? () => onPick(n.ref.id) : undefined} /></span>
              ))}</div>)}</div>
              {pick && <div className="under" style={{ width: wide || undefined }}>{panel(pick)}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
