# De puntenladder

De stand van de Jupiler Pro League als ladder: 1 trede = 1 punt. Wordt vanzelf bijgewerkt.

## Bediening
Tik op een club om ze te volgen. Spatiebalk speelt het seizoen af, pijltjes bladeren, D wisselt licht/donker, Esc sluit de videoweergave.

## Lokaal bekijken
Zet in een bestand `.env`: `API_FOOTBALL_KEY=...` en start `npm run dev` (http://localhost:5180).
`npm test` controleert het rekenwerk.

## Aanpassen
- Naam van de podcast: `public/config.js`
- Puntenaftrek: `DEDUCTIONS` in `lib/stand.js`
- Clubkleuren en namen: `public/poster.js`

## Online (Vercel)
Nieuw project vanuit deze map, zonder build-stap. Voeg in Settings → Environment Variables `API_FOOTBALL_KEY` toe.
