// The hall's page: the tin, and every place where somebody has asked him what he's going to do about it.
import type { HALL } from '../../../sim/v2/lives/hall/hall';
import { Hover, money, PersonLink, typo } from '../../components';
import { PersonCard, PersonRow } from '../../people';
import { Acts, cap, count, Gauge, KV, Notice, Section, W } from '../bits';
import { Trade } from '../trade/Trade';
import { HallFront } from '../trade/windows';
import { frame, type PageOf } from './Living';

type V = PageOf<typeof HALL.page>;
type Works = V['works'][number];
const mood = (n: number) => (n < 40 ? 'They wouldn’t come out yet' : n > 70 ? 'They’re only waiting to be asked' : 'They’d come out');
export function HallPage({ v }: { v: V }) {
  const r = v.refs, open = v.works.filter((x) => !x.shut), weeks = open.length ? Math.min(...open.map((x) => x.weeks)) : 0, won = v.works.filter((x) => x.signed || x.terms.length || x.shut);
  return (
    <Trade {...frame(v, v.wage, 'What it pays you', { k: <W k="hatin">In the tin</W>, v: money(v.tin), word: weeks ? `${count(weeks, 'week')} of soup` : 'It wouldn’t last a week', tone: v.members > 0 && weeks < 1 ? 'blood' : undefined })}
      tip={<>People <W k="hadues">pay their dues</W> into a tin. One day you <W k="hasore">bring them out</W>, and the tin feeds them until somebody gives in.</>}
      window={(go) => <HallFront go={go} h={{ name: v.union, year: v.year, members: v.members, tin: v.tin, weeks, works: v.works.map((x) => ({ name: x.name, sore: x.sore, shut: !!x.shut, signed: !!x.signed, line: x.shut ? `Shut, ${x.shut}.` : `${count(x.n, 'person', 'people')}. ${mood(x.sore)}.` })) }} />}
      tabs={{
        today: <>
          {v.friend && r[v.friend.boss] && <Notice><PersonLink p={r[v.friend.boss]} /> has got a copy of the list, and a very good chair.</Notice>}
          <Section title="The hall"><Acts list={v.acts} refs={r} art="table" wide /></Section>
          {open.length > 0 && <Section title="The gates"><div className="tr-cards">{open.map((x) => <Gate key={x.k} v={v} x={x} />)}</div></Section>}
        </>,
        people: open.length > 0 && <>{open.map((x) => <Section key={x.k} title={x.name} aside={<W k="haleads">Who they listen to</W>}><div className="tr-two">{x.leads.map((l) => r[l.id] && <PersonRow key={l.id} p={r[l.id]} line={`${l.nerve}.`} end={`${l.n} behind ${r[l.id].sex === 'f' ? 'her' : 'him'}`} />)}</div></Section>)}</>,
        money: <Section title="The tin"><KV rows={[{ k: <W k="hatin">In it</W>, v: money(v.tin) }, { k: <W k="hadues">Dues</W>, v: `${money(v.dues)} a month, from ${count(v.members, 'person', 'people')}` }, { k: 'It pays you', v: `${money(v.wage)} a month` }, ...open.map((x) => ({ k: x.name, v: <><W k="hasoup">Soup</W> for {count(x.weeks, 'week')}</> }))]} /></Section>,
        kept: (won.length > 0 || v.won + v.lost > 0) && <Section title="What you got them" aside={v.won + v.lost > 0 ? `${v.won} won, ${v.lost} lost` : undefined}><KV rows={won.map((x) => ({ k: x.name, v: x.shut ? `Shut, ${x.shut}.` : `${x.signed ? `With you since ${x.signed}. ` : ''}${x.terms.join('. ')}${x.terms.length ? '.' : ''}`, tone: x.shut ? 'blood' as const : undefined }))} /></Section>,
      }} />
  );
}
const Gate = ({ v, x }: { v: V; x: Works }) => (
  <PersonCard p={v.refs[x.owner.id]} top={`${cap(x.label)}, ${x.hood}`} name={x.name} line={<>Belongs to {v.refs[x.owner.id] && <PersonLink p={v.refs[x.owner.id]} />}{x.nature && <>. <Hover tip={x.natureTip}>{typo(x.nature)}</Hover></>}</>} quirk={x.t} open deeds={<Acts list={x.acts} refs={v.refs} art="street" />}
    rows={[{ k: count(x.n, 'person', 'people'), v: x.signed ? `With you since ${x.signed}` : 'Not signed' }, { k: <W k="hasoup">Soup for</W>, v: count(x.weeks, 'week') }]}>
    <Gauge label={<W k="hasore">How angry they are</W>} n={x.sore} tone={x.sore > 60 ? 'blood' : undefined} word={mood(x.sore)} />
  </PersonCard>
);
