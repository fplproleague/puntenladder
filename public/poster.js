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

// Zet de puntenaantallen onder elkaar. Elk punt verschil is `unit` hoog; alleen een heel klein verschil
// krijgt minstens `minGap`, zodat de cijfers en de plaatjes nooit op elkaar kruipen. Grote kloven blijven zo
// in verhouding. Clubs met evenveel punten staan altijd naast elkaar op dezelfde hoogte: dat is het idee.
export function layout(table, unit, minGap) {
  const points = [...new Set(table.map(r => r.points))].sort((a, b) => b - a);
  const rows = [];
  const cards = [];
  let y = 0;
  points.forEach((p, i) => {
    const group = table.filter(r => r.points === p);
    if (i) {
      const diff = points[i - 1] - p;
      const from = y;
      y += Math.max(minGap, diff * unit);
      // een stipje per punt waar geen enkele club staat
      for (let k = 1; k < diff; k++) rows.push({ points: points[i - 1] - k, y: from + (y - from) * k / diff, used: false });
    }
    rows.push({ points: p, y, used: true });
    group.forEach((row, lane) => cards.push({ row, lane, count: group.length, y }));
  });
  return { rows, cards, height: y };
}

// snapshot: { day, date, complete, table }; format: 'staand', 'breed' (16:9) of 'gsm' (smal scherm, niet om te downloaden)
export function drawPoster(snapshot, { theme, format, logo, style = '', follow = null, season = [] }) {
  const c = THEMES[theme];
  const wide = format === 'breed';
  // op een gsm: smaller blad met twee kolommen, zodat alles groter op het scherm staat
  const mobile = format === 'gsm';
  const W = wide ? 1920 : mobile ? 888 : 1340;
  const top = wide ? 52 : mobile ? 300 : 350;
  const cardH = wide ? 40 : mobile ? 52 : 42;
  const cardW = wide ? 318 : 360;
  const colGap = wide ? 8 : 14;
  const x0 = wide ? 166 : mobile ? 138 : 196;
  const axis = wide ? 122 : mobile ? 100 : 158;
  const minGap = wide ? 46 : mobile ? 60 : 52;

  // breed: alles moet in 1080 px passen; staand: de hoogte groeit mee
  const room = 960;
  let unit = wide ? 110 : mobile ? 29 : 40;
  let plan = layout(snapshot.table, unit, minGap);
  while (wide && plan.height > room && unit > 4) { unit -= 0.5; plan = layout(snapshot.table, unit, minGap); }
  const squeeze = wide ? Math.min(1, room / plan.height) : 1;
  const followed = snapshot.table.find(r => r.code === follow);
  const H = wide ? 1080 : mobile ? top + plan.height + 380 + (followed ? 480 : 0) : top + plan.height + 340 + (followed ? 330 : 0);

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

  const edge = wide ? 50 : mobile ? 30 : 56;
  // groene verfstrook met de speeldag
  // de letters worden kleiner als de strook anders rechts van de afbeelding zou vallen
  const banner = (bx, by0, maxSize) => {
    const label = `${snapshot.complete ? 'NA' : 'TIJDENS'} SPEELDAG ${snapshot.day}`;
    const lh = Math.min(maxSize, maxSize * (W - bx - 100) / handWidth(label, maxSize));
    const bw0 = handWidth(label, lh) + 56;
    const bh = lh + 38;
    const edgePath = [[0, 8], [bw0 * .3, 0], [bw0 * .66, 7], [bw0, 1], [bw0 - 7, bh * .5], [bw0 + 4, bh - 4], [bw0 * .6, bh], [bw0 * .25, bh - 7], [4, bh], [9, bh * .55]];
    o += `<path d="M${edgePath.map(([px, py]) => `${bx + px} ${by0 + py}`).join('L')}Z" fill="${c.green}"/>`;
    o += hand(bx + 28, by0 + 19 + lh, label, lh, '#ffffff', { weight: 0.15 });
  };
  const forWhom = PODCAST ? `VOOR DE ${PODCAST.toUpperCase()}` : '';
  if (wide) {
    // rechts, in de ruimte die de ladder niet gebruikt
    const px = 1492;
    const size = Math.min(92, 92 * 385 / handWidth('DE PUNTEN', 92));
    o += hand(px, 60 + size, 'DE PUNTEN', size, c.red);
    o += hand(px, 90 + size * 2, 'LADDER', size, c.red);
    if (forWhom) text(px, 140 + size * 2, forWhom, 30, c.muted, { cond: true, ls: 2 });
    banner(px, 170 + size * 2, 36);
    text(px, 280 + size * 2, date, 24, c.muted, { weight: 700 });
  } else if (mobile) {
    const size = Math.min(92, 92 * (W - edge * 2) / handWidth('DE PUNTENLADDER', 92));
    o += hand(edge - 8, 108, 'DE PUNTENLADDER', size, c.red);
    if (forWhom) text(edge - 8, 154, forWhom, 36, c.muted, { cond: true, ls: 2 });
    banner(edge - 8, 172, 40);
    text(W - 20, 228, date, 30, c.muted, { anchor: 'end', weight: 700 });
  } else {
    o += hand(edge, 150, 'DE PUNTENLADDER', 92, c.red);
    if (forWhom) text(edge, 196, forWhom, 32, c.muted, { cond: true, ls: 2 });
    banner(edge, 222, 40);
    text(edge + handWidth('TIJDENS SPEELDAG 16', 40) + 90, 270, date, 26, c.muted, { weight: 700 });
  }

  // zwarte strook met de punten, zoals op het magneetbord
  o += `<g transform="translate(0 ${top}) scale(1 ${squeeze})">`;
  rect(edge - 14, -half0, axis - edge + 30, plan.height + half0 * 2, c.strip, 8);
  for (const r of plan.rows) {
    if (r.used) {
      o += hand(axis - 6, r.y + (wide ? 11 : mobile ? 17 : 14), String(r.points), wide ? 22 : mobile ? 34 : 29, '#ffffff', { anchor: 'end', weight: 0.17, jitter: 0.18 });
      rect(axis + 16, r.y - 1.5, x0 - axis - 16, 3, c.line);
    } else o += `<circle cx="${axis - 20}" cy="${r.y}" r="3" fill="#6c7683"/>`;
  }

  const half = cardH / 2;
  // Alle clubs met evenveel punten delen de breedte van hun lijn: hoe meer het er zijn, hoe smaller het plaatje.
  const avail = (wide ? 1468 : W - 16) - x0; // breed: rechts staat de titel
  const size = count => {
    const gap = count > 6 ? 4 : colGap;
    return { gap, w: Math.min(cardW, Math.floor((avail - (count - 1) * gap) / count)) };
  };
  // dunne lijn van het puntencijfer tot de laatste club met die punten
  for (const { lane, count, y } of plan.cards.filter(k => k.lane === k.count - 1)) {
    const { w, gap } = size(count);
    rect(x0, y - 1, lane * (w + gap), 2, c.line);
  }
  const nameSize = wide ? 25 : mobile ? 31 : 29;
  const baseline = wide ? 8 : mobile ? 11 : 9;
  for (const { row, lane, count, y } of plan.cards) {
    const [name, plate, ink, stripe] = CLUBS[row.code];
    const { w, gap } = size(count);
    const x = x0 + lane * (w + gap);
    const z = zone(row.pos);
    // wat er op het plaatje past: alles, de afkorting met plaats en pijl, de afkorting, of enkel het logo
    const look = w >= cardW - 30 ? 'full' : w >= (wide ? 210 : 225) ? 'medium' : w >= 98 ? 'small' : 'logo';
    const numbered = look === 'full' || look === 'medium';
    const label = (look === 'full' ? name : row.code) + (row.deducted ? '*' : '');
    const tilt = (wobble(row.pos * 13) * (wide ? 0.5 : 0.7)).toFixed(2); // magneetjes hangen nooit kaarsrecht
    o += `<g data-club="${row.code}" data-x="${x}" data-y="${y}" data-w="${w}" tabindex="0" role="button" aria-label="Volg ${name}" cursor="pointer"${followed && followed !== row ? ' opacity="0.35"' : ''}>`;
    o += `<g transform="rotate(${tilt} ${x + w / 2} ${y})">`;
    if (followed === row) rect(x - 4, y - half - 6, w + 8, cardH + 12, 'none', 9, `stroke="${c.red}" stroke-width="6"`);
    rect(x + 3, y - half + 4, w, cardH, '#000000', 5, 'opacity="0.22"');
    rect(x, y - half, w, cardH, plate, 5, `stroke="#11131a" stroke-width="1.5"`);
    if (stripe) rect(x + 4, y + half - 6, w - 8, 5, stripe);
    if (numbered) {
      rect(x, y - half, 44, cardH, z ? z.color : '#e8e9e4', 5);
      text(x + 22, y + 10, String(row.pos).padStart(2, '0'), 27, z ? z.ink : '#11131a', { anchor: 'middle', cond: true });
    } else if (z) rect(x + 3, y - half + 1, w - 6, 6, z.color, 3);
    const cx = numbered ? x + 68 : look === 'small' ? x + 24 : x + w / 2;
    const r = Math.min(18, w / 2 - 1);
    o += `<circle cx="${cx}" cy="${y}" r="${r}" fill="#fff"/><image x="${cx - r * 0.78}" y="${y - r * 0.78}" width="${r * 1.56}" height="${r * 1.56}" href="${logo(row.code)}"/>`;
    if (look !== 'logo') text(cx + 26, y + baseline, label, nameSize, ink, { cond: true, ls: 0.5 });
    if (numbered) {
      const bw = wide ? 52 : 58;
      const mx = x + w - bw - 7;
      if (row.move) {
        const color = row.move > 0 ? '#0f8a3b' : '#d8121f';
        rect(mx, y - 15, bw, 30, '#ffffff', 7, 'stroke="#11131a" stroke-width="1.5"');
        const a = mx + (wide ? 6 : 8);
        o += `<path d="${row.move > 0 ? `M${a} ${y + 6}L${a + 8} ${y - 8}L${a + 16} ${y + 6}Z` : `M${a} ${y - 6}L${a + 8} ${y + 8}L${a + 16} ${y - 6}Z`}" fill="${color}"/>`;
        text(mx + (wide ? 37 : 42), y + 10, Math.abs(row.move), 29, color, { anchor: 'middle', cond: true });
      } else rect(mx + bw / 2 - 10, y - 2, 20, 4, ink, 2, 'opacity="0.55"');
    }
    o += '</g></g>';
  }
  o += '</g>';

  // de weg van de gevolgde club: zijn plaats na elke speeldag
  const chart = (bx, by, w, h) => {
    const path = season.filter(s => s.day <= snapshot.day).map(s => ({ day: s.day, pos: s.table.find(r => r.code === follow).pos }));
    const best = Math.min(...path.map(p => p.pos));
    const worst = Math.max(...path.map(p => p.pos));
    rect(bx, by, w, h, c.card, 10, 'stroke="#11131a" stroke-width="1.5"');
    o += `<g data-follow="${follow}" cursor="pointer">`;
    text(bx + 24, by + 40, CLUBS[follow][0], 30, c.text, { cond: true });
    text(bx + w - 20, by + 40, '✕', 24, c.text, { anchor: 'end', weight: 700 });
    o += '</g>';
    text(bx + 24, by + 68, `Nu ${followed.pos}e met ${followed.points} ptn · hoogst ${best}e, laagst ${worst}e`, 17, c.text);
    const left = bx + 52, right = bx + w - 24, up = by + 92, down = by + h - 30;
    const px = i => (path.length > 1 ? left + (right - left) * i / (path.length - 1) : (left + right) / 2);
    const py = pos => up + (down - up) * (pos - 1) / 17;
    for (const pos of [1, 6, 12, 18]) {
      o += `<path d="M${left} ${py(pos)}H${right}" stroke="${c.line}" stroke-width="1" opacity="0.35"/>`;
      text(left - 12, py(pos) + 5, pos, 15, c.text, { anchor: 'end' });
    }
    o += `<path d="${path.map((p, i) => `${i ? 'L' : 'M'}${px(i)} ${py(p.pos)}`).join('')}" fill="none" stroke="${c.red}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    path.forEach((p, i) => { o += `<circle cx="${px(i)}" cy="${py(p.pos)}" r="${i === path.length - 1 ? 7 : 3.5}" fill="${c.red}"/>`; });
    text(left, by + h - 8, `speeldag ${path[0].day}`, 14, c.text);
    text(right, by + h - 8, `speeldag ${path.at(-1).day}`, 14, c.text, { anchor: 'end' });
  };

  // legende op een wit briefje
  const deducted = snapshot.table.filter(r => r.deducted);
  const note = deducted.map(r => `* ${CLUBS[r.code][0]}: ${r.deducted} punt in mindering`).join('  ');
  const arrows = (x, y) => { o += `<path d="M${x} ${y + 2}L${x + 9} ${y - 13}L${x + 18} ${y + 2}Z" fill="#0f8a3b"/><path d="M${x + 24} ${y - 13}L${x + 33} ${y + 2}L${x + 42} ${y - 13}Z" fill="#d8121f"/>`; };
  if (mobile) {
    const ly = top + plan.height + 56;
    rect(edge - 14, ly, W - (edge - 14) * 2, note ? 222 : 182, c.card, 10, 'stroke="#11131a" stroke-width="1.5"');
    const items = [...ZONES.map(z => z.label), 'Gestegen of gezakt'];
    items.forEach((label, i) => {
      const x = edge + 8 + (i % 2) * 392;
      const y = ly + 44 + Math.floor(i / 2) * 52;
      if (ZONES[i]) rect(x, y - 21, 26, 26, ZONES[i].color, 5);
      else arrows(x - 8, y);
      text(x + (ZONES[i] ? 40 : 46), y, label, 27, c.text);
    });
    if (note) text(edge + 8, ly + 200, note, 24, c.text);
    // de grafiek vergroot, anders is ze op een gsm niet leesbaar
    if (followed) {
      o += `<g data-chart transform="translate(${edge - 14} ${ly + 244}) scale(1.6)">`;
      chart(0, 0, (W - (edge - 14) * 2) / 1.6, 270);
      o += '</g>';
    }
  } else if (wide && followed) chart(1492, 620, 388, 340);
  else if (wide) {
    const lx = 1492;
    const ly = 650;
    rect(lx, ly, 388, note ? 286 : 250, c.card, 10, 'stroke="#11131a" stroke-width="1.5"');
    ZONES.forEach((z, i) => {
      rect(lx + 24, ly + 26 + i * 36, 20, 20, z.color, 4);
      text(lx + 58, ly + 43 + i * 36, z.label, 21, c.text);
    });
    arrows(lx + 22, ly + 224);
    text(lx + 76, ly + 224, 'Gestegen of gezakt', 21, c.text);
    if (note) text(lx + 24, ly + 264, note, 17, c.text);
  } else {
    const ly = top + plan.height + 100;
    rect(edge - 14, ly - 24, W - (edge - 14) * 2, 128, c.card, 8, 'stroke="#11131a" stroke-width="1.5"');
    let x = edge;
    for (const z of ZONES) {
      rect(x, ly - 9, 18, 18, z.color, 4);
      text(x + 26, ly + 7, z.label, 19, c.text);
      x += 26 + z.label.length * 10 + 22;
    }
    arrows(56, ly + 46);
    text(110, ly + 46, 'Plaatsen gestegen of gezakt', 20, c.text);
    if (note) text(56, ly + 84, note, 19, c.text);
    if (followed) chart(edge - 14, ly + 128, W - (edge - 14) * 2, 300);
  }

  // gras onderaan
  let grass = '';
  for (let gx = 4, i = 0; gx < W; gx += 13, i++) {
    const hgt = 14 + Math.abs(wobble(i + 5)) * (wide ? 16 : 34);
    grass += `M${gx} ${H + 4}Q${gx + wobble(i) * 4} ${H - hgt / 2} ${gx + wobble(i + 3) * 8} ${H - hgt}`;
  }
  o += `<path d="${grass}" fill="none" stroke="${c.blade}" stroke-width="5" stroke-linecap="round"/>`;

  // naam van de maker in de hoek rechtsonder
  const mw = wide ? 230 : mobile ? 300 : 260;
  rect(W - mw - 36, H - (wide ? 88 : 104), mw, wide ? 40 : 46, c.card, 23, 'stroke="#11131a" stroke-width="1.5"');
  text(W - mw / 2 - 36, H - (wide ? 61 : 73), MAKER, wide ? 22 : mobile ? 30 : 26, c.text, { anchor: 'middle', weight: 700 });

  return { width: W, height: Math.round(H), svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Math.round(H)}" viewBox="0 0 ${W} ${Math.round(H)}">${style}${o}</svg>` };
}
