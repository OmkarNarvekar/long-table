// A night, by the hour. The clock stops, and the street goes dark one window at a time.
import type { nightView } from '../../sim/v2/night';
import { Hover, money, PersonLink, Portrait, typo } from '../components';
import type { Page } from '../../sim/v2/named';
import type { PersonRef } from '../../sim/viewtypes';
import { oddsOf } from './odds';
import { cap } from './bits';
import { Stage, StAnswer, StAnswers, StHours, StLog, StMet, StSeats, StStreet, StTold, usePlay, Waiting, type StageFoot } from './stage/Stage';

type V = Page<NonNullable<ReturnType<typeof nightView>>>;
const HOURS = ['six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'one', 'two'];

const MORNING: Record<string, string> = { good: 'Nobody can stop grinning. Somebody\'s mother has noticed, and is saying nothing for now.', poor: 'It wasn\'t much, but it was a night out, and everybody came home from it.', bad: 'Nobody says anything on the way home. In a week it\'ll be a funny story, if you\'re lucky.' };

/** The row of houses behind the night: lit early, dark late, with whoever is out walking along it. */
/** What has happened, and who is standing there, if it is somebody. */
export const Met = ({ p, text, past, wary }: { p?: PersonRef; text: string; past?: string; wary?: boolean }) => (p ? <div className="v2-met"><Portrait p={p} size={76} /><div><p className="v2-beat">{typo(text)}</p><p className="small"><PersonLink p={p} />. {past ? <><Hover tip="What you've done before is remembered, and it changes how this goes.">You've met.</Hover> {typo(past)}</> : "You've never met."}{wary && <span className="blood"> You've been to talk about it, and it went badly. You're expected.</span>}</p></div></div> : <p className="v2-beat">{typo(text)}</p>);

export function Houses({ hour, seed, men, day }: { hour: number; seed: number; men: number; day?: boolean }) {
  let r = (seed * 7919 + 13) % 2147483647; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const dark = 0.62 - hour * 0.066, cols = 15, w = 900 / cols;
  return (
    <svg className="v2-houses" viewBox="0 0 900 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="900" height="150" fill={day ? '#8d8f86' : '#1c2028'} /><circle cx={120 + hour * 78} cy={42 - Math.sin((hour / 8) * Math.PI) * 18} r="11" fill={day ? '#cfcab8' : '#d9cfba'} />
      {Array.from({ length: cols }, (_, i) => { const h = 62 + rnd() * 46, x = i * w, t = 132 - h; return <g key={i}><rect x={x} y={t} width={w - 1} height={h} fill={i % 3 ? '#2b2822' : '#26252a'} /><rect x={x - 1} y={t - 4} width={w + 1} height="5" fill="#57503f" />{Array.from({ length: 6 }, (_, k) => { const on = rnd() < dark; return <rect key={k} x={x + 9 + (k % 2) * 25} y={t + 10 + Math.floor(k / 2) * 24} width="13" height="15" fill={on && !day ? '#e3b75a' : '#171510'} />; })}</g>; })}
      <rect y="132" width="900" height="18" fill="#0d0c0a" />
      {Array.from({ length: men }, (_, i) => <g key={i} transform={`translate(${60 + hour * 92 + i * 17} 142)`} fill="#0d0c0a" stroke="#7d7465" strokeWidth=".8"><path d="M-5 0-4-18Q-6-29 0-30 6-29 4-18L5 0H1L0-13-1 0Z" /><path d="M-7-35H7L5-37H3L2-41H-3L-4-37H-6Z" /><circle cy="-33" r="3.6" /></g>)}
    </svg>
  );
}
export function NightOverlay() {
  const { v, go, busy } = usePlay<V>({ page: 'night', act: 'night' });
  if (v === undefined) return <Waiting />;
  if (!v) return null;
  const say = (k: string) => () => void go(k, 'ask'), b = v.beat, met = b?.who === undefined ? undefined : v.refs[b.who];
  const who = v.stage === 'who' && v.lead;
  const foot: StageFoot | undefined = who ? { go: { label: 'Go', on: say('go') }, quiet: { label: v.find ? 'Not tonight' : 'Somewhere else', on: say('back') } } : v.stage === 'morning' ? { go: { label: 'Go to bed', on: say('ok') } } : undefined;
  return (
    <Stage title={v.place ?? 'Tonight'} sub={v.lead && v.stage !== 'morning' ? `${cap(v.lead.prize)}, and ${v.lead.way} in the way` : undefined} view={`${v.stage}${v.hour}${b?.text ?? ''}`} busy={busy} foot={foot}
      strip={<StHours list={HOURS} at={v.hour} tips={{ 6: 'After midnight anybody who is out had better have a reason. Every choice gets a little harder.' }} />} end={v.trouble > 0 && v.stage === 'beat' ? <span className="blood">Somebody has noticed</span> : undefined}
      set={<><StStreet hour={v.hour} men={who ? 0 : Math.max(1, v.crew.length)} seed={v.day} />{who && <StSeats hats label="Who’s coming" on={v.men.filter((m) => m.in).map((m) => m.id)} onPick={(id) => void go(String(id), 'ask')} list={v.men.map((m) => ({ p: v.refs[m.id], name: m.name, note: m.line, off: m.no }))} />}<StMet p={met} /></>}>
      {v.stage === 'dusk' && <><StTold>{v.leads.length === 1 ? 'Somebody has heard about something.' : 'Everybody has heard about something.'}</StTold>
        <StAnswers label="What to do tonight">
          {v.leads.map((l) => <StAnswer key={l.i} say={l.place} hint={`${cap(l.prize)}. ${l.about}`} busy={busy} onPick={say(String(l.i))} price={{ more: `about ${money(l.pay)} · ${l.risk}${l.tip ? ` · ${l.tip} heard about it` : ''}` }}><span className="hint">In the way: {l.way}. {typo(l.wayLine)}</span></StAnswer>)}
          <StAnswer say="Stay on the step" hint="There’ll be other nights. There always are." busy={busy} onPick={say('home')} />
        </StAnswers></>}
      {who && <StTold>{`Who’s coming?\n\n${who.line} ${who.about}\n\n${who.wayLine}`}</StTold>}
      {v.stage === 'beat' && b && <><StTold>{b.text}</StTold>
        {met && <p className="ink2">{met.first} {met.last}. {b.past ? <><Hover tip="What you’ve done before is remembered, and it changes how this goes.">You’ve met.</Hover> {typo(b.past)}</> : 'You’ve never met.'}</p>}
        <StAnswers>
          {b.opts.map((o) => <StAnswer key={o.key} say={o.label} busy={busy} onPick={say(o.key)} price={{ odds: oddsOf(o.p), why: o.why.map((x, i) => <div key={i}>{x}</div>), more: o.who }} />)}
          {b.home && <StAnswer say="Take what you’ve got, and go home" busy={busy} onPick={say('home')} price={{ more: `with ${money(v.take)}` }} />}
        </StAnswers></>}
      {v.stage === 'split' && <><StTold>{`${money(v.take)}, on the floor.\n\nEverybody’s looking at it, and then at you.`}</StTold><StAnswers>{v.splits.map((s) => <StAnswer key={s.key} say={s.label} hint={s.hint} busy={busy} onPick={say(s.key)} />)}</StAnswers></>}
      {v.stage === 'morning' && <StTold>{MORNING[v.end ?? 'poor']}</StTold>}
      <StLog list={v.log} max={v.stage === 'morning' ? 9 : 3} />
    </Stage>
  );
}
