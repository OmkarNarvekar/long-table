// What they look like: hat.
import { box, C, curve, dark, poly, type Props } from '../../props/kit';
export const HATS: Props = {
  hom: {
    still(p) { p.fill(curve([[20, 66], [22, 40], [34, 20], [50, 27], [66, 20], [78, 40], [80, 66]]) + 'Z', C.coal, { line: 1.6 }); p.fill(poly([[20, 66], [20.5, 54], [79.5, 54], [80, 66]]), C.wine, { line: 1 }); p.fill(curve([[4, 60], [22, 66], [50, 68], [78, 66], [96, 60], [84, 75], [50, 80], [16, 75]], true), dark(C.coal), { line: 1.6 }); },
    on: { hat(p, b) { const w = b.temple + 1.5, y = b.brimY, t = b.top - 9; p.fill(curve([[b.cx - w, y], [b.cx - w * 0.98, y - 6], [b.cx - w * 0.7, t], [b.cx, t + 2.4], [b.cx + w * 0.7, t], [b.cx + w * 0.98, y - 6], [b.cx + w, y]]) + 'Z', C.coal, { line: 1 }); p.fill(box(b.cx - w, y - 3.6, w * 2, 3.6), C.wine); p.fill(curve([[b.cx - w - 7, y - 2.4], [b.cx - w * 0.7, y - 1.2], [b.cx, y - 1], [b.cx + w * 0.7, y - 1.2], [b.cx + w + 7, y - 2.4], [b.cx + w * 0.8, y + 2.6], [b.cx, y + 3.2], [b.cx - w * 0.8, y + 2.6]], true), dark(C.coal), { line: 1 }); } },
  },
};
