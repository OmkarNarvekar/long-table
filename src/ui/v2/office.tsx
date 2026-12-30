// What the talk of the town knows about somebody in office, and what can be done with it, for their card on Seats of Power and The Department.
import type { ReactNode } from 'react';
import type { townView } from '../../sim/v2/town/page';
import { typo } from '../components';
import { Names } from '../people';
import type { DeskProps } from '../screens/Desk';
import { Acts, cap, usePage, W } from './bits';

export type Extra = Pick<DeskProps, 'more' | 'rows' | 'quirk'>;
/** The desk has its own way of finding out what somebody hides, so the talk's (`of.dig`) isn't offered beside it. */
const ABOUT: [keyof NonNullable<DeskProps['more']>, RegExp][] = [['ask', /^of\.ask/], ['give', /^of\.(votes|boat|give|hush)/], ['move', /^of\.ruin/]];
export function useOffice(): (seat: number) => Extra | undefined {
  const v = usePage<ReturnType<typeof townView>>('town');
  return (seat) => {
    const o = v?.offices.find((x) => x.id === seat); if (!o || !v) return undefined;
    const fall = o.falls.map((x) => v.refs[x.who]).filter(Boolean), she = v.refs[o.who]?.sex === 'f', more: Record<string, ReactNode> = {};
    for (const [k, re] of ABOUT) { const l = o.acts.filter((a) => re.test(a.key)); if (l.length) more[k] = <Acts list={l} refs={v.refs} art="street" />; }
    return {
      more, quirk: o.want?.line,
      rows: [
        ...(o.want ? [{ k: <W k="officewant">{she ? 'She wants' : 'He wants'}</W>, v: cap(o.want.label.replace(/^Wants /, '')) }] : []),
        ...(o.did ? [{ k: 'Lately', v: `${typo(cap(o.did))}.` }] : []),
        ...(o.friend ? [{ k: 'Friendly with', v: cap(o.friend) }] : []), ...(o.foe ? [{ k: 'Going after', v: cap(o.foe) }] : []),
        ...(o.paid.length ? [{ k: 'Paid by', v: o.paid.map(cap).join(', ') }] : []),
        ...(o.dirt ? [{ k: 'In your drawer', v: 'Something that should never be read out' }] : []),
        ...(fall.length ? [{ k: <W k="dominoes">{she ? 'If she falls' : 'If he falls'}</W>, v: <><Names list={fall} /> may go too</> }] : []),
      ],
    };
  };
}
