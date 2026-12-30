// The chairs, the second tab of Who's Who: what every boss and capo makes of the city, as far as you've found out, who has agreed what with
// whom, and what's in your coat.
import { useState } from 'react';
import type { chairsView } from '../../sim/v2/chairs/page';
import { Hover, Linked, Loading, money, typo } from '../components';
import { Face, Faces, fullName, Name, PersonCard } from '../people';
import { Acts, cap, count, KV, Log, Nothing, Section, usePage, W } from './bits';

type V = NonNullable<ReturnType<typeof usePage<ReturnType<typeof chairsView>>>>;
type Chair = NonNullable<V['chair']>;
const join = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const short = (s: string) => cap(s.replace(/^the /i, '').replace(/ family$/, ''));

export function Chairs() {
  const [who, setWho] = useState<number>(), v = usePage<ReturnType<typeof chairsView>>('chairs', { who });
  if (v === undefined) return <Loading what="Pulling up a chair" />;
  if (v === null || !v.chair) return <Nothing>There isn't a boss in the city worth the name.</Nothing>;
  const at = v.chairs.find((c) => c.id === v.chair!.id), org = at?.org, bosses = v.chairs.filter((c) => c.isBoss), capos = v.chairs.filter((c) => !c.isBoss && c.org === org);
  return <>
    {v.errands.length > 0 && <Section id="errands" title={<W k="coat">In your coat</W>} aside={v.carried ? `${count(v.carried, 'letter')} carried` : undefined}><div className="v2-grid desk-grid">{v.errands.map((e) => <Letter key={e.id} e={e} v={v} />)}</div></Section>}
    <Section title={<W k="chair">Whose chair</W>}>
      <div className="wr-bosses"><Faces label="The bosses">{bosses.map((c) => v.refs[c.id] && <Face key={c.id} p={v.refs[c.id]} name={short(c.of)} note={c.war ? <span className="blood">at war</span> : c.n ? `${c.n} known` : undefined} on={c.id === v.chair!.id} onPick={() => setWho(c.id)} />)}</Faces></div>
      {capos.length > 0 && <div className="wr-capos"><Faces label="His capos">{capos.map((c) => v.refs[c.id] && <Face key={c.id} p={v.refs[c.id]} size="s" name="last" note={c.n ? 'known' : 'capo'} on={c.id === v.chair!.id} onPick={() => setWho(c.id)} />)}</Faces></div>}
      <Sat c={v.chair} v={v} />
    </Section>
    {v.mine.length > 0 && <Section title={<W k="understanding">Your word</W>}>{v.mine.map((p) => <div key={p.key} className="wr-pact"><Pact p={p} v={v} /><Acts list={p.acts} refs={v.refs} art="envelope" /></div>)}</Section>}
    {v.secrets.length > 0 && <Section title={<W k="secretpact">Secrets</W>}>{v.secrets.map((p) => <div key={p.key} className="wr-pact"><Pact p={p} v={v} /></div>)}</Section>}
  </>;
}

/** The page that it was, for the first list of screens in index.tsx. */
export const V2Chairs = Chairs;

/** What has been found out about him, and how much there is still to find. */
export function KnownRows({ c }: { c: Chair }) {
  const known = c.rows.filter((r) => r.text);
  return <KV rows={[...known.map((r) => ({ k: <Hover tip={<><h5>{r.label}</h5><div>{typo(r.tip)}</div></>}>{r.label}</Hover>, v: <span className={r.old ? 'wr-old' : ''}><Linked text={typo(r.text!)} /><small className="wr-src">{cap(r.how ?? '')}, {r.when}.{r.old && <> <W k="stale">It may have changed</W>.</>}</small></span> })), !!c.border && { k: 'On the quiet', v: <Linked text={typo(c.border)} /> }]} />;
}
function Sat({ c, v }: { c: Chair; v: V }) {
  const p = v.refs[c.id], known = c.rows.filter((r) => r.text), none = c.rows.filter((r) => !r.text), mine = new Set(v.mine.map((x) => x.key)), pacts = c.pacts.filter((x) => !mine.has(x.key)), he = p?.sex === 'f' ? 'she' : 'he', why = c.did.some((d) => d.why);
  return <>
    <PersonCard lead p={p} top={c.isBoss ? `The boss of ${c.of}` : <><W k="captainwants">A capo</W> with {c.of}</>} line={`${c.age}. They're ${c.size}${c.wars.length ? `, and at war with ${join(c.wars)}` : ''}.${c.inside ? ' In prison.' : ''}`} quirk={c.bent} flag={c.broke > 0 ? `Has broken ${c.broke === 1 ? 'an understanding' : count(c.broke, 'understanding')} in the last ten years.` : undefined} soon />
    {(known.length > 0 || c.border) && <KnownRows c={c} />}
    {none.length > 0 && <Nothing>{known.length ? `You haven't found out ${none.length === 1 ? 'one other thing' : `${none.length} other things`}: ${none.map((r) => r.label.charAt(0).toLowerCase() + r.label.slice(1)).join('; ')}.` : `You know nothing of what ${he} thinks. Somebody sees ${p?.sex === 'f' ? 'her' : 'him'} every day.`}</Nothing>}
    <Acts list={c.acts} refs={v.refs} art="street" wide />
    {pacts.length > 0 && <Section title={<W k="understanding">Agreed</W>}>{pacts.map((q) => <div key={q.key} className="wr-pact"><Pact p={q} v={v} /></div>)}</Section>}
    {c.did.length > 0 && <Section title="Lately" aside={why ? undefined : `You don't know why`}><Log rows={c.did.map((d) => ({ d: d.d, t: `${d.t.replace(/\.$/, '')}.${d.why ? ` ${d.why}` : ''}` }))} refs={v.refs} /></Section>}
  </>;
}
const Pact = ({ p, v }: { p: V['secrets'][number]; v: V }) => <span><Hover tip={<><h5>{p.label}</h5><div>{typo(p.tip)}</div></>}>{p.label}</Hover>. <Linked text={typo(p.text)} />, until {p.until}.{p.by !== undefined && v.refs[p.by] && <span className="wr-src"><Name p={v.refs[p.by]} quiet /> gave {v.refs[p.by].sex === 'f' ? 'her' : 'his'} word for it.</span>}{p.secret && <> <W k="secretpact">Nobody knows</W>.</>}</span>;

function Letter({ e, v }: { e: V['errands'][number]; v: V }) {
  const a = v.refs[e.from], b = v.refs[e.who], by = e.lose && v.refs[e.lose.by];
  return (
    <PersonCard p={a} top={`${cap(e.fromOf ?? '')}, to ${e.toOf}`} line={<>For {b ? fullName(b) : 'somebody'}. {money(e.pay)}.</>} flag={e.days ? `${count(e.days, 'day')} left` : 'Today'} soon={e.days < 3} open deeds={<Acts list={e.acts} refs={v.refs} art="envelope" />}
      quirk={<>{e.inside ? <Linked text={typo(e.inside)} /> : 'One sheet of paper, folded twice.'}{e.torn && <> <W k="torn">Torn</W>.</>}{e.bent && ` You’ve made it ${e.bent === 'sweet' ? 'kinder' : 'an insult'}.`}</>}>
      {by && <p className="wr-line"><Name p={by} quiet /> would pay you {money(e.lose!.pay)} if it never got there.</p>}
    </PersonCard>
  );
}
