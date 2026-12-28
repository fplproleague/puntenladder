// Tekent de puntenladder als SVG. Dezelfde tekening dient voor het scherm, de video en de downloads.
import { MAKER, PODCAST } from './config.js';
import { hand, handWidth, wobble } from './hand.js';

// naam, plaatje, letters, streep onderaan: de kleuren van de plaatjes op het magneetbord
export const CLUBS = {
  USG: ['UNION SG', '#1455b8', '#ffd500', '#ffd500'], CLU: ['CLUB BRUGGE', '#0a4ea8', '#ffffff', '#11131a'],
  GNT: ['GENT', '#ffffff', '#1457c4', '#1457c4'], AND: ['ANDERLECHT', '#4b2a8f', '#ffffff'],
  CHA: ['CHARLEROI', '#15161a', '#ffffff'], GNK: ['GENK', '#1b4fb5', '#ffffff'],
  STA: ['STANDARD', '#d8121f', '#ffffff', '#ffd500'], BEV: ['BEVEREN', '#f5c400', '#11131a', '#1d3f8f'],
  LOM: ['LOMMEL', '#ffffff', '#11131a', '#13834a'], ZWA: ['ZULTE WAREGEM', '#c31432', '#ffffff', '#0f7a3d'],
  CER: ['CERCLE BRUGGE', '#15161a', '#ffffff', '#2f9e3a'], WES: ['WESTERLO', '#1c4f9c', '#ffd500', '#ffd500'],
  STV: ['ST.-TRUIDEN', '#f7d417', '#11131a', '#1d3f8f'], OHL: ['OH LEUVEN', '#ffffff', '#11131a', '#c8102e'],
  ANT: ['ANTWERP', '#d0101f', '#ffffff'], KVM: ['MECHELEN', '#e0121b', '#ffd500', '#ffd500'],
  LLV: ['LA LOUVIÈRE', '#0b6b45', '#ffffff'], KOR: ['KORTRIJK', '#ffffff', '#d8121f', '#d8121f'],
};

// licht = ruitjesblad van de thumbnails, donker = de kleuren van hun website
export const THEMES = {
  licht: { bg: '#a9d4ff', grid: '#4f6f96', card: '#ffffff', text: '#11131a', muted: '#1d3150', line: '#3d5a80', red: '#e1141d', green: '#55b41f', blade: '#3f9a12', strip: '#1d2024' },
  donker: { bg: '#0f1720', grid: '#34475a', card: '#182430', text: '#f2f5f8', muted: '#aab6c0', line: '#56697c', red: '#ff2b2b', green: '#3d8f1c', blade: '#2f7a14', strip: '#05080c' },
};

const ZONES = [
  { from: 1, to: 1, color: '#2fae55', ink: '#fff', label: 'Champions League' },
  { from: 2, to: 2, color: '#efc22b', ink: '#11131a', label: 'Voorronde CL' },
  { from: 3, to: 3, color: '#2a6fd1', ink: '#fff', label: 'Voorronde Europa League' },
  { from: 4, to: 4, color: '#23a9c4', ink: '#fff', label: 'Voorronde Conference League' },
  { from: 17, to: 18, color: '#d92d35', ink: '#fff', label: 'Degradatie' },
];
const zone = pos => ZONES.find(z => pos >= z.from && pos <= z.to);

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Plaatst elke club op de hoogte van zijn punten. Kaarten die elkaar zouden raken, komen naast elkaar.
// Is er geen kolom meer vrij, dan schuift alles eronder mee, zodat de punten links altijd blijven kloppen.
export function layout(table, step, cols, cardH) {
  const max = Math.max(...table.map(r => r.points));
  const min = Math.min(...table.map(r => r.points));
  const lanes = new Array(cols).fill(-Infinity); // onderkant per kolom
  const rows = [];
  const cards = [];
  const gap = 4;
  let extra = 0;
  for (let p = max; p >= min; p--) {
    const group = table.filter(r => r.points === p);
    let y = (max - p) * step + extra;
    if (group.length) {
      const need = Math.min(group.length, cols);
      const free = [...lanes].sort((a, b) => a - b)[need - 1] + gap + cardH / 2;
      if (free > y) { extra += free - y; y = free; }
    }
    rows.push({ points: p, y, used: group.length > 0 });
    let at = y;
    let left = [...group];
    while (left.length) {
      for (let lane = 0; lane < cols && left.length; lane++) {
        if (lanes[lane] + gap + cardH / 2 <= at) {
          cards.push({ row: left.shift(), lane, y: at });
          lanes[lane] = at + cardH / 2;
        }
      }
      if (left.length) { at += cardH + gap; extra += cardH + gap; }
    }
  }
  const height = Math.max(rows.at(-1).y, ...cards.map(c => c.y));
  return { rows, cards, height };
}

