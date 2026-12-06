import { GAMES, COMING } from './games/registry.js';
import { I18N } from './i18n.js';
import { sfx } from './sfx.js';
import { fx } from './fx.js';
import { store } from './store.js';

const app = document.getElementById('app');
let lang = store.get('lang', (navigator.language || '').startsWith('zh') ? 'zh' : 'ja');
sfx.setOn(store.get('sound', true));

const t = (key, ...args) => {
  const v = I18N[lang][key] ?? I18N.ja[key] ?? key;
  return typeof v === 'function' ? v(...args) : v;
};
const pick = (o) => (typeof o === 'string' ? o : o[lang] ?? o.ja);

const ICON = {
  soundOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="m17 9 5 6M22 9l-5 6"/></svg>`,
  back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5 8 12l7 7"/></svg>`,
  play: `<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>`,
};

// ── background floating shapes ──────────────────────────────
(function makeBackground() {
  const bg = document.getElementById('bg');
  const colors = ['#ffd166', '#ff9fb2', '#9ad8ff', '#a8e6b8', '#d4b8ff'];
  const kinds = ['circle', 'square', 'circle', 'ring'];
  let html = '';
  for (let i = 0; i < 14; i++) {
    const s = 24 + Math.random() * 70;
    html += `<span class="shape ${kinds[i % kinds.length]}" style="
      left:${Math.random() * 100}%;top:${Math.random() * 100}%;
      width:${s}px;height:${s}px;--col:${colors[i % colors.length]};
      --d:${6 + Math.random() * 8}s;--tx:${(Math.random() - 0.5) * 80}px;
      --ty:${(Math.random() - 0.5) * 80}px;--rot:${(Math.random() - 0.5) * 120}deg;
      animation-delay:${-Math.random() * 8}s"></span>`;
  }
  bg.innerHTML = html;
})();

// ── routing ─────────────────────────────────────────────────
let current = null;      // mounted game { destroy }
let cleanups = [];       // listeners for current screen
let routeToken = 0;

function teardown() {
  if (current?.destroy) current.destroy();
  current = null;
  cleanups.forEach((fn) => fn());
  cleanups = [];
}
function listen(target, type, fn, opts) {
  target.addEventListener(type, fn, opts);
  cleanups.push(() => target.removeEventListener(type, fn, opts));
}
function enter(cls) {
  app.className = `screen ${cls}`;
  void app.offsetWidth;
  app.classList.add('enter');
}

