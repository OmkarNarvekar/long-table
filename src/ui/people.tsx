// Everybody in the game is drawn by one of these (docs/UI.md, "People"). A name or a face opens the file and has the same hover card,
// unless you are choosing somebody: then it has `onPick`, and pressing it chooses.
//
//   <Name p={p} />                       his name, underlined, and what he is to you if he is a friend or a rival
//     as        other words for the link: "His file"
//     quiet     leaves the friend or rival mark off, where the heading or an earlier line has said it
//     flat      only the words, inside something that is itself pressed
//   <Names list={ps} max={4} />          "Sal, Joe and 3 more". The only thing that joins names
//
//   <Face p={p} />                       the face alone. p may be missing: an empty chair, drawn dashed
//     size      's' 40 (a row), 'm' 56 (a card, a line of people), 'l' 92 (choosing a crew, somebody you have met)
//     name      a caption: true or 'first' for the first name, 'last', 'full', or your own words
//     note      a small line under the caption
//     onPick    pressing it chooses him. `on` is chosen, `off` is why he can't be (dashed, and the reason in his hover)
//     bar       0 to 100 under the face; `mark` a small word or badge at the corner; `gone` out of it, faded
//     turned    the picture is turned to the wall: he is dead, and only the card on the back shows
//     still     no button and no hover, inside something that is itself pressed
//     mood      a look for the scene
//   <Faces label="Who's coming">...</Faces>   a line of them, that wraps
//   <Sitter p mood size live />          only the drawing, for the stage: any size, nothing to press
//
//   <PersonRow p={p} line="..." end="$40" />   a face, his name, a line about him, a word at the right end. Dotted rule under it
//     note      grey words beside the name: his place, his crew
//     end       the figure or word at the right; tone 'blood' | 'law' | 'brass' colours it
//     face      false for a list of the dead or a long list
//     quiet     as on Name
//     onPick, on, off    the whole row is pressed and chooses him. The place of every <select> of people
//     children  more under the line: a Gauge, deeds
//   <PickPeople label list={[{ p, line, end, off }]} on onPick none? />   the same, as a list that scrolls when it is long
//
//   <PersonCard p={p} top="The Pencil" line="..." />   the desk card, for a person everywhere, and never for a place or a purchase
//     top       what he is, over his name                 name    other words than his name, or 'Nobody' when p is missing
//     line      one grey line under it                    end     a figure at the right of the head
//     flag      what he wants, or what can't wait. `soon` turns it red
//     quirk     one italic line                           rows    facts: [{ k, v, tone? }]
//     children  a Gauge, a paragraph
//     deeds     what to do, usually <Acts ... />. It opens under a button that says `press` ("What to do")
//     open      deeds are on show and need no button      dim     nobody in the chair: dashed
//     lead      the head of a page or a sheet: a bigger face, his name as a title
import { useState, type ReactNode } from 'react';
import type { Dossier, PersonRef } from '../sim/viewtypes';
import { Hover, typo, useNav } from './components';
import { useQuery } from './hooks';
import { Portrait } from './portrait';
import './people.css';

type Mood = NonNullable<PersonRef['face']>['mood'];
type Tone = 'blood' | 'law' | 'brass';
const set = (x: ReactNode) => (typeof x === 'string' ? typo(x) : x);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const fullName = (p: PersonRef) => `${p.first} ${p.last}`;

// ---------------------------------------------------------------- the hover card

