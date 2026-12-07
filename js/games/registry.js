// ─────────────────────────────────────────────────────────────
// Game registry — add a new game here.
//
// Each game is an ES module exporting:
//   mount(rootEl, ctx) => { destroy() }
// ctx = { t, lang, sfx, fx, store }
//   t(key, ...args) : translated string (see js/i18n.js)
//   sfx             : sound effects (js/sfx.js)
//   fx              : confetti / sparkles (js/fx.js)
//   store           : localStorage namespaced to the game id
// ─────────────────────────────────────────────────────────────

export const GAMES = [
  {
    id: '2048',
    title: { ja: '2048', zh: '2048' },
    desc: { ja: 'おなじ かずを くっつけよう！', zh: '把相同的數字合在一起！' },
    colors: ['#ffb547', '#ff7a59'],
    art: `<div class="mini"><i data-v="2" style="--k:0">2</i><i data-v="4" style="--k:1">4</i><i data-v="8" style="--k:2">8</i><i data-v="16" style="--k:3">16</i></div>`,
    load: () => import('./g2048.js'),
  },
  {
    id: 'sushi',
    title: { ja: 'かんじ すしや', zh: '漢字壽司店' },
    desc: { ja: 'よみがなで おすしを だそう！', zh: '用讀音把壽司端給客人！' },
    colors: ['#5ec8f2', '#2f7fd8'],
    art: `<div class="mini-sushi"><div class="nigiri n0" style="--k:0"><div class="neta">か</div><div class="rice"></div></div><div class="nigiri n1" style="--k:1"><div class="neta">う</div><div class="rice"></div></div><span class="mini-order">買う</span></div>`,
    load: () => import('./sushi.js'),
  },
];

// Placeholder cards shown as "coming soon".
export const COMING = [
  { emoji: '🧩', colors: ['#ffd36b', '#ff9f43'] },
  { emoji: '🎨', colors: ['#ff9fd0', '#b57bff'] },
];
