// What You Own: what he shows and what he can't explain, and then his things, the house cut open, and the shops. A thing is the same ticket
// whether it is his or in somebody's window: a drawing, a name, and what it adds to what people see. It opens to the rest.
import { useState, type ReactNode } from 'react';
import type { Page } from '../../../sim/v2/named';
import { QUALS } from '../../../sim/v2/own/data/quals';
import type { OwnView } from '../../../sim/v2/own/view';
import type { townView } from '../../../sim/v2/own/round';
import { Hover, Loading, money, typo, useNav } from '../../components';
import { Face, Faces, Name, PersonCard, PersonRow } from '../../people';
import type { Act } from '../../../sim/v2/kit';
import { Acts, cap, Gauge, KV, Nothing, Notice, PageHead, Section, Tabs, usePage, useTab, W } from '../bits';
import { Glass, Hand, useMirror, type Tried } from './Glass';
import { RoomGlyph, Thing as Picture } from './Glyph';
import { Round } from './Round';
import { useLooks } from '../../portraitstyle';
import { Where } from './Where';
import './own.css';

type V = Page<OwnView & { town: ReturnType<typeof townView> }>;
type Thing = V['sorts'][number]['things'][number];
type Dealer = V['shops'][number];
type Tab = 'things' | 'home' | 'where' | 'shops' | 'town';
const Quals = ({ list }: { list: (keyof typeof QUALS)[] }) => (list.length ? <p className="own-quals">{list.map((q) => <Hover key={q} tip={<><h5>{QUALS[q].label}</h5><div>{QUALS[q].tip}</div></>}>{QUALS[q].label}</Hover>)}</p> : null);

/** A ticket. Shut, it is what the thing is; open, its story and what can be done with it. */
function Tag({ sort, k, fits, sex, size, name, under, end, show, on, best, flag, children }: { sort: Thing['sort']; k: string; fits: boolean; sex?: string; size?: number; name: string; under: ReactNode; end?: ReactNode; show: number; on?: boolean; best?: boolean; flag?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false), m = useMirror(), it: Tried = { k, n: name, sort, fits, sex };
  return (
    <article onPointerEnter={(e) => { if (e.pointerType === 'mouse') m?.point(it); }} onPointerLeave={() => m?.point(undefined)} className={`own-tag${on ? ' on' : ''}${open ? ' open' : ''}${best ? ' best' : ''}`}>
      <button type="button" aria-expanded={open} onClick={() => { m?.hold(it, !open); setOpen(!open); }}>
        <Picture sort={sort} k={k} size={size} /><span className="is"><b>{typo(name)}</b><small>{under}</small></span>
        {end !== undefined && <span className="own-price">{end}</span>}
        {show > 0 && <Hover className="own-n" tip={`It adds ${show} to what you show, where people can see it.`}>+{show}</Hover>}
      </button>
      {flag && <p className="own-flag">{flag}</p>}
      {open && <div className="own-in"><Hand x={it} />{children}</div>}
    </article>
  );
}
const History = ({ rows }: { rows: { y: number; t: string }[] }) => <ol className="own-past">{rows.map((p, i) => <li key={i}><b>{p.y}</b><span>{typo(cap(p.t))}</span></li>)}</ol>;

