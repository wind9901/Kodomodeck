// かんじ すしや — read the customer's kanji order, serve the reading as sushi.
// Word data: js/games/sushi-words.json (built by tools/make_sushi_words.py)
//   kanji grades = 学年別漢字配当表 (2020), words = JMdict common words.

const GRADE_KANJI = [80, 160, 200, 202, 193, 191];
const LIVES = 5;
const NCAND = 10;

const ANIMALS = [
  { kind: 'cat', col: '#f6b26b', shirt: '#5b8cff' },
  { kind: 'bear', col: '#b07a52', shirt: '#3ddc84' },
  { kind: 'rabbit', col: '#f4eee8', shirt: '#ff6b81' },
  { kind: 'dog', col: '#e8c49a', shirt: '#ffb547' },
  { kind: 'fox', col: '#ff8c42', shirt: '#7b8cff' },
  { kind: 'penguin', col: '#3d4a63', shirt: '#4fb3ff' },
  { kind: 'cat', col: '#8a8f9c', shirt: '#f25fa8' },
  { kind: 'bear', col: '#f2d0a4', shirt: '#b57bff' },
];

// kana neighbours for believable distractors
const PAIRS = [
  'かが', 'きぎ', 'くぐ', 'けげ', 'こご', 'さざ', 'しじ', 'すず', 'せぜ', 'そぞ',
  'ただ', 'ちぢ', 'つづっ', 'てで', 'とど', 'はばぱ', 'ひびぴ', 'ふぶぷ', 'へべぺ', 'ほぼぽ',
  'やゃ', 'ゆゅ', 'よょ', 'あぁ', 'いぃ', 'うぅ', 'えぇ', 'おぉ',
  'ぬめ', 'ねれわ', 'るろ', 'はほ', 'きさち', 'いり', 'こに', 'うつ', 'まも', 'あお', 'しつ', 'くへ',
];
const ROWS = ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ',
  'まみむめも', 'やゆよ', 'らりるれろ', 'わをん', 'がぎぐげご', 'ざじずぜぞ', 'だでど', 'ばびぶべぼ'];
const COMMON = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわんがぎぐげござじずぜぞだでどばびぶべぼょゃゅっ';

const ICON_BACK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z"/><path d="m11.5 9.5 5 5M16.5 9.5l-5 5"/></svg>`;

const rnd = (n) => (Math.random() * n) | 0;
const pickOne = (a) => a[rnd(a.length)];
function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const nigiriHTML = (ch, k) => `<div class="nigiri n${k % 6}"><div class="rice"></div><div class="neta"><span>${ch}</span></div></div>`;

