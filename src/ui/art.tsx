import type { ReactElement } from 'react';
// Engravings: small line drawings for the head of a letter, in the manner of a period newspaper cut.
// Drawn in currentColor so they follow the paper (day, night, high contrast).

export type ArtKey =
  | 'table' | 'bar' | 'stage' | 'cards' | 'ring' | 'track' | 'church' | 'piers' | 'envelope' | 'street' | 'fire' | 'car'
  | 'court' | 'bars' | 'font' | 'door' | 'vault' | 'truck' | 'crane' | 'paper' | 'telephone' | 'alley';

const H = 'url(#lt-hatch)';
const X = 'url(#lt-cross)';

function Defs() {
  return (
    <defs>
      <pattern id="lt-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="4" stroke="currentColor" strokeWidth="0.7" opacity="0.55" />
      </pattern>
      <pattern id="lt-cross" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="4" stroke="currentColor" strokeWidth="0.8" opacity="0.7" />
        <line x1="0" y1="0" x2="4" y2="0" stroke="currentColor" strokeWidth="0.8" opacity="0.7" />
      </pattern>
    </defs>
  );
}

const ground = <line x1="8" y1="100" x2="232" y2="100" />;
const windows = (x: number, y: number, cols: number, rows: number, w = 10, h = 13, gx = 7, gy = 8) => {
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push(<rect key={`${r}-${c}`} x={x + c * (w + gx)} y={y + r * (h + gy)} width={w} height={h} fill={(r + c) % 3 === 0 ? X : 'none'} />);
  return out;
};

