// A night behind his own bar, an hour at a time: the money on the table, and what would happen if he stayed.
import type { CornerView } from '../../../sim/corner/view';
import { Hover, money, typo } from '../../components';
import { Gauge } from '../../kit';
import { Answer, Answers, Foot, Sheet } from '../../sheet';
import { cap, useSend } from './cards';

export function NightCard({ n }: { n: NonNullable<CornerView['night']> }) {
  const { send, busy } = useSend('corner');
  return (
    <Sheet size="m" owed kicker="Behind the bar" aside={cap(n.place)} title={`${cap(n.clock)} o'clock`} className="nightcard"
      foot={<Foot say={<Hover tip="What you’d go home with if you shut now."><b className="night-pot">{money(n.pot)}</b></Hover>} quiet={!n.last && <button type="button" className="btn" disabled={busy} onClick={() => void send('night.more', 'They came in', undefined, 'bars')}>One more hour</button>}>
        <button type="button" className="btn primary" disabled={busy} onClick={() => void send('night.close', 'You shut the door')}>Shut, and take it</button>
      </Foot>}>
      <p className="night-text" aria-live="polite">{typo(n.said ?? n.text)}</p>
      {(n.a || n.b) && <Answers>{n.a && <Answer say={n.a} busy={busy} onPick={() => void send('night.a')} />}{n.b && <Answer say={n.b} busy={busy} onPick={() => void send('night.b')} />}</Answers>}
      <Gauge label="If you stay another hour" n={n.risk} tone="blood" word={n.risk >= 50 ? 'Somebody will come' : n.risk >= 25 ? 'You’d be pushing it' : n.risk >= 10 ? 'Somebody might come' : 'It’s quiet outside'} tip="The chance that somebody comes through the door in the next hour. They’d take nearly all of it." />
    </Sheet>
  );
}
