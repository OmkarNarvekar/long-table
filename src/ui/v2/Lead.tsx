// One lead, whatever size it is: a small night, a job, or a big score with a plan of the place. Everything that's known is on the card, and so is
// everything that can be done about it. The band across the top says whose money it is, and wears that colour everywhere on the page.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { JobCard, WorkView } from '../../sim/view3';
import type { ScoreScreen } from '../../sim/heist/view';
import type { workView } from '../../sim/v2/workpage';
import { JOB_ART, Vignette } from '../art';
import { sim } from '../client';
import { Hover, money, typo, useNav } from '../components';
import { Deeds, type Deed } from '../Deeds';
import { useQuery } from '../hooks';
import { Face, Name } from '../people';
import { PlanDrawing } from '../plan';
import { payLine, Said, wordOf } from '../screens/Work';
import { Acts, cap, count, Price, useDo, type usePage, W } from './bits';

export type V = NonNullable<ReturnType<typeof usePage<ReturnType<typeof workView>>>>;
type Tale = V['faces'][number];
type Find = V['finds'][number];
type Act = Tale['acts'][number];
/** These spend the evening themselves, so their own price says nothing. */
const TAKES: Record<string, number> = { 'out.go': 3, 'fd.go': 2 };
const kindOfAct = (key: string) => key.split(':')[0];
const daysLeft = (n: number) => (n < 1 ? 'Tonight or never' : `${count(n, 'day')} left`);
const ROUGH = /die|dangerous|rough|bad/i;

const Mark = ({ children }: { children: ReactNode }) => <p className="wk-mark-line">{children}</p>;
const Told = ({ p, children }: { p?: V['refs'][number]; children: ReactNode }) => <div className="wk-told">{p && <Face p={p} size="s" />}<span>{children}</span></div>;
const Knows = ({ f }: { f: { home: boolean; knowWord: string } }) => <W k="knowing">{f.home ? 'home' : f.knowWord}</W>;

/** The place on paper, before anybody has been to look. */
function Plan({ job }: { job: number }) {
  const s = useQuery<ScoreScreen>({ q: 'score', job }, [job]), f = s?.file;
  return f?.map ? <div className="wk-plan" aria-hidden="true"><PlanDrawing map={f.map} blind={!f.facts.find((x) => x.k === 'goods')?.known} /></div> : null;
}

/** What every lead has: the band, the drawing, the name, what's known, the two figures, and what to do about it. */
function Frame({ whose, left, soon, kind, title, where, art, pays, risk, go, off, takes, others, quiet, plan, fresh, children }: {
  whose: { key: string; short: string; tip?: string }; left: ReactNode; soon: boolean; kind: ReactNode; title: string; where: ReactNode; art: string; pays: string; risk: string;
  go: { label: string; hint?: string; press: () => void; say?: string }; off?: string; takes?: number; others?: ReactNode; quiet: () => void; plan?: ReactNode; fresh?: boolean; children: ReactNode;
}) {
  const [drop, setDrop] = useState(false), at = useRef<HTMLElement>(null);
  useEffect(() => { if (!drop) return; const t = setTimeout(() => setDrop(false), 4000); return () => clearTimeout(t); }, [drop]);
  useEffect(() => { if (fresh) at.current?.scrollIntoView({ block: 'center' }); }, [fresh]);
  return (
    <article ref={at} className={`wk-lead m-${whose.key}${plan ? ' score' : ''}`}>
      <div className="wk-band"><b><Hover tip={<><h5>{typo(whose.short)}</h5><div>{typo(whose.tip ?? '')}</div></>}>{typo(whose.short)}</Hover></b><span className={soon ? 'soon' : ''}>{left}</span></div>
      <div className="wk-in">
        <header><div><div className="t">{kind}</div><h3 className="n">{typo(title)}</h3><div className="wk-where">{where}</div></div><Vignette k={art} className="wk-art" /></header>
        <div className="wk-known">{children}</div>
        {plan}
        <dl className="wk-figs"><div><dt><Hover tip="What it should bring in, before anybody is paid.">Pays</Hover></dt><dd>{cap(pays)}</dd></div><div><dt><Hover tip="How rough it gets for whoever is there if it goes wrong.">Risk</Hover></dt><dd className={ROUGH.test(risk) ? 'blood' : ''}>{cap(risk)}</dd></div></dl>
        <div className="wk-do">
          <button type="button" className="btn primary wk-go" disabled={!!off} onClick={go.press}><b>{typo(go.label)}</b><i role={go.say ? 'status' : undefined}>{typo(go.say ?? off ?? go.hint ?? '')}</i>{!off && <Price hours={takes} />}</button>
          {others}
          <button type="button" className="plink wk-drop" onClick={() => { if (drop) quiet(); else setDrop(true); }}>{drop ? 'Let it go. Sure?' : 'Let it go'}</button>
        </div>
      </div>
    </article>
  );
}

