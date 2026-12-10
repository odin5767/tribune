// Dessin du stade (onglet Stade) : vue de dessus qui grandit avec les travaux. Profondeur de chaque tribune selon ses places,
// toit si elle est couverte, sièges aux couleurs du club, pylônes d'éclairage, écran géant, loges, boutique, tribune debout
// des ultras, pelouse selon son niveau. Une fonction pure : même dessin pour la même partie (aucun tirage).
import type { GameState } from '../types.ts';

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** SVG du stade (cadre 420 × 370) : terrain dans l'axe nord-sud, les virages Nord et Sud derrière les buts, les tribunes
 * Ouest (honneur) et Est le long de la touche, comme la disposition des cases de l'onglet */
export function stadeSVG(g: GameState): string {
  const I = g.inf;
  if (!I) return '';
  const c1 = g.club.c1, c2 = g.club.c2, lv = (k: string) => I.lvl[k] || 0;
  const P = { x: 155, y: 100, w: 110, h: 180 };           // pelouse, buts en haut (nord) et en bas (sud)
  const dep = (k: string) => Math.round(Math.min(80, 8 + Math.sqrt(I.st[k]?.cap || 0) * .55));
  const d = { N: dep('N'), S: dep('S'), O: dep('O'), E: dep('E') };
  const rects: Record<string, [number, number, number, number]> = {
    N: [P.x, P.y - 4 - d.N, P.w, d.N], S: [P.x, P.y + P.h + 4, P.w, d.S],
    O: [P.x - 4 - d.O, P.y, d.O, P.h], E: [P.x + P.w + 4, P.y, d.E, P.h],
  };
  let s = `<svg class="stadeSVG" viewBox="0 0 420 370" role="img" aria-label="Le stade vu du ciel"><defs><pattern id="gz" width="110" height="20" patternUnits="userSpaceOnUse"><rect width="110" height="10" fill="${lv('pel') >= 1 ? '#3f9a46' : '#4a8f45'}"/><rect y="10" width="110" height="10" fill="${lv('pel') >= 2 ? '#47a84e' : '#55994f'}"/></pattern></defs>`;
  s += `<rect width="420" height="370" rx="14" fill="#dfe3da"/><rect x="6" y="6" width="408" height="358" rx="10" fill="none" stroke="#c9cec3" stroke-dasharray="3 5"/>`;
  // parvis, boutique
  s += `<rect x="14" y="322" width="${[50, 64, 84][lv('bou')]}" height="30" rx="3" fill="${c1}" stroke="${c2}"><title>Boutique</title></rect><text x="${14 + [50, 64, 84][lv('bou')] / 2}" y="340" text-anchor="middle" font-size="8" fill="${c2}" font-weight="700">${['STAND', 'BOUTIQUE', 'MÉGASTORE'][lv('bou')]}</text>`;
  for (const k of ['N', 'S', 'O', 'E']) {
    const [x, y, w, h] = rects[k], st = I.st[k], hz = k === 'N' || k === 'S';
    s += `<g><title>${esc(st?.n || k)} · ${(st?.cap || 0).toLocaleString('fr-FR')} places${st?.cov ? ' · couverte' : ''}</title><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c1}"/>`;
    // rangées de sièges
    for (let i = 3; i < (hz ? h : w); i += 4) s += hz ? `<line x1="${x}" x2="${x + w}" y1="${y + i}" y2="${y + i}" stroke="${c2}" stroke-opacity=".35" stroke-width="1"/>` : `<line y1="${y}" y2="${y + h}" x1="${x + i}" x2="${x + i}" stroke="${c2}" stroke-opacity=".35" stroke-width="1"/>`;
    if (st?.cov) {
      // toit sur l'arrière de la tribune (les premiers rangs restent visibles) : tôles grises, nervures, ombre portée
      const f = .62, rx = k === 'E' ? x + w * (1 - f) : x, ry = k === 'S' ? y + h * (1 - f) : y, rw = hz ? w : w * f, rh = hz ? h * f : h;
      s += `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="#b9c1cb"/>`;
      for (let i = 6; i < (hz ? rw : rh); i += 10) s += hz ? `<line x1="${rx + i}" x2="${rx + i}" y1="${ry}" y2="${ry + rh}" stroke="#8e98a4" stroke-width=".8"/>` : `<line y1="${ry + i}" y2="${ry + i}" x1="${rx}" x2="${rx + rw}" stroke="#8e98a4" stroke-width=".8"/>`;
      s += `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="none" stroke="#6d7682" stroke-width="1.2"/>`;
    }
    const cx = x + w / 2, cy = y + h / 2, lbl = esc(st?.n || k);
    const lt = `text-anchor="middle" font-size="10" font-weight="700" fill="#fff" stroke="#1b1e24" stroke-width="2.4" paint-order="stroke"`;
    s += hz ? `<text x="${cx}" y="${cy + 3.5}" ${lt}>${lbl}</text>` : `<text transform="translate(${cx + 3.5} ${cy}) rotate(-90)" ${lt}>${lbl}</text>`;
    s += '</g>';
  }
  // loges VIP : verrière au centre de la tribune Ouest
  if (lv('loge')) { const [x, y, w, h] = rects.O, lh = 18 + lv('loge') * 10; s += `<rect x="${x + w - 7}" y="${y + h / 2 - lh / 2}" width="6" height="${lh}" fill="#9fd3f2" stroke="#fff" stroke-width=".8"><title>Loges VIP</title></rect>`; }
  // tribune debout des ultras (groupes de supporters) : drapeaux dans le virage Sud
  if (g.grp?.deb) { const [x, y, w] = rects.S; for (let i = 0; i < 6; i++) s += `<rect x="${x + 20 + i * (w - 40) / 5}" y="${y + 2}" width="7" height="5" fill="${i % 2 ? c2 : c1}" stroke="#111" stroke-width=".4"/>`; s += `<title>Tribune debout</title>`; }
  // pelouse et ses lignes
  s += `<rect x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}" fill="url(#gz)"/><g fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.2"><rect x="${P.x + 6}" y="${P.y + 6}" width="${P.w - 12}" height="${P.h - 12}"/><line y1="${P.y + P.h / 2}" y2="${P.y + P.h / 2}" x1="${P.x + 6}" x2="${P.x + P.w - 6}"/><circle cx="${P.x + P.w / 2}" cy="${P.y + P.h / 2}" r="15"/><rect y="${P.y + 6}" x="${P.x + P.w / 2 - 22}" height="22" width="44"/><rect y="${P.y + P.h - 28}" x="${P.x + P.w / 2 - 22}" height="22" width="44"/><rect y="${P.y + 2}" x="${P.x + P.w / 2 - 8}" height="4" width="16" fill="#fff" fill-opacity=".6"/><rect y="${P.y + P.h - 6}" x="${P.x + P.w / 2 - 8}" height="4" width="16" fill="#fff" fill-opacity=".6"/></g>`;
  if (lv('pel') >= 2) s += `<rect x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}" fill="none" stroke="#f3c04a" stroke-opacity=".5" stroke-dasharray="2 4"><title>Pelouse chauffée</title></rect>`;
  // écran géant au-dessus du virage Nord
  if (lv('ecr')) { const [x, y, w] = rects.N; s += `<rect x="${x + w / 2 - 26}" y="${Math.max(4, y - 14)}" width="52" height="11" rx="1.5" fill="#111"><title>Écran géant</title></rect><text x="${x + w / 2}" y="${Math.max(4, y - 14) + 8}" text-anchor="middle" font-size="6.5" fill="#7cf29b" font-family="monospace">${esc(g.club.name.slice(0, 16).toUpperCase())}</text>`; }
  // pylônes d'éclairage aux quatre coins (LED : halo ; show lumière : halo coloré)
  const ecl = lv('ecl');
  for (const [px, py] of [[P.x - 10, P.y - 10], [P.x + P.w + 10, P.y - 10], [P.x - 10, P.y + P.h + 10], [P.x + P.w + 10, P.y + P.h + 10]]) {
    if (ecl) s += `<circle cx="${px}" cy="${py}" r="${ecl === 2 ? 14 : 10}" fill="${ecl === 2 ? c2 : '#fff6c9'}" fill-opacity=".35"/>`;
    s += `<rect x="${px - 4}" y="${py - 4}" width="8" height="8" fill="#59606a" stroke="#fff" stroke-width=".8"/>`;
  }
  return s + `<text x="406" y="354" text-anchor="end" font-size="11" fill="#59606a" font-weight="700">${g.cap.toLocaleString('fr-FR')} places</text></svg>`;
}
