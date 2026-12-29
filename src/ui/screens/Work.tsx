import { useState } from 'react';
import type { CautionView, JobCard, JobPlanView, WorkView } from '../../sim/view3';
import type { BizView } from '../../sim/viewtypes';
import { Fold, Hover, Loading, money, PersonLink, Pips, Sheet, T, useNav } from '../components';
import { LEVEL_BEAT, LEVEL_ODDS, LEVELS } from '../../sim/data/trades';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { JOB_ART, Vignette } from '../art';

type Cut = 'even' | 'big' | 'small';
const CUTS: { key: Cut; label: string; hint: string }[] = [
  { key: 'even', label: 'An even split', hint: 'Everyone takes the same share. Nobody complains.' },
  // in the sim "big" is the crew's big end and "small" is the leader's lion's share; the list is in the order the player reads it
  { key: 'small', label: 'The lion\'s share for you', hint: 'More money for you, a small end for them. The crew will remember who counted it, and fewer will come.' },
  { key: 'big', label: 'Generous to the crew', hint: 'Less for you, a big end for them. Men line up to work with a man who pays.' },
];
const heatWord = (h: number) => (h <= 3 ? 'quiet' : h <= 8 ? 'a little heat' : h <= 16 ? 'some heat' : 'a lot of heat');
/** What a precaution does, in a line: the heat it takes off, and what it asks in return. */
const cautionFx = (x: CautionView) => [
  `${x.heat}% heat`.replace('-', '\u2212'),
  x.odds ? `${x.odds > 0 ? '+' : '\u2212'}${Math.abs(x.odds)} odds` : '',
  x.pay ? `${x.pay > 0 ? '+' : '\u2212'}${Math.abs(x.pay)}% take` : '',
  x.cost ? money(x.cost) : '',
  x.days ? `+${x.days} days` : '',
  x.hours ? `${x.hours} hour${x.hours > 1 ? 's' : ''} of yours` : '',
].filter(Boolean).join(' \u00b7 ');
export const payLine = (p: [number, number]) => (p[1] <= 0 ? 'no money in it' : `${money(p[0])} to ${money(p[1])}`);


export const ARCH_DESC: Record<string, string> = {
  tough: 'A hard man: nerve is his strongest suit (a hot temper, a rough upbringing or a hard past adds to it). He is offered muscle, theft and heist work, and paper jobs fit him badly.',
  brain: 'A schemer: cunning is his strongest suit (Sharp adds to it). He is offered fixes, heists and paper work.',
  suit: 'A man with a head for paper: a college man, or acumen is his strongest suit. He is offered paper, fix and political work, and muscle and heists fit him badly.',
  charmer: 'A talker: presence is his strongest suit (Handsome adds to it). He is offered hustles, fixes and politics.',
  ghost: 'A quiet one: discretion is his strongest suit (Plain adds to it). He is offered smuggling, theft and family business.',
};
const pts = (n: number) => `${n > 0 ? '+' : '\u2212'}${Math.abs(Math.round(n * 100))}`;
/** What a man at this level in a place does for a job, from the same tables the odds are worked from. */
const levelTip = (lvl: number) => `${LEVELS[lvl].word[0].toUpperCase()}${LEVELS[lvl].word.slice(1)}: ${LEVELS[lvl].does}. Moves the odds of the whole job by ${pts(LEVEL_ODDS[lvl])} points, and a tight spot in the middle of it by ${pts(LEVEL_BEAT[lvl])}. Only the best man in each place counts, and an empty place costs ${Math.round(-LEVEL_ODDS[0] * 100)} points.`;
const FACT_TIP: Record<string, string> = {
  Risk: 'How rough it gets for the men on it if it goes wrong. Your crew and the way in you pick change it.',
  Takes: 'How long it runs before it pays out.',
  Weighs: 'How much of your time it uses. You can carry only so much at once, and a job that would take you over it cannot be planned.',
  Heat: 'How much attention it draws from the law. Quiet ways in draw less.',
};

