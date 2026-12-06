// 2048 — classic rules, 4×4 / 5×5 / 6×6 boards.
const DUR = 120;               // slide animation (ms), keep in sync with CSS
const SIZES = [4, 5, 6];
const KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  a: 'left', d: 'right', w: 'up', s: 'down', A: 'left', D: 'right', W: 'up', S: 'down',
};
const ICON_UNDO = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>`;
const ICON_NEW = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9L20 8.5"/><path d="M20 3.5v5h-5"/></svg>`;

export function mount(root, { t, sfx, fx, store }) {
  let n = SIZES.includes(store.get('size')) ? store.get('size') : 4;
  let grid = [];
  let score = 0, best = 0, won = false, over = false;
  let history = [];
  let pending = null, pendingMerges = [], ovTimer = null;
  let cheered = new Set();

  root.innerHTML = `
  <div class="g2048">
    <div class="g-head">
      <div class="size-pick">
        ${SIZES.map((s) => `<button data-size="${s}" aria-label="${s}×${s}">
          <span class="dots" style="--k:${s}">${'<i></i>'.repeat(s * s)}</span>${s}×${s}</button>`).join('')}
      </div>
      <div class="scores">
        <div class="score-box" id="scoreBox"><span>${t('score')}</span><b id="score">0</b></div>
        <div class="score-box best" id="bestBox"><span>${t('best')}</span><b id="best">0</b></div>
      </div>
    </div>
    <div class="board">
      <div class="cells"></div>
      <div class="tiles"></div>
      <div class="toast"></div>
      <div class="overlay"></div>
    </div>
    <div class="g-actions">
      <button class="btn" data-act="undo">${ICON_UNDO}<span>${t('undo')}</span></button>
      <button class="btn primary" data-act="new">${ICON_NEW}<span>${t('newGame')}</span></button>
    </div>
    <p class="hint">${t('hint2048')}</p>
  </div>`;

  const $ = (s) => root.querySelector(s);
  const wrap = $('.g2048');
  const boardEl = $('.board'), cellsEl = $('.cells'), tilesEl = $('.tiles');
  const overlayEl = $('.overlay'), toastEl = $('.toast');
  const scoreEl = $('#score'), bestEl = $('#best');
  const scoreBox = $('#scoreBox'), bestBox = $('#bestBox');
  const undoBtn = $('[data-act="undo"]');

  // ── helpers ──
  const emptyGrid = () => Array.from({ length: n }, () => Array(n).fill(null));
  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const each = (fn) => { for (const row of grid) for (const tl of row) if (tl) fn(tl); };
  const maxVal = () => { let m = 0; each((tl) => { if (tl.v > m) m = tl.v; }); return m; };

  function setVal(tile, v) {
    tile.v = v;
    tile.inner.textContent = v;
    tile.el.dataset.v = v > 2048 ? 'big' : v;
    tile.el.dataset.d = String(v).length;
  }
  function place(tile) {
    tile.el.style.setProperty('--r', tile.r);
    tile.el.style.setProperty('--c', tile.c);
  }
  function createTile(r, c, v, anim) {
    const el = document.createElement('div');
    el.className = 'tile';
    el.innerHTML = '<div class="tile-inner"></div>';
    const tile = { r, c, v, el, inner: el.firstChild };
    setVal(tile, v);
    place(tile);
    if (anim) tile.inner.classList.add(anim);
    tilesEl.appendChild(el);
    grid[r][c] = tile;
    return tile;
  }
  function addRandom() {
    const empty = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!grid[r][c]) empty.push([r, c]);
    if (!empty.length) return;
    const [r, c] = empty[(Math.random() * empty.length) | 0];
    createTile(r, c, Math.random() < 0.9 ? 2 : 4, 'new');
  }
  function canMove() {
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const v = grid[r][c]?.v;
      if (!v) return true;
      if (c + 1 < n && grid[r][c + 1]?.v === v) return true;
      if (r + 1 < n && grid[r + 1][c]?.v === v) return true;
    }
    return false;
  }
  const snap = () => ({ cells: grid.map((row) => row.map((tl) => (tl ? tl.v : 0))), score, won });
  const save = () => { store.set(`state${n}`, snap()); store.set('size', n); };

  // ── score ──
  function updateScore(gain = 0) {
    scoreEl.textContent = score;
    if (gain) {
      restart(scoreEl, 'bump');
      const p = document.createElement('span');
      p.className = 'plus';
      p.textContent = `+${gain}`;
      scoreBox.appendChild(p);
      p.addEventListener('animationend', () => p.remove());
    }
    if (score > best) {
      best = score;
      store.set(`best${n}`, best);
      if (gain) restart(bestBox, 'glow');
    }
    bestEl.textContent = best;
  }
  const updateUndo = () => undoBtn.classList.toggle('dim', !history.length);

  // ── overlays / toast ──
  function toast(text) {
    toastEl.textContent = text;
    restart(toastEl, 'show');
  }
  function showOverlay(emoji, title, sub, buttons) {
    overlayEl.innerHTML = `
      <div class="ov-card">
        <div class="ov-emoji">${emoji}</div>
        <h3>${title}</h3>
        <p>${sub}</p>
        <div class="ov-btns">${buttons.map(([act, label, cls]) =>
          `<button class="btn ${cls || ''}" data-act="${act}">${label}</button>`).join('')}</div>
      </div>`;
    overlayEl.classList.add('show');
  }
  const hideOverlay = () => overlayEl.classList.remove('show');
  const overlayOpen = () => overlayEl.classList.contains('show');

  function showWin() {
    sfx.win();
    fx.rain(160);
    fx.fromEl(boardEl, { count: 40, power: 12 });
    showOverlay('🏆', t('win'), t('winSub2048'), [['keep', t('keep')], ['new', t('again'), 'primary']]);
  }
  function showOver() {
    sfx.lose();
    showOverlay('🙈', t('over'), `${t('score')} ${score}`, [
      ...(history.length ? [['undo', t('undo')]] : []),
      ['new', t('again'), 'primary'],
    ]);
  }

  // ── game flow ──
  function clearTiles() {
    clearTimeout(pending); pending = null; pendingMerges = [];
    clearTimeout(ovTimer);
    tilesEl.innerHTML = '';
  }
  function newGame(animate) {
    clearTiles();
    grid = emptyGrid();
    score = 0; won = false; over = false; history = []; cheered = new Set();
    hideOverlay();
    addRandom(); addRandom();
    updateScore(); updateUndo(); save();
    if (animate) restart(boardEl, 'shuffle');
  }
  function restore(s) {
    clearTiles();
    grid = emptyGrid();
    s.cells.forEach((row, r) => row.forEach((v, c) => { if (v) createTile(r, c, v, 'soft'); }));
    score = s.score || 0; won = !!s.won; over = false;
    hideOverlay();
    cheered = new Set();
    for (let v = 64; v <= maxVal(); v *= 2) cheered.add(v);
    updateScore();
  }
  function load() {
    boardEl.style.setProperty('--n', n);
    cellsEl.innerHTML = '<div class="cell"></div>'.repeat(n * n);
    root.querySelectorAll('[data-size]').forEach((b) => b.classList.toggle('on', +b.dataset.size === n));
    best = store.get(`best${n}`, 0);
    history = [];
    const s = store.get(`state${n}`);
    if (s && Array.isArray(s.cells) && s.cells.length === n) {
      restore(s);
      if (!canMove()) { over = true; ovTimer = setTimeout(showOver, 400); }
    } else {
      newGame(false);
    }
    updateUndo();
  }

  function move(dir) {
    if (overlayOpen()) return;
    settle();
    if (over) return;
    const before = snap();
    const next = emptyGrid();
    const merges = [];
    let moved = false, gain = 0;

    for (let line = 0; line < n; line++) {
      // cells ordered from the wall we're pushing towards
      const cells = [];
      for (let k = 0; k < n; k++) {
        if (dir === 'left') cells.push([line, k]);
        else if (dir === 'right') cells.push([line, n - 1 - k]);
        else if (dir === 'up') cells.push([k, line]);
        else cells.push([n - 1 - k, line]);
      }
      let pos = 0, last = null, lastMerged = false;
      for (const [r, c] of cells) {
        const tile = grid[r][c];
        if (!tile) continue;
        if (last && !lastMerged && last.v === tile.v) {
          tile.r = last.r; tile.c = last.c;
          merges.push({ from: tile, into: last });
          lastMerged = true; moved = true; gain += tile.v * 2;
        } else {
          const [tr, tc] = cells[pos++];
          if (tr !== r || tc !== c) moved = true;
          tile.r = tr; tile.c = tc;
          next[tr][tc] = tile;
          last = tile; lastMerged = false;
        }
      }
    }

    if (!moved) {
      sfx.bump();
      ['left', 'right', 'up', 'down'].forEach((d) => boardEl.classList.remove(`bump-${d}`));
      restart(boardEl, `bump-${dir}`);
      return;
    }

    history.push(before);
    if (history.length > 30) history.shift();
    grid = next;
    each(place);
    for (const m of merges) { m.from.el.classList.add('gone'); place(m.from); }
    pendingMerges = merges;
    pending = setTimeout(settle, DUR);
    sfx.move();
    score += gain;
    updateScore(gain);
    updateUndo();
  }

  // Finish the slide: merge tiles, spawn a new one, check win / lose.
  function settle() {
    if (!pending) return;
    clearTimeout(pending); pending = null;
    let top = 0;
    for (const m of pendingMerges) {
      m.from.el.remove();
      setVal(m.into, m.into.v * 2);
      restart(m.into.inner, 'merged');
      top = Math.max(top, m.into.v);
      if (m.into.v >= 8) {
        const lv = Math.log2(m.into.v);
        fx.fromEl(m.into.el, { count: Math.min(26, 2 + lv * 2), power: 3 + lv * 0.5, size: 7 });
      }
    }
    const count = pendingMerges.length;
    pendingMerges = [];
    if (top) {
      sfx.merge(top);
      if (navigator.vibrate) navigator.vibrate(count > 1 ? [10, 40, 10] : 10);
    }
    addRandom();

    const mx = maxVal();
    let cheeredNow = false;
    if (mx >= 64 && !cheered.has(mx)) {
      for (let v = 64; v <= mx; v *= 2) cheered.add(v);
      if (mx < 2048 || won) { toast(t('made', mx)); sfx.cheer(); cheeredNow = true; }
    }
    if (!cheeredNow && count >= 3) toast(t('combo'));

    if (!won && mx >= 2048) {
      won = true;
      ovTimer = setTimeout(showWin, 260);
    } else if (!canMove()) {
      over = true;
      ovTimer = setTimeout(showOver, 450);
    }
    save();
  }

  function undo() {
    settle();
    clearTimeout(ovTimer);
    if (!history.length) {
      sfx.nope();
      restart(undoBtn, 'wiggle');
      return;
    }
    sfx.undo();
    restore(history.pop());
    save();
    updateUndo();
  }

  // ── input ──
  function onClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    b.blur();
    if (b.dataset.size) {
      const s = +b.dataset.size;
      if (s === n) return;
      sfx.tap();
      settle();
      n = s;
      store.set('size', n);
      load();
      restart(boardEl, 'shuffle');
      return;
    }
    const act = b.dataset.act;
    if (act === 'undo') undo();
    else if (act === 'new') { sfx.tap(); newGame(true); }
    else if (act === 'keep') { sfx.tap(); hideOverlay(); }
  }

  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const dir = KEYS[e.key];
    if (dir) { e.preventDefault(); move(dir); }
  }

  let start = null;
  function onDown(e) {
    if (e.target.closest('button') || overlayOpen()) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
  }
  function onMoveP(e) {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    const lim = (v) => Math.max(-10, Math.min(10, v * 0.15));
    boardEl.style.translate = Math.abs(dx) > Math.abs(dy) ? `${lim(dx)}px 0` : `0 ${lim(dy)}px`;
  }
  function onUp(e) {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    start = null;
    boardEl.style.translate = '';
    const ax = Math.abs(dx), ay = Math.abs(dy);
    if (Math.max(ax, ay) < 24) return;
    move(ax > ay ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  }
  function onCancel() { start = null; boardEl.style.translate = ''; }

  wrap.addEventListener('click', onClick);
  wrap.addEventListener('pointerdown', onDown);
  addEventListener('pointermove', onMoveP);
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onCancel);
  addEventListener('keydown', onKey);

  load();

  return {
    destroy() {
      settle();
      clearTimeout(ovTimer);
      removeEventListener('pointermove', onMoveP);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onCancel);
      removeEventListener('keydown', onKey);
    },
  };
}
