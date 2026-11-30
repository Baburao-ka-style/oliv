import { MENU, MOCKTAIL_COLOURS } from '../data/menu.js';

/* A tall glass with a spring-based liquid surface that ripples when stirred. */

const W = 440;
const H = 580;
const GLASS = { top: 96, bottom: 536, half0: 122, half1: 90, cx: 208 };
const N = 46;

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c, a = 1) => `rgba(${c.map((v) => Math.round(v)).join(',')},${a})`;
const halfAt = (y) =>
  GLASS.half0 + (GLASS.half1 - GLASS.half0) * ((y - GLASS.top) / (GLASS.bottom - GLASS.top));

export function initMocktails({ reduced }) {
  const root = document.querySelector('.bar-mix');
  const cv = root.querySelector('#glass-canvas');
  const list = root.querySelector('.bar-mix__list');
  const nameEl = root.querySelector('[data-mix-name]');
  const priceEl = root.querySelector('[data-mix-price]');
  const items = MENU.find((c) => c.id === 'mocktails').items;
  const g = cv.getContext('2d');

  const surf = new Float32Array(N);
  const vel = new Float32Array(N);
  let colour = hex(MOCKTAIL_COLOURS[0]);
  let target = colour;
  let level = 0;
  let goal = 0.84;
  let stream = 0;
  let pending = null;
  const ice = [
    { x: -48, s: 54, r: 0.3, ph: 0 },
    { x: 26, s: 60, r: -0.35, ph: 1.8 },
    { x: -10, s: 46, r: 0.9, ph: 3.4, low: 54 },
  ];
  const bubbles = Array.from({ length: 24 }, (_, i) => ({
    x: ((i * 0.618) % 1) * 2 - 1, y: (i * 0.37) % 1, r: 1.4 + ((i * 0.53) % 1) * 3, v: 0.06 + ((i * 0.71) % 1) * 0.12,
  }));

  const buttons = items.map((it, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'drop';
    b.style.setProperty('--c', MOCKTAIL_COLOURS[i]);
    b.append(document.createElement('i'), it.name);
    b.addEventListener('click', () => choose(i));
    list.append(b);
    return b;
  });

  function choose(i, instant = false) {
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    nameEl.textContent = items[i].name;
    priceEl.textContent = `₹${items[i].price}`;
    root.style.setProperty('--mix', MOCKTAIL_COLOURS[i]);
    if (instant || reduced) {
      colour = target = hex(MOCKTAIL_COLOURS[i]);
      level = goal = 0.84;
      draw(0);
    } else {
      // Drain the glass, then pour the new drink.
      pending = hex(MOCKTAIL_COLOURS[i]);
      goal = 0.05;
    }
  }

  function stir(e) {
    const b = cv.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * W;
    const y = ((e.clientY - b.top) / b.height) * H;
    if (y < GLASS.top - 40 || Math.abs(x - GLASS.cx) > GLASS.half0) return;
    const k = Math.round(((x - GLASS.cx + GLASS.half0) / (GLASS.half0 * 2)) * (N - 1));
    for (let d = -3; d <= 3; d++) {
      const q = k + d;
      if (q >= 0 && q < N) vel[q] += Math.max(-9, Math.min(9, e.movementX + e.movementY)) * 0.3 * (1 - Math.abs(d) / 4);
    }
  }
  cv.addEventListener('pointermove', stir);

  const yLevel = () => GLASS.bottom - 12 - level * (GLASS.bottom - GLASS.top - 12);
  function surfaceAt(x) {
    const f = Math.max(0, Math.min(N - 1.001, ((x - GLASS.cx + GLASS.half0) / (GLASS.half0 * 2)) * (N - 1)));
    const i = Math.floor(f);
    return surf[i] + (surf[i + 1] - surf[i]) * (f - i);
  }

  function step(dt, time) {
    if (pending && level < 0.09) {
      target = pending;
      colour = [...pending];
      pending = null;
      goal = 0.84;
    }
    const pouring = !pending && goal - level > 0.015;
    stream += ((pouring ? 1 : 0) - stream) * Math.min(1, dt * 9);
    if (pending) level += (0.02 - level) * Math.min(1, dt * 5.5);
    else if (level < goal) level = Math.min(goal, level + dt * 0.58);
    if (pouring) vel[Math.floor(N * 0.5)] += Math.sin(time * 40) * 3.2 + 1;
    colour = mix(colour, target, Math.min(1, dt * 4));

    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < N; i++) {
        const l = surf[Math.max(0, i - 1)];
        const r = surf[Math.min(N - 1, i + 1)];
        vel[i] += (l + r - 2 * surf[i]) * 0.2 - surf[i] * 0.014;
        vel[i] *= 0.972;
      }
      for (let i = 0; i < N; i++) surf[i] = Math.max(-34, Math.min(34, surf[i] + vel[i] * 0.5));
    }
  }

  function glassPath() {
    const { cx, top, bottom, half0, half1 } = GLASS;
    g.beginPath();
    g.moveTo(cx - half0, top);
    g.lineTo(cx - half1, bottom - 20);
    g.quadraticCurveTo(cx - half1 + 2, bottom, cx - half1 + 24, bottom);
    g.lineTo(cx + half1 - 24, bottom);
    g.quadraticCurveTo(cx + half1 - 2, bottom, cx + half1, bottom - 20);
    g.lineTo(cx + half0, top);
  }

  function citrus(x, y, r) {
    g.save();
    g.translate(x, y);
    g.rotate(0.35);
    g.fillStyle = '#7fae2f';
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.fillStyle = '#f3f6cf';
    g.beginPath(); g.arc(0, 0, r * 0.9, 0, 7); g.fill();
    g.fillStyle = '#c6dc5f';
    for (let i = 0; i < 8; i++) {
      g.save();
      g.rotate((i / 8) * Math.PI * 2);
      g.beginPath();
      g.moveTo(0, -r * 0.1);
      g.lineTo(r * 0.27, -r * 0.7);
      g.quadraticCurveTo(0, -r * 0.92, -r * 0.27, -r * 0.7);
      g.closePath();
      g.fill();
      g.restore();
    }
    g.restore();
  }

  function draw(time) {
    const scale = cv.width / W;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.clearRect(0, 0, W, H);
    const y0 = yLevel();
    const ink = '#0c2a23';

    g.fillStyle = 'rgba(12,42,35,.14)';
    g.beginPath(); g.ellipse(GLASS.cx, GLASS.bottom + 12, 132, 13, 0, 0, 7); g.fill();

    // brass straw, behind the liquid
    g.lineCap = 'round';
    g.lineWidth = 12;
    g.strokeStyle = '#c49a34';
    g.beginPath(); g.moveTo(176, 506); g.lineTo(268, 18); g.stroke();
    g.lineWidth = 3;
    g.strokeStyle = '#f5e2a0';
    g.beginPath(); g.moveTo(174, 500); g.lineTo(265, 20); g.stroke();

    if (stream > 0.02) {
      g.fillStyle = css(colour, 0.92);
      const w = 7 * stream;
      g.fillRect(162 - w + Math.sin(time * 22), -6, w * 2, y0 + surfaceAt(162) + 10);
    }

    g.save();
    glassPath();
    g.closePath();
    g.fillStyle = 'rgba(255,255,255,.3)';
    g.fill();
    g.clip();

    g.beginPath();
    g.moveTo(0, H);
    for (let i = 0; i < N; i++) g.lineTo(GLASS.cx - GLASS.half0 + (i / (N - 1)) * GLASS.half0 * 2, y0 + surf[i]);
    g.lineTo(W, H);
    g.closePath();
    const gr = g.createLinearGradient(0, y0, 0, GLASS.bottom);
    gr.addColorStop(0, css(mix(colour, [255, 255, 255], 0.28), 0.8));
    gr.addColorStop(0.5, css(colour, 0.88));
    gr.addColorStop(1, css(mix(colour, [0, 0, 0], 0.16), 0.95));
    g.fillStyle = gr;
    g.fill();

    g.lineWidth = 4;
    g.strokeStyle = css(mix(colour, [255, 255, 255], 0.62), 0.95);
    g.beginPath();
    for (let i = 0; i < N; i++) {
      const x = GLASS.cx - GLASS.half0 + (i / (N - 1)) * GLASS.half0 * 2;
      if (i) g.lineTo(x, y0 + surf[i]);
      else g.moveTo(x, y0 + surf[i]);
    }
    g.stroke();

    if (level > 0.22) {
      g.fillStyle = 'rgba(255,255,255,.6)';
      for (const b of bubbles) {
        const y = GLASS.bottom - 16 - b.y * (GLASS.bottom - 24 - y0);
        g.beginPath();
        g.arc(GLASS.cx + b.x * (halfAt(y) - 14) + Math.sin(time * 2 + b.y * 20) * 2, y, b.r, 0, 7);
        g.fill();
      }
    }

    for (const c of ice) {
      const x = GLASS.cx + c.x * (halfAt(y0) / GLASS.half0);
      const y = Math.min(y0 + surfaceAt(x) + 22 + (c.low || 0) + Math.sin(time * 1.5 + c.ph) * 3, GLASS.bottom - 34);
      const slope = (surfaceAt(x + 14) - surfaceAt(x - 14)) / 28;
      g.save();
      g.translate(x, y);
      g.rotate(c.r + slope * 0.8 + Math.sin(time + c.ph) * 0.05);
      g.beginPath();
      g.roundRect(-c.s / 2, -c.s / 2, c.s, c.s, 11);
      g.fillStyle = 'rgba(255,255,255,.36)';
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = 'rgba(255,255,255,.85)';
      g.stroke();
      g.beginPath();
      g.moveTo(-c.s * 0.28, -c.s * 0.1);
      g.lineTo(-c.s * 0.28, -c.s * 0.28);
      g.lineTo(-c.s * 0.04, -c.s * 0.28);
      g.stroke();
      g.restore();
    }

    g.fillStyle = 'rgba(255,255,255,.34)';
    g.beginPath();
    g.moveTo(GLASS.cx - 104, GLASS.top + 26); g.lineTo(GLASS.cx - 84, GLASS.top + 26);
    g.lineTo(GLASS.cx - 66, GLASS.bottom - 56); g.lineTo(GLASS.cx - 80, GLASS.bottom - 56);
    g.closePath(); g.fill();
    g.restore();

    g.lineWidth = 3.5;
    g.lineJoin = 'round';
    g.strokeStyle = ink;
    glassPath();
    g.stroke();
    citrus(GLASS.cx + GLASS.half0 - 2, GLASS.top + 4, 45);
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = cv.clientWidth || W;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(((w * H) / W) * dpr);
    draw(0);
  }
  resize();
  choose(1, true);

  return {
    el: root,
    resize,
    frame(time, dt) {
      step(Math.min(dt, 0.033), time);
      for (const b of bubbles) {
        b.y += b.v * dt;
        if (b.y > 1) b.y = 0;
      }
      draw(time);
    },
    onEnter() {
      if (reduced || this.poured) return;
      this.poured = true;
      level = 0;
    },
  };
}
