// Berekent de stand na elke speeldag uit de gespeelde wedstrijden. Puur rekenwerk, zonder netwerk.

const CLUBS = [
  ['CER', ['cercle']], ['CLU', ['brugge', 'bruges']], ['AND', ['anderlecht']], ['ANT', ['antwerp', 'antwerpen']],
  ['BEV', ['beveren']], ['CHA', ['charleroi']], ['GNK', ['genk']], ['GNT', ['gent', 'ghent']],
  ['KOR', ['kortrijk']], ['KVM', ['mechelen']], ['LLV', ['louviere']], ['LOM', ['lommel']], ['OHL', ['leuven']],
  ['STA', ['standard', 'liege']], ['STV', ['truiden', 'trond', 'stvv']], ['USG', ['union', 'gilloise']],
  ['WES', ['westerlo']], ['ZWA', ['waregem']],
];

export function clubCode(name) {
  const words = String(name ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/);
  return CLUBS.find(([, keys]) => keys.some(k => words.includes(k)))?.[0] ?? null;
}

// Puntenaftrek door de bond. Telt vanaf de datum van de uitspraak. Verandert de uitspraak, pas dan dit aan.
export const DEDUCTIONS = [{ club: 'AND', points: 1, from: '2026-12-01' }];

const FINISHED = ['FT', 'AET', 'PEN', 'AWD', 'WO'];
const DAY = 86400;

// API-antwoord -> [{ round, time, home, away, hg, ag }] van de reguliere competitie.
export function parseFixtures(response) {
  const matches = [];
  const unknown = new Set();
  for (const f of response ?? []) {
    const round = /^Regular Season - (\d+)$/.exec(f?.league?.round ?? '')?.[1];
    if (!round) continue;
    const home = clubCode(f.teams?.home?.name);
    const away = clubCode(f.teams?.away?.name);
    if (!home) unknown.add(f.teams?.home?.name);
    if (!away) unknown.add(f.teams?.away?.name);
    if (!home || !away) continue;
    let hg = f.goals?.home;
    let ag = f.goals?.away;
    const done = FINISHED.includes(f.fixture?.status?.short);
    // Forfait zonder doelpunten: enkel een winnaar bekend, telt als 5-0 (Belgische regel).
    if (done && (hg == null || ag == null)) {
      hg = f.teams.home.winner ? 5 : 0;
      ag = f.teams.away.winner ? 5 : 0;
    }
    matches.push({ round: Number(round), time: f.fixture.timestamp, home, away, hg, ag, done });
  }
  return { matches, unknown: [...unknown] };
}

function table(matches, clubs, cutoff) {
  const rows = Object.fromEntries(clubs.map(code => [code,
    { code, played: 0, wins: 0, points: 0, gf: 0, ga: 0, awayGoals: 0, awayWins: 0, deducted: 0 }]));
  for (const m of matches) {
    if (!m.done || m.time > cutoff) continue;
    for (const [code, scored, against, away] of [[m.home, m.hg, m.ag, false], [m.away, m.ag, m.hg, true]]) {
      const r = rows[code];
      r.played += 1; r.gf += scored; r.ga += against;
      if (away) r.awayGoals += scored;
      if (scored > against) { r.wins += 1; r.points += 3; if (away) r.awayWins += 1; }
      else if (scored === against) r.points += 1;
    }
  }
  for (const d of DEDUCTIONS) {
    if (rows[d.club] && cutoff >= Date.parse(d.from) / 1000) {
      rows[d.club].points -= d.points; rows[d.club].deducted = d.points;
    }
  }
  // Volgorde bij gelijke punten: zeges, doelsaldo, doelpunten, uitdoelpunten, uitzeges, dan alfabet.
  return Object.values(rows).sort((a, b) =>
    b.points - a.points || b.wins - a.wins || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf ||
    b.awayGoals - a.awayGoals || b.awayWins - a.awayWins || a.code.localeCompare(b.code));
}

// Eén momentopname per speeldag waarin al gespeeld is. "Na speeldag N" = alles wat gespeeld was toen
// speeldag N afliep. Een later ingehaalde wedstrijd verandert het verleden dus niet.
export function buildHistory(matches) {
  const clubs = [...new Set(matches.flatMap(m => [m.home, m.away]))].sort();
  const rounds = [...new Set(matches.map(m => m.round))].sort((a, b) => a - b);
  const history = [];
  let previous = null;
  let lastCutoff = 0;
  for (const day of rounds) {
    const all = matches.filter(m => m.round === day);
    const times = all.map(m => m.time).sort((a, b) => a - b);
    const middle = times[Math.floor(times.length / 2)];
    const regular = all.filter(m => Math.abs(m.time - middle) <= 3 * DAY);
    const played = regular.filter(m => m.done);
    if (played.length === 0) continue;
    const cutoff = Math.max(lastCutoff, ...played.map(m => m.time));
    lastCutoff = cutoff;
    const rows = table(matches, clubs, cutoff).map((r, i) => ({
      code: r.code, pos: i + 1, points: r.points, played: r.played, gd: r.gf - r.ga, deducted: r.deducted,
      move: previous ? previous[r.code] - (i + 1) : 0,
    }));
    previous = Object.fromEntries(rows.map(r => [r.code, r.pos]));
    history.push({
      day, date: new Date(cutoff * 1000).toISOString(),
      complete: regular.every(m => m.done), table: rows,
    });
  }
  return history;
}
