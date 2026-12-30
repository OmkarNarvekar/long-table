// A page with nothing on it but a night that is played by the hour, for looking at one without playing up to it. The pages come from the
// check (KEEP=... in src/headless/v2vigils.ts), so there is no game behind it. scripts/stand/shoot.mjs opens it and takes the pictures.
import { createRoot } from 'react-dom/client';
import { sim } from '../../src/ui/client';
import { EngravingDefs, HalftoneDefs, TipProvider } from '../../src/ui/components';
import { VigilOverlay } from '../../src/ui/v2/vigils/Vigil';
import '../../src/ui/styles.css';
import '../../src/ui/v2/v2.css';

interface Kept { label: string; page: { beat?: unknown } }
const all = (window as unknown as { pages: Kept[] }).pages, root = createRoot(document.getElementById('root')!); let at = 0;
Object.assign(sim, { query: () => Promise.resolve(all[at]?.page ?? null), command: () => { at = Math.min(all.length - 1, at + 1); return Promise.resolve(''); } });
const show = (n: number) => { at = n; root.render(<TipProvider key={n}><HalftoneDefs /><EngravingDefs /><VigilOverlay /></TipProvider>); };
Object.assign(window, { show }); show(0);
