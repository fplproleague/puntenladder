import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHistory, clubCode } from '../lib/stand.js';
import { drawPoster, layout } from '../public/poster.js';

const at = d => Date.parse(d) / 1000;
const match = (round, date, home, away, hg, ag, done = true) => ({ round, time: at(date), home, away, hg, ag, done });

test('clubnamen worden herkend', () => {
  assert.equal(clubCode('Cercle Brugge'), 'CER');
  assert.equal(clubCode('Club Brugge KV'), 'CLU');
  assert.equal(clubCode('Union St. Gilloise'), 'USG');
  assert.equal(clubCode('Onbekend FC'), null);
});

test('een ingehaalde wedstrijd verandert het verleden niet', () => {
  const history = buildHistory([
    match(1, '2026-08-01', 'CLU', 'GNT', 1, 0),
    match(1, '2026-08-01', 'GNK', 'STA', 1, 1),
    match(1, '2026-08-20', 'CER', 'WES', 2, 0),
    match(1, '2026-08-02', 'KOR', 'LOM', 0, 0),
    match(2, '2026-08-08', 'GNT', 'CLU', 2, 0),
  ]);
  assert.equal(history[0].table.find(r => r.code === 'CER').played, 0);
  assert.equal(history[1].table.find(r => r.code === 'CER').played, 0);
});

test('punten en verschuivingen', () => {
  const history = buildHistory([
    match(1, '2026-08-01', 'CLU', 'GNT', 1, 0),
    match(2, '2026-08-08', 'GNT', 'CLU', 3, 0),
  ]);
  const [first, second] = history[1].table;
  assert.deepEqual([first.code, first.points, first.move], ['GNT', 3, 1]);
  assert.deepEqual([second.code, second.points, second.move], ['CLU', 3, -1]);
});

test('plaatjes overlappen nooit, ook niet op speeldag 1', () => {
  const table = Array.from({ length: 18 }, (_, i) => ({ code: `C${i}`, points: i < 8 ? 3 : i < 10 ? 2 : 0 }));
  for (const cols of [3, 4]) {
    const { cards } = layout(table, 20, 46, cols, 40);
    assert.equal(cards.length, 18);
    for (const a of cards) for (const b of cards) {
      if (a !== b && a.lane === b.lane) assert.ok(Math.abs(a.y - b.y) >= 40);
    }
  }
});

test('grote kloven blijven in verhouding', () => {
  const table = [42, 36, 32, 31].map((points, i) => ({ code: `C${i}`, points }));
  const { rows } = layout(table, 25, 46, 4, 40);
  const at = p => rows.find(r => r.points === p).y;
  assert.equal(at(36) - at(42), 150);
  assert.equal(at(32) - at(36), 100);
  assert.equal(at(31) - at(32), 46);
});

test('de groene strook valt nooit buiten de afbeelding', () => {
  const table = [{ code: 'USG', pos: 1, points: 3, played: 1, gd: 1, deducted: 0, move: 0 }];
  for (const format of ['breed', 'staand', 'gsm']) for (const complete of [true, false]) {
    const { svg, width } = drawPoster({ day: 34, date: '2027-04-01', complete, table }, { theme: 'licht', format, logo: () => '' });
    const banner = /<path d="M([^"]*)Z" fill="#55b41f"/.exec(svg)[1];
    const right = Math.max(...banner.split('L').map(p => Number(p.split(' ')[0])));
    assert.ok(right <= width - 20, `${format}: ${right} > ${width}`);
  }
});