export function WorkScreen() {
  const nav = useNav();
  const v = useQuery<WorkView>({ q: 'work' });
  const [plan, setPlan] = useState<number>();
  const [pendingOwn, setPendingOwn] = useState<number>();
  if (!v) return <Loading what="Asking around" />;
  const planning = v.board.find((j) => j.id === (plan ?? pendingOwn) && !j.score);
  const startIdea = async (key: string, hood: number) => {
    const r = await sim.command<string | { job: number; score?: boolean }>({ c: 'job_own', key, hood });
    if (typeof r === 'string') { nav.toast(r); return; }
    if (r.score) nav.score(r.job); else setPendingOwn(r.job);
    nav.refresh();
  };
  // the usual way: no sheet to fill in and no letter to close, only the word that it is set
  const usual = async (j: JobCard) => {
    const r = await sim.command<string>({ c: 'job_plan', job: j.id, approach: j.usual!.approach, crew: j.usual!.crew.map((x) => x.id), cut: 'even', cautions: [] });
    nav.toast(r || 'It is set.');
    nav.refresh();
  };
  const send = async (j: JobCard) => {
    const r = await sim.command<string>({ c: 'job_send', job: j.id });
    nav.toast(r || 'It is set.');
    nav.refresh();
  };
  const drop = async (id: number) => {
    const r = await sim.command<string>({ c: 'job_drop', job: id });
    if (r) nav.toast(r);
    nav.refresh();
  };
  return (
    <div className="work">
      <h1>The Work</h1>
      <p className="ink2">Jobs come to you from {v.you.above}, from your crew and from the street. Pick how it is done, pick who comes, settle the split, and run it. What suits a man raised on the docks does not suit a man with a college ring, and the street knows the difference.</p>
      <div className="you-strip">
        <div><span className="k">What you are</span><span className="v"><Hover tip={ARCH_DESC[v.you.archetype] ?? ''}>{v.you.word}</Hover></span></div>
        <div><span className="k"><T k="trades">Good at</T></span><span className="v">{v.you.specialities.join(', ') || 'nothing yet'}</span></div>
        <div><span className="k"><Hover tip="The jobs you have worked.">Scores</Hover></span><span className="v">{v.you.scores}</span></div>
        <div><span className="k">Hours today</span><span className="v">{v.you.hours} of {v.you.dayHours}</span></div>
        <Hover as="div" tip={<div className="small">What you can carry at once. An errand weighs one, a week's work two, a month of getting ready three. A better hand, a made man's place and men who run with you all raise it. You can always take one job, however big.</div>}>
          <span className="k">On your plate</span><span className="v">{v.you.load} of {v.you.capacity}</span>
        </Hover>
      </div>
      {!v.you.canLead && v.you.why && <div className="notice">{v.you.why}</div>}

      {v.hand.length > 0 && (
        <>
          <div className="tab-label"><span>IN HAND</span><span>the file, the men and the night</span></div>
          {v.hand.map((r) => (
            <div key={r.id} className="run-row hand">
              <div><b>{r.label}</b> <span className="muted">in {r.hood}, {r.way.toLowerCase()}</span></div>
              <div className="small">{r.days === 0 ? 'It is tonight' : r.days === 1 ? 'Tomorrow night' : `${r.night}, in ${r.days} days`}. {r.crew.length ? <>With {r.crew.map((c, i) => <span key={c.id}>{i ? ', ' : ''}<PersonLink p={c} /></span>)}. </> : 'Nobody is with you yet. '}<span className="muted">{r.out.length ? `${r.out.join(' and ')} ${r.out.length > 1 || r.out[0] === 'You' ? 'are' : 'is'} out finding things.` : 'Nobody is out finding anything.'}</span></div>
              <button className="btn primary" onClick={() => nav.score(r.id)}>Open the file</button>
            </div>
          ))}
        </>
      )}

      <div className="tab-label"><span>ON THE TABLE</span><span>{v.board.length ? 'three hours to set one going' : ''}</span></div>
      {v.board.length === 0 && <div className="fogged">Nothing on the table. Sit tight and look hungry. {v.you.above[0].toUpperCase() + v.you.above.slice(1)} hands out work every few weeks; your crew and the street bring the rest. Or start something of your own, below.</div>}
      <div className="jobs">
        {v.board.map((j) => <Job key={j.id} j={j} canLead={v.you.canLead} hours={v.you.hours} onPlan={() => (j.score ? nav.score(j.id) : setPlan(j.id))} onUsual={() => void usual(j)} onSend={() => void send(j)} onDrop={() => drop(j.id)} />)}
      </div>

      {v.ideas.length > 0 && (
        <>
          <div className="tab-label"><span>YOUR OWN IDEAS</span><span>an hour to put together</span></div>
          <div className="ideas">
            {v.ideas.map((x) => (
              <div key={`${x.key}-${x.hoodId}`} className="idea">
                <div className="top"><span className="cat">{x.cat}</span>{x.fit && <span className="fit">{x.fit}</span>}</div>
                <div className="l">{x.label}</div>
                <div className="h">{x.blurb}</div>
                <div className="foot"><span className="muted small">{x.hood}</span><button className="btn" disabled={!v.you.canLead || v.you.hours < 1} onClick={() => startIdea(x.key, x.hoodId)}>Put it together</button></div>
              </div>
            ))}
          </div>
        </>
      )}

      {v.running.length > 0 && (
        <>
          <div className="tab-label"><span>UNDER WAY</span></div>
          {v.running.map((r) => (
            <div key={r.id} className="run-row">
              <div><b>{r.label}</b> <span className="muted">in {r.hood}, {r.approach.toLowerCase()}</span></div>
              <div className="small">{r.mine ? 'Your job' : <>Led by <PersonLink p={r.leader} /></>}{r.crew.length ? <>, with {r.crew.map((c, i) => <span key={c.id}>{i ? ', ' : ''}<PersonLink p={c} /></span>)}</> : ''}. {r.due && <span className="muted">Happens {r.due}.</span>}</div>
            </div>
          ))}
        </>
      )}

      <Trades v={v} />

      <div className="columns" style={{ marginTop: 6 }}>
        <div>
          <div className="tab-label"><span>YOUR SET</span><span>men you have worked with</span></div>
          {v.set.length === 0 && <div className="muted small">Nobody yet. Men who come through a job with you become your set: they come quicker, ask less, and stand by you.</div>}
          {v.set.map((x) => (
            <div key={x.ref.id} className="mem"><span><PersonLink p={x.ref} /> <span className="muted small">{x.roles.join(', ')}</span></span><span className="wt">{x.jobs} {x.jobs === 1 ? 'job' : 'jobs'}</span></div>
          ))}
          {v.turned.length > 0 && (
            <>
              <div className="tab-label"><span>YOUR MEN INSIDE OTHER OUTFITS</span></div>
              {v.turned.map((x) => <div key={x.ref.id} className="mem"><span><PersonLink p={x.ref} /> <span className="muted small">inside {x.outfit}</span></span><span className="wt">since {x.since}</span></div>)}
            </>
          )}
        </div>
        <div>
          <div className="tab-label"><span>DONE</span></div>
          {v.done.length === 0 && <div className="muted small">Nothing yet.</div>}
          {v.done.map((d) => (
            <Hover key={d.id} as="div" className={`done-row ${d.result}`} tip={<div className="small">{d.text}</div>}>
              <span className="yr">{d.date}</span>{d.score ? <button className="plink" onClick={() => nav.score(d.id)}>{d.label}</button> : <span>{d.label}</span>}<span className={`res ${d.result}`}>{d.result === 'clean' ? (d.take ? money(d.take) : 'clean') : d.result}</span>
            </Hover>
          ))}
        </div>
      </div>

      {v.whose.length > 0 && (
        <Fold id="work-whose" title="WHOSE WORK IT WAS" aside="crews in your outfit doing each other's jobs">
          <p className="small muted">Jobs one crew had put aside and another crew did, over the last two years. A capo who keeps losing work holds it against the man who took it, and then against the boss who let him. The more crews in a family, the more of this there is.</p>
          {v.whose.map((x) => (
            <div key={`${x.taker.id}-${x.from.id}`} className="mem"><span><PersonLink p={x.taker} />'s crew {x.n === 1 ? 'did a job' : `did ${x.n} jobs`} meant for <PersonLink p={x.from} /> <span className="muted small">{x.yours === 'lost' ? 'your crew\'s loss' : x.yours === 'took' ? 'your crew\'s doing' : ''}{x.quiet ? `${x.yours ? ', ' : ''}settled for now` : ''}</span></span><span className="wt">{x.word}</span></div>
          ))}
        </Fold>
      )}

      {v.peers.length > 0 && (
        <Fold id="work-peers" title="THE OTHERS" aside={`${v.peers.length} of your rank and the next up, in your outfit`}>
          <p className="small muted">You are not the only man in the outfit with work on the table. These are the men of your rank and the rank above, and how many scores each has behind him. You have {v.you.scores}.</p>
          {v.peers.map((x) => (
            <div key={x.ref.id} className="mem"><span><PersonLink p={x.ref} /> <span className="muted small">{x.rank}{x.roles.length ? `, ${x.roles.join(', ')}` : ''}{x.inside ? ', inside' : ''}</span></span><span className="wt">{x.scores} {x.scores === 1 ? 'score' : 'scores'}</span></div>
          ))}
        </Fold>
      )}

      <Deniables v={v} />
      {planning && <PlanJob j={planning} onClose={() => { setPlan(undefined); setPendingOwn(undefined); }} />}
    </div>
  );
}

