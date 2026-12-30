// One lead, whatever size it is: a small night, a job, or a big score with a plan of the place. The card says only what tells two of them
// apart: what it is, who told you, whose money, what it pays and how rough it gets. The sheet has the rest of it, and the other ways.
import { useEffect, useState, type ReactNode } from 'react';
import type { JobCard, WorkView } from '../../sim/view3';
import type { ScoreScreen } from '../../sim/heist/view';
import type { workView } from '../../sim/v2/workpage';
import { sim } from '../client';
import { Hover, money, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { Face, Name, PersonRow } from '../people';
import { PlanDrawing } from '../plan';
import { payLine, Said, wordOf } from '../screens/Work';
import { Foot, Sheet } from '../sheet';
import { Acts, cap, count, KV, Price, Sub, useDo, type usePage, W } from './bits';
import { Deeds, type Deed } from '../Deeds';

export type V = NonNullable<ReturnType<typeof usePage<ReturnType<typeof workView>>>>;
type Tale = V['faces'][number];
type Act = Tale['acts'][number];
export interface One {
  id: number; score?: boolean; kind: ReactNode; title: string; where: string; left: ReactNode; soon: boolean;
  teller?: { id?: number; text: ReactNode }; whose: ReactNode; pays: string; risk: string; brass?: boolean;
  /** The main thing to do about it, and why not. */
  go: Act | { key: 'plan' | 'file'; label: string; off?: string }; off?: string; takes?: number;
}
/** These spend the evening themselves, so their own price says nothing. */
const TAKES: Record<string, number> = { 'out.go': 3, 'fd.go': 2 };
const kindOfAct = (key: string) => key.split(':')[0];
const Mine = ({ f }: { f: { short: string; tip?: string; tip2?: string } }) => <Hover tip={<><h5>{typo(f.short)}</h5><div>{typo(f.tip2 ?? f.tip ?? '')}</div></>}>{typo(f.short)}</Hover>;
const daysLeft = (n: number) => (n < 1 ? 'Tonight or never' : `${count(n, 'day')} left`);

export function ofJob(j: JobCard, f: Tale | undefined, r: V['refs'], you: WorkView['you']): One {
  const best = j.approaches.find((a) => a.key === j.def) ?? j.approaches[0], pay = j.usual?.pay ?? best?.pay, act = f?.acts.find((a) => kindOfAct(a.key) === 'out.go');
  const who = f?.who !== undefined ? r[f.who] : undefined, by = f?.by !== undefined ? r[f.by] : undefined, off = !you.canLead ? you.why : j.fits ? undefined : j.noFit;
  const teller = f?.asked !== undefined && r[f.asked] ? { id: f.asked, text: <><Name p={r[f.asked]} quiet /> <W k="asked">asked for you</W>.</> }
    : j.source === 'own' ? { text: 'It was your own idea.' }
      : by ? { id: by.id, text: f?.how ? typo(f.how) : <><Name p={by} quiet /> wants it done.</> } : { text: `${cap(j.sourceLine)}.` };
  return {
    id: j.id, score: !!j.score, title: j.label, where: j.venue ? `${j.venue}, ${j.hood}` : j.hood, teller, brass: f?.asked !== undefined || j.source === 'own',
    kind: f?.night ? <Hover tip={<><h5>{f.night.label}</h5><div>{typo(f.night.tip)}</div></>}>{f.night.label}</Hover> : cap(j.catLabel),
    left: j.eye ? <>{j.eye.by.last}’s crew takes it on {j.eye.until}</> : f ? daysLeft(f.days) : `Until ${j.expires}`, soon: !!j.eye || !!f && f.days < 7,
    whose: who ? <Name p={who} quiet /> : f?.firm ? cap(typo(f.firm)) : f ? <Mine f={f} /> : j.ground ? cap(typo(j.ground)) : 'Nobody you know',
    pays: pay ? payLine(pay) : 'Nobody has said', risk: j.danger,
    ...(j.score ? { go: { key: 'file' as const, label: 'Open the file' }, off } : act ? { go: act, off: act.block, takes: TAKES['out.go'] } : { go: { key: 'plan' as const, label: 'Set it up' }, off, takes: 3 }),
  };
}
export function ofFind(f: V['finds'][number], r: V['refs']): One {
  const by = f.by !== undefined ? r[f.by] : undefined, act = f.acts.find((a) => kindOfAct(a.key) === 'fd.go')!;
  return {
    id: f.id, title: cap(f.place), where: f.hood, left: daysLeft(f.days), soon: f.days < 7, pays: `about ${money(f.pay)}`, risk: f.risk, whose: <Mine f={f} />,
    kind: <Hover tip="Quick work for a small crew. A few choices, and home by two.">A small night</Hover>,
    teller: by ? { id: by.id, text: <><Name p={by} quiet /> heard about it.</> } : undefined, go: act, off: act.block, takes: TAKES['fd.go'],
  };
}

/** The place on paper, before anybody has been to look. */
function Plan({ job }: { job: number }) {
  const s = useQuery<ScoreScreen>({ q: 'score', job }, [job]), f = s?.file;
  return f?.map ? <div className="wk-plan" aria-hidden="true"><PlanDrawing map={f.map} blind={!f.facts.find((x) => x.k === 'goods')?.known} /></div> : null;
}

export function LeadCard({ x, r, once, onPlan, onMore }: { x: One; r: V['refs']; once?: string; onPlan: () => void; onMore: () => void }) {
  const nav = useNav(), { busy, run, answer } = useDo(), a = x.go, p = x.teller?.id !== undefined ? r[x.teller.id] : undefined;
  const press = () => { if (a.key === 'file') nav.score(x.id); else if (a.key === 'plan') onPlan(); else void run(a.key, undefined, a.label, 'alley', a as Act); };
  return (
    <article className={`desk wk-lead${x.score ? ' score' : ''}${x.brass ? ' yours' : ''}`}>
      <div className="wk-text">
        <header><div><div className="t"><span>{x.kind}</span><span className={x.soon ? 'blood' : ''}>{x.left}</span></div><h3 className="n">{typo(x.title)}</h3><div className="wk-where">{cap(typo(x.where))}</div></div></header>
        {x.teller && <div className="wk-told">{p && <Face p={p} size="s" />}<span>{x.teller.text}</span></div>}
        <dl><div><dt><W k="whosemoney">Whose money</W></dt><dd>{x.whose}</dd></div><div><dt><Hover tip="What it should bring in, before anybody is paid.">Pays</Hover></dt><dd>{cap(x.pays)}</dd></div><div><dt><Hover tip="How rough it gets for whoever is there if it goes wrong.">Risk</Hover></dt><dd>{cap(x.risk)}</dd></div></dl>
        <footer><button type="button" className="btn" disabled={!!x.off || busy} onClick={press}>{typo(a.label)}</button><button type="button" className="plink" onClick={onMore}>More ways</button>
          {answer ? <p className="why" role="status">{typo(answer.text)}</p> : x.off ? x.off !== once && <p className="why">{typo(x.off)}</p> : <Price hours={x.takes} />}</footer>
      </div>
      {x.score && <Plan job={x.id} />}
    </article>
  );
}

const Points = ({ list }: { list: (string | undefined)[] }) => <>{list.filter(Boolean).map((t) => <p key={t} className="wk-line">{typo(t!)}</p>)}</>;
/** Everything else about it, and everything else that can be done about it. */
export function LeadSheet({ x, j, f, find, r, you, onClose, onPlan }: { x: One; j?: JobCard; f?: Tale; find?: V['finds'][number]; r: V['refs']; you: WorkView['you']; onClose: () => void; onPlan: () => void }) {
  const nav = useNav(), { busy, run, answer } = useDo(), [drop, setDrop] = useState(false), a = x.go;
  const who = f?.who !== undefined ? r[f.who] : undefined, by = f?.by !== undefined ? r[f.by] : undefined, asked = f?.asked !== undefined ? r[f.asked] : undefined;
  const press = async () => { if (a.key === 'file') { onClose(); nav.score(x.id); } else if (a.key === 'plan') { onClose(); onPlan(); } else await run(a.key, undefined, a.label, 'alley', a as Act); };
  const leave = async () => { if (!drop) { setDrop(true); return; } if (find) await run(`wk.skip:${x.id}`, undefined, 'Let it go'); else { const no = await sim.command<string>({ c: 'job_drop', job: x.id }); if (no) nav.toast(no); nav.refresh(); } onClose(); };
  useEffect(() => { if (!drop) return; const t = setTimeout(() => setDrop(false), 4000); return () => clearTimeout(t); }, [drop]);
  const up = f?.acts.some((y) => y.key.startsWith('up.')), others = (f?.acts ?? []).filter((y) => y.key !== a.key);
  const send: Deed[] = j?.send && !up ? [{ key: 'send', label: `Send ${j.send.n}`, hint: `About ${money(j.send.pay[0])} to ${money(j.send.pay[1])} comes up to you. The risk is his.`, hours: 1, off: you.hours < 1 ? 'Not enough hours left today.' : undefined }] : [];
  const doSend = async () => { const no = await sim.command<string>({ c: 'job_send', job: x.id }); onClose(); nav.refresh(); nav.letter({ title: `Sent ${j!.send!.n}`, text: no || 'It is set.', art: 'alley' }); };
  return (
    <Sheet size={x.score ? 'l' : 'm'} kicker={x.kind} title={x.title} beside={x.where} aside={<span className={x.soon ? 'blood' : ''}>{x.left}</span>} onClose={onClose}
      foot={<Foot price={{ hours: x.takes }} say={answer?.text ?? x.off} quiet={<button type="button" className="plink" onClick={() => void leave()}>{drop ? 'Let it go. Sure?' : 'Let it go'}</button>}><button type="button" className="btn primary" disabled={!!x.off || busy} onClick={() => void press()}>{typo(a.label)}</button></Foot>}>
      <div className={x.score ? 'wk-sheet score' : 'wk-sheet'}>
        <div>
          <p className="wk-tale">{typo(j ? j.blurb : `${find!.line} ${cap(find!.prize)}. ${find!.about}`)}</p>
          {asked && <PersonRow p={asked} quiet line={<><W k="asked">Asked for you by name</W>.</>} />}
          {by && <PersonRow p={by} quiet line={typo([f?.how, f?.wants].filter(Boolean).join(' ') || 'Wants it done.')} />}
          {j?.meant && <PersonRow p={j.meant} quiet line="It was put aside for this crew." />}
          {j?.eye && <PersonRow p={j.eye.by} quiet line={`Has an eye on it, and takes it on ${j.eye.until}.`} tone="blood" />}
          <Sub tip="Every job takes something from somebody, and that decides who minds.">Whose money</Sub>
          {who ? <PersonRow p={who} quiet line={typo(f!.line)} note={typo(f!.short)} /> : <p className="wk-line">{x.whose}{f ? `. ${typo(f.line)}` : '.'}</p>}
          <Sub>What you know</Sub>
          <KV rows={[{ k: 'Pays', v: cap(x.pays) }, { k: 'Risk', v: cap(x.risk) }, find && { k: 'In the way', v: `${cap(find.way)}. ${find.wayLine}` }, (f || find) && { k: <W k="knowing">The streets</W>, v: (f ?? find)!.home ? 'Home' : cap((f ?? find)!.knowWord) }, !!j?.ground && !f?.moves.some((m) => m.includes('ground')) && { k: 'Ground', v: cap(j.ground) }, !!j?.word && { k: <Said word={j.word} />, v: cap(wordOf(j.word)) }]} />
          <Points list={[...(f?.moves ?? []), j?.mark]} />
          {f && !x.score && (f.seen.length > 0 || f.more) && <><Sub>{<W k="scouting">What you’ve seen</W>}</Sub>
            {f.seen.length === 0 && <p className="nothing">Nothing yet.</p>}
            {f.seen.map((s) => { const p = s.id !== undefined ? r[s.id] : undefined; return <p key={s.title} className="wk-line"><Hover tip={typo(s.text)}>{typo(s.title)}</Hover>{p && <>: <Name p={p} quiet /></>}{s.helps.length > 0 && <span className="ink2">. A job for {s.helps.join(', or ')}</span>}.</p>; })}
            {f.known && <p className="wk-line">There are no more surprises in it.</p>}</>}
        </div>
        {x.score && <Plan job={x.id} />}
      </div>
      {others.length + send.length > 0 && <><Sub>Other ways</Sub><Acts list={others} refs={r} art="alley" wide /><Deeds list={send} run={doSend} wide /></>}
    </Sheet>
  );
}
