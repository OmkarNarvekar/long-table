// What the honest trades' plays have in common on the stage: the stamp across the set at the end of one, somebody sitting opposite, and the
// rooms that it all happens in.
import type { ReactNode } from 'react';
import type { Mood } from '../../../sim/face';
import type { PersonRef } from '../../../sim/viewtypes';
import { StSeats, StStamp, type Seat } from '../stage/Stage';
import './scene.css';

export const Stamped = ({ good, children }: { good?: boolean; children: ReactNode }) => <div className="nw-stamp"><StStamp good={good}>{children}</StStamp></div>;
/** One person across the table, as large as the set allows. */
export const Opposite = ({ p, mood, note, stamp, tone, label }: { p?: PersonRef; mood?: Mood; note?: ReactNode; stamp?: ReactNode; tone?: Seat['tone']; label: string }) => (p ? <div className="nw-one"><StSeats label={label} list={[{ p, mood, note, stamp, tone, name: `${p.first} ${p.last}` }]} /></div> : null);
const Wall = ({ children }: { children: ReactNode }) => <svg className="stg-wall" viewBox="0 0 900 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{children}</svg>;
const many = (n: number, f: (i: number) => ReactNode) => Array.from({ length: Math.max(0, n) }, (_, i) => f(i));

/** The back office of a bank: panelling, the clock, and the name on the glass the wrong way round. */
export const Office = () => <Wall>
  <rect className="a" width="900" height="640" /><path className="b" d="M0 400H900V640H0Z" /><path className="l" d="M0 400H900M0 412H900M90 412V640M270 412V640M450 412V640M630 412V640M810 412V640" />
  <rect className="glass" x="250" y="60" width="400" height="230" /><path className="l" d="M250 60H650V290H250ZM450 60V290" /><g transform="translate(900 0) scale(-1 1)"><text x="450" y="190" textAnchor="middle">SAVINGS</text></g>
  <circle className="face" cx="770" cy="130" r="44" /><path className="hand" d="M770 130V98M770 130L748 118" />
</Wall>;
/** The front of the bank, from behind the counter. The door is at the far end, and the street is on the other side of it. */
export const Banking = ({ shut }: { shut?: boolean }) => <Wall>
  <rect className="a" width="900" height="640" /><path className="b" d="M0 470H900V640H0Z" /><path className="l" d="M0 470H900M0 96H900M0 108H900" />
  {many(4, (i) => <g key={i}><path className="b" d={`M${250 + i * 190} 108H${290 + i * 190}V470H${250 + i * 190}Z`} /><path className="l" d={`M${242 + i * 190} 108H${298 + i * 190}M${242 + i * 190} 470H${298 + i * 190}M${264 + i * 190} 120V458M${277 + i * 190} 120V458`} /></g>)}
  <path d="M34 170H196V470H34Z" fill={shut ? 'var(--pic-soot)' : 'var(--pic-sand)'} /><path className="l" d="M34 170H196V470H34ZM115 170V470M34 214H196" />
  <g transform="translate(900 0) scale(-1 1)"><text className="nw-small" x="785" y="200" textAnchor="middle">BANK</text></g>
  {shut && <g><path d="M80 290H150V330H80Z" fill="var(--pic-cloth)" /><path className="l" d="M80 290L115 262L150 290" /></g>}
</Wall>;
/** A lawyer's room, over a bakery. */
export const Chambers = () => <Wall>
  <rect className="a" width="900" height="640" /><path className="b" d="M0 430H900V640H0Z" /><path className="l" d="M0 430H900M0 442H900" />
  {[36, 664].map((x, s) => <g key={x}><path fill="var(--pic-wood)" d={`M${x} 40H${x + 200}V430H${x}Z`} />{many(4, (r) => <g key={r}><path fill="var(--pic-soot)" d={`M${x + 10} ${52 + r * 94}H${x + 190}V${134 + r * 94}H${x + 10}Z`} />{many(11, (i) => { const h = 50 + ((i * 7 + r * 5 + s * 3) % 5) * 6; return <path key={i} fill={['var(--pic-brick)', 'var(--pic-green)', 'var(--pic-stone)', 'var(--pic-red)', 'var(--pic-straw)'][(i * 3 + r + s) % 5]} opacity=".75" d={`M${x + 13 + i * 16} ${134 + r * 94 - h}H${x + 26 + i * 16}V${134 + r * 94}H${x + 13 + i * 16}Z`} />; })}</g>)}</g>)}
  <rect className="glass" x="330" y="50" width="240" height="300" /><path className="l" d="M330 50H570V350H330ZM450 50V350M330 200H570" /><path d="M330 350L372 300H410V330H470V280H520V318H570V350Z" fill="var(--pic-coal)" /><circle cx="526" cy="104" r="18" fill="var(--pic-cloth)" />
