// The v2 half of the Back Room: groups of buttons built from the table in sim/v2/cheats.ts. One with a choice in it opens first.
import { useState } from 'react';
import type { CheatGroup, CheatRow } from '../../sim/v2/cheats';
import type { PersonRef } from '../../sim/viewtypes';
import { Fold, Hover, PersonLink } from '../components';
import { usePage } from './bits';

export function V2BackRoom({ run, target }: { run: (key: string, arg?: string) => void; target?: PersonRef }) {
  const page = usePage<{ groups: CheatGroup[] }>('backroom', { target: target?.id });
  const [open, setOpen] = useState<string>();
  if (!page) return null;
  const press = (r: CheatRow) => { if (r.subs) setOpen(open === r.key ? undefined : r.key); else run(r.key); };
  return (
    <>
      {target && <p className="ink2 small" style={{ marginTop: 14 }}>Chosen below, under Character: <PersonLink p={target} />.</p>}
      {page.groups.map((g) => {
        const picked = g.cheats.find((r) => r.key === open && r.subs?.length);
        return (
          <Fold key={g.key} id={`br-${g.key}`} title={g.label} aside={<Hover tip={g.tip}><span className="term">what this is</span></Hover>}>
            <div className="presets">
              {g.cheats.map((r) => (
                <button key={r.key} className="act" disabled={r.block !== undefined} aria-expanded={r.subs ? open === r.key : undefined} onClick={() => press(r)}>
                  <span className="l">{r.label}</span><span className="h">{r.block ?? r.hint}</span>
                </button>
              ))}
            </div>
            {picked && (
              <div className="v2-cheat-pick">
                <div className="small ink2">{picked.label}</div>
                <div className="presets">
                  {picked.subs!.map((s) => <button key={s.key} className="act" onClick={() => { setOpen(undefined); run(picked.key, s.key); }}><span className="l">{s.label}</span>{s.hint && <span className="h">{s.hint}</span>}</button>)}
                </div>
              </div>
            )}
          </Fold>
        );
      })}
    </>
  );
}
