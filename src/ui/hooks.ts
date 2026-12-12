import { useEffect, useState } from 'react';
import type { Query } from '../sim/host';
import { sim } from './client';
import { useNav } from './components';

/** Fetch a view from the simulation, refetching when the month turns or after a command. */
export function useQuery<T>(q: Query | null, deps: unknown[] = []): T | undefined {
  const nav = useNav();
  const [data, setData] = useState<T>();
  const key = JSON.stringify(q);
  useEffect(() => {
    if (!q) return;
    let live = true;
    sim.query<T>(q).then((d) => { if (live) setData(d); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, nav.tick, ...deps]);
  return data;
}