export function JobLead({ j, f, r, you, fresh, onPlan }: { j: JobCard; f?: Tale; r: V['refs']; you: WorkView['you']; fresh?: boolean; onPlan: () => void }) {
  const nav = useNav(), { busy, run, answer } = useDo(), best = j.approaches.find((a) => a.key === j.def) ?? j.approaches[0], pay = j.usual?.pay ?? best?.pay;
  const who = f?.who !== undefined ? r[f.who] : undefined, by = f?.by !== undefined ? r[f.by] : undefined, asked = f?.asked !== undefined ? r[f.asked] : undefined;
  const act = j.score ? undefined : f?.acts.find((a) => kindOfAct(a.key) === 'out.go'), others = (f?.acts ?? []).filter((a) => a !== act);
  const send: Deed[] = j.send && !others.some((a) => a.key.startsWith('up.')) ? [{ key: 'send', label: `Send ${j.send.n}`, hint: `About ${money(j.send.pay[0])} to ${money(j.send.pay[1])} comes up to you. The risk is his.`, hours: 1, off: you.hours < 1 ? 'Not enough hours left today.' : undefined }] : [];
  const doSend = async () => { const no = await sim.command<string>({ c: 'job_send', job: j.id }); nav.refresh(); nav.letter({ title: `Sent ${j.send!.n}`, text: no || 'It is set.', art: 'alley' }); };
  const off = act ? act.block : !you.canLead ? you.why : j.fits ? undefined : j.noFit;
  const go = j.score ? { label: 'Open the file', hint: 'The plan of the place, the crew and the night.', press: () => nav.score(j.id) }
    : act ? { label: act.label, hint: act.hint, say: answer?.key === act.key ? answer.text : undefined, press: () => { if (!busy) void run(act.key, undefined, act.label, 'alley', act as Act); } } : { label: 'Set it up', hint: 'Who comes, and how it’s done.', press: onPlan };
  return (
    <Frame whose={f ? { key: f.whose, short: f.short, tip: f.tip } : { key: 'nobody', short: cap(j.ground ?? 'Nobody you know') }} soon={!!j.eye || !!f && f.days < 7} left={f ? daysLeft(f.days) : `Until ${j.expires}`}
      kind={f?.night ? <Hover tip={<><h5>{f.night.label}</h5><div>{typo(f.night.tip)}</div></>}>{f.night.label}</Hover> : cap(j.catLabel)} title={j.label} art={JOB_ART[j.cat] ?? 'alley'} fresh={fresh}
      where={<>{typo(j.venue ? `${cap(j.venue)}, ${j.hood}` : j.hood)}{f && <>: <Knows f={f} /></>}</>} pays={pay ? payLine(pay) : 'Nobody has said'} risk={j.danger} go={go} off={off} takes={act ? TAKES['out.go'] : undefined}
      quiet={() => void sim.command<string>({ c: 'job_drop', job: j.id }).then((no) => { if (no) nav.toast(no); nav.refresh(); })} plan={j.score ? <Plan job={j.id} /> : undefined}
      others={<><Acts list={others} refs={r} art="alley" /><Deeds list={send} run={doSend} /></>}>
      <p className="wk-tale">{typo(j.blurb)}</p>
      {by ? <Told p={by}>{f?.how ? typo(f.how) : <><Name p={by} quiet /> wants it done.</>} {f?.wants && <span className="ink2">{typo(f.wants)}</span>}</Told> : j.source === 'own' && <Mark>It was your own idea.</Mark>}
      {asked && asked.id !== by?.id && <Told p={asked}><Name p={asked} quiet /> <W k="asked">asked for you</W>.</Told>}
      {asked && asked.id === by?.id && <Mark><Name p={asked} quiet /> <W k="asked">asked for you</W> by name.</Mark>}
      {j.eye && <Told p={j.eye.by}><Name p={j.eye.by} quiet />’s crew <span className="blood">takes it on {j.eye.until}</span>, if you don’t.</Told>}
      {j.meant && <Mark>It was put aside for <Name p={j.meant} quiet />’s crew.</Mark>}
      {f && (who || f.firm) && <p><b className="wk-loses"><W k="whosemoney">Who loses</W></b> {who ? <Name p={who} quiet /> : cap(typo(f.firm!))}. <span className="ink2">{typo(f.line)}</span></p>}
      {j.word && <p><b><Said word={j.word} /></b> {cap(wordOf(j.word))}.</p>}
      {[...(f?.moves ?? []), j.mark].filter((m): m is string => !!m).map((m) => <p key={m} className="ink2">{typo(m)}</p>)}
      {f && !j.score && (f.seen.length > 0 || f.more) && <p><b><W k="scouting">What you’ve seen</W></b> {f.seen.length === 0 ? 'Nothing yet.' : f.seen.map((s, i) => { const p = s.id !== undefined ? r[s.id] : undefined; return <span key={s.title}>{i ? ' ' : ''}<Hover tip={typo(s.text)}>{typo(s.title)}</Hover>{p && <>: <Name p={p} quiet /></>}{s.helps.length > 0 && <span className="ink2"> (a job for {s.helps.join(', or ')})</span>}.</span>; })}{f.known ? ' There are no more surprises in it.' : ''}</p>}
    </Frame>
  );
}