/** The nine trades: what jobs ask for, how the player stands in each, and every way of getting one. */
export function Trades({ v }: { v: WorkView }) {
  const nav = useNav();
  const [open, setOpen] = useState<string>();
  const run = async (op: 'learn' | 'drop', role: string, title: string) => {
    const r = await sim.command<string>({ c: 'trade', op, role: role as never });
    if (r) nav.letter({ title, text: r, art: 'paper', stamp: 'THE TRADES' });
    nav.refresh();
  };
  const held = v.trades.filter((t) => t.held).length;
  return (
    <Fold id="work-trades" title={<T k="trades">THE NINE TRADES</T>} aside={`you hold ${held} of 3`}>
      <p className="small ink2">Every job asks for one or more of these by name. The better the man in the place, the better the odds; an empty place costs you. A man learns by doing the work, by minding a place that runs on it, by being taught, or by paying for lessons.</p>
      {v.course && <div className="notice">{v.course}</div>}
      <div className="trades">
        {v.trades.map((t) => (
          <div key={t.role} className={`trade${t.held ? ' own' : ''}`}>
            <div className="top"><b>{t.name}</b><span className="small">{t.held ? <Hover tip={levelTip(t.level)}><Pips level={t.level} /> {t.word}</Hover> : <span className="muted">not yours</span>}</span></div>
            <div className="small">{t.use}</div>
            <div className="small muted">{t.held && t.next ? `Practice ${t.practice} of ${t.next}. ` : ''}{t.best ? <>Best near you: <PersonLink p={t.best.ref} />, {t.best.word}. </> : 'Nobody near you has it. '}{t.wanted > 0 && <span className="blood">{t.wanted === 1 ? 'One job on the table wants it.' : `${t.wanted} jobs on the table want it.`}</span>}</div>
            <button className="plink small" aria-expanded={open === t.role} onClick={() => setOpen(open === t.role ? undefined : t.role)}>{t.level > 0 ? 'How to get better' : 'How to get it'}</button>
            {open === t.role && (
              <div className="how small">
                <div>Picked up from {t.from}.{t.natural ? ' You would take to it quickly.' : ''} Each step up adds a point of {t.skill}.</div>
                {t.level === 0 && <div><i>{t.learn.label}.</i> {t.learn.hint}</div>}
                <div className="foot">
                  {t.level === 0 && <button className="btn" disabled={!!t.learn.bar || v.you.hours < 2} title={t.learn.bar ?? (v.you.hours < 2 ? 'It takes two hours to arrange.' : undefined)} onClick={() => run('learn', t.role, t.name)}>Pay for lessons, {money(t.learn.cost)}</button>}
                  {t.held && held > 1 && <button className="btn" title="Makes room for another trade. The practice is lost." onClick={() => run('drop', t.role, t.name)}>Give it up</button>}
                </div>
                {t.level === 0 && t.learn.bar && <div className="muted">{t.learn.bar}</div>}
              </div>
            )}
          </div>
        ))}
      </div>
    </Fold>
  );
}

