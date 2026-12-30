// The ground at Alder Falls, a picture for each of its nine places: wet black trunks on a white sky, one field with one cow in it, and a kitchen.
// The light goes with the clock (`dusk`, `dark`), until there are only torches. In the corner is the map on the back of the menu, if he has one.
import type { CSSProperties, ReactNode } from 'react';
import { Cut, type Drawing } from '../Vigil';
import './woods.css';

const seq = (n: number) => Array.from({ length: n }, (_, i) => i), at = (n: number) => ({ '--n': n }) as CSSProperties;
/** Somebody a long way off, running badly, in a town coat. */
const Runner = ({ x, y, n, s = 1 }: { x: number; y: number; n: number; s?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}><g className="wd-run" style={at(n)}><circle cx="0" cy="-34" r="5" /><path d="M-7-39h14v-3h-4v-5h-6v5h-4Z" /><path d="M-5-28l12 2-2 18-11-1ZM-6-9l-9 13 4 3 10-13ZM3-9l11 8-1 9-4-1v-6l-10-6ZM-4-25l-13 7 2 4 12-5ZM6-24l11 9-3 3-9-7Z" /></g></g>;
/** A trooper's hat, over a wall or a hedge. */
const Hat = ({ x, y, s = 1, worn }: { x: number; y: number; s?: number; worn?: boolean }) => <g transform={`translate(${x} ${y}) scale(${s})`} className={worn ? 'wd-hat worn' : 'wd-hat'}>{!worn && <path className="face" d="M-13 2h26v18q-13 12-26 0Z" />}<path d="M-32 0q32 11 64 0-8-7-17-8-3-19-15-19T-15-8Q-24-7-32 0Z" /><path className="band" d="M-15-7q15 5 30 0v-4q-15 5-30 0Z" /></g>;
const Torch = ({ x, y, n }: { x: number; y: number; n: number }) => <g transform={`translate(${x} ${y})`}><g className="wd-torch" style={at(n)}><path d="M0 0L-150 74-118 104Z" /><circle r="5" /></g></g>;
const Trunk = ({ x, w, lean = 0 }: { x: number; w: number; lean?: number }) => <path className="wd-trunk" d={`M${x} 720L${x + lean} -10H${x + lean + w * 0.7}L${x + w * 1.2} 720Z`} />;
const Leaves = ({ y, n }: { y: number; n: number }) => <g className="wd-leaves">{seq(n)
  .map((i) => <path key={i} className={i % 3 ? 'a' : 'b'} d={`M${(i * 97) % 900} ${y + ((i * 41) % 90)}q9-9 20-2-7 10-20 2Z`} />)}</g>;
const Falling = () => <g className="wd-fall">{seq(6).map((i) => <path key={i} style={at(i)} d={`M${130 + i * 126} -20q10-9 20-2-7 10-20 2Z`} />)}</g>;
const Cow = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y})`} className="wd-cow"><path d="M0 0q6-34 60-34 56-4 84 8 12 8 10 40l-6 44h-12l-2-34q-34 8-70 2l-4 32H48l-2-34Q22 22 14 14L4 30q-20 4-22-10Q-20 2 0 0Z" /><path className="patch" d="M54-32q26 4 24 22-20 16-36 0 0-16 12-22ZM110-28q24 0 26 22-20 12-30-4Z" /><g className="tail"><path d="M152 4q16 18 8 46" /></g></g>;
const Crow = ({ x, y, live }: { x: number; y: number; live?: boolean }) => <g transform={`translate(${x} ${y})`} className="wd-crow"><path d="M-3-60h6V96h-6ZM-52-34h104v7H-52Z" /><path className="coat" d="M-26-40q26-10 52 0l8 82h-68ZM-54-38l30-4v22l-30 4ZM54-38l-30-4v22l30 4Z" /><circle className="head" cy="-58" r="15" /><path d="M-26-62h52v-6H14l-4-20h-20l-4 20h-12Z" />{live && <><circle className="pin" cy="-26" r="3.4" /><path className="watch" d="M50-30h7v10h-7Z" /></>}</g>;

const PLACES: Record<string, readonly [number, number]> = { house: [34, 92], barn: [62, 44], brook: [70, 128], wood: [112, 66], field: [138, 26], kitchen: [188, 34], lane: [176, 78], rail: [150, 134], road: [100, 158] };
const PATHS = ['house barn', 'house brook', 'house road', 'barn wood', 'barn field', 'brook wood', 'brook rail', 'wood field', 'wood lane', 'field kitchen', 'field road', 'kitchen lane', 'lane rail', 'lane road'].map((q) => q.split(' '));
/** The back of the menu: what the host drew, and where he is. If somebody up a tree has told him, where the troopers are. */
const Map = ({ here, line }: { here: string; line?: string }) => <g className="wd-map" transform="translate(598 60) rotate(2)">
  <rect width="216" height="178" /><path className="hill" d="M14 104q20-30 42-6M96 74q18-30 40-4M58 138q20-10 34 4t36 0" />{PATHS.map(([a, b]) => <path key={a + b} className="way" d={`M${PLACES[a].join(' ')}L${PLACES[b].join(' ')}`} />)}
  {Object.entries(PLACES).map(([k, [x, y]]) => <g key={k}><circle className="spot" cx={x} cy={y} r="4" /><text x={x + (x > 150 ? -7 : 7)} y={y - 6} textAnchor={x > 150 ? 'end' : 'start'}>{k === 'kitchen' ? 'sergeant' : k === 'rail' ? 'halt' : k}</text></g>)}
  {PLACES[here] && <path className="here" d={`M${PLACES[here][0] - 7} ${PLACES[here][1] - 7}l14 14m0-14l-14 14`} />}{line && PLACES[line] && <circle className="line" cx={PLACES[line][0]} cy={PLACES[line][1]} r="13" />}
</g>;

/** A car from the front, black, and big enough for six. */
const Car = ({ x, y, s = 1, star }: { x: number; y: number; s?: number; star?: boolean }) => <g transform={`translate(${x} ${y}) scale(${s})`} className="wd-car"><path d="M-64 0q0-30 18-34l12-30q34-10 68 0l12 30q18 4 18 34v22h-128Z" /><path className="glass" d="M-28-58q28-8 56 0l9 24h-74Z" /><circle className="lamp" cx="-46" cy="-10" r="9" /><circle className="lamp" cx="46" cy="-10" r="9" /><path className="bar" d="M-26-16h52M-26-8h52M-26 0h52" />{star && <path className="star" d="M0-84l5 9h10l-8 7 3 10-10-6-10 6 3-10-8-7h10Z" />}</g>;

/** What she holds the way other people hold a broom, across the front of everything. */
const Gun = () => <g className="wd-gun" transform="translate(0 40)"><path className="barrel" d="M120 470L640 556l-4 20L116 492ZM122 448l522 90-3 18-523-84Z" /><path className="stock" d="M630 540l70 6q60 14 120 66l-26 40q-56-40-108-44l-62-28Z" /><path className="guard" d="M676 582q2 30 34 24t20-28" /><path className="hand" d="M330 500q30-14 46 6l6 40q-18 22-40 6ZM668 556q34-12 44 14l-2 34q-26 18-44-8Z" /></g>;
/** Eleven children in paper faces, a lantern, and one of them a great deal taller than the rest. */
const Masked = ({ x, y, s, n }: { x: number; y: number; s: number; n: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}><g className="wd-bob" style={at(n)}><path className="body" d="M-18-52h36l12 52h-60ZM-12 0h9v22h-9ZM3 0h9v22h-9Z" /><path className="mask" d="M-24-82q3-22 14-4 10-5 20 0 11-18 14 4 6 34-24 36-30-2-24-36Z" /><path className="hole" d="M-15-72q6-6 11 0-5 5-11 0ZM4-72q6-6 11 0-5 5-11 0Z" /><path className="wh" d="M-7-60l-18-3M-7-56l-18 3M7-60l18-3M7-56l18 3M0-63v7" /></g></g>;
const Treat = () => <><rect className="wd-night" width="900" height="700" /><path className="wd-hill" d="M-200 360q300-90 600-20t700-40V700H-200Z" /><path className="wd-tar" d="M-200 560H1100V700H-200Z" /><circle className="wd-halo" cx="700" cy="370" r="210" />
  <g transform="translate(748 560)"><path className="wd-man" d="M-34-220h68l18 150h-30l-4 100h-18l-4-90-4 90h-18l-4-100h-30ZM-34-200l-86-6v20l80 26Z" /><circle className="wd-face" cy="-248" r="28" /><Hat x={0} y={-266} s={1.5} /><g className="wd-lamp"><path d="M-138-198v26" /><path className="glass" d="M-156-172h36l-4 46h-28Z" /></g></g>
  {seq(10).map((i) => <Masked key={i} x={70 + i * 52} y={528 + (i % 2) * 34} s={0.8 + (i % 3) * 0.09} n={i} />)}<Masked x={612} y={548} s={1.7} n={3} /></>;

export const woods: Drawing | undefined = ({ v, d, spot, met }) => {
  const place = String(d.place ?? 'house'), up = v.refs[Number((d.up as { id?: number } | undefined)?.id)], hat = d.hat === true, dark = d.dark === true, step = Number(d.step ?? 0);
  const sets: Record<string, () => ReactNode> = {
    house: () => <>
      <rect className="wd-wall" width="900" height="700" /><rect className="wd-out" x="220" y="70" width="460" height="330" /><path className="wd-far" d="M220 300q120-60 240-30t220-20v150H220Z" /><path className="wd-drive" d="M230 400L380 290h60l20 110Z" />
      <Car x={292} y={318} s={0.7} star /><Car x={590} y={300} s={0.55} star /><g transform="translate(630 360) scale(2.2)"><Hat x={0} y={-34} s={0.34} /><path className="wd-man" d="M-7-26h14l3 26H4L2-8-2-8-4 0h-6ZM6-20l9 5-4 7-7-5Z" /></g>
      <path className="wd-frame" d="M208 58h484v354H208ZM220 70v330h460V70ZM444 70h12v330h-12ZM220 224h460v10H220Z" /><path className="wd-curtain" d="M160 40h74q-8 190-46 380h-56ZM740 40h-74q8 190 46 380h56Z" />
      <g {...spot('table')}><path className="wd-cloth" d="M40 520h820l40 180H0Z" />{seq(7).map((i) => <g key={i} transform={`translate(${110 + i * 114} ${566 + (i % 2) * 30})`}><ellipse className="wd-plate" rx="44" ry="13" /><path className="wd-steak" d="M-22-4q22-12 40 0-2 10-22 9T-22-4Z" /></g>)}</g>{step > 0 && <path className="wd-chair" d="M150 470l46 8-14 70-10-2 8-40-34-6-8 40-8-2ZM720 500l-60 14 6 12 24-6 12 30 8-4-10-28 24-8Z" />}
    </>,
    barn: () => <>
      <rect className="wd-boards" width="900" height="700" />{seq(19).map((i) => <path key={i} className="wd-slit" d={`M${i * 48 + 22} 60V470`} />)}<path className="wd-beam" d="M0 60L450-40 900 60v26L450-14 0 86ZM0 210h900v18H0ZM210 0h20v470h-20ZM670 0h20v470h-20Z" />
      <path className="wd-out" d="M360 180h180v290H360Z" /><path className="wd-far" d="M360 380q90-40 180-10v100H360Z" />{hat && <><Hat x={420} y={330} s={1.4} /><Hat x={492} y={344} s={1.2} /></>}
      {[[120, 470, 1.15], [290, 490, 1], [630, 490, 1], [800, 470, 1.15]].map(([x, y, s]) => <Car key={x} x={x} y={y} s={s} />)}<g {...spot('hay')}><path className="wd-hay" d="M0 540q120-50 240-16t230-10 240 6 190-10v190H0Z" /><path className="wd-straw" d={seq(46).map((i) => `M${(i * 83) % 900} ${552 + ((i * 37) % 130)}l${18 - (i % 5) * 8} -12`).join('')} />{!v.have.some((t) => t.key === 'cat') && <g className="wd-eyes"><ellipse cx="446" cy="560" rx="5" ry="6" /><ellipse cx="466" cy="560" rx="5" ry="6" /></g>}</g>
    </>,
    step: () => <>
      <rect className="wd-boards" width="900" height="700" />{seq(16).map((i) => <path key={i} className="wd-joint" d={`M-200 ${40 + i * 38}H1100`} />)}<path className="wd-doorway" d="M300 130H600V640H300Z" /><path className="wd-jamb" d="M282 112H618V640H600V130H300V640H282Z" /><path className="wd-leaf" d="M600 130l96 34v470l-96 6Z" />
      <g className="wd-pane"><path d="M90 200h130v150H90ZM155 200v150M90 275h130" /></g><path className="wd-plat" d="M-200 620H1100V700H-200Z" />
    </>,
    brook: () => <>
      <Sky /><g className="wd-mid">{seq(9).map((i) => <Trunk key={i} x={30 + i * 104} w={10 + (i % 3) * 7} lean={(i % 2 ? 1 : -1) * 14} />)}</g>{hat && <><Hat x={300} y={286} s={1.3} /><Hat x={610} y={274} s={1.1} /></>}
      <path className="wd-bank" d="M-200 290q200-24 380 4L120 700H-200ZM1100 280q-220-20-390 16l90 404h300Z" /><path className="wd-water" d="M180 294q260-30 530 2l90 404H120Z" />
      <g className="wd-shine">{[228, 290, 356, 420, 540, 612, 668].map((x, i) => <path key={x} d={`M${x} ${318 + (i % 3) * 16}l${(i % 2 ? 1 : -1) * 6} ${92 + (i % 3) * 30}`} />)}</g>
      <g className="wd-flow">{seq(9).map((i) => <path key={i} style={at(i)} d={`M${196 + (i * 131) % 470} ${350 + i * 30}q34 12 80 0`} />)}</g>{seq(12).map((i) => <path key={i} className="wd-float" style={at(i % 6)} d={`M${200 + (i * 89) % 500} ${372 + (i * 53) % 190}q9-9 20-2-7 10-20 2Z`} />)}
      <path className="wd-reeds" d={seq(26).map((i) => { const l = i < 13, x = l ? 30 + i * 11 : 740 + (i - 13) * 11; return `M${x} ${520 + (i % 4) * 18}q${l ? 8 : -8}-40 ${l ? 26 : -26}-${58 + (i % 5) * 11}`; }).join('')} />
      <g className="wd-thorn"><path className="bush" d="M658 470q-20-60 30-76 6-44 58-34 50-14 58 34 46 20 14 66 8 44-52 36-40 22-64-8-44 6-44-18Z" /><path className="twig" d="M690 500q10-70 70-100M760 400l34-20M726 430l-34-26M752 450l40 6M712 460l-10 4-8-10M780 420l6-14" /><path className="pin" d="M726 424l13 13-13 13-13-13Z" /><path className="glint" d="M726 408v-12M726 466v12M697 437h-12M755 437h12" /></g>
    </>,
    wood: () => <>
      <Sky /><path className="wd-far" d="M0 420q220-70 450-30t450-20v330H0Z" /><g className="wd-mid">{seq(13).map((i) => <Trunk key={i} x={i * 74 - 10} w={9 + (i % 4) * 4} lean={(i % 3 - 1) * 12} />)}</g>
      {!dark && <><Runner x={190} y={468} n={0} s={1.8} /><Runner x={606} y={440} n={1} s={1.3} /><Runner x={712} y={478} n={2} s={2.1} /></>}{hat && <><path className="wd-stones" d="M0 452h900v38H0Z" />{[180, 430, 660].map((x, i) => <Hat key={x} x={x} y={438} s={1 + (i % 2) * 0.2} />)}</>}
      <path className="wd-ground" d="M0 520q230-34 450-10t450-14v204H0Z" /><Leaves y={540} n={52} /><Trunk x={70} w={74} lean={26} /><Trunk x={770} w={64} lean={-20} />
      {up && <><Trunk x={410} w={54} lean={8} /><path className="wd-branch" d="M430 210q-110-20-170-90M452 160q100-30 160-110M428 260q-60 0-110 34" /><Cut p={up} x={372} y={44} size={136} mood="angry" hat /><path className="wd-arm" d="M382 168q60 26 118-2l4 16q-66 32-126 4Z" /></>}<Falling />
    </>,
    field: () => <>
      <Sky /><path className="wd-far" d="M0 330q240-60 470-20t430-30v420H0Z" /><g transform="translate(700 262)" className="wd-farm"><path d="M0 70V20L44-14 88 20v50Z" /><path className="roof" d="M-10 24L44-22 98 24l-6 8L44-10-4 32Z" /><path className="lit" d="M34 34h16v18H34Z" /><path d="M66-14h12V8L66-2Z" /></g><path className="wd-smoke" d="M772 240q-14-24 4-46t-2-52" />
      <path className="wd-stones" d="M0 372h900v34H0Z" />{seq(24).map((i) => <path key={i} className="wd-joint" d={`M${i * 38 + (i % 2) * 14} 372v34`} />)}{(hat || step < 16) && <Hat x={300} y={364} s={hat ? 1.5 : 0.9} />}<path className="wd-field" d="M0 404h900v296H0Z" /><path className="wd-furrow" d={seq(8).map((i) => `M${i * 120 - 60} 700L${330 + i * 34} 410`).join('')} />
      <Crow x={662} y={470} />{d.crows === 2 && <Crow x={778} y={486} live />}<g {...spot('cow')}><Cow x={126} y={500} /></g>
    </>,
    kitchen: () => <>
      <rect className="wd-paper" width="900" height="700" />{seq(12).map((i) => <path key={i} className="wd-stripe" d={`M${i * 80 + 20} 0V500`} />)}<rect className="wd-out" x="330" y="90" width="240" height="210" /><path className="wd-far" d="M330 210q120-60 240-10v100H330Z" />{seq(5).map((i) => <circle key={i} className="wd-ant" cx={366 + i * 38} cy={206 + ((i * 7) % 12)} r="3" />)}<path className="wd-frame" d="M318 78h264v234H318ZM330 90v210h240V90ZM445 90h10v210h-10ZM330 190h240v8H330Z" />
      <g className="wd-phone"><rect x="640" y="150" width="54" height="86" /><circle cx="656" cy="176" r="7" /><circle cx="680" cy="176" r="7" /><path d="M667 196v26M630 176q-20 40 8 78" /></g><g className="wd-range"><path d="M60 300h190v250H60Z" /><path className="hot" d="M96 420h118v64H96Z" /><path className="pot" d="M100 262h54v38h-54ZM154 270q22 0 22 16M176 276h44v24h-44Z" /><path d="M136 0h40v262h-40Z" /></g>
      <path className="wd-table" d="M0 560h900v140H0Z" />{seq(4).map((i) => <g key={i} transform={`translate(${470 + i * 92} ${606 + (i % 2) * 24}) rotate(${i * 9 - 12})`} className="wd-mask"><path d="M-32-20q4-20 14-4 18-8 36 0 10-16 14 4 8 44-32 46-40-2-32-46Z" /><path className="hole" d="M-18-4q7-7 14 0-7 6-14 0ZM4-4q7-7 14 0-7 6-14 0Z" /><path className="wh" d="M-10 12l-20-4M-10 16l-20 4M10 12l20-4M10 16l20 4" /></g>)}<g className="wd-cup"><path d="M250 590h50l-6 40h-38ZM300 598q18 0 14 14t-18 8" /><path className="steam" d="M266 580q-8-14 2-24M282 580q-8-14 2-24" /></g>
    </>,
    lane: () => <>
      <Sky /><path className="wd-far" d="M0 300q250-50 450-10t450-30v440H0Z" /><g className="wd-mid">{seq(5).map((i) => <Trunk key={i} x={40 + i * 60} w={12 + (i % 2) * 8} lean={-10} />)}</g><path className="wd-stones" d="M0 350l330 30v70L0 560ZM900 330l-290 50v66l290 100Z" /><path className="wd-mud" d="M330 440h280l290 260H0Z" /><path className="wd-rut" d="M400 446L210 700M540 446l170 254" /><g className="wd-may"><path className="bole" d="M668 520q18-80-8-150l26-6q24 76 10 156Z" /><path className="bush" d="M300 342q-30-66 46-84 8-66 96-56 50-56 126-18 78-30 108 34 92 4 78 80 46 58-30 92-34 50-102 18-36-34-92-18-52 26-102-6-84 30-128-42Z" />{seq(34).map((i) => <circle key={i} className="haw" cx={320 + (i * 67) % 410} cy={210 + (i * 41) % 180} r="6" />)}</g>
      {d.car === true ? <Car x={470} y={500} s={1.7} /> : <g transform="translate(440 500)" className="wd-truck"><path d="M-110-170h220V20h-220Z" /><path className="cab" d="M-86-70H86V20H-86Z" /><path className="glass" d="M-70-58h60v40h-60ZM10-58h60v40H10Z" /><text x="0" y="-112">MILK</text><circle className="lamp" cx="-70" cy="0" r="10" /><circle className="lamp" cx="70" cy="0" r="10" /></g>}{hat && <><Hat x={180} y={380} s={1.3} /><Hat x={742} y={372} s={1.3} /></>}<Leaves y={560} n={18} />
    </>,
    rail: () => <>
      <Sky /><path className="wd-far" d="M0 330q260-40 480-10t420-20v400H0Z" /><path className="wd-pole" d="M150 640V180M108 204h84M118 232h64M245 500V250M222 266h46M-200 190L150 204 245 266 400 320" /><path className="wd-bed" d="M430 330h40L690 700H210Z" /><path className="wd-rails" d="M440 330L300 700M460 330l140 370" /><path className="wd-ties" d={seq(9).map((i) => { const y = 350 + i * i * 4.4 + i * 4, w = 24 + (y - 330) * 0.62; return `M${450 - w} ${y}h${w * 2}`; }).join('')} />{d.train === true && <g className="wd-train"><path d="M330 150h240v250H330Z" /><path className="door" d="M398 210h104v160H398Z" /><circle className="lamp" cx="450" cy="180" r="13" /></g>}
      <path className="wd-plat" d="M520 470h380v230H610Z" /><g className="wd-sign"><path d="M640 236h220v44H640ZM656 280h8v190h-8ZM836 280h8v190h-8Z" /><text x="750" y="266">ALDER FALLS</text></g><path className="wd-bench" d="M96 500h190v18H96ZM96 462h190v16H96ZM96 540h196v20H96ZM110 478v134h14V478ZM262 478v134h14V478Z" />{seq(27).map((i) => <g key={i} transform={`translate(${566 + (i % 9) * 38 + Math.floor(i / 9) * 14} ${470 + Math.floor(i / 9) * 58}) scale(${0.82 + Math.floor(i / 9) * 0.14})`} className="wd-can"><path d="M-16-50h32l6 14v50h-44v-50ZM-10-62h20v12h-20Z" /></g>)}{hat && <Hat x={250} y={330} s={1.3} />}
    </>,
    road: () => <>
      <Sky /><path className="wd-far" d="M0 300q240-50 470-10t430-30v440H0Z" /><g className="wd-mid">{seq(4).map((i) => <Trunk key={i} x={20 + i * 52} w={14} lean={8} />)}{seq(4).map((i) => <Trunk key={`r${i}`} x={720 + i * 52} w={14} lean={-8} />)}</g><path className="wd-tar" d="M300 420h300l220 280H80Z" /><Car x={330} y={430} s={1.3} star /><Car x={574} y={430} s={1.3} star />{seq(4).map((i) => <g key={i} transform={`translate(${96 + i * 46} ${512 + (i % 2) * 8}) scale(1.6)`} className="wd-man"><circle cx="0" cy="-58" r="9" /><path d="M-11-66h22v-4H6l-1-9H-5l-1 9h-5ZM-13-46h26l4 48h-10L4-6h-8l-3 8h-10Z" /></g>)}
      <g className="wd-desk"><path d="M300 500h220l18 18H282ZM298 518h12v104h-12ZM508 518h12v104h-12Z" /><path className="book" d="M318 484q40-12 76 4 36-16 76-4l8 20q-44-10-84 4-40-14-84-4Z" /><path className="rule" d="M394 488v20M332 491h48M332 498h48M408 491h50M408 498h50" /><circle className="glow" cx="500" cy="452" r="52" /><path className="lantern" d="M486 440h30v54h-30ZM492 440q8-16 18 0" /></g><Hat x={394} y={406} s={1.4} />
    </>,
  };
  if (v.end?.key === 'masks') return <div className="wd-set"><svg className="vg-set" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><Treat /></svg></div>;
  // the trooper on the road has his hat on, so he's in the drawing and not in front of it
  const trooper = v.beat?.key === 'road' && v.beat.who ? v.refs[v.beat.who.id] : undefined;
  const gun = v.beat?.key === 'gun', lit = dark && !['house', 'kitchen', 'barn'].includes(place);
  return <div className={`wd-set wd-${place}${d.dusk === true ? ' dusk' : ''}${dark ? ' dark' : ''}`}>
    <svg className="vg-set" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{(sets[gun ? 'step' : place] ?? sets.wood)()}{lit && [[250, 330], [470, 300], [700, 340]].map(([x, y], i) => <Torch key={x} x={x} y={y} n={i} />)}</svg>
    {trooper ? <svg className="vg-set wd-over" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><Cut p={trooper} x={540} y={316} size={250} mood={v.beat?.who?.mood} /><Hat x={665} y={376} s={2.7} worn /></svg> : met}
    {gun && <svg className="vg-set wd-over" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><Gun /></svg>}
    {d.map === true && <svg className="vg-set wd-over" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><Map here={place} line={typeof d.line === 'string' ? d.line : undefined} /></svg>}
  </div>;
};
const Sky = () => <><rect className="wd-sky" width="900" height="700" /><path className="wd-mist" d="M-60 300q160-40 330 0t340-6 350 0v70H-60Z" /></>;