// snapshot: { day, date, complete, table }; format: 'staand' of 'breed' (16:9)
export function drawPoster(snapshot, { theme, format, logo, style = '' }) {
  const c = THEMES[theme];
  const wide = format === 'breed';
  const W = wide ? 1920 : 1340;
  const top = wide ? 166 : 340;
  const cardH = wide ? 40 : 42;
  const cols = wide ? 5 : 3;
  const cardW = wide ? 336 : 360;
  const colGap = wide ? 8 : 14;
  const x0 = wide ? 168 : 196;
  const axis = wide ? 122 : 158;
  const range = Math.max(1, Math.max(...snapshot.table.map(r => r.points)) - Math.min(...snapshot.table.map(r => r.points)));

  // breed: alles moet in 1080 px passen; staand: de hoogte groeit mee
  const room = wide ? 796 : 1660;
  let step = Math.min(wide ? 70 : 90, Math.max(wide ? 8 : 46, room / range));
  let plan = layout(snapshot.table, step, cols, cardH);
  while (wide && plan.height > room && step > 8) { step -= 1; plan = layout(snapshot.table, step, cols, cardH); }
  const squeeze = wide ? Math.min(1, room / plan.height) : 1;
  const H = wide ? 1080 : top + plan.height + 290;

  let o = '';
  const half0 = cardH / 2 + 6;
  const rect = (x, y, w, h, fill, rx = 0, extra = '') => { o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`; };
  const text = (x, y, s, size, fill, { anchor = 'start', cond = false, weight = 500, ls = 0 } = {}) => {
    o += `<text x="${x}" y="${y}" font-family="${cond ? 'LadderCond' : 'Ladder'}" font-weight="${cond ? 800 : weight}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${esc(s)}</text>`;
  };
  const date = new Date(snapshot.date).toLocaleDateString('nl-BE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Brussels' });
  const sub = `JUPILER PRO LEAGUE  /  ${snapshot.complete ? 'NA' : 'TIJDENS'} SPEELDAG ${snapshot.day}  /  ${date.toUpperCase()}`;

  rect(0, 0, W, H, c.bg);
  // ruitjespapier, met lijnen die niet helemaal recht zijn
  let grid = '';
  for (let gx = 22, i = 0; gx < W; gx += 46, i++) grid += `M${gx + wobble(i) * 3} 0Q${gx + wobble(i + 40) * 9} ${H / 2} ${gx + wobble(i + 80) * 3} ${H}`;
  for (let gy = 20, i = 0; gy < H; gy += 46, i++) grid += `M0 ${gy + wobble(i + 9) * 3}Q${W / 2} ${gy + wobble(i + 50) * 9} ${W} ${gy + wobble(i + 90) * 3}`;
  o += `<path d="${grid}" fill="none" stroke="${c.grid}" stroke-width="1.6" opacity="0.45"/>`;

  const edge = wide ? 50 : 56;
  const titleSize = wide ? 68 : 92;
  o += hand(edge, wide ? 90 : 150, 'DE PUNTENLADDER', titleSize, c.red);
  const titleW = handWidth('DE PUNTENLADDER', titleSize);
  if (PODCAST) text(edge, wide ? 126 : 196, `VOOR DE ${PODCAST.toUpperCase()}`, wide ? 24 : 32, c.muted, { cond: true, ls: 2 });

  // groene verfstrook met de speeldag
  const label = `${snapshot.complete ? 'NA' : 'TIJDENS'} SPEELDAG ${snapshot.day}`;
  const lh = wide ? 34 : 40;
  const bx = wide ? edge + titleW + 60 : edge;
  const by0 = wide ? 36 : 222;
  const bw0 = handWidth(label, lh) + 56;
  const bh = lh + 38;
  const edgePath = [[0, 8], [bw0 * .3, 0], [bw0 * .66, 7], [bw0, 1], [bw0 - 7, bh * .5], [bw0 + 4, bh - 4], [bw0 * .6, bh], [bw0 * .25, bh - 7], [4, bh], [9, bh * .55]];
  o += `<path d="M${edgePath.map(([px, py]) => `${bx + px} ${by0 + py}`).join('L')}Z" fill="${c.green}"/>`;
  o += hand(bx + 28, by0 + 19 + lh, label, lh, '#ffffff', { weight: 0.15 });
  text(wide ? bx + bw0 + 22 : bx + bw0 + 24, by0 + bh / 2 + 8, date, wide ? 22 : 26, c.muted, { weight: 700 });
  text(W - edge, wide ? 132 : 196, MAKER, wide ? 22 : 30, c.text, { anchor: 'end', weight: 700 });

  // zwarte strook met de punten, zoals op het magneetbord
  o += `<g transform="translate(0 ${top}) scale(1 ${squeeze})">`;
  rect(edge - 14, -half0, axis - edge + 30, plan.height + half0 * 2, c.strip, 8);
  for (const r of plan.rows) {
    if (r.used) {
      o += hand(axis - 6, r.y + (wide ? 8 : 14), String(r.points), wide ? 16 : 29, '#ffffff', { anchor: 'end', weight: 0.17, jitter: 0.18 });
      rect(axis + 16, r.y - 1.5, x0 - axis - 16, 3, c.line);
    } else if (step >= 18) text(axis - 8, r.y + 5, r.points, wide ? 14 : 16, '#7d8794', { anchor: 'end' });
  }

  const half = cardH / 2;
  // dunne lijn van het puntencijfer tot de laatste club met die punten
  for (const r of plan.rows.filter(r => r.used)) {
    const last = Math.max(...plan.cards.filter(k => k.row.points === r.points && k.y === r.y).map(k => k.lane));
    rect(x0, r.y - 1, last * (cardW + colGap), 2, c.line);
  }
  for (const { row, lane, y } of plan.cards) {
    const [name, plate, ink, stripe] = CLUBS[row.code];
    const x = x0 + lane * (cardW + colGap);
    const z = zone(row.pos);
    const tilt = (wobble(row.pos * 13) * (wide ? 0.5 : 0.7)).toFixed(2); // magneetjes hangen nooit kaarsrecht
    o += `<g transform="rotate(${tilt} ${x + cardW / 2} ${y})">`;
    rect(x + 3, y - half + 4, cardW, cardH, '#000000', 5, 'opacity="0.22"');
    rect(x, y - half, cardW, cardH, plate, 5, `stroke="#11131a" stroke-width="1.5"`);
    if (stripe) rect(x + 44, y + half - 6, cardW - 45, 5, stripe);
    rect(x, y - half, 44, cardH, z ? z.color : '#e8e9e4', 5);
    text(x + 22, y + 10, String(row.pos).padStart(2, '0'), 27, z ? z.ink : '#11131a', { anchor: 'middle', cond: true });
    o += `<circle cx="${x + 68}" cy="${y}" r="18" fill="#fff"/><image x="${x + 54}" y="${y - 14}" width="28" height="28" href="${logo(row.code)}"/>`;
    text(x + 94, y + (wide ? 8 : 9), name + (row.deducted ? '*' : ''), wide ? 27 : 29, ink, { cond: true, ls: 0.5 });
    const bw = 58;
    const mx = x + cardW - bw - 7;
    if (row.move) {
      const color = row.move > 0 ? '#0f8a3b' : '#d8121f';
      rect(mx, y - 15, bw, 30, '#ffffff', 7, 'stroke="#11131a" stroke-width="1.5"');
      const a = mx + 8;
      o += `<path d="${row.move > 0 ? `M${a} ${y + 6}L${a + 8} ${y - 8}L${a + 16} ${y + 6}Z` : `M${a} ${y - 6}L${a + 8} ${y + 8}L${a + 16} ${y - 6}Z`}" fill="${color}"/>`;
      text(mx + 42, y + 10, Math.abs(row.move), 29, color, { anchor: 'middle', cond: true });
    } else rect(mx + bw / 2 - 10, y - 2, 20, 4, ink, 2, 'opacity="0.55"');
    o += '</g>';
  }
  o += '</g>';

  // gras onderaan
  let grass = '';
  for (let gx = 4, i = 0; gx < W; gx += 13, i++) {
    const hgt = 18 + Math.abs(wobble(i + 5)) * (wide ? 18 : 34);
    grass += `M${gx} ${H + 4}Q${gx + wobble(i) * 4} ${H - hgt / 2} ${gx + wobble(i + 3) * 8} ${H - hgt}`;
  }
  o += `<path d="${grass}" fill="none" stroke="${c.blade}" stroke-width="5" stroke-linecap="round"/>`;

  // legende op een wit briefje
  const ly = wide ? 1012 : top + plan.height + 110;
  rect(edge - 14, ly - 24, W - (edge - 14) * 2, wide ? 46 : 128, c.card, 8, 'stroke="#11131a" stroke-width="1.5"');
  let x = edge;
  for (const z of ZONES) {
    rect(x, ly - 9, 18, 18, z.color, 4);
    text(x + 26, ly + 7, z.label, wide ? 17 : 19, c.text);
    x += 26 + z.label.length * (wide ? 9 : 10) + (wide ? 32 : 22);
  }
  const deducted = snapshot.table.filter(r => r.deducted);
  const by = wide ? ly + 7 : ly + 46;
  if (!wide) {
    o += `<path d="M56 ${by + 2}L65 ${by - 13}L74 ${by + 2}Z" fill="${c.up}"/><path d="M80 ${by - 13}L89 ${by + 2}L98 ${by - 13}Z" fill="${c.down}"/>`;
    text(110, by + 2, 'Plaatsen gestegen of gezakt', 20, c.text);
  }
  if (deducted.length) {
    const note = deducted.map(r => `* ${CLUBS[r.code][0]}: ${r.deducted} punt in mindering`).join('  ');
    if (wide) text(W - edge, by, note, 15, c.muted, { anchor: 'end' });
    else text(56, by + 38, note, 19, c.muted);
  }

  return { width: W, height: Math.round(H), svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Math.round(H)}" viewBox="0 0 ${W} ${Math.round(H)}">${style}${o}</svg>` };
}