const andList = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

function Job({ j, canLead, hours, onPlan, onUsual, onSend, onDrop }: { j: JobCard; canLead: boolean; hours: number; onPlan: () => void; onUsual: () => void; onSend: () => void; onDrop: () => void }) {
  const best = j.approaches.find((a) => a.key === j.def) ?? j.approaches[0], u = j.usual;
  return (
    <div className={`jobcard ${j.cat}`}>
      <div className="top"><span className="cat">{j.catLabel}</span>{j.fit && <span className={`fit${j.fit.startsWith('Not') ? ' bad' : ''}`}>{j.fit}</span>}</div>
      <div className="l">{j.label}</div>
      <div className="where muted small">{j.venue ? `${j.venue}, ` : ''}{j.hood}</div>
      <div className="h">{j.blurb}</div>
      {j.mark && <div className="job-mark small">{j.mark}</div>}
      {j.eye && <div className="job-mark small"><PersonLink p={j.eye.by} />'s crew is asking after this one. If you haven't moved by {j.eye.until}, they will.</div>}
      {j.meant && <div className="job-mark small">This was put aside for <PersonLink p={j.meant} />'s crew. Take it and {j.meant.first} will know who did.</div>}
      <div className="src small">{sourceLine(j)}{j.target && <> The mark: <PersonLink p={j.target} />.</>}</div>
      <dl className="figures">
        {best && <div><dt><Hover tip="What the job should bring in.">Pays</Hover></dt><dd>{payLine(u?.pay ?? best.pay)}</dd></div>}
        <div><dt><Hover tip={FACT_TIP.Risk}>Risk</Hover></dt><dd>{j.danger}</dd></div>
      </dl>
      <dl className="facts small">
        {j.ground && <><dt><Hover tip="Whose ground the job is on, when it is not your outfit's.">Ground</Hover></dt><dd>{j.ground}</dd></>}
        {j.word && <><dt><Said word={j.word} /></dt><dd>{wordOf(j.word)}</dd></>}
        <dt>Crew</dt><dd>{j.crew[0] === j.crew[1] ? j.crew[0] : `${j.crew[0]} to ${j.crew[1]}`}{j.roles.length > 0 && <>: {j.roles.map((r, i) => <span key={r.role}>{i > 0 && ', '}<Hover tip={r.desc}>{r.label}</Hover></span>)}</>}</dd>
        {j.score ? <><dt>Ways in</dt><dd>{j.approaches.length === 1 ? j.approaches[0].label.toLowerCase() : `${j.approaches.length}, and a plan of the place`}</dd></> : u ? <><dt>The usual way</dt><dd>{u.way.toLowerCase()}, {u.crew.length ? `with ${andList(u.crew.map((x) => x.n))}` : 'on your own'}: {u.p} in 100{u.short > 0 && <span className="blood">, {u.short === 1 ? 'a man' : `${u.short} men`} short</span>}</dd></> : best && <><dt>Best way</dt><dd>{best.label.toLowerCase()}, {best.odds}</dd></>}
        {j.send && <><dt>Or send a man</dt><dd>{j.send.n}{j.send.crew.length ? `, with ${andList(j.send.crew)}` : ''}: {j.send.p} in 100. A fifth of what is left after the house's share comes up to you, and the risk is his.{j.send.names && <> {j.send.mid ? <>Your <T k="righthand">right hand</T>, {j.send.mid}, tells him: <T k="muddle">{j.send.muddle} in 100</T> that it arrives wrong. Only {j.send.names} <T k="cannameyou">could name you</T>.</> : <>{j.send.names} <T k="cannameyou">could name you</T> for it.</>}</>}</dd></>}
        <dt><Hover tip={FACT_TIP.Takes}>Takes</Hover></dt><dd>{j.takes}</dd>
        <dt><Hover tip={FACT_TIP.Weighs}>Weighs</Hover></dt><dd>{j.loadWord}</dd>
        {best && <><dt><Hover tip={FACT_TIP.Heat}>Heat</Hover></dt><dd>{heatWord(u?.heat ?? best.heat)}</dd></>}
        <dt><Hover tip="When the offer lapses.">Until</Hover></dt><dd>{j.expires}</dd>
      </dl>
      <div className="foot">
        <button className="btn" onClick={onDrop} title={j.meant ? `Leave it to ${j.meant.first}.` : 'Turn it down. Whoever brought it will take it as a small slight.'}>Let it go</button>
        <button className={`btn${u ? '' : ' primary'}`} disabled={!canLead || !j.fits} title={j.fits ? undefined : j.noFit} onClick={onPlan}>{j.score ? 'Open the file' : 'Plan it'}</button>
        {j.send && <button className="btn" disabled={hours < 1} title={`${j.send.n} runs it with ${j.send.crew.length ? andList(j.send.crew) : 'nobody'}: ${j.send.p} in 100. About ${money(j.send.pay[0])} to ${money(j.send.pay[1])} comes up to you (a fifth of what is left after the house's share), and the risk is his.`} onClick={onSend}>Send {j.send.n.split(' ')[0]}</button>}
        {u && <button className="btn primary" disabled={!canLead || !j.fits || hours < 3} title={!j.fits ? j.noFit : hours < 3 ? 'It takes three hours to set going, and you do not have them today.' : 'Three hours, an even split, and nothing else to decide.'} onClick={onUsual}>The usual way</button>}
      </div>
    </div>
  );
}

/** The label for it, and what it means. */
export const Said = ({ word }: { word: NonNullable<JobCard['word']> }) => <Hover tip={word.heard ? 'Somebody came to you with this job, and this is what the story they told you is worth. It is in the odds and the pay already.' : 'Somebody has been talking about this job, or has stopped. It is in the odds already.'}>What was said</Hover>;
/** "12 in 100 easier, and pays 35% more" */
export function wordOf({ odds, pay }: NonNullable<JobCard['word']>) {
  const xs = [odds && `${Math.abs(odds)} in 100 ${odds > 0 ? 'easier' : 'harder'}`, pay && `pays ${Math.abs(pay)}% ${pay > 0 ? 'more' : 'less'}`].filter(Boolean);
  return xs.length ? xs.join(', and ') : 'nothing that changes the odds';
}

function sourceLine(j: JobCard) {
  const g = j.giver;
  if (g && j.word?.heard && j.source === 'tip') return <><PersonLink p={g} /> told you about this.</>;
  if (!g) return j.source === 'own' ? 'You noticed this yourself.' : `${j.sourceLine[0].toUpperCase()}${j.sourceLine.slice(1)}.`;
  switch (j.source) {
    case 'capo': return <>{j.sourceLine.replace(/^from (.)/, (_m, x: string) => x.toUpperCase())}, <PersonLink p={g} />, wants it done.</>;
    case 'boss': return <>The boss, <PersonLink p={g} />, wants it done.</>;
    case 'tip': return <><PersonLink p={g} /> owes you, and passed this along.</>;
    case 'crew': return <><PersonLink p={g} />, from your crew, brought it to you.</>;
    default: return <>You noticed this yourself.</>;
  }
}

export function PlanJob({ j, onClose }: { j: JobCard; onClose: () => void }) {
  const nav = useNav();
  const [approach, setApproach] = useState(j.usual?.approach ?? j.def);
  const [crew, setCrew] = useState<number[]>(j.usual?.crew.map((x) => x.id) ?? []);
  const [cut, setCut] = useState<Cut>('even');
  const [cautions, setCautions] = useState<string[]>([]);
  const p = useQuery<JobPlanView>({ q: 'job', id: j.id, approach, crew, cut, cautions });
  const a = j.approaches.find((x) => x.key === approach) ?? j.approaches[0];
  const toggle = (id: number) => setCrew((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= j.crew[1] ? c : [...c, id]));
  const toggleCaution = (k: string) => setCautions((c) => (c.includes(k) ? c.filter((x) => x !== k) : c.length >= 3 ? c : [...c, k]));
  const go = async () => {
    const r = await sim.command<string>({ c: 'job_plan', job: j.id, approach, crew, cut, cautions });
    onClose();
    nav.letter({ title: j.label, text: r || 'It is set.', art: JOB_ART[j.cat] ?? 'paper', stamp: 'THE WORK' });
  };
  const hours = sim.latest?.player?.ap ?? 0;
  const need = 3 + (p?.cautions ?? []).filter((x) => cautions.includes(x.key)).reduce((n, x) => n + x.hours, 0);
  return (
    <Sheet><div className="veil" role="dialog" aria-modal="true" aria-labelledby="plan-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="letter plan"><div className="plan-body">
        <Vignette k={JOB_ART[j.cat]} />
        <div className="stamp"><span>THE WORK · {j.catLabel.toUpperCase()}</span><span>{sim.latest?.dateLong}</span></div>
        <h2 id="plan-title">{j.label}</h2>
        <p className="ink2">{j.blurb}</p>
        {j.mark && <p className="job-mark small">{j.mark}</p>}

        <div className="plan-grid">
          <div>
            <div className="tab-label"><span>HOW</span></div>
            <select className="wide" value={approach} onChange={(e) => setApproach(e.target.value)} aria-label="How it is done">
              {j.approaches.map((x) => <option key={x.key} value={x.key}>{x.label}{x.enabled ? `  · ${x.odds}` : '  · not now'}</option>)}
            </select>
            <div className={`oh${a.enabled ? '' : ' why'}`}>{a.enabled ? a.hint : a.reason}</div>
            <div className="muted small">Leans on {a.skill}{a.cost ? `. Costs ${money(a.cost)} up front` : ''}.</div>

            <div className="tab-label"><span>THE SPLIT</span></div>
            <select className="wide" value={cut} onChange={(e) => setCut(e.target.value as Cut)} aria-label="The split">
              {CUTS.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
            <div className="oh">{CUTS.find((c) => c.key === cut)!.hint}</div>

            <div className="tab-label"><span>THE ODDS</span></div>
            {!p ? <div className="muted">Working it out…</div> : (
              <div className="odds-box">
                <div className="big">{p.odds.word}</div>
                <div className="small muted">about {Math.round(p.odds.p * 100)} in 100</div>
                <dl className="facts small">
                  <dt><Hover tip="What comes to you.">Your end</Hover></dt><dd>{payLine(p.odds.pay)}</dd>
                  <dt><Hover tip={FACT_TIP.Heat}>Heat</Hover></dt><dd>{heatWord(p.odds.heat)}{cautions.length > 0 && a.heat !== p.odds.heat && <span className="muted"> ({a.heat} down to {p.odds.heat})</span>}</dd>
                  <dt><Hover tip="How rough it gets for the men on it if it goes wrong.">Risk</Hover></dt><dd>{p.odds.danger}</dd>
                </dl>
                {p.odds.notes.length > 0 && <ul className="notes">{p.odds.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
              </div>
            )}
          </div>
          <div>
            <div className="tab-label"><span>WHO COMES</span><span>{crew.length} of {j.crew[1]}{j.crew[0] > 0 ? `, needs ${j.crew[0]}` : ''}</span></div>
            {p && p.parts.length > 0 && <div className="parts small">
              {p.parts.map((r) => (
                <div key={r.role} className={`part${r.level === 0 ? ' missing' : ''}`}>
                  <Hover tip={<div className="small">{r.use}</div>}><span className="role">{r.label}</span></Hover>
                  {r.level > 0 ? <span>{r.who} <Hover tip={levelTip(r.level)}><Pips level={r.level} /> <span className="muted">{r.word}</span></Hover></span>
                    : <span><span className="blood">Nobody yet.</span> <Hover tip={levelTip(0)}><span className="muted">{r.who ? `${r.who} will be learning it as you go.` : 'Worse odds without one.'}</span></Hover></span>}
                </div>
              ))}
            </div>}
            <div className="cands">
              {!p && <div className="muted">Asking around…</div>}
              {p && p.candidates.length === 0 && <div className="muted small">Nobody you can ask. Men come to work with you through your crew, your family, your set and the people who owe you.</div>}
              {p?.candidates.map((c) => (
                <label key={c.ref.id} className={`cand ${c.word}${crew.includes(c.ref.id) ? ' on' : ''}`}>
                  <input type="checkbox" checked={crew.includes(c.ref.id)} onChange={() => toggle(c.ref.id)} disabled={!crew.includes(c.ref.id) && crew.length >= j.crew[1]} />
                  <span>
                    <b>{c.ref.first} {c.ref.last}</b> <span className="muted small">{c.rel}{c.jobs ? `, ${c.jobs} ${c.jobs === 1 ? 'job' : 'jobs'} with you` : ''}</span>
                    <span className="small block">{c.roles.join(', ') || 'no trade yet'}</span>
                    <span className={`will small ${c.word}`}>{c.word === 'yes' ? 'Will come' : c.word === 'maybe' ? 'Might come' : 'Will not come'}: {c.why}</span>
                    {c.knows && <span className={`small block ${c.knows.tongue === 'talks' ? 'blood' : 'muted'}`}>Knows about {c.knows.list}, and {c.knows.word}.</span>}
                  </span>
                </label>
              ))}
            </div>
            {p && p.cautions.length > 0 && (
              <>
                <div className="tab-label"><span>KEEP IT QUIET</span><span>{cautions.length} of 3 · nothing here is free</span></div>
                <div className="cautions">
                  {p.cautions.map((x) => (
                    <label key={x.key} className={`caution${cautions.includes(x.key) ? ' on' : ''}${x.enabled ? '' : ' off'}`}>
                      <input type="checkbox" checked={cautions.includes(x.key)} disabled={!x.enabled || (!cautions.includes(x.key) && cautions.length >= 3)} onChange={() => toggleCaution(x.key)} />
                      <span>
                        <b>{x.label}</b>
                        <span className="small block muted">{x.enabled ? x.hint : x.reason}</span>
                        <span className="fx small">{cautionFx(x)}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </>
            )}
          </div>
        </div></div>
        <div className="plan-foot">
          <span className="muted small">{p && <span className="ink2">{p.odds.word[0].toUpperCase() + p.odds.word.slice(1)}, about {Math.round(p.odds.p * 100)} in 100. </span>}{hours < need ? `Planning takes ${need === 3 ? 'three' : need} hours${need === 3 ? '' : ' with what you have asked for'}. You do not have them today.` : `Planning takes ${need === 3 ? 'three' : need} hours of today.`}</span>
          <button className="btn" onClick={onClose}>Not yet</button>
          <button className="btn primary" disabled={!a.enabled || hours < need} onClick={go}>Set it in motion</button>
        </div>
      </div>
    </div></Sheet>
  );
}

export function Deniables({ v }: { v: WorkView }) {
  const nav = useNav();
  const run = async (b: BizView, name: string) => {
    const r = await sim.command<string>({ c: 'cutout', key: b.key, target: b.target });
    if (!r) { nav.refresh(); return; }
    nav.letter({ title: `${b.label}: ${name}`, text: r, art: b.key === 'silence' ? 'car' : b.key === 'away' ? 'piers' : b.key === 'stand' ? 'court' : 'alley', stamp: 'OFF THE BOOKS' });
  };
  return (
    <>
      <div className="tab-label"><span>OFF THE BOOKS</span><span>your deniables</span></div>
      {v.deniables.length === 0 && (
        <div className="muted small">Nobody. When a family owes yours enough, you can call the debt in by putting one of theirs to work for you: a baker's boy, a cousin, a man with a debt to a shylock. They carry, watch, drive, burn, and take the fall. Nobody can connect them to you, until somebody does. Call in a debt from their dossier.</div>
      )}
      <div className="denis">
        {v.deniables.map((d) => (
          <div key={d.ref.id} className={`deni${d.caught ? ' caught' : ''}`}>
            <div className="top"><PersonLink p={d.ref} /><span className="muted small">{d.jobs} {d.jobs === 1 ? 'job' : 'jobs'}{d.busy ? ', on a job now' : ''}{d.caught ? ', held' : ''}</span></div>
            <div className="small">{d.line}</div>
            <div className="nerves" title="How close they are to cracking">
              <span className="k"><Hover tip="How close they are to cracking.">Nerves</Hover></span><span className="track"><i style={{ width: `${Math.min(100, d.nerves)}%` }} className={d.nerves >= 70 ? 'bad' : ''} /></span><span className="num">{d.nerves}</span>
            </div>
            <div className="actions compact">
              {d.actions.map((b) => (
                <button key={b.key} className={`act${b.key === 'silence' ? ' hard' : ''}`} disabled={!b.enabled} title={b.enabled ? b.hint : b.reason} onClick={() => run(b, d.ref.first)}>
                  <span className="l">{b.label}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
