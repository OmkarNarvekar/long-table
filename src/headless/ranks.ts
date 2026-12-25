// Does a letter told to a capo or above ever say "your capo"? The words go through notYourCapo (text.ts, via ownWords) on their way out.
import { notYourCapo } from '../sim/text';
import { readFileSync } from 'node:fs';
let bad = 0;
const say = (ok: boolean, what: string) => { if (!ok) { bad++; console.log('FAIL', what); } };
const line = 'Your capo has told everyone to sit facing doors. "Call your capo." Your capo\'s man waits.';
for (const r of ['capo', 'underboss', 'consigliere', 'boss']) say(!/your capo/i.test(notYourCapo(r, line)), `${r} is told about "your capo"`);
say(notYourCapo('soldier', line) === line && notYourCapo('associate', line) === line, 'a soldier keeps his capo');
const ev = readFileSync(new URL('../sim/events.ts', import.meta.url), 'utf8');
say(/ownWords\(w, realKin\(w, raw0\)\)/.test(ev) && /ownWords\(w, realKin\(w, s\)\)/.test(ev), 'events.ts still sends letter text through ownWords');
console.log(bad ? `${bad} failed` : 'ranks: ok');
process.exit(bad ? 1 : 0);