function animalSVG({ kind, col, shirt }) {
  const dark = '#3a2a1a';
  let ears = '', face = '', headFill = col;
  if (kind === 'cat' || kind === 'fox') {
    const inner = kind === 'fox' ? '#fff3e6' : '#ffb3b3';
    ears = `<path d="M28 52 L34 8 L62 34Z" fill="${col}"/><path d="M112 52 L106 8 L78 34Z" fill="${col}"/>
      <path d="M34 44 L37 20 L52 34Z" fill="${inner}"/><path d="M106 44 L103 20 L88 34Z" fill="${inner}"/>`;
    if (kind === 'fox') face = `<path d="M70 120 C44 120 30 98 36 82 C48 92 60 90 70 84 C80 90 92 92 104 82 C110 98 96 120 70 120Z" fill="#fff3e6"/>`;
  } else if (kind === 'bear') {
    ears = `<circle cx="32" cy="34" r="17" fill="${col}"/><circle cx="108" cy="34" r="17" fill="${col}"/>
      <circle cx="32" cy="34" r="8" fill="#000" opacity=".15"/><circle cx="108" cy="34" r="8" fill="#000" opacity=".15"/>`;
    face = `<ellipse cx="70" cy="96" rx="22" ry="16" fill="#fff" opacity=".45"/>`;
  } else if (kind === 'rabbit') {
    ears = `<ellipse cx="50" cy="20" rx="12" ry="34" fill="${col}" transform="rotate(-10 50 20)"/>
      <ellipse cx="90" cy="20" rx="12" ry="34" fill="${col}" transform="rotate(10 90 20)"/>
      <ellipse cx="50" cy="22" rx="5" ry="24" fill="#ffb3c1" transform="rotate(-10 50 22)"/>
      <ellipse cx="90" cy="22" rx="5" ry="24" fill="#ffb3c1" transform="rotate(10 90 22)"/>`;
  } else if (kind === 'dog') {
    ears = `<ellipse cx="26" cy="66" rx="14" ry="28" fill="#9b6b43" transform="rotate(18 26 66)"/>
      <ellipse cx="114" cy="66" rx="14" ry="28" fill="#9b6b43" transform="rotate(-18 114 66)"/>`;
    face = `<ellipse cx="70" cy="98" rx="20" ry="14" fill="#fff" opacity=".5"/>`;
  } else if (kind === 'penguin') {
    face = `<path d="M70 40 C96 40 110 62 108 86 C106 108 90 120 70 120 C50 120 34 108 32 86 C30 62 44 40 70 40Z" fill="#fff"/>`;
  }
  return `
<svg class="cust-svg" viewBox="0 0 140 160">
  <path d="M14 160 Q14 118 70 116 Q126 118 126 160Z" fill="${shirt}"/>
  <path d="M56 117 L70 134 L84 117" fill="#fff" opacity=".85"/>
  ${ears}
  <circle cx="70" cy="76" r="50" fill="${headFill}"/>
  ${face}
  <ellipse cx="50" cy="46" rx="14" ry="7" fill="#fff" opacity=".3" transform="rotate(-25 50 46)"/>
  <circle class="flush" cx="70" cy="76" r="50" fill="#ff3b3b"/>
  <g class="e-norm"><ellipse cx="52" cy="76" rx="5.5" ry="7.5" fill="${dark}"/><ellipse cx="88" cy="76" rx="5.5" ry="7.5" fill="${dark}"/>
    <circle cx="54" cy="73" r="2" fill="#fff"/><circle cx="90" cy="73" r="2" fill="#fff"/></g>
  <g class="e-happy" fill="none" stroke="${dark}" stroke-width="4.5" stroke-linecap="round"><path d="M45 78 Q52 69 59 78"/><path d="M81 78 Q88 69 95 78"/></g>
  <g class="e-angry" stroke="${dark}" stroke-width="4.5" stroke-linecap="round"><path d="M44 66 L60 72"/><path d="M96 66 L80 72"/>
    <circle cx="53" cy="80" r="4.5" fill="${dark}" stroke="none"/><circle cx="87" cy="80" r="4.5" fill="${dark}" stroke="none"/></g>
  <ellipse cx="40" cy="96" rx="8" ry="5" fill="#ff7a7a" opacity=".5"/><ellipse cx="100" cy="96" rx="8" ry="5" fill="#ff7a7a" opacity=".5"/>
  <ellipse cx="70" cy="90" rx="5" ry="3.5" fill="${dark}"/>
  <path class="m-smile" d="M60 98 Q70 107 80 98" stroke="${dark}" stroke-width="4" fill="none" stroke-linecap="round"/>
  <g class="m-open"><ellipse cx="70" cy="102" rx="10" ry="9" fill="${dark}"/><ellipse cx="70" cy="106" rx="6" ry="3.5" fill="#ff7a8a"/></g>
  <path class="m-sad" d="M60 106 Q70 96 80 106" stroke="${dark}" stroke-width="4" fill="none" stroke-linecap="round"/>
</svg>`;
}

const CHEF_SVG = `
<svg class="chef-svg" viewBox="0 0 100 110">
  <path d="M10 110 Q10 80 50 78 Q90 80 90 110Z" fill="#fff"/>
  <path d="M50 78 L36 110 M50 78 L64 110" stroke="#2f7fd8" stroke-width="5"/>
  <circle cx="50" cy="48" r="32" fill="#ffd9b3"/>
  <path d="M18 40 Q50 20 82 40 L82 30 Q50 6 18 30Z" fill="#fff"/>
  <path d="M18 36 Q50 18 82 36" stroke="#2f7fd8" stroke-width="5" fill="none"/>
  <path d="M80 30 l10 -6 l-2 12z" fill="#fff" stroke="#2f7fd8" stroke-width="2"/>
  <path d="M34 46 l8 -2 M66 46 l-8 -2" stroke="#3a2a1a" stroke-width="3" stroke-linecap="round"/>
  <circle cx="39" cy="54" r="3.5" fill="#3a2a1a"/><circle cx="61" cy="54" r="3.5" fill="#3a2a1a"/>
  <ellipse cx="30" cy="62" rx="6" ry="3.5" fill="#ff8a8a" opacity=".5"/><ellipse cx="70" cy="62" rx="6" ry="3.5" fill="#ff8a8a" opacity=".5"/>
  <path class="c-smile" d="M40 64 Q50 74 60 64" stroke="#3a2a1a" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  <path class="c-open" d="M40 63 Q50 80 60 63Z" fill="#3a2a1a"/>
  <path class="c-sorry" d="M42 68 Q50 63 58 68" stroke="#3a2a1a" stroke-width="3.5" fill="none" stroke-linecap="round"/>
</svg>`;