const TIE = { friend: 'Your friend', rival: 'Your rival' } as const;
/** What is between him and the player, from his file, in the words the file opens with. It is asked for only when somebody points at him. */
function Stands({ id }: { id: number }) {
  const d = useQuery<Dossier>({ q: 'dossier', id }), b = d?.between;
  if (!b) return null;
  return <><div>{typo(b.stand)}</div>{b.want?.known && b.want.line && <div className="ink2">{typo(b.want.line)}</div>}</>;
}
export function PersonTip({ p, why }: { p: PersonRef; why?: string }) {
  const ties = [p.kin && `your ${p.kin}`, p.tie && (p.tie === 'friend' ? 'your friend' : 'your rival')].filter(Boolean).join(', ');
  return (
    <div className="pe-tip">
      <Portrait p={p} size={64} />
      <div>
        <h5>{fullName(p)}</h5>
        <div className="muted">{p.alive ? `${p.age}, ${p.post}` : `Died ${p.died}. ${cap(p.post)}`}{ties && `. ${cap(ties)}`}.</div>
        {p.nick && <div className="muted">{p.nickWhy ? `“${typo(p.nick)}” since ${typo(p.nickWhy)}.` : `“${typo(p.nick)}”: a name the street gave, and kept.`}</div>}
        {p.alive && <Stands id={p.id} />}
        {p.intel <= 0 && <div className="muted">You know what the street knows.</div>}
        {why && <div className="blood">{typo(why)}</div>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- names

const said = (p: PersonRef) => (p.nick ? <>{p.first} <i>“{typo(p.nick)}”</i> {typo(p.last)}</> : typo(fullName(p)));
export const Tie = ({ p }: { p: PersonRef }) => (p.tie && p.alive ? <span className={`pe-tie ${p.tie}`} title={TIE[p.tie]}>{p.tie}</span> : null);
export function Name({ p, as, quiet, flat }: { p: PersonRef; as?: ReactNode; quiet?: boolean; flat?: boolean }) {
  const nav = useNav(), tie = as || quiet ? null : <Tie p={p} />;
  if (flat) return <>{as ?? said(p)}{tie}</>;
  return <><Hover className="who" tip={() => <PersonTip p={p} />}><button type="button" className={`plink${p.alive ? '' : ' dead'}`} onClick={() => nav.go('dossier', p.id)}>{as ?? said(p)}</button></Hover>{tie}</>;
}
export function Names({ list, max = 99, quiet = true, none = 'nobody' }: { list: (PersonRef | undefined | null)[]; max?: number; quiet?: boolean; none?: ReactNode }) {
  const all = list.filter((p): p is PersonRef => !!p), shown = all.length > max + 1 ? all.slice(0, max) : all, more = all.length - shown.length;
  if (!all.length) return <>{none}</>;
  return <>{shown.map((p, i) => <span key={p.id}>{i === 0 ? '' : i === shown.length - 1 && !more ? ' and ' : ', '}<Name p={p} quiet={quiet} /></span>)}{more > 0 && ` and ${more} more`}</>;
}

// ---------------------------------------------------------------- faces

const WIDE = { s: 40, m: 56, l: 92 } as const;
export type FaceSize = keyof typeof WIDE;
export const Sitter = ({ p, mood, size, live }: { p?: PersonRef; mood?: Mood; size: number; live?: boolean }) => (p ? <Portrait p={mood && p.face ? { ...p, face: { ...p.face, mood } } : p} size={size} live={live} bare={live} /> : null);

export function Face({ p, size = 'm', name, note, onPick, on, off, gone, bar, mark, turned, still, mood }: { p?: PersonRef; size?: FaceSize; name?: boolean | 'first' | 'last' | 'full' | ReactNode; note?: ReactNode; onPick?: () => void; on?: boolean; off?: string | boolean; gone?: boolean; bar?: number; mark?: ReactNode; turned?: boolean; still?: boolean; mood?: Mood }) {
  const nav = useNav();
  const label = !name ? undefined : name === true || name === 'first' ? p?.first ?? 'Nobody' : name === 'last' ? p?.last ?? 'Nobody' : name === 'full' ? (p ? fullName(p) : 'Nobody') : name;
  const cls = `pe-face ${size}${on ? ' on' : ''}${off ? ' off' : ''}${gone ? ' gone' : ''}${turned ? ' turned' : ''}${p ? '' : ' empty'}`;
  const inside = (
    <>
      <span className="pic">{!p || turned ? <span className="blank" aria-hidden="true">{turned && p && <i>{p.died?.match(/\d{4}/)?.[0] ?? ''}</i>}</span> : <Sitter p={p} size={WIDE[size]} mood={mood} />}{mark && <em>{mark}</em>}</span>
      {bar !== undefined && <span className="lvl" aria-hidden="true"><i style={{ width: `${Math.max(2, Math.min(100, bar))}%` }} /></span>}
      {label && <b>{set(label)}</b>}
      {note && <small>{set(note)}</small>}
    </>
  );
  if (still || !p) return onPick && !still ? <button type="button" className={cls} aria-pressed={!!on} disabled={!!off} onClick={onPick}>{inside}</button> : <span className={cls}>{inside}</span>;
  const why = typeof off === 'string' ? off : undefined;
  return (
    <Hover className="pe-hold" tip={() => <PersonTip p={p} why={why} />}>
      <button type="button" className={cls} aria-label={label ? undefined : fullName(p)} aria-pressed={onPick ? !!on : undefined} aria-disabled={onPick && off ? true : undefined} onClick={() => { if (!onPick) nav.go('dossier', p.id); else if (!off) onPick(); }}>{inside}</button>
    </Hover>
  );
}
export const Faces = ({ label, children }: { label?: string; children: ReactNode }) => <div className="pe-faces" role={label ? 'group' : undefined} aria-label={label}>{children}</div>;

// ---------------------------------------------------------------- a row

export interface RowOf { p: PersonRef; line?: ReactNode; note?: ReactNode; end?: ReactNode; tone?: Tone; off?: string; on?: boolean }
export function PersonRow({ p, line, note, end, tone, off, on, face = true, quiet, onPick, children }: RowOf & { face?: boolean; quiet?: boolean; onPick?: () => void; children?: ReactNode }) {
  const cls = `pe-row${face ? '' : ' plain'}${on ? ' on' : ''}${off ? ' off' : ''}`;
  const text = (link: boolean) => (
    <span className="is">
      <span className="nm"><Name p={p} quiet={quiet} flat={!link} />{note && <> <span className="note">{set(note)}</span></>}</span>
      {(line || off) && <span className="ln">{set(off ?? line)}</span>}
      {children}
    </span>
  );
  const tail = end !== undefined && end !== null && end !== '' && <span className={`end${tone ? ` ${tone}` : ''}`}>{set(end)}</span>;
  if (onPick) return <button type="button" className={`${cls} pick`} aria-pressed={!!on} disabled={!!off} onClick={onPick}>{face && <Face p={p} size="s" still />}{text(false)}{tail}</button>;
  return <div className={cls}>{face && <Face p={p} size="s" />}{text(true)}{tail}</div>;
}
export function PickPeople({ label, list, on, onPick, none = 'There’s nobody to choose.' }: { label: string; list: RowOf[]; on?: number; onPick: (id: number) => void; none?: string }) {
  if (!list.length) return <p className="nothing">{none}</p>;
  return <div className="pe-pick" role="group" aria-label={label}>{list.map((x) => <PersonRow key={x.p.id} {...x} on={on === x.p.id} onPick={() => onPick(x.p.id)} />)}</div>;
}

// ---------------------------------------------------------------- the desk card

export interface CardRow { k: ReactNode; v: ReactNode; tone?: Tone }
export interface PersonCardProps { p?: PersonRef; top?: ReactNode; name?: ReactNode; line?: ReactNode; end?: ReactNode; flag?: ReactNode; soon?: boolean; quirk?: ReactNode; rows?: (CardRow | false | null | undefined)[]; deeds?: ReactNode; press?: ReactNode; open?: boolean; dim?: boolean; lead?: boolean; className?: string; children?: ReactNode }
export function PersonCard({ p, top, name, line, end, flag, soon, quirk, rows, deeds, press = 'What to do', open: always, dim, lead, className = '', children }: PersonCardProps) {
  const [open, setOpen] = useState(false), facts = rows?.filter((r): r is CardRow => !!r) ?? [], Title = lead ? 'h2' : 'div';
  return (
    <article className={`desk pe-card${lead ? ' lead' : ''}${dim || !p && !name ? ' dim' : ''}${flag ? ' calling' : ''}${className ? ` ${className}` : ''}`}>
      <header>
        {(p || dim) && <Face p={p} size={lead ? 'l' : 'm'} />}
        <div>{top && <div className="t">{set(top)}</div>}<Title className="n">{name ? set(name) : p ? <Name p={p} /> : 'Nobody'}</Title>{line && <div className="ln">{set(line)}</div>}</div>
        {end !== undefined && <b className="end">{set(end)}</b>}
      </header>
      {flag && <div className={`desk-flag${soon ? ' soon' : ''}`}>{typeof flag === 'string' ? <span className="all">{typo(flag)}</span> : flag}</div>}
      {quirk && <p className="quirk">{set(quirk)}</p>}
      {facts.length > 0 && <dl>{facts.map((r, i) => <div key={i} className={r.tone}><dt>{set(r.k)}</dt><dd>{set(r.v)}</dd></div>)}</dl>}
      {children}
      {deeds && (always ? deeds : <><div className="desk-tabs"><button type="button" className={`btn${open ? ' on' : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>{set(press)}</button></div>{open && deeds}</>)}
    </article>
  );
}