</Wall>;
/** The room where the jury waits: a long bench, and a window too high to see out of. */
export const JuryRoom = () => <Wall>
  <rect className="a" width="900" height="640" /><path className="b" d="M0 330H900V640H0Z" /><path className="l" d={`M0 330H900M0 342H900${many(9, (i) => `M${50 + i * 100} 342V640`).toString().replaceAll(',', '')}`} />
  {[150, 390, 630].map((x) => <g key={x}><rect className="glass" x={x} y="30" width="120" height="110" /><path className="l" d={`M${x} 30H${x + 120}V140H${x}ZM${x + 40} 30V140M${x + 80} 30V140M${x} 85H${x + 120}`} /></g>)}
</Wall>;
/** The night desk: other people's desks going back into the dark, and a clock that everybody can see. */
export const Newsroom = ({ clock }: { clock: string }) => { const [h, m] = clock.split('.').map(Number), a = (((h % 12) + m / 60) * 30 - 90) * (Math.PI / 180), b = (m * 6 - 90) * (Math.PI / 180), to = (r: number, k: number) => `${450 + Math.cos(k) * r} ${118 + Math.sin(k) * r}`; return <Wall>
  <rect className="b" width="900" height="640" /><path className="a" d="M0 0H900V300H0Z" /><path className="l" d="M0 300H900" />
  {[60, 250, 560, 750].map((x) => <g key={x}><rect className="glass" x={x} y="50" width="110" height="170" /><path className="l" d={`M${x} 50H${x + 110}V220H${x}ZM${x + 55} 50V220M${x} 135H${x + 110}`} /></g>)}
  <circle className="face" cx="450" cy="118" r="62" /><path className="l" d={`M450 118L${to(32, a)}M450 118L${to(50, b)}`} />
  {[130, 450, 770].map((x) => <g key={x}><path className="l" d={`M${x} 0V230`} /><path fill="var(--pic-green)" d={`M${x - 44} 256Q${x} 214 ${x + 44} 256Z`} /><path fill="var(--pic-glow)" opacity=".09" d={`M${x - 44} 256H${x + 44}L${x + 150} 640H${x - 150}Z`} /></g>)}
</Wall>; };
/** A desk at night, with the lamp on. */
export const Lamplight = ({ low }: { low?: boolean }) => <Wall>
  <rect width="900" height="640" fill="var(--pic-soot)" /><path d="M450 40L900 560V640H0V560Z" fill="var(--pic-glow)" opacity={low ? '.04' : '.1'} /><path className="l" d="M450 0V22" /><path d="M372 62Q376 20 450 20T528 62Z" fill="var(--pic-green)" /><path d="M380 62H520L508 72H392Z" fill={low ? 'var(--pic-line)' : 'var(--pic-lamp)'} />
</Wall>;
/** The back of a shop, before it opens. */
export const Workroom = () => <Wall>
  <rect className="a" width="900" height="640" /><path className="b" d="M0 560H900V640H0Z" /><path className="l" d="M0 560H900" />
  {[60, 640].map((x) => <g key={x}><path className="l" d={`M${x} 96H${x + 200}M${x} 176H${x + 200}`} />{many(6, (i) => <path key={i} fill={['var(--pic-stone)', 'var(--pic-straw)', 'var(--pic-brick)'][i % 3]} opacity=".55" d={`M${x + 8 + i * 32} ${i % 2 ? 60 : 68}H${x + 34 + i * 32}V95H${x + 8 + i * 32}ZM${x + 12 + ((i * 2) % 6) * 32} ${i % 2 ? 146 : 138}H${x + 32 + ((i * 2) % 6) * 32}V175H${x + 12 + ((i * 2) % 6) * 32}Z`} />)}</g>)}
  <rect className="glass" x="350" y="30" width="200" height="130" /><path className="l" d="M350 30H550V160H350ZM450 30V160" />{[300, 600].map((x) => <g key={x}><path className="l" d={`M${x} 0V30`} /><path fill="var(--pic-lamp)" d={`M${x - 26} 50Q${x} 18 ${x + 26} 50Z`} /></g>)}
</Wall>;
