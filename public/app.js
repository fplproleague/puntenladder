import { drawPoster } from './poster.js';

const $ = id => document.getElementById(id);
const icon = shape => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shape}</svg>`;
const SUN = icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M5 19l1.500-1.500M17.500 6.500L19 5"/>');
const MOON = icon('<path d="M20 14.500A8.500 8.500 0 019.500 4a8.500 8.500 0 1010.500 10.500z"/>');
const params = new URLSearchParams(location.search);
const phone = matchMedia('(max-width: 800px)');
let history_ = [];
let day = null;
let follow = params.get('club');
let theme = params.get('thema') || localStorage.getItem('thema') || 'licht';
if (theme !== 'donker') theme = 'licht';

// Logo's en lettertypes als data-URL: nodig om er een afbeelding van te kunnen downloaden.
const dataUrl = async url => {
  const blob = await (await fetch(url)).blob();
  return new Promise(done => { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(blob); });
};
const logos = {};
let fontCss = '';

async function loadAssets(codes) {
  const fonts = [['Ladder', 500, 'Archivo-Medium'], ['Ladder', 700, 'Archivo-Bold'], ['LadderCond', 800, 'ArchivoExtraCondensed-ExtraBold']];
  await Promise.all([
    ...codes.map(async code => { logos[code] = await dataUrl(`logos/${code}.png`); }),
    ...fonts.map(async ([family, weight, file]) => {
      const url = await dataUrl(`fonts/${file}.ttf`);
      document.fonts.add(await new FontFace(family, `url(${url})`, { weight: String(weight) }).load());
      fontCss += `@font-face{font-family:${family};font-weight:${weight};src:url(${url})}`;
    }),
  ]);
}

const current = () => history_.find(s => s.day === day);
const inVideo = () => document.body.classList.contains('video');
const poster = (format, forFile) => drawPoster(current(), {
  theme, format, follow, season: history_, logo: code => logos[code], style: forFile ? `<style>${fontCss}</style>` : '',
});

// Laat de plaatjes van hun vorige plek naar hun nieuwe schuiven.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function draw(format) {
  const before = new Map([...$('stage').querySelectorAll('[data-club]')].map(g => [g.dataset.club, g.dataset]));
  const sameFormat = $('stage').dataset.format === format;
  const focused = document.activeElement?.dataset?.club;
  $('stage').innerHTML = poster(format).svg;
  $('stage').dataset.format = format;
  if (focused) $('stage').querySelector(`[data-club="${focused}"]`)?.focus();
  if (!sameFormat || calm.matches) return;
  for (const g of $('stage').querySelectorAll('[data-club]')) {
    const old = before.get(g.dataset.club);
    if (!old) continue;
    const dx = old.x - g.dataset.x;
    const dy = old.y - g.dataset.y;
    if (dx || dy) g.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], { duration: 900, easing: 'ease-in-out' });
  }
}

// Op een gsm blijft van de afspeelknop enkel het teken over.
const playLabel = (sign, label) => {
  $('play').innerHTML = `${sign}<span class="long"> ${label}</span>`;
  $('play').ariaLabel = label;
};

// Speelt het seizoen af, speeldag per speeldag.
let timer = null;
function stop() {
  clearInterval(timer);
  timer = null;
  playLabel('▶', 'Speel seizoen');
}
function play() {
  if (timer) return stop();
  if (history_.length < 2) return;
  if (current() === history_.at(-1)) { day = history_[0].day; show(); }
  playLabel('❚❚', 'Pauze');
  timer = setInterval(() => { go(1); if (current() === history_.at(-1)) stop(); }, 1400);
}

function toggleFollow(code) {
  follow = follow === code ? null : code;
  show();
  // op een gsm staat de grafiek onder de ladder: scroll ernaartoe
  if (follow && phone.matches) $('stage').querySelector('[data-chart]')?.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'nearest' });
}

function show() {
  document.documentElement.dataset.theme = theme;
  $('theme').innerHTML = theme === 'donker' ? SUN : MOON;
  $('theme').title = $('theme').ariaLabel = theme === 'donker' ? 'Licht thema' : 'Donker thema';
  if (!current()) return;
  draw(phone.matches && !inVideo() ? 'gsm' : 'breed');
  const i = history_.indexOf(current());
  $('day').value = day;
  $('slider').value = i + 1;
  $('prev').disabled = i === 0;
  $('next').disabled = i === history_.length - 1;
  const url = new URL(location.href);
  // Bij de laatste speeldag geen nummer in de link: zo blijft een gedeelde link altijd actueel.
  if (i === history_.length - 1) url.searchParams.delete('speeldag'); else url.searchParams.set('speeldag', day);
  url.searchParams.delete('thema');
  if (follow) url.searchParams.set('club', follow); else url.searchParams.delete('club');
  history.replaceState(null, '', url);
}

const go = offset => {
  const next = history_[history_.indexOf(current()) + offset];
  if (next) { day = next.day; show(); }
};

async function download(format) {
  const { svg, width, height } = poster(format, true);
  const img = new Image();
  img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  await img.decode();
  await new Promise(r => setTimeout(r, 200)); // lettertypes in de afbeelding laten laden
  const scale = format === 'breed' ? 2 : 1.6;
  const canvas = Object.assign(document.createElement('canvas'), { width: width * scale, height: height * scale });
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  URL.revokeObjectURL(img.src);
  canvas.toBlob(blob => {
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(blob),
      download: `puntenladder-speeldag${day}-${format}-${theme}.png`,
    });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, 'image/png');
}

function setVideo(on) {
  document.body.classList.toggle('video', on);
  if (on) $('stage').requestFullscreen?.().catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen();
  show();
}

$('prev').onclick = () => { stop(); go(-1); };
$('next').onclick = () => { stop(); go(1); };
$('day').onchange = e => { stop(); day = Number(e.target.value); show(); };
$('slider').oninput = e => { stop(); day = history_[e.target.value - 1].day; show(); };
$('play').onclick = play;
$('theme').onclick = () => { theme = theme === 'donker' ? 'licht' : 'donker'; localStorage.setItem('thema', theme); show(); };
$('video').onclick = () => setVideo(true);
$('dl-wide').onclick = () => download('breed');
$('dl-tall').onclick = () => download('staand');
// Op een gsm zitten download, video en thema in een uitklapmenu.
const menu = open => {
  $('actions').classList.toggle('open', open);
  $('more').setAttribute('aria-expanded', open);
};
$('more').onclick = () => menu(!$('actions').classList.contains('open'));
addEventListener('click', e => { if (!e.target.closest('#more') && (!e.target.closest('#actions') || e.target.closest('button'))) menu(false); });
// In de videoweergave: klik = volgende speeldag
// Tik op een club om ze te volgen.
$('stage').onclick = e => {
  const hit = e.target.closest('[data-club], [data-follow]');
  if (hit) toggleFollow(hit.dataset.club || hit.dataset.follow);
  else if (inVideo()) { stop(); go(1); }
};
addEventListener('keydown', e => {
  if (e.target.matches?.('select, input') && e.key !== 'Escape') return;
  const club = e.target.dataset?.club;
  if (club && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggleFollow(club); return; }
  if (e.key === ' ' && !e.target.matches?.('button')) { e.preventDefault(); play(); }
  else if (e.key === 'ArrowLeft') { stop(); go(-1); }
  else if (e.key === 'ArrowRight') { stop(); go(1); }
  else if (e.key === 'Escape') { menu(false); setVideo(false); }
  else if (e.key.toLowerCase() === 'd') $('theme').click();
});
addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && inVideo()) setVideo(false); });
phone.addEventListener('change', show);

async function start() {
  show();
  try {
    const res = await fetch('api/ladder');
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    history_ = data.history;
    await loadAssets(history_.at(-1).table.map(r => r.code));
    $('day').replaceChildren(...history_.map(s => new Option(s.complete ? s.day : `${s.day} (bezig)`, s.day)));
    $('slider').max = history_.length;
    const wanted = Number(params.get('speeldag'));
    day = history_.some(s => s.day === wanted) ? wanted : history_.at(-1).day;
    show();
  } catch (err) {
    console.error(err);
    $('stage').innerHTML = '<p>De stand kan nu niet geladen worden. Probeer het straks opnieuw.</p>';
  }
}
start();

// Bezoekers tellen met Vercel Web Analytics (zonder cookies), enkel op de echte site.
if (location.hostname.endsWith('.vercel.app')) {
  document.head.append(Object.assign(document.createElement('script'), { src: '/_vercel/insights/script.js', defer: true }));
}
