// The v2 half of the Back Room: groups of levers built from the table in sim/v2/cheats.ts.
import type { CheatGroup } from '../../sim/v2/cheats';
import type { PersonRef } from '../../sim/viewtypes';
import { typo } from '../components';
import { Group } from '../screens/BackRoom';
import { usePage } from './bits';

export function V2BackRoom({ run, target }: { run: (key: string, arg?: string) => void; target?: PersonRef }) {
  const page = usePage<{ groups: CheatGroup[] }>('backroom', { target: target?.id });
  return page ? <>{page.groups.map((g) => (
    <Group key={g.key} id={`v2-${g.key}`} title={typo(g.label.charAt(0) + g.label.slice(1).toLowerCase())} tip={typo(g.tip)}
      levers={g.cheats.map((r) => ({ key: r.key, label: r.label, hint: r.hint, off: r.block, do: () => run(r.key), subs: r.subs?.length ? r.subs.map((s) => ({ key: s.key, label: s.label, hint: s.hint, do: () => run(r.key, s.key) })) : undefined }))} />
  ))}</> : null;
}
