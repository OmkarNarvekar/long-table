// The smaller wars of The War Room: you against one other captain, the gangs who are fighting because of somebody else, and a made man
// dead without leave.
import { sim } from '../client';
import { Fold, typo } from '../components';
import { Name, PersonRow } from '../people';
import { Acts, cap, count, Gauge, Log, Notice, Pull, Section, W } from './bits';
import { Sides, V2War, type Mine } from './Board';

export const Killings = ({ m }: { m: Mine }) => <>{m.killings.map((k, i) => <Notice key={i}><b><W k="killing">A made man is dead.</W></b> {m.refs[k.by] && <Name p={m.refs[k.by]} quiet />} killed {m.refs[k.dead] ? <Name p={m.refs[k.dead]} quiet /> : 'him'}. {k.ours ? 'He’s one of yours, and they want an answer' : 'You’re owed an answer'} in {count(k.days, 'day')}.</Notice>)}</>;

const side = (n: { men: number; gangs: number }) => <span>{n.men ? count(n.men, 'man', 'men') : 'nobody'}{n.gangs > 0 && `, ${count(n.gangs, 'gang')}`}</span>;
export function Feud({ f, r }: { f: Mine['feuds'][number]; r: Mine['refs'] }) {
  const him = r[f.who], me = sim.latest?.player;
  return (
    <Fold id={`feud-${f.id}`} tone="blood" title={`You and ${him ? `${him.first} ${him.last}` : 'him'}`} aside={f.months < 1 ? 'since this month' : count(f.months, 'month')}>
      <Sides left={me} right={him} n={50 - f.score / 2} word={f.word} l={<><b>You</b>{side(f.ours)}</>} r={<><b>{him && <Name p={him} quiet />}</b>{side(f.theirs)}</>} />
      <div className="war-patience"><p className="war-line">Over {typo(f.over)}. {f.own ? 'He’s in the same outfit as you.' : `He’s with ${f.outfit}.`}</p><Gauge label={<W k="patience">The bosses’ patience</W>} n={f.patience} tone={f.patience < 16 ? 'blood' : undefined} word={f.patienceWord} /></div>
      <Acts wide list={f.acts} refs={r} art="car" />
      <Log rows={f.log} />
    </Fold>
  );
}
export function Gangs({ m }: { m: Mine }) {
  if (!m.proxies.length) return null;
  return <Section title={<W k="proxy">Your gangs’ wars</W>} aside={m.proxies.length}><div className="v2-grid">{m.proxies.map((f) => { const p = f.behind !== undefined ? m.refs[f.behind] : undefined; return (
    <article key={f.id} className="desk war-other">
      <header><div><h3 className="n">{cap(f.ours)} and {f.theirs}</h3><div className="ln">{p ? <>Behind them: <Name p={p} quiet /></> : 'There’s nobody behind them'}.</div></div></header>
      <Pull n={50 - f.score / 2} left="Yours" right="Theirs" />
      <Gauge label="Your hand in it" tip="How easy it is to see." n={f.trace} tone={f.trace > 60 ? 'blood' : undefined} word={f.traceWord} />
      <Acts list={f.acts} refs={m.refs} art="cards" /><Log rows={f.log} />
    </article>); })}</div></Section>;
}
export const OldFeuds = ({ m }: { m: Mine }) => (m.past.length ? <Section title="Your own">{m.past.map((o, i) => m.refs[o.who] && <PersonRow key={i} p={m.refs[o.who]} quiet note={`over ${typo(o.over)}`} line={o.how} />)}</Section> : null);
/** The old page of its own. It is a tab of The War Room. */
export const MyWars = () => <V2War />;
