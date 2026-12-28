// Serverfunctie: haalt alle wedstrijden van het seizoen op bij API-Football (1 aanvraag) en geeft de stand
// na elke speeldag terug. De sleutel (API_FOOTBALL_KEY) blijft op de server.
import { buildHistory, parseFixtures } from '../lib/stand.js';

export function season(now = new Date()) {
  return Number(process.env.API_FOOTBALL_SEASON) || now.getUTCFullYear() - (now.getUTCMonth() >= 6 ? 0 : 1);
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const key = process.env.API_FOOTBALL_KEY;
    if (!key) throw new Error('API_FOOTBALL_KEY ontbreekt');
    const response = await fetch(`https://v3.football.api-sports.io/fixtures?league=144&season=${season()}`,
      { headers: { 'x-apisports-key': key }, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`API-Football HTTP ${response.status}`);
    const body = await response.json();
    const errors = Object.values(body.errors ?? {});
    if (errors.length) throw new Error(errors.join('; '));
    const { matches, unknown } = parseFixtures(body.response);
    if (unknown.length) throw new Error(`onbekende club: ${unknown.join(', ')}`);
    const history = buildHistory(matches);
    if (!history.length) throw new Error('nog geen gespeelde wedstrijden');
    // 15 minuten vers, daarna nog een dag het oude antwoord tonen terwijl er ververst wordt.
    res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=86400');
    res.statusCode = 200;
    res.end(JSON.stringify({ season: season(), history }));
  } catch (err) {
    console.error('ladder:', err.message);
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    res.statusCode = 502;
    res.end(JSON.stringify({ error: 'De stand kan nu niet opgehaald worden.' }));
  }
}
