// The rules of docs/UI.md that a machine can check. Run: node scripts/css-lint.mjs
//   Every sheet but tokens.css: no hex, no palette token given a value, no font size in px (the drawings listed below are pictures, not type),
//   no var() with a fallback, no var() that nothing defines, no fading of what can't be pressed, no hover that moves, no top edge as a mark.
//   A class of one short word may be defined on its own only if it is one of the shared families.
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname, ui = join(root, 'src/ui');
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const files = walk(ui), sheets = files.filter((f) => f.endsWith('.css'));
const text = Object.fromEntries(files.filter((f) => /\.(css|tsx?)$/.test(f)).map((f) => [f, readFileSync(f, 'utf8')]));

/** Lettering inside a drawing, and headlines that are fitted to the window. */
const PICTURES = /vigils\/sets\//, DRAWN = /citymap|\.pln|\.mn\b|scene|lv-street|lv-block|\.tp-|\.dn-table|\.hero|\.ct-(words|news|big|cut|ban)|bk-words|\.pr-front|\.f-|pattern|pen-|print|\.frontis/;
const PALETTE = /^--(paper|card|ink|rule|blood|law|brass|yes|pick|oc\d|f\d|s\d)(-|$|\d)/;
/** The shared families, and the older one-word names that are left. Nothing new joins the second line. */
const SHARED = new Set('btn act opt tabs sub strip gauge pull row tag chip badge notice seg price nothing sh answers chance dk br term veil tip toast sr lit night app rail rule type cond small muted blood law block'.split(' '));
const OLD = new Set(('actions amt axes backroom between bk book borough cand cands case cat caution cautions chair chapter choices chron citymap clip clues columns console couple crew crews ct cuprow cups defs deni denis dept desk desks dn door doors election empty env envelope epi evenings fac facs facts feel feelings field figures file filters fit fogged fold foldbar folk frontis gen glance gripe held hero hst hub idea ideas inst jobcard jobs juice kinds kswatch landing lastword legend letter likeness loading masthead mem meter morning names nerves notes oath oh opbox opp otag outfits panel part parts payer pips place plain plate plates plink pln plot portrait prec precs presets results role roles rungs runner scout screw screws search secbtn secstrip see shop sides signs spark speed stake stance stand start strike strokes swatch sweet take tie tier tiers tin toggle tone trade trades tree tug venue venues verb verbs vhead vignette vrow wash way weigh whosin why wtag').split(' '));

const defined = new Set(Object.entries(text).flatMap(([f, s]) => [...s.matchAll(f.endsWith('.css') ? /(--[\w-]+)\s*:/g : /['"](--[\w-]+)['"]/g)].map((m) => m[1])));
const bad = [];
for (const f of sheets) {
  const tokens = f.endsWith('/tokens.css'), src = text[f].replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/url\("[^"]*"\)/g, (c) => 'x'.repeat(c.length));
  const say = (at, what, sel) => bad.push(`${relative(root, f)}:${src.slice(0, at).split('\n').length}  ${what}   ${sel.trim().replace(/\s+/g, ' ').slice(0, 70)}`);
  for (const m of src.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const [, sel, body] = m, at = m.index + sel.length - sel.trimStart().length;
    for (const v of body.matchAll(/var\((--[\w-]+)\s*(,)?/g)) {
      if (!defined.has(v[1])) say(at, `${v[1]} is never defined`, sel);
      if (v[2] && !/^--(n|long)$/.test(v[1])) say(at, `var(${v[1]}, ...) has a fallback`, sel);
    }
    if (/:disabled/.test(sel) && !/portrait/.test(sel) && /(?<![\w-])opacity:\s*0?\.\d/.test(body)) say(at, 'faded: use a dashed edge', sel);
    if (/:hover/.test(sel) && /(?<![\w-])transform:/.test(body)) say(at, 'moves under the pointer', sel);
    if (tokens) continue;
    const hex = body.match(/#[0-9a-f]{3,8}\b/i); if (hex) say(at, `${hex[0]}: colours live in tokens.css`, sel);
    for (const d of body.split(';')) { const p = d.match(/^\s*([\w-]+)\s*:\s*(.*)$/s); if (!p) continue;
      if (PALETTE.test(p[1])) say(at, `${p[1]} given a value: put class lit or night on the box`, sel);
      if (/^font(-size)?$/.test(p[1]) && /[\d.]+px/.test(p[2]) && !DRAWN.test(sel) && !PICTURES.test(f)) say(at, `${p[2].match(/[\d.]+px/)[0]}: use --f1 to --f9`, sel);
      if (p[1] === 'border-top' && /^([3-9]|\d\d)px solid/.test(p[2]) && !DRAWN.test(sel)) say(at, 'a mark is a left edge', sel); }
    for (const one of sel.replace(/\([^()]*\)/g, '').split(',')) { const c = one.trim().match(/^\.([a-z]{1,8})$/); if (c && !SHARED.has(c[1]) && !OLD.has(c[1])) say(at, `.${c[1]} is a name another page could take: give it its page's prefix`, sel); }
  }
}
if (bad.length) { console.log(bad.join('\n')); console.log(`\n${bad.length} to put right (docs/UI.md, src/ui/tokens.css)`); process.exit(1); }
console.log(`css-lint: ${sheets.length} sheets keep to the tokens`);