const ART: Record<ArtKey, ReactElement> = {
  table: (
    <g>
      <line x1="120" y1="0" x2="120" y2="18" />
      <path d="M100 30 L120 18 L140 30 Z" fill={H} />
      <path d="M88 34 L120 30 L152 34" opacity="0.35" />
      <ellipse cx="120" cy="72" rx="62" ry="12" />
      <path d="M58 72 L62 96 M182 72 L178 96 M62 96 Q120 104 178 96" />
      <path d="M70 80 Q74 90 72 96 M96 83 Q98 92 96 99 M144 83 Q142 92 144 99 M170 80 Q166 90 168 96" opacity="0.6" />
      <path d="M100 58 Q100 66 104 66 Q108 66 108 58 Z M104 66 L104 72" />
      <path d="M132 58 Q132 66 136 66 Q140 66 140 58 Z M136 66 L136 72" />
      <path d="M116 72 L116 54 Q116 48 119 46 L119 40 L123 40 L123 46 Q126 48 126 54 L126 72 Z" fill={X} />
      <path d="M30 100 L30 52 Q38 46 46 52 L46 100 M30 70 L46 70" />
      <path d="M210 100 L210 52 Q202 46 194 52 L194 100 M210 70 L194 70" />
      {ground}
    </g>
  ),
  bar: (
    <g>
      <rect x="20" y="14" width="200" height="42" />
      <line x1="20" y1="35" x2="220" y2="35" />
      {[30, 42, 54, 70, 86, 98, 126, 140, 152, 170, 186, 200].map((x, i) => <path key={x} d={i % 2 ? `M${x} 35 L${x} 25 Q${x} 22 ${x + 2} 21 L${x + 2} 17 L${x + 4} 17 L${x + 4} 21 Q${x + 6} 22 ${x + 6} 25 L${x + 6} 35 Z` : `M${x} 56 L${x} 45 Q${x} 42 ${x + 2} 41 L${x + 2} 37 L${x + 4} 37 L${x + 4} 41 Q${x + 6} 42 ${x + 6} 45 L${x + 6} 56 Z`} fill={i % 3 === 0 ? X : 'none'} />)}
      <rect x="12" y="62" width="216" height="10" fill={H} />
      <rect x="18" y="72" width="204" height="24" />
      <line x1="18" y1="90" x2="222" y2="90" />
      {[50, 110, 170].map((x) => <g key={x}><ellipse cx={x} cy="78" rx="10" ry="3" /><line x1={x} y1="81" x2={x} y2="100" /></g>)}
      {ground}
    </g>
  ),
  stage: (
    <g>
      <path d="M8 6 Q60 30 120 12 Q180 30 232 6" fill={H} />
      <path d="M8 6 L8 100 M18 18 Q22 60 16 100 M30 22 Q34 60 28 100 M42 24 Q44 60 40 100" />
      <path d="M232 6 L232 100 M222 18 Q218 60 224 100 M210 22 Q206 60 212 100 M198 24 Q196 60 200 100" />
      <path d="M8 6 L60 6 L48 40 Q30 54 8 46 Z" fill={X} opacity="0.5" />
      <path d="M232 6 L180 6 L192 40 Q210 54 232 46 Z" fill={X} opacity="0.5" />
      <path d="M70 100 L120 30 L170 100" opacity="0.25" />
      <line x1="120" y1="56" x2="120" y2="94" />
      <circle cx="120" cy="52" r="4" fill={X} />
      <path d="M112 94 L128 94" />
      <rect x="40" y="94" width="160" height="6" fill={H} />
      {[56, 80, 104, 136, 160, 184].map((x) => <path key={x} d={`M${x - 5} 94 Q${x} 86 ${x + 5} 94`} />)}
    </g>
  ),
  cards: (
    <g>
      <ellipse cx="120" cy="88" rx="104" ry="10" opacity="0.4" />
      <g transform="rotate(-18 96 60)"><rect x="76" y="30" width="40" height="58" rx="3" fill="var(--card, none)" /><text x="82" y="44" fontSize="10" fill="currentColor" stroke="none">A</text><path d="M96 56 L102 64 L96 72 L90 64 Z" fill={X} /></g>
      <g transform="rotate(0 120 58)"><rect x="100" y="28" width="40" height="58" rx="3" fill="var(--card, none)" /><text x="106" y="42" fontSize="10" fill="currentColor" stroke="none">K</text><path d="M120 50 Q112 58 120 70 Q128 58 120 50 Z M117 70 L123 70 L120 74 Z" fill={X} /></g>
      <g transform="rotate(18 144 60)"><rect x="124" y="30" width="40" height="58" rx="3" fill="var(--card, none)" /><text x="130" y="44" fontSize="10" fill="currentColor" stroke="none">Q</text><path d="M144 54 Q138 50 138 58 Q138 64 144 70 Q150 64 150 58 Q150 50 144 54 Z" fill={H} /></g>
      {[0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx="196" cy={88 - i * 5} rx="12" ry="4" fill={i % 2 ? H : 'none'} />)}
      {[0, 1, 2].map((i) => <ellipse key={i} cx="44" cy={88 - i * 5} rx="12" ry="4" fill={i % 2 ? 'none' : H} />)}
    </g>
  ),
  ring: (
    <g>
      <path d="M90 0 L60 100 M150 0 L180 100" opacity="0.25" />
      <rect x="22" y="30" width="6" height="70" fill={X} />
      <rect x="212" y="30" width="6" height="70" fill={X} />
      {[40, 54, 68].map((y) => <path key={y} d={`M28 ${y} Q120 ${y + 6} 212 ${y}`} />)}
      <path d="M8 100 L232 100 M14 100 L22 84 L218 84 L226 100" />
      <path d="M100 84 L104 60 Q106 50 112 48 Q118 50 118 58 L116 84 M126 84 L128 62 Q130 52 136 50 Q142 52 142 62 L138 84" opacity="0.7" />
      <circle cx="112" cy="42" r="5" /><circle cx="136" cy="44" r="5" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => <circle key={i} cx={20 + i * 20} cy={104} r="3" opacity="0.5" />)}
    </g>
  ),
  track: (
    <g>
      <path d="M8 40 L80 22 L80 60 L8 60 Z" fill={H} />
      {[16, 30, 44, 58, 72].map((x) => <line key={x} x1={x} y1="40" x2={x} y2="60" />)}
      <path d="M90 52 Q140 44 232 50" opacity="0.4" />
      <line x1="8" y1="76" x2="232" y2="76" />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1={14 + i * 19} y1="76" x2={14 + i * 19} y2="88" />)}
      <line x1="8" y1="82" x2="232" y2="82" opacity="0.5" />
      <path d="M150 70 Q156 60 166 60 L176 58 Q182 54 186 56 L184 60 Q180 64 176 66 L178 74 M158 66 L154 76 M168 66 L172 76 M150 70 L146 66" />
      <path d="M164 58 Q166 52 170 52 Q172 54 170 58" fill={X} />
      {ground}
    </g>
  ),
  church: (
    <g>
      <path d="M70 100 L70 44 L120 14 L170 44 L170 100" />
      <path d="M62 48 L120 12 L178 48" />
      <circle cx="120" cy="50" r="13" />
      <circle cx="120" cy="50" r="5" fill={X} />
      {[0, 45, 90, 135].map((a) => <line key={a} x1={120 + 13 * Math.cos((a * Math.PI) / 180)} y1={50 + 13 * Math.sin((a * Math.PI) / 180)} x2={120 - 13 * Math.cos((a * Math.PI) / 180)} y2={50 - 13 * Math.sin((a * Math.PI) / 180)} />)}
      <path d="M106 100 L106 80 Q120 66 134 80 L134 100" fill={X} />
      <rect x="80" y="60" width="10" height="22" fill={H} /><rect x="150" y="60" width="10" height="22" fill={H} />
      <path d="M118 14 L118 2 M114 6 L122 6" />
      <path d="M60 100 L60 94 L180 94 L180 100 M54 100 L186 100" />
      <path d="M20 100 L20 70 L40 60 L40 100 M200 100 L200 64 L222 74 L222 100" opacity="0.4" />
      {ground}
    </g>
  ),
  piers: (
    <g>
      <line x1="8" y1="58" x2="232" y2="58" opacity="0.5" />
      <path d="M150 58 L154 46 L196 46 L202 58 Z" fill={H} />
      <rect x="170" y="34" width="6" height="12" fill={X} />
      <path d="M173 34 Q170 24 178 18 Q186 14 192 16" opacity="0.5" />
      <rect x="8" y="62" width="120" height="6" fill={X} />
      {[16, 40, 64, 88, 112].map((x) => <rect key={x} x={x} y="68" width="6" height="32" fill={H} />)}
      {[66, 74, 82, 90, 98].map((y, i) => <path key={y} d={`M${130 + i * 4} ${y} Q150 ${y - 3} 170 ${y} T210 ${y} T232 ${y}`} opacity="0.6" />)}
      <path d="M60 24 L64 28 L68 24 M80 16 L84 20 L88 16 M210 26 L213 29 L216 26" />
    </g>
  ),
  envelope: (
    <g>
      <rect x="54" y="40" width="120" height="16" transform="rotate(-8 114 48)" fill={H} opacity="0.6" />
      <rect x="66" y="30" width="120" height="16" transform="rotate(6 126 38)" opacity="0.7" />
      <rect x="60" y="42" width="120" height="56" />
      <path d="M60 42 L120 76 L180 42" />
      <path d="M60 98 L104 66 M180 98 L136 66" opacity="0.6" />
      <circle cx="120" cy="76" r="8" fill={X} />
      {ground}
    </g>
  ),
  street: (
    <g>
      <rect x="20" y="12" width="96" height="88" />
      {windows(30, 20, 4, 3)}
      <path d="M26 54 L110 54 M26 54 L40 66 L110 66 M40 66 L26 78 L110 78" opacity="0.7" />
      <rect x="124" y="26" width="70" height="74" />
      {windows(132, 34, 3, 3, 12, 12, 8, 9)}
      <rect x="150" y="80" width="18" height="20" fill={X} />
      <line x1="214" y1="100" x2="214" y2="30" />
      <path d="M206 30 L222 30 L218 22 L210 22 Z" fill={H} />
      <path d="M200 40 L184 100 M228 40 L240 90" opacity="0.25" />
      {ground}
    </g>
  ),
  fire: (
    <g>
      <rect x="60" y="30" width="120" height="70" />
      {windows(70, 40, 5, 2, 12, 14, 9, 12)}
      <path d="M78 40 Q70 20 84 10 Q84 24 92 22 Q90 10 100 4 Q104 18 112 24 Q118 14 116 4 Q130 16 126 30" fill={H} />
      <path d="M132 40 Q128 26 138 18 Q140 28 146 28 Q146 16 156 10 Q160 24 158 40" fill={H} />
      <path d="M150 10 Q170 0 190 6 Q210 0 230 4 M40 8 Q60 0 76 4" opacity="0.4" />
      <rect x="110" y="78" width="20" height="22" fill={X} />
      {ground}
    </g>
  ),
  car: (
    <g>
      <line x1="200" y1="100" x2="200" y2="24" />
      <path d="M192 24 L208 24 L204 16 L196 16 Z" fill={H} />
      <path d="M196 28 L170 100 M204 28 L232 92" opacity="0.2" />
      <path d="M30 86 L34 70 Q36 64 44 64 L70 64 L82 46 Q86 42 94 42 L134 42 Q142 42 146 48 L156 64 L176 66 Q186 68 186 78 L186 86 Z" fill={H} />
      <path d="M88 48 L98 48 L98 62 L80 62 Z M104 48 L136 48 L144 62 L104 62 Z" fill="var(--paper, none)" />
      <circle cx="62" cy="88" r="11" fill={X} /><circle cx="62" cy="88" r="4" />
      <circle cx="158" cy="88" r="11" fill={X} /><circle cx="158" cy="88" r="4" />
      <path d="M24 94 L190 94" opacity="0.5" />
      {ground}
    </g>
  ),
  court: (
    <g>
      <path d="M40 36 L120 8 L200 36 Z" fill={H} />
      <rect x="40" y="36" width="160" height="8" />
      {[52, 80, 108, 132, 160, 188].map((x) => <g key={x}><rect x={x - 5} y="44" width="10" height="44" /><line x1={x} y1="46" x2={x} y2="86" opacity="0.4" /></g>)}
      <path d="M34 88 L206 88 M28 94 L212 94 M22 100 L218 100" />
      <path d="M120 16 L120 30 M110 22 L130 22 M110 22 L106 30 L114 30 Z M130 22 L126 30 L134 30 Z" />
    </g>
  ),
  bars: (
    <g>
      <rect x="70" y="10" width="100" height="80" fill={X} opacity="0.35" />
      <rect x="70" y="10" width="100" height="80" />
      <path d="M150 24 Q140 30 146 40 Q156 40 158 30" />
      {[86, 102, 118, 134, 150].map((x) => <rect key={x} x={x - 2} y="10" width="4" height="80" fill="currentColor" />)}
      <rect x="70" y="44" width="100" height="4" fill="currentColor" />
      <path d="M70 90 L40 100 M170 90 L200 100 M8 100 L232 100" opacity="0.6" />
      <path d="M90 92 L60 100 L180 100 L150 92 Z" fill={H} opacity="0.5" />
    </g>
  ),
  font: (
    <g>
      <path d="M80 40 Q80 64 120 64 Q160 64 160 40 Z" fill={H} />
      <ellipse cx="120" cy="40" rx="40" ry="6" />
      <path d="M112 64 L108 92 L132 92 L128 64 M98 92 L142 92 L146 100 L94 100 Z" />
      {[40, 200].map((x) => <g key={x}><rect x={x - 3} y="40" width="6" height="52" /><path d={`M${x} 40 Q${x - 4} 32 ${x} 26 Q${x + 4} 32 ${x} 40`} fill={X} /><path d={`M${x - 10} 92 L${x + 10} 92 L${x + 6} 100 L${x - 6} 100 Z`} /></g>)}
      <path d="M120 10 L120 28 M112 16 L128 16" opacity="0.6" />
    </g>
  ),
  door: (
    <g>
      <rect x="20" y="6" width="200" height="94" opacity="0.3" />
      <rect x="86" y="18" width="68" height="76" />
      <path d="M86 18 Q120 0 154 18" />
      <path d="M92 16 Q120 4 148 16" fill={H} />
      <rect x="94" y="28" width="22" height="28" /><rect x="124" y="28" width="22" height="28" />
      <rect x="94" y="62" width="22" height="28" fill={H} /><rect x="124" y="62" width="22" height="28" fill={H} />
      <circle cx="146" cy="60" r="2" fill="currentColor" />
      <path d="M76 94 L164 94 L168 100 L72 100 Z" />
      <path d="M176 94 L176 82 Q176 78 179 78 L179 74 L183 74 L183 78 Q186 78 186 82 L186 94 Z" />
      <rect x="44" y="30" width="22" height="26" fill={X} /><rect x="174" y="30" width="22" height="26" fill={X} />
    </g>
  ),
  vault: (
    <g>
      <rect x="40" y="6" width="160" height="94" fill={H} opacity="0.35" />
      <circle cx="120" cy="54" r="42" />
      <circle cx="120" cy="54" r="34" />
      {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return <circle key={i} cx={120 + 38 * Math.cos(a)} cy={54 + 38 * Math.sin(a)} r="1.8" fill="currentColor" />; })}
      <circle cx="120" cy="54" r="8" fill={X} />
      {[0, 60, 120].map((d) => { const a = (d * Math.PI) / 180; return <line key={d} x1={120 - 24 * Math.cos(a)} y1={54 - 24 * Math.sin(a)} x2={120 + 24 * Math.cos(a)} y2={54 + 24 * Math.sin(a)} strokeWidth="2.4" />; })}
      <rect x="164" y="44" width="16" height="20" />
    </g>
  ),
  truck: (
    <g>
      <rect x="8" y="10" width="110" height="90" opacity="0.4" />
      <rect x="20" y="40" width="40" height="60" fill={X} opacity="0.6" />
      <rect x="96" y="36" width="96" height="48" fill={H} />
      <path d="M192 52 L212 52 Q222 52 226 64 L228 84 L192 84 Z" />
      <path d="M198 56 L212 56 Q218 56 220 66 L198 66 Z" fill="var(--paper, none)" />
      <circle cx="124" cy="88" r="10" fill={X} /><circle cx="208" cy="88" r="10" fill={X} />
      {ground}
    </g>
  ),
  crane: (
    <g>
      <path d="M30 100 L46 30 L62 100 M38 66 L54 66 M42 48 L50 48" />
      <path d="M46 30 L170 18 L46 40" />
      <line x1="150" y1="20" x2="150" y2="58" />
      <rect x="140" y="58" width="22" height="14" fill={X} />
      <path d="M100 84 L114 72 L232 72 L232 84 Z" fill={H} />
      <rect x="180" y="56" width="20" height="16" /><rect x="206" y="60" width="8" height="12" fill={X} />
      {[90, 96].map((y, i) => <path key={y} d={`M${70 + i * 6} ${y} Q100 ${y - 3} 130 ${y} T190 ${y} T232 ${y}`} opacity="0.5" />)}
      <line x1="8" y1="100" x2="80" y2="100" />
    </g>
  ),
  paper: (
    <g>
      <path d="M50 14 L190 14 L190 96 L50 96 Z" />
      <path d="M58 22 L182 22 M58 30 L182 30" />
      <rect x="58" y="34" width="124" height="10" fill={X} />
      <rect x="58" y="50" width="56" height="34" fill={H} />
      {[50, 56, 62, 68, 74, 80, 86].map((y) => <line key={y} x1="120" y1={y} x2="182" y2={y} opacity="0.6" />)}
      <line x1="58" y1="90" x2="114" y2="90" opacity="0.6" />
      <path d="M190 14 L200 24 L200 104 L60 104 L50 96" opacity="0.5" />
    </g>
  ),
  telephone: (
    <g>
      <path d="M112 100 L128 100 L124 92 L116 92 Z" />
      <path d="M104 100 Q120 88 136 100" />
      <line x1="120" y1="92" x2="120" y2="40" strokeWidth="3" />
      <path d="M110 40 Q110 26 120 26 Q130 26 130 40 Z" fill={X} />
      <path d="M126 50 L152 50 M152 44 L152 58 Q162 58 162 50 Q162 42 152 44" />
      <path d="M152 58 Q170 80 150 98 Q120 104 100 100" opacity="0.6" />
      <rect x="40" y="14" width="40" height="52" fill={H} opacity="0.5" /><rect x="40" y="14" width="40" height="52" />
      <path d="M48 26 L72 26 M48 34 L72 34 M48 42 L66 42" opacity="0.8" />
      {ground}
    </g>
  ),
  alley: (
    <g>
      <path d="M8 6 L70 26 L70 100 M232 6 L170 26 L170 100" />
      <path d="M70 26 L170 26" opacity="0.3" />
      <path d="M8 30 L70 44 M8 56 L70 64 M232 30 L170 44 M232 56 L170 64" opacity="0.6" />
      <path d="M14 18 L60 32 L60 40 L14 28 Z M180 32 L226 18 L226 28 L180 40 Z" fill={H} />
      <line x1="120" y1="100" x2="120" y2="40" />
      <path d="M114 40 L126 40 L123 34 L117 34 Z" fill={H} />
      <path d="M140 100 L144 70 Q146 62 152 60 Q160 62 160 70 L162 100 Z" fill={X} />
      <path d="M144 58 L160 58 L157 52 L147 52 Z M140 58 L164 58" fill="currentColor" />
      <path d="M70 100 L100 60 L140 60 L170 100" opacity="0.15" fill={H} />
      {ground}
    </g>
  ),
};

