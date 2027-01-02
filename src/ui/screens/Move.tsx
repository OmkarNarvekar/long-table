// The planning table for a move on a place: who goes in first, who watches the street, who stays to run it, and the odds.
import { useState } from 'react';
import type { MoveView, Part } from '../../sim/moves';
import type { MoveParts } from '../../sim/types';
import { Hover, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { KV, Sub } from '../kit';
import { Face, PickPeople, type RowOf } from '../people';
import { Chance, chanceOf, Foot, Sheet, Table, Tick } from '../sheet';

const STAT: Record<Part, { key: 'nerve' | 'discretion' | 'acumen'; word: string }> = {
  front: { key: 'nerve', word: 'nerve' }, door: { key: 'discretion', word: 'discretion' }, stay: { key: 'acumen', word: 'head for money' },
};
const ODDS_TIP = 'The man who goes in first counts most: his nerve is the force of the attack, and for a shakedown his presence too. Each other man in the plan adds a little, an empty place takes something off, and men who have worked together before add a bit more. A takeover is set against the man who runs the place (his nerve), how well it is guarded, and the strength of the outfit behind it. Going tonight, or a leak, costs a little. If you wait, an outfit that holds those streets may get wind of it and spoil it. With a cunning of 12 you hear of that in time to send more men or double the effort.';
const WILL = { yes: 'will come', maybe: 'might come', no: 'won’t come' } as const;

/** The planning table for a move on a place: one man to each part, and the odds as he is put there. */
export function PlanMove({ move, venue, onClose }: { move: string; venue: number; onClose: () => void }) {
  const nav = useNav();
  const [parts, setParts] = useState<MoveParts>(() => ({ front: sim.latest?.player?.id }));
  const [open, setOpen] = useState<Part>('front');
  const [tonight, setTonight] = useState(false);
  const m = useQuery<MoveView>({ q: 'move', key: move, venue, parts, tonight });
  const now = tonight && !!m?.tonight;
  const set = (k: Part, id?: number) => setParts((cur) => {
    const n: MoveParts = { ...cur };
    // one man, one part: giving him a second takes him off the first
    if (id !== undefined) for (const x of Object.keys(n) as Part[]) if (n[x] === id) delete n[x];
    if (id === undefined) delete n[k]; else n[k] = id;
    return n;
  });
  const go = async () => {
    const r = await sim.command<string>({ c: 'move', key: move, venue, parts, tonight: now });
    onClose();
    nav.letter({ title: m?.title ?? 'It is set', text: r || 'It is set.', art: 'alley', stamp: 'THE STREET' });
  };
  const hours = sim.latest?.player?.ap ?? 0, short = !!m && hours < m.hours;
  if (!m) return <Sheet size="l" kicker="The street" label="A move on a place" onClose={onClose}><p className="muted">Asking around…</p></Sheet>;
  const manAt = (k: Part) => m.men.find((x) => x.ref.id === parts[k]), isYou = (k: Part) => parts[k] === m.you.ref.id;
  const wordAt = (x: MoveView['men'][number], k: Part) => (k === 'stay' ? x.stayWord : x.word);
  const allCome = m.parts.every((p) => { const x = manAt(p.key); return !x || wordAt(x, p.key) === 'yes'; });
  const s = STAT[open], man = manAt(open), part = m.parts.find((p) => p.key === open)!;
  const rows: RowOf[] = [
    { p: m.you.ref, note: 'you', end: `${s.word} ${m.you[s.key]}` },
    ...m.men.slice().sort((a, b) => Number(wordAt(a, open) === 'no') - Number(wordAt(b, open) === 'no') || b[s.key] - a[s.key])
      .map((x): RowOf => ({ p: x.ref, note: x.rel, line: `${WILL[wordAt(x, open)]}${x.why ? `, ${x.why}` : ''}`.replace(/^./, (c) => c.toUpperCase()), end: `${s.word} ${x[s.key]}`, tone: wordAt(x, open) === 'no' ? 'blood' : undefined })),
  ];
  // the next place that nobody has is the one he is asked about next
  const pick = (id: number) => { const off = parts[open] === id; set(open, off ? undefined : id); if (!off) { const next = m.parts.find((p) => p.key !== open && (parts[p.key] === undefined || parts[p.key] === id)); if (next && parts[open] === undefined) setOpen(next.key); } };
  return (
    <Sheet size="l" kicker="The street" title={m.title} beside={m.place} onClose={onClose}
      foot={<Foot price={{ hours: m.hours, odds: chanceOf(m.odds.p), why: ODDS_TIP }} say={!m.enabled ? m.reason : short ? 'You haven’t that many left today.' : now ? 'It will be over by morning.' : 'It will be a month or more in coming.'} quiet={<button type="button" className="plink" onClick={onClose}>Not yet</button>}>
        <button type="button" className="btn primary" disabled={!m.enabled || short} onClick={go}>{now ? 'Go tonight' : 'Send them'}</button>
      </Foot>}>
      <Table picks={(
        <>
          <div className="move-parts" role="group" aria-label="Who does what">
            {m.parts.map((p) => {
              const x = manAt(p.key), ref = isYou(p.key) ? m.you.ref : x?.ref;
              return (
                <button key={p.key} type="button" aria-pressed={open === p.key} onClick={() => setOpen(p.key)}>
                  <span>{typo(p.label)}</span><Face p={ref} still name={isYou(p.key) ? 'You' : ref ? 'first' : 'Nobody'} note={ref ? `${STAT[p.key].word} ${(x ?? m.you)[STAT[p.key].key]}` : undefined} />
                </button>
              );
            })}
          </div>
          <Sub tip={part.hint} aside={parts[open] !== undefined && <button type="button" className="plink" onClick={() => set(open)}>Nobody</button>}>{part.label}</Sub>
          <PickPeople label={part.label} list={rows} on={parts[open]} onPick={pick} />
          {!m.men.length && <p className="small ink2">There’s nobody you can call on just now. You can go alone.</p>}
        </>
      )}>
        <Chance p={m.odds.p} tip={ODDS_TIP} say={allCome ? undefined : 'If they all come.'} notes={m.odds.notes} />
        <KV rows={[
          { k: <Hover tip="Whether word gets out. It goes by the discretion of the man watching the street: 12 or more and nobody will hear, 7 or more and word may get out, below that it likely will. With nobody watching it’s worst.">Talk</Hover>, v: m.odds.talk },
          { k: <Hover tip="How much notice the street takes. It goes by the discretion of the man watching the street, as talk does.">Heat</Hover>, v: m.odds.heat },
        ]} />
        <p className="small ink2">{typo(m.line)}</p>
        {man && (man.jobs > 0 || man.minds || man.knows) && <p className="small ink2">{typo([man.jobs ? `${man.ref.first} has done ${man.jobs} ${man.jobs === 1 ? 'job' : 'jobs'} with you.` : '', man.minds ? `While ${man.ref.sex === 'f' ? 'she' : 'he'}'s out, ${man.minds} looks after itself, and earns less.` : ''].filter(Boolean).join(' '))}{man.knows && <span className={man.knows.tongue === 'talks' ? 'blood' : ''}> {man.ref.first} knows about {man.knows.list}, and {man.knows.word}.</span>}</p>}
        {m.tonight && <Tick on={tonight} set={setTonight} say="Go tonight" hint={m.tonight.line} />}
      </Table>
    </Sheet>
  );
}