function Mine({ x, sort, v }: { x: Thing; sort: Thing['sort']; v: V }) {
  return (
    <Tag sort={sort} k={x.k} fits={x.fits} sex={x.sex} name={x.n} show={x.show} on={x.on} under={typo(x.state)}
      flag={(x.hot || x.seen || x.fake) && <>{x.fake && <><W k="owncopy">It’s a copy</W>. </>}{x.hot && <><W k="ownhot">It was somebody else’s</W>. </>}{x.seen && <><W k="ownseen">{x.seen}</W>.</>}</>}>
      <p className="line">{typo(x.line)}</p><Quals list={x.quals} />
      <KV rows={[!!x.pawn && { k: <W k="ownpawn">On the ticket</W>, v: `${money(x.pawn.owed)}, by ${x.pawn.due}` }, x.owners.length > 1 && { k: <W k="ownhad">Who has had it</W>, v: x.owners.map((o) => o.n).join(', then ') }, { k: <W k="ownworth">It would fetch</W>, v: `about ${money(x.worth)}` }]} />
      {x.past.length > 0 && <History rows={x.past} />}
      <Acts list={x.acts} refs={v.refs} art="door" />
    </Tag>
  );
}
function Things({ v, shop }: { v: V; shop: () => void }) {
  const have = v.sorts.filter((s) => s.things.length), none = v.sorts.filter((s) => !s.things.length);
  return <>
    {have.map((s) => <Section key={s.key} title={s.label} tip={s.tip}><div className="own-tags">{s.things.map((x) => <Mine key={x.id} x={x} sort={s.key} v={v} />)}</div></Section>)}
    {!have.length && <Nothing>You’ve got what you stand up in.</Nothing>}
    {none.length > 0 && have.length > 0 && <p className="own-none">Nothing yet under {none.map((s, i) => <span key={s.key}>{i ? (i === none.length - 1 ? ' or ' : ', ') : ''}<Hover tip={s.tip}>{s.label.toLowerCase()}</Hover></span>)}.</p>}
    <p className="own-none"><button type="button" className="plink" onClick={shop}>Go round the shops</button></p>
    {v.lost.length > 0 && <Section title="Gone"><History rows={v.lost} /></Section>}
  </>;
}

// ---------------------------------------------------------------- where he lives

const FLOORS: string[][] = [['up'], ['front', 'back', 'small'], ['gate', 'yard'], ['cellar']];
function Home({ v, move }: { v: V; move: () => void }) {
  const h = v.home, [at, setAt] = useTab<string>('own-room', 'front'), s = h.spots.find((x) => x.key === at) ?? h.spots[0], home = [v.me, ...v.kin.map((k) => k.id)].filter((id) => v.refs[id]);
  return <>
    <figure className={`own-house at${h.at}`} aria-label={`${h.label}, cut open`}>
      <div className="roof" aria-hidden="true" />
      {FLOORS.map((f, i) => { const row = f.flatMap((k) => h.spots.filter((x) => x.key === k)); return row.length ? <div key={i} className={`floor f${i}`}>{row.map((x) => (
        <Hover key={x.key} as="div" className="cell" tip={<><h5>{x.label}</h5><div>{x.use ? typo(x.use.label) : 'Nothing in it yet'}.</div></>}>
          <button type="button" aria-label={`${x.label}. ${x.use ? x.use.label : 'Nothing in it'}`} aria-pressed={x === s} className={`room${x.use ? '' : ' empty'}`} onClick={() => setAt(x.key)}>
            <RoomGlyph k={x.use?.key} />
            {(x.key === 'back' || x.who !== undefined || x.use?.key === 'bunk') && <span className="who">{x.key === 'back' && home.map((id) => <Face key={id} p={v.refs[id]} size="s" still />)}{x.who !== undefined && <Face p={v.refs[x.who]} size="s" still />}{x.use?.key === 'bunk' && h.bunk.map((b) => v.refs[b.id] && <Face key={b.id} p={v.refs[b.id]} size="s" still />)}</span>}
          </button>
        </Hover>))}</div> : null; })}
    </figure>
    <div className="columns">
      <div>
        <Section title={s.label} tip={s.tip}>
          {s.use ? <><h3 className="own-name">{typo(s.use.label)}</h3><p className="line">{typo(s.use.line)} <span className="muted">{typo(s.use.does)}</span></p></> : <Nothing>Nothing in it yet.</Nothing>}
          <Acts key={s.key} list={s.acts} refs={v.refs} art="door" />
        </Section>
        <Section title="The table" aside={h.board.cost ? `${money(h.board.cost)} a month` : undefined}>
          <h3 className="own-name"><W k="ownboard">{h.board.label}</W></h3><p className="line">{typo(h.board.line)}</p>
          {h.coming.length > 0 ? <><p className="muted own-who"><W k="owntable">Would come to dinner</W></p><Faces>{h.coming.slice(0, 10).map((id) => v.refs[id] && <Face key={id} p={v.refs[id]} size="s" />)}</Faces></> : <Nothing>Nobody would come to dinner just now.</Nothing>}
          <Acts list={h.table} refs={v.refs} art="table" />
        </Section>
      </div>
      <div>
        <Section title={h.label} tip="More rooms are more uses, and more for people to look at.">
          <p className="line">{typo(h.line)}</p>
          {h.extras.length > 0 && <KV rows={h.extras.map((e) => ({ k: e.label, v: e.does }))} />}
          <p className="own-none"><W k="hmhome">{typo(h.address)}</W>, in {h.hood}. <button type="button" className="plink" onClick={move}>Move to another neighbourhood</button></p>
          <Acts list={h.acts} refs={v.refs} art="door" />
        </Section>
      </div>
    </div>
  </>;
}

