// The page for somebody who keeps a shop: the shop with its window lit, its people, its books, what it has grown into, and what is behind it.
import { useEffect } from 'react';
import type { Act } from '../../../sim/v2/kit';
import type { honestView } from '../../../sim/v2/honest/view';
import type { Page } from '../../../sim/v2/named';
import { Loading, money, useNav } from '../../components';
import { Acts, count, Nothing, Notice, PageHead, Seg, usePage, useTab, W } from '../bits';
import { said, Trade } from '../trade/Trade';
import { ShopFront } from '../trade/windows';
import { Back } from './Back';
import { Other } from '../fiddle/Other';
import { Kept, Money, People, Today } from './Counter';
import './honest.css';

export type HonestPage = Exclude<NonNullable<ReturnType<typeof honestView>>, { none: true }>;
export type V = Page<HonestPage>;
export type S = V['shops'][number];

/** The first page of an honest life is the shop, wherever the menu thought that it was going. */
export function ToTheShop() { const nav = useNav(); useEffect(() => nav.go('shop'), []); return <Loading what="Turning the sign round" />; }

const TIP = <>It’s a real business, with <W k="shophands">people</W>, <W k="supply">prices</W> and <W k="shopbooks">books</W> of its own. What it earns is <W k="cleanshop">clean</W>.</>;
/** Somebody who hasn't got one. */
const Doorway = ({ v }: { v: Page<{ none: true; acts: Act[] }> }) => <><PageHead art="door" line="There’s an empty one on your street, with newspaper over the glass." tip={TIP} /><Acts list={v.acts} refs={v.refs} art="door" /></>;

export function V2Shop() {
  const v = usePage<HonestPage>('honest') as V | Page<{ none: true; acts: Act[] }> | null | undefined, [at, setAt] = useTab<string>('shop-which', '');
  if (v === undefined) return <Loading what="Turning the sign round" />;
  if (v === null) return <><PageHead /><Nothing>You don’t keep a shop.</Nothing></>;
  if ('none' in v) return <Doorway v={v} />;
  const s = v.shops.find((x) => String(x.id) === at) ?? v.shops[0], e = v.envelope;
  if (!s) return <Trade page="shop" kicker="No shop" line="When you’ve saved a little, somebody will find you a stall." tip={TIP} window={() => null} figures={[{ k: <W k="shopbank">The bank</W>, v: v.bank.word }, { k: <W k="credit">They’d lend you</W>, v: money(v.bank.limit) }, { k: 'You owe', v: money(v.bank.owed) }]} tabs={{ money: <Money v={v} />, kept: <Kept v={v} /> }} log={v.log} />;
  const back = s.back?.now;
  return (
    <Trade page="shop" kicker={`${s.trade.replace(/^An? /, '')}, ${s.hood}`} line={`${v.weather}.`} tip={TIP} log={v.log}
      above={v.shops.length > 1 && <div className="shop-pick"><Seg label="Which shop" on={String(s.id)} set={setAt} list={v.shops.map((x) => ({ k: String(x.id), l: x.name, tip: x.shut ? 'Shut' : `${money(x.next)} a month` }))} /></div>}
      notice={<>{s.shut > 0 && <Notice>Shut for {count(s.shut, 'more week', 'more weeks')}.</Notice>}{s.ending && <Notice><W k="hsending">{s.ending}</W>.</Notice>}</>}
      window={(go) => <ShopFront go={go} s={{ name: s.name, seed: s.id, year: v.year, shut: s.shut > 0, custom: s.custom, seats: s.seats, heading: s.heading, hands: s.hands.length, need: s.need, mine: s.mine, keeper: !!s.keeper, good: s.stores.good, stock: s.stores.room ? 0.35 + 0.65 * Math.min(1, s.stores.left / s.stores.room) : 0.6, stockWord: `${s.stores.now} today.${s.stores.left > 0 ? ` ${count(s.stores.left, 'month', 'months')} put by.` : ''}`, rival: s.rival?.name, rivalWord: s.rival && `Across the road. ${s.rival.word}.`, back: back?.label, backLine: back && (back.dark > 0 ? `Dark for ${count(back.dark, 'more week', 'more weeks')}.` : `About ${money(back.takes)} a month.`), collector: e && !e.over && v.on ? e.word : undefined }} />}
      figures={[
        { k: <W k="shopbooks">A month</W>, v: money(s.next), word: 'If nothing changes', tone: s.next < 0 ? 'blood' : undefined },
        { k: <W k="shopname">What people say</W>, v: said(s.fame), word: s.fameWord },
        { k: <W k="households">Who buys here</W>, v: `${s.custom} of ${s.seats}`, word: s.heading, tone: s.custom < s.seats * 0.1 ? 'blood' : undefined },
      ]}
      tabs={{ today: <Today v={v} s={s} />, people: <People v={v} s={s} />, money: <Money v={v} s={s} />, kept: <Kept v={v} s={s} />, back: s.back || s.other ? <>{s.back && <Back b={s.back} refs={v.refs} />}{s.other && <Other v={s.other} refs={v.refs} />}</> : null }} />
  );
}