export function mount(root, { t, sfx, fx, store }) {
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };

  let data = null;
  let grade = store.get('grade', 1);
  let deck = [], word = null, answer = '', accepted = [], typed = [];
  let lives = LIVES, score = 0, served = 0, streak = 0, missed = [];
  let busy = true, playing = false;
  let custEl = null;

  root.innerHTML = `
  <div class="sushi">
    <div class="sh-hud">
      <div class="sh-lives"></div>
      <div class="sh-score"><span>${t('score')}</span><b>0</b></div>
      <button class="sh-grade-chip"></button>
    </div>
    <div class="sh-scene">
      <div class="sh-wall">
        <div class="sh-noren"><i>す</i><i>し</i><i>や</i></div>
        <div class="sh-lantern l"></div><div class="sh-lantern r"></div>
      </div>
      <div class="sh-stage">
        <div class="sh-bubble"></div>
      </div>
      <div class="sh-counter">
        <div class="sh-top"><div class="sh-geta"><div class="sh-slots"></div></div></div>
        <div class="sh-front"></div>
      </div>
      <div class="sh-toast"></div>
    </div>
    <div class="sh-chef-row">
      <div class="sh-chef">${CHEF_SVG}</div>
      <div class="sh-chef-bubble"></div>
      <button class="sh-back" aria-label="back">${ICON_BACK}<span>${t('shBack')}</span></button>
    </div>
    <div class="sh-cands"></div>
    <div class="sh-overlay"></div>
  </div>`;

  const $ = (s) => root.querySelector(s);
  const wrap = $('.sushi');
  const livesEl = $('.sh-lives'), scoreEl = $('.sh-score b'), gradeChip = $('.sh-grade-chip');
  const stage = $('.sh-stage'), bubble = $('.sh-bubble'), slotsEl = $('.sh-slots'), geta = $('.sh-geta');
  const chefEl = $('.sh-chef'), chefBubble = $('.sh-chef-bubble'), candsEl = $('.sh-cands');
  const overlay = $('.sh-overlay'), toastEl = $('.sh-toast'), backBtn = $('.sh-back');

  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  // ── data ──
  fetch(new URL('./sushi-words.json', import.meta.url))
    .then((r) => r.json())
    .then((d) => { data = d; showStart(); })
    .catch(() => { overlay.innerHTML = '<div class="sh-panel">😵 data load error</div>'; overlay.classList.add('show'); });

  // ── HUD ──
  function renderLives(breakIdx = -1) {
    livesEl.innerHTML = Array.from({ length: LIVES }, (_, i) =>
      `<span class="cup ${i >= lives ? 'lost' : ''} ${i === breakIdx ? 'breaking' : ''}">🍵</span>`).join('');
  }
  function setScore(gain = 0) {
    scoreEl.textContent = score;
    if (gain) {
      restart(scoreEl, 'bump');
      const p = document.createElement('span');
      p.className = 'plus'; p.textContent = `+${gain}`;
      $('.sh-score').appendChild(p);
      p.addEventListener('animationend', () => p.remove());
    }
  }
  function chefSay(text, mood = 'open') {
    chefBubble.textContent = text;
    restart(chefBubble, 'show');
    chefEl.className = `sh-chef ${mood}`;
    restart(chefEl, 'hop');
  }
  function toast(text) { toastEl.textContent = text; restart(toastEl, 'show'); }

  // ── start / game over panels ──
  function showStart() {
    playing = false; busy = true;
    clearCustomer();
    overlay.innerHTML = `
      <div class="sh-panel">
        <div class="sh-logo">${nigiriHTML('か', 0)}${nigiriHTML('ん', 1)}${nigiriHTML('じ', 2)}</div>
        <h3>${t('shTitle')}</h3>
        <p class="sh-howto">${t('shHowTo')}</p>
        <p class="sh-q">${t('shPickGrade')}</p>
        <div class="sh-grades">
          ${GRADE_KANJI.map((n, i) => `
            <button class="sh-gbtn ${grade === i + 1 ? 'on' : ''}" data-grade="${i + 1}" style="--i:${i}">
              <b>${t('shGrade', i + 1)}</b><small>${t('shKanjiCount', n)}</small>
              <em>${t('shBest', store.get(`best${i + 1}`, 0))}</em>
            </button>`).join('')}
        </div>
        <button class="btn primary sh-go" data-act="start">🏮 ${t('shStart')}</button>
      </div>`;
    overlay.classList.add('show');
  }

  function showOver() {
    playing = false; busy = true;
    sfx.lose();
    const bestKey = `best${grade}`;
    const best = Math.max(store.get(bestKey, 0), score);
    store.set(bestKey, best);
    overlay.innerHTML = `
      <div class="sh-panel">
        <div class="sh-big">🏮</div>
        <h3>${t('shOver')}</h3>
        <p class="sh-final">${t('score')} <b>${score}</b> · ${t('shBest', best)}</p>
        <p class="sh-howto">${t('shServed', served)}</p>
        ${missed.length ? `<p class="sh-q">${t('shMissed')}</p>
          <div class="sh-missed">${missed.map((w) => `<span><ruby>${esc(w[0])}<rt>${esc(w[1])}</rt></ruby></span>`).join('')}</div>` : ''}
        <div class="ov-btns">
          <button class="btn" data-act="grades">${t('shChangeGrade')}</button>
          <button class="btn primary" data-act="start">${t('again')}</button>
        </div>
      </div>`;
    overlay.classList.add('show');
  }

  // ── game flow ──
  function startGame() {
    const pool = data[String(grade)] || [];
    deck = shuffle(pool);
    lives = LIVES; score = 0; served = 0; streak = 0; missed = [];
    store.set('grade', grade);
    gradeChip.textContent = t('shGrade', grade);
    renderLives(); setScore();
    overlay.classList.remove('show');
    playing = true;
    sfx.bell();
    nextCustomer(300);
  }

  function clearCustomer() {
    if (custEl) custEl.remove();
    custEl = null;
    bubble.className = 'sh-bubble';
    slotsEl.innerHTML = '';
    candsEl.innerHTML = '';
    geta.className = 'sh-geta';
  }

  function nextCustomer(delay = 0) {
    later(() => {
      if (!playing) return;
      clearCustomer();
      if (!deck.length) deck = shuffle(data[String(grade)]);
      word = deck.pop();
      answer = word[1];
      accepted = word.slice(1).filter((r) => r.length === answer.length);
      typed = [];
      busy = true;

      custEl = document.createElement('div');
      custEl.className = 'sh-cust enter';
      custEl.innerHTML = animalSVG(pickOne(ANIMALS));
      stage.appendChild(custEl);
      sfx.pop();

      later(() => {
        chefSay(pickOne(t('shGreet')));
        showOrder();
        renderSlots();
        renderCands();
        busy = false;
      }, 650);
    }, delay);
  }

  function showOrder(withReading = false, tail = t('shOrderTail')) {
    const w = esc(word[0]);
    bubble.innerHTML = `<div class="sh-word">${withReading ? `<ruby>${w}<rt>${esc(answer)}</rt></ruby>` : w}</div><div class="sh-tail">${tail}</div>`;
    bubble.classList.toggle('long', word[0].length >= 3);
    restart(bubble, 'show');
  }

  function renderSlots() {
    slotsEl.style.setProperty('--len', answer.length);
    slotsEl.innerHTML = Array.from({ length: answer.length }, () => '<div class="slot"></div>').join('');
  }

  function candidates() {
    const need = [...new Set(answer)];
    const set = new Set(need);
    const near = [];
    for (const ch of need) {
      for (const p of PAIRS) if (p.includes(ch)) near.push(...p);
      const row = ROWS.find((r) => r.includes(ch));
      if (row) near.push(...row);
    }
    for (const ch of shuffle(near)) { if (set.size >= Math.min(NCAND, need.length + 6)) break; set.add(ch); }
    while (set.size < NCAND) set.add(COMMON[rnd(COMMON.length)]);
    return shuffle([...set]);
  }

  function renderCands() {
    candsEl.innerHTML = candidates().map((ch, i) =>
      `<button class="sh-cand" data-ch="${ch}" style="--i:${i}">${nigiriHTML(ch, i)}</button>`).join('');
  }

  function tapKana(btn) {
    if (busy || !playing || typed.length >= answer.length) return;
    const ch = btn.dataset.ch;
    const idx = typed.length;
    typed.push(ch);
    sfx.tap();
    restart(btn, 'pressed');
    const slot = slotsEl.children[idx];
    flyTo(btn.querySelector('.nigiri'), slot, nigiriHTML(ch, [...btn.parentNode.children].indexOf(btn)), () => {
      if (typed[idx] !== ch || slot.firstChild) return; // removed meanwhile
      slot.innerHTML = nigiriHTML(ch, [...candsEl.children].findIndex((b) => b.dataset.ch === ch));
      slot.classList.add('filled');
      restart(slot, 'land');
      sfx.pop();
    });
    if (typed.length === answer.length) {
      busy = true;
      later(check, 520);
    }
  }

  function flyTo(fromEl, toEl, html, done) {
    const a = fromEl.getBoundingClientRect();
    const b = toEl.getBoundingClientRect();
    const f = document.createElement('div');
    f.className = 'sh-fly';
    f.innerHTML = html;
    Object.assign(f.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
    document.body.appendChild(f);
    const s = b.width / a.width;
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    f.animate([
      { transform: 'translate(0,0) scale(1) rotate(0deg)' },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 70}px) scale(${(1 + s) / 2 + 0.15}) rotate(-12deg)`, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(${s}) rotate(0deg)` },
    ], { duration: 340, easing: 'cubic-bezier(.4,0,.6,1)' }).onfinish = () => { f.remove(); done(); };
  }

  function backspace() {
    if (busy || !playing || !typed.length) { sfx.nope(); restart(backBtn, 'wiggle'); return; }
    const idx = typed.length - 1;
    typed.pop();
    const slot = slotsEl.children[idx];
    const piece = slot.firstChild;
    slot.classList.remove('filled');
    if (piece) {
      piece.classList.add('fly-off');
      piece.addEventListener('animationend', () => piece.remove(), { once: true });
    }
    sfx.undo();
  }

  function check() {
    if (!playing) return;
    if (accepted.includes(typed.join(''))) good(); else bad();
  }

  function good() {
    streak++; served++;
    const gain = 10 * answer.length + 5 * Math.min(streak - 1, 10);
    score += gain;
    chefSay(pickOne(t('shServe')));
    sfx.cheer();
    showOrder(true, '');
    geta.classList.add('serve');
    const pieces = [...slotsEl.querySelectorAll('.nigiri')];
    later(() => {
      custEl?.classList.add('eat');
      pieces.forEach((p, i) => later(() => {
        p.classList.add('eaten');
        sfx.chomp();
      }, i * 230));
      later(() => {
        if (!custEl) return;
        custEl.classList.remove('eat');
        custEl.classList.add('happy');
        bubble.querySelector('.sh-tail').textContent = t('shYum');
        restart(bubble, 'show');
        const r = custEl.getBoundingClientRect();
        fx.burst(r.left + r.width / 2, r.top + r.height * 0.35, { count: 22, power: 7, colors: ['#ff6b81', '#ff9fb2', '#ffd166', '#ffffff'] });
        sfx.coin();
        setScore(gain);
        if (streak >= 3) toast(t('shStreak', streak));
        later(() => { custEl?.classList.add('leave'); bubble.classList.remove('show'); }, 900);
        nextCustomer(1500);
      }, pieces.length * 230 + 150);
    }, 420);
  }

  function bad() {
    streak = 0;
    lives--;
    missed.push(word);
    sfx.nope();
    later(() => sfx.crack(), 250);
    chefSay(t('shSorry'), 'sorry');
    custEl?.classList.add('sad');
    showOrder(true, t('shWrong'));
    [...slotsEl.children].forEach((s, i) => s.classList.add(typed[i] === answer[i] ? 'ok' : 'bad'));
    renderLives(lives);
    restart(wrap, 'shake');
    later(() => { custEl?.classList.add('leave-sad'); bubble.classList.remove('show'); }, 2200);
    if (lives <= 0) later(showOver, 2700);
    else nextCustomer(2700);
  }

  // ── input ──
  function onClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    b.blur();
    if (b.classList.contains('sh-cand')) return tapKana(b);
    if (b === backBtn) return backspace();
    if (b === gradeChip) { sfx.tap(); return showStart(); }
    if (b.dataset.grade) {
      grade = +b.dataset.grade;
      sfx.tap();
      overlay.querySelectorAll('.sh-gbtn').forEach((x) => x.classList.toggle('on', x === b));
      restart(b, 'pop');
      return;
    }
    if (b.dataset.act === 'start') { sfx.tap(); return startGame(); }
    if (b.dataset.act === 'grades') { sfx.tap(); return showStart(); }
  }
  function onKey(e) {
    if (e.key === 'Backspace') { e.preventDefault(); backspace(); return; }
    if (!playing || busy || e.isComposing) return;
    const btn = [...candsEl.children].find((x) => x.dataset.ch === e.key);
    if (btn) tapKana(btn);
  }
  wrap.addEventListener('click', onClick);
  addEventListener('keydown', onKey);
  renderLives();
  gradeChip.textContent = t('shGrade', grade);

  return {
    destroy() {
      playing = false;
      timers.forEach(clearTimeout);
      removeEventListener('keydown', onKey);
      document.querySelectorAll('.sh-fly').forEach((x) => x.remove());
    },
  };
}