// ---------------------------------------------------------------- the shops

/** Why nothing can be had on account, when it is the same for all of it: said once, by the man himself. */
const refused = (d: Dealer): string | undefined => { const w = d.stock.map((x) => x.acts.find((a) => a.key.startsWith('ob.tick'))?.block); return w.length > 1 && w[0] && w.every((b) => b === w[0]) ? w[0] : undefined; };
function Dealers({ v }: { v: V }) {
  const town = useLooks().town === 'show', [at, setAt] = useTab<string>('own-shop', v.shops[0]?.key ?? ''), d = v.shops.find((x) => x.key === at) ?? v.shops[0];
  if (!d) return <Nothing>The shops have their shutters down. They’ll be up again next month.</Nothing>;
  const p = v.refs[d.who], no = refused(d), keep = (a: Act) => !(no && a.key.startsWith('ob.tick'));
  return <>
    <div className="shop-pick" role="tablist" aria-label="Which shop">{v.shops.map((x) => <button key={x.key} type="button" role="tab" aria-selected={x === d} onClick={() => setAt(x.key)}><b>{x.label}</b><span className={x.owes ? 'blood' : ''}>{x.owes ? `You owe ${money(x.owes.n)}` : x.stock.length ? `${x.stock.length} to look at` : 'Sold out'}</span></button>)}</div>
    <PersonCard p={p} top={<Hover tip={d.tip}>{d.label}</Hover>} line={<>{typo(cap(d.place))}. <W k="owndealer">{cap(d.word)}</W>.</>} quirk={d.line} flag={d.owes && <span className="all"><W k="owntick">On account</W>: {money(d.owes.n)} for the {typo(d.owes.what)}, by {d.owes.due}.</span>} open deeds={d.settle.length ? <Acts list={d.settle} refs={v.refs} art="envelope" /> : undefined}>{no && <p className="line">Nothing on account. {typo(no)}</p>}</PersonCard>
    {d.stock.length ? <div className="own-tags own-stock">{d.stock.map((x) => (
      <Tag key={x.id} sort={x.sort} k={x.k} fits={x.fits} sex={x.sex} size={88} name={x.n} show={x.show} best={x.best} end={money(x.price)} under={x.best ? 'Kept back for you' : x.log ? 'It has a story' : 'New'}>
        <p className="line">{typo(x.line)}{x.log ? ` ${typo(x.log)}` : ''}</p><Quals list={x.quals} />
        <Acts list={x.acts.filter(keep)} refs={v.refs} art="envelope" />
      </Tag>))}</div> : <Nothing>There’s nothing left this month.</Nothing>}
    {town && d.sold.length > 0 && <Section title={<W k="ownsold">Gone this month</W>}>{d.sold.map((x, i) => v.refs[x.who] && <div key={i} className="own-news"><Picture sort={x.sort} k={x.k} size={52} /><PersonRow p={v.refs[x.who]} line={`${cap(x.n)}.`} end={money(x.price)} /></div>)}</Section>}
  </>;
}

