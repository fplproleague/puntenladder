// Tekent de puntenladder als SVG. Dezelfde tekening dient voor het scherm, de video en de downloads.
import { MAKER, PODCAST } from './config.js';

export const CLUBS = {
  USG: ['UNION SG', '#f4c400'], CLU: ['CLUB BRUGGE', '#0a5bb5'], GNT: ['GENT', '#1466d6'],
  AND: ['ANDERLECHT', '#5a2d91'], CHA: ['CHARLEROI', '#7d8590'], GNK: ['GENK', '#1553a4'],
  STA: ['STANDARD', '#d5121e'], BEV: ['BEVEREN', '#f2c100'], LOM: ['LOMMEL', '#13834a'],
  ZWA: ['ZULTE WAREGEM', '#9d1c3d'], CER: ['CERCLE BRUGGE', '#3fa535'], WES: ['WESTERLO', '#1c4f9c'],
  STV: ['ST.-TRUIDEN', '#f5d000'], OHL: ['OH LEUVEN', '#c8102e'], ANT: ['ANTWERP', '#b00a20'],
  KVM: ['MECHELEN', '#e6b800'], LLV: ['LA LOUVIÈRE', '#009260'], KOR: ['KORTRIJK', '#e0123a'],
};

export const THEMES = {
  licht: { bg: '#f4f1ea', card: '#ffffff', text: '#11131a', muted: '#6b6a66', faint: '#b9b5ab', line: '#e2ddd2', accent: '#c8102e', up: '#0f8a4b', down: '#d12b32' },
  donker: { bg: '#0b0e17', card: '#171c2a', text: '#f6f3ec', muted: '#9ba1b3', faint: '#4a5165', line: '#1d2333', accent: '#ff5661', up: '#3ddc8a', down: '#ff6169' },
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
  const top = wide ? 142 : 340;
  const cardH = wide ? 40 : 42;
  const cols = wide ? 5 : 3;
  const cardW = wide ? 336 : 360;
  const colGap = wide ? 8 : 14;
  const x0 = wide ? 156 : 186;
  const axis = wide ? 110 : 147.5;
  const range = Math.max(1, Math.max(...snapshot.table.map(r => r.points)) - Math.min(...snapshot.table.map(r => r.points)));

  // breed: alles moet in 1080 px passen; staand: de hoogte groeit mee
  const room = wide ? 842 : 1660;
  let step = Math.min(wide ? 70 : 90, Math.max(wide ? 8 : 46, room / range));
  let plan = layout(snapshot.table, step, cols, cardH);
  while (wide && plan.height > room && step > 8) { step -= 1; plan = layout(snapshot.table, step, cols, cardH); }
  const squeeze = wide ? Math.min(1, room / plan.height) : 1;
  const H = wide ? 1080 : top + plan.height + 250;

  let o = '';
  const rect = (x, y, w, h, fill, rx = 0, extra = '') => { o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`; };
  const text = (x, y, s, size, fill, { anchor = 'start', cond = false, weight = 500, ls = 0 } = {}) => {
    o += `<text x="${x}" y="${y}" font-family="${cond ? 'LadderCond' : 'Ladder'}" font-weight="${cond ? 800 : weight}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${esc(s)}</text>`;
  };
  const date = new Date(snapshot.date).toLocaleDateString('nl-BE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Brussels' });
  const sub = `JUPILER PRO LEAGUE  /  ${snapshot.complete ? 'NA' : 'TIJDENS'} SPEELDAG ${snapshot.day}  /  ${date.toUpperCase()}`;

  rect(0, 0, W, H, c.bg);
  const edge = wide ? 56 : 60;
  rect(edge, wide ? 24 : 46, 96, wide ? 7 : 10, c.accent);
  if (PODCAST) text(edge + 112, wide ? 34 : 58, PODCAST.toUpperCase(), wide ? 20 : 24, c.muted, { weight: 700, ls: 2 });
  text(edge - 3, wide ? 98 : 198, 'DE PUNTENLADDER', wide ? 76 : 140, c.text, { cond: true });
  text(wide ? 620 : edge, wide ? 96 : 244, sub, wide ? 20 : 24, c.muted, { weight: 700, ls: 1.5 });
  text(W - edge, wide ? 56 : 78, MAKER, wide ? 26 : 32, c.text, { anchor: 'end', weight: 700 });

  // puntenschaal links
  o += `<g transform="translate(0 ${top}) scale(1 ${squeeze})">`;
  rect(axis - 1.5, 0, 3, plan.rows.at(-1).y, c.faint);
  for (const r of plan.rows) {
    if (r.used) {
      o += `<circle cx="${axis}" cy="${r.y}" r="8" fill="${c.text}"/>`;
      text(axis - 30, r.y + (wide ? 10 : 14), r.points, wide ? 30 : 42, c.text, { anchor: 'end', cond: true });
      rect(axis, r.y - 1.5, x0 - axis, 3, c.faint);
    } else {
      o += `<circle cx="${axis}" cy="${r.y}" r="3.5" fill="${c.faint}"/>`;
      if (step >= 18) text(axis - 30, r.y + 6, r.points, wide ? 16 : 18, c.faint, { anchor: 'end' });
    }
  }

  const half = cardH / 2;
  // dunne lijn van het puntencijfer tot de laatste club met die punten
  for (const r of plan.rows.filter(r => r.used)) {
    const last = Math.max(...plan.cards.filter(k => k.row.points === r.points && k.y === r.y).map(k => k.lane));
    rect(x0, r.y - 1, last * (cardW + colGap), 2, c.line);
  }
  for (const { row, lane, y } of plan.cards) {
    const [name, color] = CLUBS[row.code];
    const x = x0 + lane * (cardW + colGap);
    const z = zone(row.pos);
    rect(x, y - half, cardW, cardH, c.card, 10);
    if (z) rect(x + 5, y - 16, 34, 32, z.color, 7);
    text(x + 22, y + 10, row.pos, 28, z ? z.ink : c.muted, { anchor: 'middle', cond: true });
    const block = wide ? 44 : 48;
    o += `<path d="M${x + block} ${y - half}H${x + block + 52}L${x + block + 42} ${y + half}H${x + block}Z" fill="${color}"/>`;
    o += `<circle cx="${x + block + 22}" cy="${y}" r="18" fill="#fff"/><image x="${x + block + 8}" y="${y - 14}" width="28" height="28" href="${logo(row.code)}"/>`;
    text(x + block + 60, y + (wide ? 9 : 10), name + (row.deducted ? '*' : ''), wide ? 27 : 29, c.text, { cond: true });
    const bw = 60;
    const mx = x + cardW - bw - 10;
    if (row.move) {
      const color2 = row.move > 0 ? c.up : c.down;
      rect(mx, y - 15, bw, 30, color2, 8, 'fill-opacity="0.16"');
      const a = mx + 9;
      o += `<path d="${row.move > 0 ? `M${a} ${y + 6}L${a + 8} ${y - 7}L${a + 16} ${y + 6}Z` : `M${a} ${y - 6}L${a + 8} ${y + 7}L${a + 16} ${y - 6}Z`}" fill="${color2}"/>`;
      text(mx + bw * 0.7, y + 10, Math.abs(row.move), wide ? 27 : 29, color2, { anchor: 'middle', cond: true });
    } else rect(mx + bw / 2 - 10, y - 2, 20, 4, c.faint, 2);
  }
  o += '</g>';

  // legende
  const ly = wide ? 1040 : top + plan.height + 90;
  rect(edge, ly - 32, W - edge * 2, 2, c.line);
  let x = edge;
  for (const z of ZONES) {
    rect(x, ly - 8, 20, 20, z.color, 5);
    text(x + 28, ly + 9, z.label, wide ? 17 : 19, c.text);
    x += 28 + z.label.length * (wide ? 9 : 10) + (wide ? 34 : 24);
  }
  const deducted = snapshot.table.filter(r => r.deducted);
  const by = wide ? ly + 9 : ly + 64;
  if (!wide) {
    o += `<path d="M60 ${by + 2}L69 ${by - 13}L78 ${by + 2}Z" fill="${c.up}"/><path d="M84 ${by - 13}L93 ${by + 2}L102 ${by - 13}Z" fill="${c.down}"/>`;
    text(114, by + 2, 'Plaatsen gestegen of gezakt', 20, c.text);
  }
  if (deducted.length) {
    const note = deducted.map(r => `* ${CLUBS[r.code][0]}: ${r.deducted} punt in mindering`).join('  ');
    if (wide) text(W - edge, by, note, 16, c.muted, { anchor: 'end' });
    else text(60, by + 48, note, 19, c.muted);
  }

  return { width: W, height: Math.round(H), svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Math.round(H)}" viewBox="0 0 ${W} ${Math.round(H)}">${style}${o}</svg>` };
}