/** A small engraving for the head of a letter. */
export function Vignette({ k, className }: { k: ArtKey | string | undefined; className?: string }) {
  const key = (k && k in ART ? k : 'paper') as ArtKey;
  return (
    <svg className={`vignette ${className ?? ''}`} viewBox="0 0 240 110" role="img" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinejoin="round" strokeLinecap="round">
      <Defs />
      {ART[key]}
    </svg>
  );
}

/** Which engraving heads which letter. */
export const LETTER_ART: Record<string, ArtKey> = {
  kin_killed: 'church', survived_attempt: 'car', beaten: 'alley', insulted: 'table', betrayed_spouse: 'door', affair_found: 'door', romance_found: 'door', skim_found: 'envelope',
  plot_found: 'telephone', warned_of_plot: 'telephone', plot_betrayed: 'telephone', asked_to_join: 'alley', scheme_ready: 'car', favour_called: 'envelope',
  favour_asked: 'envelope', peace_offered: 'table', new_boss: 'table', promoted: 'table', made: 'church', passed_over: 'table', succession: 'church', came_of_age: 'church',
  house_ended: 'church', telling: 'table', upbringing: 'font', marriage_offer: 'church', match_offer: 'church', match_counter: 'envelope', match_bolt: 'door', kin_wedding: 'church', kin_asks: 'door', kin_war: 'telephone', kin_widow: 'church', kin_blood: 'church',
  heir_passed: 'table', heir_lesson: 'table', heir_brother: 'door', notice: 'paper', petition: 'table', racket_given: 'street',
  faction_invite: 'alley', faction_demand: 'alley', war: 'car', sitdown: 'table', commission_vote: 'table', op_result: 'paper', election: 'paper',
  case_known: 'court', indicted: 'court', trial_lawyer: 'court', trial_witness: 'court', verdict: 'court', verdict_news: 'court', law_trouble: 'court', witness: 'court',
  rat_sign: 'telephone', rat_found: 'telephone', test_result: 'telephone', flip_offer: 'court', exposed: 'paper', yard_test: 'bars', guard_offer: 'bars', propose_made: 'table',
  score_word: 'vault', score_tonight: 'car', score_night: 'vault', score_short: 'envelope', score_face: 'court', score_letters: 'envelope', score_loud: 'car', score_back: 'envelope',
  job_beat: 'alley', job_done: 'paper', pinched: 'bars', deniable_report: 'telephone', deniable_caught: 'bars', deniable_cracking: 'bar', deniable_flipped: 'court',
  christening: 'font', neighbour: 'door', home_trouble: 'door', help_offered: 'envelope', priest_visit: 'church',
  talk_call: 'telephone', word_due: 'envelope', word_broke: 'door', word_house: 'door', word_inherited: 'church', chair_refused: 'table', plot_seen: 'telephone',
  gather_photo: 'door', gather_wedding: 'church', gather_wake: 'church', gather_table: 'table', gather_feast: 'street', gather_ours: 'church', gather_own: 'table',
  seat_offer: 'table', picked_offer: 'door', feared_yours: 'table', feared_warning: 'car', feared_price: 'envelope', feared_due: 'alley', feared_last: 'door', name_second: 'table',
  gripe_ask: 'door', gripe_mine: 'table',
  work_taken: 'car', work_mine: 'door', work_rule: 'table',
  pen_yard: 'bars', pen_fix: 'bars', pen_owed: 'bars', pen_done: 'bars', pen_minder: 'telephone', pen_raid: 'envelope', pen_visit: 'bars', pen_hole: 'bars', pen_gate: 'car', pen_back: 'table', pen_friend: 'street',
  cn_waiting: 'table', cn_urgent: 'table', cn_played: 'table', cn_raid: 'street', cn_held: 'alley', cn_lost: 'alley', cn_name: 'street', cn_fall: 'street', cn_heir: 'table', cn_ride: 'car', cn_dinner: 'table', cn_rules: 'table', cn_short: 'envelope', cn_angle: 'piers', cn_copied: 'street', cn_sold: 'telephone', cn_table_found: 'bar', cn_owner: 'door', cn_theft: 'bar',
  conn_touched: 'alley', conn_pinched: 'bars', conn_trouble: 'bar', post_restless: 'bar',
  house_name: 'bar', house_matter: 'bar',
  crew_aim: 'table', crew_name: 'bar', crew_wrong: 'alley', crew_square: 'envelope', crew_even: 'table', man_asks: 'car', man_inside: 'bars', man_drifting: 'door',
  // wars and crackdowns
  crackdown: 'court', cd_inside: 'envelope', cd_witness: 'court', cd_lead: 'street', cd_feed: 'paper', cd_strings: 'envelope', cd_raid: 'telephone',
  cd_squeeze: 'street', cd_end: 'paper', war_ambush: 'car', war_chance: 'table', war_defector: 'alley', war_feeler: 'church', war_restless: 'door',
  // the century
  era_turn: 'paper', navy_deal: 'piers', draft_notice: 'paper', home_from_war: 'piers', summit_invite: 'car', subpoena: 'court',
  island_offer: 'cards', island_rumours: 'cards', northmoor_offer: 'fire', northmoor_sale: 'paper',
  // the ways in
  pl_soldier: 'envelope', pl_street: 'street', pl_born: 'table', pl_married: 'church', pl_godson: 'piers', pl_recognised: 'bar',
  pl_professional: 'court', pl_boat: 'crane', pl_inside: 'bars', pl_defector: 'table',
};
/** Where two people sit down (sim/talk/places.ts), and the picture over it. */
export const PLACE_ART: Record<string, ArtKey> = {
  kitchen: 'table', club: 'cards', coffee: 'table', dinner: 'table', bar: 'bar', walk: 'piers', mass: 'church', cards: 'cards', track: 'track', fights: 'ring',
  cabaret: 'stage', sunday: 'table', office: 'envelope', wait: 'street', drive: 'car', counter: 'street', neutral: 'table', visit: 'bars', yard: 'bars', called: 'door', room: 'table', aside: 'door',
};
export const MOMENT_ART: Record<string, ArtKey> = { brawl: 'bar', dancer: 'stage', dealer: 'cards', cells: 'bars' };
export const JOB_ART: Record<string, ArtKey> = { heist: 'vault', theft: 'truck', hustle: 'cards', fix: 'ring', muscle: 'alley', paper: 'paper', smuggling: 'crane', politics: 'court', family: 'car' };

