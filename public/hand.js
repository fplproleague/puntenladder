// Eigen "stiftletters" zoals op een schoolblad: elk teken is een paar lijntjes op een rooster van 4 x 6,
// met een kleine, altijd gelijke trilling zodat het handgetekend oogt. Geen lettertypebestand nodig.
const G = {
  A: '0,6 0,1 1,0 3,0 4,1 4,6;0,3.3 4,3.3', B: '0,0 0,6 3,6 4,5 4,4 3,3 0,3;0,0 3,0 4,1 4,2 3,3',
  C: '4,.5 3,0 1,0 0,1 0,5 1,6 3,6 4,5.5', D: '0,0 0,6 2.5,6 4,4.5 4,1.5 2.5,0 0,0', E: '4,0 0,0 0,6 4,6;0,3 3,3',
  G: '4,.5 3,0 1,0 0,1 0,5 1,6 3,6 4,5 4,3.3 2.3,3.3', I: '.5,0 .5,6', K: '0,0 0,6;4,0 0,3.4;1.2,2.6 4,6',
  L: '0,0 0,6 4,6', M: '0,6 0,0 2.5,3 5,0 5,6', N: '0,6 0,0 4,6 4,0', O: '1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0',
  P: '0,6 0,0 3,0 4,1 4,2.2 3,3.2 0,3.2', R: '0,6 0,0 3,0 4,1 4,2 3,3 0,3;2,3 4,6',
  S: '4,.6 3,0 1,0 0,1 0,2 1,3 3,3 4,4 4,5 3,6 1,6 0,5.4', T: '0,0 4,0;2,0 2,6', U: '0,0 0,5 1,6 3,6 4,5 4,0',
  V: '0,0 2,6 4,0', 0: '1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0', 1: '.6,1.3 2.4,0 2.4,6',
  2: '0,1 1,0 3,0 4,1 4,2 0,6 4,6', 3: '0,0 4,0 2,2.6 3,2.6 4,3.6 4,5 3,6 1,6 0,5.3', 4: '3,6 3,0 0,4 4,4',
  5: '4,0 .3,0 0,2.8 3,2.6 4,3.6 4,5 3,6 1,6 0,5.3', 6: '3.6,0 1.5,0 0,2 0,5 1,6 3,6 4,5 4,3.8 3,2.8 0,3',
  7: '0,0 4,0 1.4,6', 8: '1,0 3,0 4,1 4,2 3,3 1,3 0,2 0,1 1,0;1,3 0,4 0,5 1,6 3,6 4,5 4,4 3,3',
  9: '4,3 1,3.2 0,2.2 0,1 1,0 3,0 4,1 4,4 2.5,6 .4,6', '-': '.5,3 2.8,3',
};
const widthOf = ch => (ch === ' ' ? 2.2 : ch === 'I' ? 1 : ch === 'M' ? 5 : ch === '1' ? 3 : ch === '-' ? 3 : 4);
const GAP = 1.3;

// vaste "willekeur", zodat de tekening bij elke speeldag dezelfde blijft
export const wobble = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };

export function handWidth(str, size) {
  const units = [...str].reduce((sum, ch) => sum + widthOf(ch) + GAP, -GAP);
  return units * size / 6;
}

export function hand(x, baseline, str, size, color, { anchor = 'start', weight = 0.13, jitter = 0.22 } = {}) {
  const s = size / 6;
  let at = anchor === 'middle' ? x - handWidth(str, size) / 2 : anchor === 'end' ? x - handWidth(str, size) : x;
  let d = '';
  [...str].forEach((ch, i) => {
    (G[ch] ?? '').split(';').filter(Boolean).forEach((stroke, j) => {
      d += stroke.split(' ').map((point, k) => {
        const [px, py] = point.split(',').map(Number);
        const seed = ch.charCodeAt(0) + i * 17 + j * 7 + k * 3;
        return `${k ? 'L' : 'M'}${(at + (px + wobble(seed) * jitter) * s).toFixed(1)} ${(baseline - (6 - py - wobble(seed + 1) * jitter) * s).toFixed(1)}`;
      }).join('');
    });
    at += (widthOf(ch) + GAP) * s;
  });
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${(size * weight).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