export function FindLead({ f, r }: { f: Find; r: V['refs'] }) {
  const { busy, run, answer } = useDo(), by = f.by !== undefined ? r[f.by] : undefined, act = f.acts.find((a) => kindOfAct(a.key) === 'fd.go')!, others = f.acts.filter((a) => a !== act && kindOfAct(a.key) !== 'wk.skip');
  return (
    <Frame whose={{ key: f.whose, short: f.short, tip: f.tip2 }} soon={f.days < 7} left={daysLeft(f.days)} kind={<Hover tip="Quick work for a small crew. A few choices, and home by two.">A small night</Hover>} title={cap(f.place)} art="door"
      where={<>{f.hood}: <Knows f={f} /></>} pays={`about ${money(f.pay)}`} risk={f.risk} off={act.block} takes={TAKES['fd.go']} go={{ label: act.label, hint: act.hint, say: answer?.key === act.key ? answer.text : undefined, press: () => { if (!busy) void run(act.key, undefined, act.label, 'alley', act as Act); } }}
      quiet={() => void run(`wk.skip:${f.id}`, undefined, 'Let it go')} others={<Acts list={others} refs={r} art="alley" />}>
      <p className="wk-tale">{typo(f.line)} <b>{cap(typo(f.prize))}.</b> {typo(f.about)}</p>
      {by && <Told p={by}><Name p={by} quiet /> heard about it.</Told>}
      <p><b>In the way</b> {cap(typo(f.way))}. <span className="ink2">{typo(f.wayLine)}</span></p>
    </Frame>
  );
}

/** Something he thought of himself: an hour to put together, and then it's a lead like any other. */
const CAT_ART: Record<string, string> = { hustle: 'cards', fix: 'ring', theft: 'truck', politics: 'court', paper: 'paper', muscle: 'alley', smuggling: 'crane', score: 'vault' };
export function Idea({ x, off, run }: { x: WorkView['ideas'][number]; off?: string; run: () => void }) {
  const cat = Object.keys(CAT_ART).find((k) => x.cat.toLowerCase().includes(k));
  return (
    <button type="button" className={`act wk-idea${x.fit ? ' suits' : ''}`} disabled={!!off} onClick={run}>
      <span className="top"><span>{cap(x.cat)}</span>{x.fit && <em>{x.fit}</em>}</span>
      <Vignette k={CAT_ART[cat ?? ''] ?? 'alley'} className="wk-art" />
      <span className="l">{typo(x.label)}</span><span className="h">{typo(off ?? x.blurb)}</span>
      <span className="price">{off ? x.hood : `1 hour · ${x.hood}`}</span>
    </button>
  );
}