/** Which engraving heads the story of something the player did with a person. */
export function actionArt(verb: string, opt?: string): ArtKey {
  const byOpt: Record<string, ArtKey> = {
    dinner: 'table', drinks: 'bar', cabaret: 'stage', cards: 'cards', fights: 'ring', track: 'track', church: 'church', sunday: 'table', ruckus: 'bar',
    piers: 'piers', ballgame: 'track', business: 'envelope', advice: 'table', landlord: 'door', precinct: 'court', papers: 'paper', hospital: 'door', doctor: 'door',
    funeral: 'church', christening: 'font', canary: 'door', car: 'fire', men: 'street', kids: 'street', torch: 'fire', frame: 'court', smear: 'paper', secret: 'paper',
    lure: 'table', deniable: 'alley', horses: 'track', priest: 'church', tail: 'street', file: 'court', fists: 'alley', hand: 'table', mock: 'table', spouse: 'table',
    oldcountry: 'table', wait: 'table', drink: 'bar', dressdown: 'table', blood: 'envelope', apologise: 'table', pull_in: 'door', hide: 'door', introduce: 'church',
    // at home, with the crew, between the families
    kitchen: 'table', stories: 'table', bedtime: 'door', stayin: 'table', shore: 'piers', pictures: 'stage', feast: 'church', graves: 'church',
    coat: 'envelope', rent: 'door', schooling: 'paper', present: 'envelope', card: 'envelope', party: 'table', sitdown: 'table',
    afternoon: 'cards', round: 'bar', shift: 'street', alibi: 'court', carry: 'envelope', quiet: 'table', release: 'door',
    openly: 'church', secretly: 'alley', visit: 'door', respects: 'church',
  };
  const byVerb: Record<string, ArtKey> = {
    evening: 'table', gift: 'envelope', favour: 'envelope', callin: 'envelope', askfavour: 'envelope', reconcile: 'church', insult: 'table', slap: 'table',
    threaten: 'street', squeeze: 'street', blackmail: 'envelope', standup: 'alley', dig: 'telephone', plot_beating: 'alley', plot_murder: 'car', plot_ruin: 'paper',
    plot_rig: 'cards', plot_turn: 'telephone', seduce: 'stage', mentor: 'table', propose: 'church', vendetta: 'church', job_with: 'paper', order_hit: 'car', propose_made: 'church',
    athome: 'table', daysout: 'piers', provide: 'envelope', birthday: 'table', lessons: 'table', knock: 'table', club: 'cards', cover: 'door', vouch: 'table',
    runwith: 'car', ropes: 'street', elders: 'table', errand: 'envelope', court: 'stage', go_between: 'door', wake: 'church',
    in_share: 'bars', in_back: 'bars', in_lean: 'alley', in_ask: 'telephone', in_bring: 'bars', in_tier: 'cards', in_letter: 'envelope',
  };
  return (opt && byOpt[opt]) || byVerb[verb] || (verb.startsWith('match:') ? 'church' : 'paper');
}
