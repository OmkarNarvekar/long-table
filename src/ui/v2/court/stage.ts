// Plays a script (`Beat[]`) out on the courtroom stage, one beat after another. It knows the kinds of beat and nothing about the law:
// a new kind of beat is a new row in `PLAYS`. A tap finishes whatever is going on, or goes on to the next thing.
import type { Beat } from '../../../sim/v2/court/kit';
import type { Mood } from '../../../sim/face';
import { room } from './sound';

type Slam = Extract<Beat, { k: 'slam' }>;
export type Cut = { step: 'word' | 'paper' | 'eyes'; beat: Slam; wide?: boolean };
/** What can be seen. The page draws it. */
export interface Look {
  who?: number; mood?: Mood; sunk?: boolean; line?: { t: string; as: 'say' | 'you' | 'nar'; by?: number; more?: string };
  cut?: Cut; banner?: string; jury: number; hop?: number; verdict?: { judge?: number; words: string[]; won: boolean; ask: boolean; more?: boolean };
}
type Play<K extends Beat['k']> = (s: Stage, b: Extract<Beat, { k: K }>) => Promise<void> | void;
const PLAYS: { [K in Beat['k']]: Play<K> } = {
  say: async (s, b) => { s.show({ who: b.who, mood: b.mood, sunk: b.fx === 'sink' }); s.move(b.fx); await s.speak({ t: `“${b.t}”`, as: 'say', by: b.who }); },
  you: (s, b) => s.speak({ t: `“${b.t}”`, as: 'you' }),
  nar: (s, b) => s.speak({ t: b.t, as: 'nar' }),
  face: (s, b) => { s.show({ who: b.who, mood: b.mood, sunk: b.fx === 'sink' }); s.move(b.fx); },
  banner: async (s, b) => { s.show({ line: undefined, banner: b.t }); room.play('shut'); await s.wait(1500); s.show({ banner: undefined }); },
  music: (_s, b) => room.music(b.name),
  sound: (_s, b) => room.play(b.name),
  jury: async (s, b) => { s.show({ jury: b.from }); const up = b.to > b.from, step = up ? 1 : -1; for (let n = b.from; n !== b.to; n += step) { s.show({ jury: n + step, hop: up ? n : n - 1 }); room.play(up ? 'juror' : 'fall', Math.abs(n - b.from)); await s.wait(up ? 230 : 200); } s.show({ hop: undefined }); },
  slam: async (s, b) => {
    s.show({ cut: { step: 'word', beat: b } }); s.flash(); s.quake(); room.play('slam'); await s.wait(1150);
    s.show({ cut: { step: 'paper', beat: b } }); room.play('page'); await s.wait(400); await s.tap();
    s.show({ cut: { step: 'eyes', beat: { ...b, mood: b.hit ? 'uneasy' : b.mood } } }); for (let i = 0; i < (b.last ? 3 : 2); i++) { room.play('heart'); await s.wait(b.last ? 820 : 700); }
    if (b.hit) { s.show({ cut: { step: 'eyes', beat: b, wide: true } }); s.flash(); s.quake(); room.play('slam'); room.play('gasp'); await s.wait(900); }
    s.show({ cut: undefined, who: b.who, mood: b.mood, line: undefined }); if (b.hit) s.move('shake');
  },
  verdict: async (s, b) => {
    const v = { judge: b.judge, won: b.won, words: [] as string[], ask: true }; s.show({ line: undefined, verdict: v }); await s.wait(1700); s.show({ verdict: { ...v, more: true } }); await s.tap(); room.music('');
    const words = b.won ? ['Not', 'guilty'] : ['Guilty']; for (let i = 1; i <= words.length; i++) { s.show({ verdict: { ...v, ask: false, words: words.slice(0, i) } }); room.play('slam'); s.quake(); await s.wait(820); }
    room.play(b.won ? 'win' : 'lose'); await s.wait(1700); await s.tap();
  },
};

export class Stage {
  look: Look; busy = false;
  /** Set by the page: what to redraw, and the two things that move by themselves. */
  person?: HTMLElement | null; floor?: HTMLElement | null; light?: HTMLElement | null;
  private next?: () => void; private typed?: () => void; private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches; private gone = false;
  constructor(jury: number, private readonly draw: () => void) { this.look = { jury }; }
  show(more: Partial<Look>) { this.look = { ...this.look, ...more }; if (!this.gone) this.draw(); }
  wait(ms: number) { return new Promise<void>((done) => { if (this.gone || this.still) { done(); return; } const end = () => { clearTimeout(t); if (this.next === end) this.next = undefined; done(); }, t = setTimeout(end, ms); this.next = end; }); }
  tap() { return new Promise<void>((done) => { if (this.gone) { done(); return; } this.next = () => { this.next = undefined; done(); }; }); }
  /** The page calls this when a line has been typed out, and gives it a way to finish early. */
  typing(finish?: () => void) { this.typed = finish; }
  async speak(line: NonNullable<Look['line']>) { this.show({ line: { ...line, more: 'Go on' } }); await this.tap(); }
  /** Somebody touched the screen. */
  touch(): boolean { if (this.typed) { this.typed(); return true; } if (this.next) { this.next(); return true; } return this.busy; }
  move(fx?: 'beat' | 'shake' | 'sink' | 'in') {
    if (this.still || !this.person || !fx || fx === 'sink') return;
    const x = (n: number, y = 0) => ({ transform: `translate(${n}%, ${y}%)` });
    this.person.animate(fx === 'shake' ? [x(0), x(-3.5), x(3.5), x(-3), x(3), x(0)] : fx === 'beat' ? [x(0), x(0, 2), x(0)] : [{ transform: 'translate(18%, 0)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: fx === 'shake' ? 480 : 320, easing: 'ease-out' });
  }
  flash() { if (!this.still) this.light?.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 480 }); }
  quake() { if (!this.still) this.floor?.animate(['0,0', '-7px,5px', '7px,-4px', '-5px,3px', '0,0'].map((t) => ({ transform: `translate(${t})` })), { duration: 300 }); }
  async run(beats: Beat[]) { this.busy = true; for (const b of beats) { if (this.gone) return; await (PLAYS[b.k] as Play<Beat['k']>)(this, b as never); } this.busy = false; }
  leave() { this.gone = true; this.next?.(); room.music(''); }
}