// ---------------------------------------------------------------- the two figures

function Shows({ v }: { v: V }) {
  const s = v.show, up = s.over && v.refs[s.over.who], [open, setOpen] = useState(false);
  return (
    <div className="own-half">
      <Gauge label={<W k="ownshow">What you show</W>} n={s.n} mark={s.due} word={s.word} />
      {up && <p className="line">{s.over!.more ? 'More' : 'Less'} than <Name p={up} /> does.</p>}
      <button type="button" className="plink" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Never mind what they see' : 'What people see'}</button>
      {open && <div className="own-more">
        <KV rows={s.seen.map((x) => ({ k: x.t, v: `+${x.n}` }))} />
        {v.talk.map((t, i) => v.refs[t.id] && <PersonRow key={i} p={v.refs[t.id]} line={t.t} end={t.d} tone={t.good ? undefined : 'blood'} />)}
      </div>}
    </div>
  );
}
function Says({ v }: { v: V }) {
  const y = v.say, [open, setOpen] = useState(false), named = y.name && v.refs[y.name.who];
  return (
    <div className="own-half">
      <Gauge label={<W k="ownsay">What you can’t explain</W>} n={y.n} mark={35} tone={y.n > 35 ? 'blood' : undefined} word={y.loud ? `${money(y.loud)}. ${y.word}` : y.word} />
      {(!y.loud || named) && <p className="line">{!y.loud && <><W k="owncan">Could be spent openly</W>: {money(y.can)}. </>}{named && <>{money(y.name!.n)} is in <Name p={named} />’s name.</>}</p>}
      <button type="button" className="plink" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Never mind the money' : 'Say something about the money'}</button>
      {open && <div className="own-more">
        {y.pays.length > 0 ? <KV rows={y.pays.map((x) => ({ k: x.t, v: `${money(x.n)} a month` }))} /> : <Nothing>Nothing pays you openly.</Nothing>}
        {y.loud > 0 && <Acts list={y.acts} refs={v.refs} art="paper" />}
      </div>}
    </div>
  );
}

export function V2Own() {
  const nav = useNav(), v = usePage<V>('own') as V | null | undefined, [at, setTab] = useTab<Tab>('own', 'things'), town = useLooks().town === 'show', tab = at === 'town' && !town ? 'things' : at;
  if (v === undefined) return <Loading what="Looking for the key" />;
  if (v === null) return null;
  return (
    <div className="v2-own">
      <PageHead line={v.corner.t} art="vault" tabs={<Tabs label="What you own" on={tab} set={setTab} list={[{ key: 'things', label: 'Your things' }, { key: 'home', label: 'Where you live' }, { key: 'where', label: 'Who lives where' }, { key: 'shops', label: 'The shops' }, ...(town ? [{ key: 'town' as const, label: 'What others have' }] : [])]} />} />
      {tab !== 'where' && tab !== 'town' && <div className="own-two"><Shows v={v} /><Says v={v} /></div>}
      {v.say.n > 35 && <Notice>People have started to ask where it comes from.</Notice>}
      {tab === 'things' && <Glass v={v}><Things v={v} shop={() => setTab('shops')} /></Glass>}
      {tab === 'home' && <Home v={v} move={() => setTab('where')} />}
      {tab === 'where' && <Where house={() => setTab('home')} />}
      {tab === 'town' && <Round v={v.town} refs={v.refs} />}
      {tab === 'shops' && <Glass v={v}><Dealers v={v} /></Glass>}
      {tab === 'things' && <p className="own-none">Who owes you, and who you owe, is all in <button type="button" className="plink" onClick={() => nav.go('ledger', undefined, ['owed'])}>The Ledger</button>.</p>}
    </div>
  );
}