function route() {
  const m = location.hash.match(/^#\/game\/([\w-]+)/);
  if (m) openGame(m[1]); else renderHome();
}
addEventListener('hashchange', route);

// ── shared top buttons ──────────────────────────────────────
const soundBtn = () =>
  `<button class="round-btn" data-top="sound" aria-label="sound">${sfx.isOn() ? ICON.soundOn : ICON.soundOff}</button>`;
const langBtn = () =>
  `<button class="round-btn lang" data-top="lang" aria-label="language">${lang === 'ja' ? '中' : 'あ'}</button>`;

function wireTop(onLang) {
  app.querySelectorAll('[data-top]').forEach((b) => {
    b.addEventListener('click', () => {
      if (b.dataset.top === 'sound') {
        sfx.setOn(!sfx.isOn());
        store.set('sound', sfx.isOn());
        b.innerHTML = sfx.isOn() ? ICON.soundOn : ICON.soundOff;
        sfx.tap();
      } else if (b.dataset.top === 'lang') {
        lang = lang === 'ja' ? 'zh' : 'ja';
        store.set('lang', lang);
        sfx.tap();
        onLang?.();
      }
      b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
    });
  });
}

// ── home ────────────────────────────────────────────────────
const mascotSVG = () => `
<svg class="mascot" viewBox="0 0 160 160" role="button" aria-label="mascot">
  <ellipse class="m-shadow" cx="80" cy="150" rx="46" ry="7"/>
  <g class="m-body">
    <path d="M80 26 Q78 8 92 6" stroke="#4a3424" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle class="m-ball" cx="93" cy="6" r="7" fill="#ff6b81"/>
    <path d="M80 24C122 24 144 56 144 92c0 34-26 52-64 52S16 126 16 92c0-36 22-68 64-68z" fill="#ffb547"/>
    <path d="M80 24C122 24 144 56 144 92c0 34-26 52-64 52" fill="none" stroke="#f0942a" stroke-width="6" opacity=".5"/>
    <ellipse cx="56" cy="46" rx="16" ry="8" fill="#fff" opacity=".5" transform="rotate(-25 56 46)"/>
    <g class="eye"><ellipse cx="58" cy="84" rx="13" ry="15" fill="#fff"/><g class="pupil"><circle cx="58" cy="84" r="7.5" fill="#3a2a1a"/><circle cx="60.5" cy="81" r="2.4" fill="#fff"/></g></g>
    <g class="eye"><ellipse cx="102" cy="84" rx="13" ry="15" fill="#fff"/><g class="pupil"><circle cx="102" cy="84" r="7.5" fill="#3a2a1a"/><circle cx="104.5" cy="81" r="2.4" fill="#fff"/></g></g>
    <ellipse cx="42" cy="106" rx="9" ry="5.5" fill="#ff7a7a" opacity=".55"/>
    <ellipse cx="118" cy="106" rx="9" ry="5.5" fill="#ff7a7a" opacity=".55"/>
    <path class="mouth" d="M70 108 Q80 118 90 108" stroke="#3a2a1a" stroke-width="4.5" fill="none" stroke-linecap="round"/>
    <ellipse class="mouth-o" cx="80" cy="112" rx="7" ry="8" fill="#3a2a1a"/>
  </g>
</svg>`;

function renderHome() {
  teardown();
  routeToken++;
  document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'ja';
  enter('home');
  const logo = [...'KodomoDeck'].map((ch, i) => `<span style="--i:${i}">${ch}</span>`).join('');
  app.innerHTML = `
    <header class="home-top">
      <h1 class="logo" aria-label="KodomoDeck">${logo}</h1>
      <div class="top-btns">${langBtn()}${soundBtn()}</div>
    </header>
    <section class="hero">
      ${mascotSVG()}
      <div class="bubble" id="bubble">${t('pick')}</div>
    </section>
    <section class="cards">
      ${GAMES.map((g, i) => `
        <button class="card" data-id="${g.id}" style="--c1:${g.colors[0]};--c2:${g.colors[1]};--i:${i}">
          <div class="card-art">${g.art ?? `<span class="emoji">${g.emoji}</span>`}</div>
          <div class="card-text"><b>${pick(g.title)}</b><small>${pick(g.desc)}</small></div>
          <span class="play-badge">${ICON.play}</span>
        </button>`).join('')}
      ${COMING.map((c, i) => `
        <button class="card locked" style="--c1:${c.colors[0]};--c2:${c.colors[1]};--i:${i + GAMES.length}">
          <div class="card-art"><span class="emoji">${c.emoji}</span><span class="lock">？</span></div>
          <div class="card-text"><b>${t('soonTitle')}</b><small>${t('soon')}</small></div>
        </button>`).join('')}
    </section>`;

  wireTop(renderHome);

  // logo letters jump
  app.querySelectorAll('.logo span').forEach((s, i) => {
    s.addEventListener('pointerdown', () => {
      s.classList.remove('jump'); void s.offsetWidth; s.classList.add('jump');
      sfx.tap();
      const r = s.getBoundingClientRect();
      fx.burst(r.left + r.width / 2, r.top, { count: 6, power: 4, size: 7 });
    });
    s.addEventListener('animationend', () => s.classList.remove('jump'));
  });

  // mascot: eyes follow pointer, jumps when tapped
  const mascot = app.querySelector('.mascot');
  const bubble = app.querySelector('#bubble');
  const eyes = [...mascot.querySelectorAll('.eye')];
  listen(window, 'pointermove', (e) => {
    eyes.forEach((eye) => {
      const r = eye.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 160) * 5.5;
      eye.querySelector('.pupil').setAttribute('transform', `translate(${(dx / d) * k} ${(dy / d) * k})`);
    });
  });
  let lastPhrase = -1;
  mascot.addEventListener('click', () => {
    mascot.classList.remove('jump'); void mascot.getBoundingClientRect(); mascot.classList.add('jump');
    const phrases = t('phrases');
    let i;
    do { i = (Math.random() * phrases.length) | 0; } while (i === lastPhrase && phrases.length > 1);
    lastPhrase = i;
    bubble.textContent = phrases[i];
    bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
    sfx.cheer();
    fx.fromEl(mascot, { count: 16, power: 6 });
  });
  mascot.addEventListener('animationend', (e) => { if (e.animationName === 'mjump') mascot.classList.remove('jump'); });

  // cards: 3D tilt + launch
  app.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty('--ry', `${px * 16}deg`);
      card.style.setProperty('--rx', `${-py * 16}deg`);
      card.style.setProperty('--gx', `${(px + 0.5) * 100}%`);
      card.style.setProperty('--gy', `${(py + 0.5) * 100}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.removeProperty('--rx'); card.style.removeProperty('--ry');
    });
    card.addEventListener('click', (e) => {
      if (card.classList.contains('locked')) {
        card.classList.remove('wiggle'); void card.offsetWidth; card.classList.add('wiggle');
        sfx.nope();
        return;
      }
      sfx.pop();
      fx.burst(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, { count: 22, power: 8 });
      card.classList.add('launch');
      setTimeout(() => { location.hash = `#/game/${card.dataset.id}`; }, 260);
    });
  });
}

// ── game screen ─────────────────────────────────────────────
async function openGame(id) {
  const game = GAMES.find((g) => g.id === id);
  if (!game) { location.hash = '#/'; return; }
  teardown();
  const token = ++routeToken;
  enter('game');
  app.style.setProperty('--accent', game.colors[0]);
  app.innerHTML = `
    <header class="game-top">
      <button class="round-btn back" aria-label="back">${ICON.back}</button>
      <h2>${pick(game.title)}</h2>
      ${soundBtn()}
    </header>
    <div class="game-area"><div class="loading"><span></span><span></span><span></span></div></div>`;
  wireTop();
  app.querySelector('.back').addEventListener('click', () => {
    sfx.tap();
    location.hash = '#/';
  });
  const area = app.querySelector('.game-area');
  try {
    const mod = await game.load();
    if (token !== routeToken) return;
    area.innerHTML = '';
    current = mod.mount(area, { t, lang, sfx, fx, store: store.ns(game.id) });
  } catch (err) {
    console.error(err);
    area.textContent = '😵 Load error';
  }
}

route();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
