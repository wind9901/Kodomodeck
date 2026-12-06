// Confetti / sparkle particles on a full-screen canvas.
const cv = document.getElementById('fx');
const g = cv.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORS = ['#ff6b81', '#ffb547', '#4fb3ff', '#3ddc84', '#b57bff', '#ffe066', '#ff8fd0'];
const parts = [];
let W = 0, H = 0, raf = 0;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();
addEventListener('resize', resize);

function star(r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.45 : r;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
}

function loop() {
  g.clearRect(0, 0, W, H);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag;
    p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
    if (p.life <= 0 || p.y > H + 40) { parts.splice(i, 1); continue; }
    g.save();
    g.globalAlpha = Math.min(1, p.life / 20);
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.fillStyle = p.c;
    if (p.shape === 0) g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
    else if (p.shape === 1) { g.beginPath(); g.arc(0, 0, p.s / 2.4, 0, Math.PI * 2); g.fill(); }
    else star(p.s / 1.6);
    g.restore();
  }
  raf = parts.length ? requestAnimationFrame(loop) : 0;
}
const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
const pickColor = (cs) => cs[(Math.random() * cs.length) | 0];

export const fx = {
  burst(x, y, { count = 18, power = 7, colors = COLORS, size = 10, gravity = 0.25 } = {}) {
    if (reduced) count = Math.ceil(count / 3);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = power * (0.4 + Math.random() * 0.8);
      parts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.3,
        g: gravity, drag: 0.97, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
        s: size * (0.6 + Math.random() * 0.8), c: pickColor(colors),
        shape: (Math.random() * 3) | 0, life: 45 + Math.random() * 30,
      });
    }
    kick();
  },
  rain(count = 150) {
    if (reduced) count = 30;
    for (let i = 0; i < count; i++) {
      parts.push({
        x: Math.random() * W, y: -20 - Math.random() * H * 0.6,
        vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3,
        g: 0.04, drag: 0.995, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
        s: 8 + Math.random() * 8, c: pickColor(COLORS),
        shape: (Math.random() * 3) | 0, life: 260,
      });
    }
    kick();
  },
  fromEl(el, opts) {
    const r = el.getBoundingClientRect();
    fx.burst(r.left + r.width / 2, r.top + r.height / 2, opts);
  },
};
