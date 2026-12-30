// A night, by the hour. The clock stops, and the street goes dark one window at a time.
import type { nightView } from '../../sim/v2/night';
import { Hover, money, typo } from '../components';
import type { Page } from '../../sim/v2/named';
import { oddsOf } from './odds';
import { cap } from './bits';
import { Stage, StAnswer, StAnswers, StHours, StLog, StMet, StSeats, StStreet, StTold, usePlay, Waiting, type StageFoot } from './stage/Stage';

type V = Page<NonNullable<ReturnType<typeof nightView>>>;
const HOURS = ['six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'one', 'two'];

const MORNING: Record<string, string> = { good: 'Nobody can stop grinning. Somebody\'s mother has noticed, and is saying nothing for now.', poor: 'It wasn\'t much, but it was a night out, and everybody came home from it.', bad: 'Nobody says anything on the way home. In a week it\'ll be a funny story, if you\'re lucky.' };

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
