import '@fontsource/young-serif/latin-400.css';
import '@fontsource/niconne/latin-400.css';
import '@fontsource/sacramento/latin-400.css';
import '@fontsource-variable/figtree';
import './styles/main.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

import { DISHES, SITE } from './data/site.js';
import { initRooms } from './sections/rooms.js';
import { initMocktails } from './sections/mocktails.js';
import { initMenu } from './sections/menu.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const range = (v, a, b) => clamp01((v - a) / (b - a));

/* ---------- Scrolling ---------- */
const lenis = reduced ? null : new Lenis({ lerp: 0.11 });
if (lenis) {
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
function scrollTo(target, opts = {}) {
  if (lenis) lenis.scrollTo(target, { duration: 1.5, force: true, ...opts });
  else if (typeof target === 'number') window.scrollTo(0, target);
  else target.scrollIntoView();
}

/* ---------- Run each scene only while it is on screen ---------- */
const loops = [];
function addLoop(el, scene) {
  const item = { scene, active: false };
  new IntersectionObserver(([e]) => {
    item.active = e.isIntersecting;
    if (item.active) scene.onEnter?.();
    if (item.active && reduced) scene.frame(0, 0.016);
  }, { rootMargin: '10% 0px' }).observe(el);
  loops.push(item);
}
gsap.ticker.add((time, delta) => {
  if (document.hidden) return;
  const dt = Math.min(delta / 1000, 0.05);
  for (const l of loops) {
    if (!l.active) continue;
    l.scene.frame(reduced ? 0 : time, dt);
    adapt(l, delta);
  }
});

// Lowers a scene's resolution in small steps if the device can't hold about 45 fps.
// Very long frames are ignored: those come from background tabs, not slow graphics.
function adapt(item, delta) {
  if (!item.scene.setQuality || delta > 120) return;
  item.avg = item.avg ? item.avg * 0.95 + delta * 0.05 : 16;
  item.frames = (item.frames || 0) + 1;
  item.quality ??= 1;
  if (item.frames > 70 && item.avg > 22 && item.quality > 0.62) {
    item.quality = Math.max(0.6, item.quality - 0.14);
    item.scene.setQuality(item.quality);
    item.frames = 0;
    item.avg = 16;
  }
}
if (import.meta.env.DEV) window.__oliv = { loops };
window.addEventListener('resize', () => loops.forEach((l) => l.scene.resize?.()));

// A missing WebGL context must not take the rest of the page down with it.
function tryScene(build, canvas) {
  try {
    return build();
  } catch (err) {
    console.warn('3D scene unavailable:', err);
    canvas.hidden = true;
    return null;
  }
}

/* ---------- Hero ---------- */
function initHero(createPod) {
  const canvas = $('#pod-canvas');
  const pod = tryScene(() => createPod(canvas, { reduced }), canvas);
  if (!pod) return null;
  addLoop($('.hero'), pod);
  if (reduced) return pod;

  const stage = $('.hero__stage');
  const copy = $('.hero__copy');
  const facts = $('.hero__facts');
  const place = $('.hero__place');
  const wash = $('.hero__wash');
  ScrollTrigger.create({
    trigger: '.hero',
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: ({ progress: p }) => {
      pod.state.progress = p;
      const out = range(p, 0.03, 0.22);
      copy.style.opacity = facts.style.opacity = 1 - out;
      copy.style.transform = `translateY(${-out * 90}px)`;
      copy.style.visibility = facts.style.visibility = out >= 1 ? 'hidden' : 'visible';
      stage.style.setProperty('--veil', 1 - out);
      const inn = range(p, 0.64, 0.78);
      place.style.opacity = inn;
      place.style.transform = `scale(${0.9 + inn * 0.1 + range(p, 0.78, 1) * 0.06})`;
      wash.style.opacity = range(p, 0.82, 0.98);
    },
  });
  return pod;
}

// Switches the pod's light on as the loader lifts.
function playIntro(pod) {
  const loader = $('.loader');
  if (reduced) {
    loader.remove();
    return;
  }
  const tl = gsap.timeline({ onComplete: () => loader.remove() });
  tl.to('.loader__mark', { autoAlpha: 0, scale: 0.94, duration: 0.45, ease: 'power2.in' })
    .to('.loader__arch', { scale: 7, autoAlpha: 0, duration: 1.1, ease: 'power3.inOut', transformOrigin: '50% 50%' }, '<0.1')
    .to(loader, { autoAlpha: 0, duration: 0.7 }, '<0.35');
  if (pod) {
    tl.to(pod.state, { power: 0.75, duration: 0.07 }, '<0.35')
      .to(pod.state, { power: 0.08, duration: 0.12 })
      .to(pod.state, { power: 0.6, duration: 0.06 }, '>0.1')
      .to(pod.state, { power: 0.22, duration: 0.1 })
      .to(pod.state, { power: 1, duration: 1.1, ease: 'power2.out' })
      .to(pod.state, { arrive: 1, duration: 2.4, ease: 'power3.out' }, '<-0.25');
  }
  tl.from('.hero__title .line > span', { yPercent: 112, duration: 1.25, stagger: 0.11, ease: 'expo.out' }, '<0.1')
    .from('.hero__lede, .hero__actions, .hero__facts > *', { y: 22, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out' }, '<0.4');
}

/* ---------- Intro text warms up word by word ---------- */
function initWords() {
  const el = $('[data-words]');
  if (reduced) return;
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', words.join(' '));
  el.replaceChildren(...words.flatMap((w) => {
    const s = document.createElement('span');
    s.textContent = w;
    s.setAttribute('aria-hidden', 'true');
    return [s, ' '];
  }));
  gsap.fromTo(el.children, { opacity: 0.2 }, {
    opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 58%', scrub: true },
  });
}

/* ---------- Plates ---------- */
function initPlates(createPlates) {
  const root = $('.plates');
  const canvas = $('#plates-canvas');
  const names = DISHES.map((d) => {
    const h = document.createElement('h3');
    h.className = 'dish-name';
    h.setAttribute('aria-label', d.lines.join(' '));
    h.append(...d.lines.map((l) => {
      const s = document.createElement('span');
      s.textContent = l;
      return s;
    }));
    h.style.color = d.fg;
    $('.plates__names').append(h);
    return h;
  });
  const notes = DISHES.map((d) => {
    const el = document.createElement('div');
    el.className = 'dish-note';
    el.style.color = d.fg;
    const b = document.createElement('b');
    b.textContent = `₹${d.price}`;
    const p = document.createElement('p');
    p.textContent = d.text;
    el.append(b, p);
    $('.plates__notes').append(el);
    return el;
  });

  const scene = tryScene(() => createPlates(canvas, DISHES, { reduced }), canvas);
  if (scene) addLoop(root, scene);

  const bgAt = gsap.utils.interpolate(DISHES.map((d) => d.bg));
  const last = DISHES.length - 1;
  const update = (p) => {
    const t = range(p, 0.04, 0.96) * last;
    if (scene) scene.state.t = t;
    // Change colour only while one plate is rolling out and the next is rolling in.
    const i = Math.min(last - 1, Math.floor(t));
    root.style.backgroundColor = bgAt((i + range(t - i, 0.36, 0.64)) / last);
    DISHES.forEach((_, k) => {
      const d = k - t;
      const o = 1 - range(Math.abs(d), 0.24, 0.46);
      names[k].style.opacity = o;
      names[k].firstChild.style.transform = `translateX(${d * 26}vw)`;
      names[k].lastChild.style.transform = `translateX(${-d * 26}vw)`;
      notes[k].style.opacity = o;
      notes[k].style.visibility = o > 0.02 ? 'visible' : 'hidden';
    });
  };
  update(0);
  ScrollTrigger.create({
    trigger: root, start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => update(self.progress),
  });
}

/* ---------- Theatre ---------- */
function initTheatre() {
  const root = $('.theatre');
  const neon = $('.neon');
  const btn = $('#dimmer');
  btn.addEventListener('click', () => {
    const dim = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(dim));
    root.classList.toggle('is-dim', dim);
  });
  if (reduced) {
    neon.classList.add('is-lit');
    return;
  }
  const paths = $$('.neon path');
  paths.forEach((p) => {
    const len = p.getTotalLength();
    p.style.strokeDasharray = `${len} ${len + 20}`;
    p.style.strokeDashoffset = len;
    p.dataset.len = len;
  });
  // Round line caps draw a dot even at zero length, so hide each stroke until its turn.
  gsap.set(paths, { opacity: 0 });
  const tl = gsap.timeline({ scrollTrigger: { trigger: neon, start: 'top 72%' } });
  paths.forEach((p) => {
    const len = Number(p.dataset.len);
    tl.set(p, { opacity: 1 }).to(p, { strokeDashoffset: 0, duration: Math.max(0.05, len / 950), ease: 'none' });
  });
  const lit = (v) => () => neon.classList.toggle('is-lit', v);
  tl.add(lit(true), '+=0.15').add(lit(false), '+=0.08').add(lit(true), '+=0.12')
    .add(lit(false), '+=0.06').add(lit(true), '+=0.28');
}

/* ---------- Celebrate ---------- */
function initCelebrate(createBalloons) {
  const root = $('.celebrate');
  const canvas = $('#balloon-canvas');
  if (!reduced) {
    $$('.hall__img img').forEach((img) => {
      gsap.fromTo(img, { yPercent: -10 }, {
        yPercent: 0, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
  }
  const scene = tryScene(() => createBalloons(canvas, { reduced }), canvas);
  if (!scene) return;
  addLoop(root, scene);
  root.addEventListener('pointermove', (e) => scene.move(e));
  root.addEventListener('pointerleave', () => scene.leave());
  root.addEventListener('click', (e) => {
    if (!e.target.closest('a, button')) scene.popAt(e);
  });
}

/* ---------- Score counts up ---------- */
function initScore() {
  if (reduced) return;
  const el = $('[data-score]');
  const v = { n: 3.5 };
  gsap.to(v, {
    n: 4.9, duration: 1.8, ease: 'power3.out',
    onUpdate: () => { el.textContent = v.n.toFixed(1); },
    scrollTrigger: { trigger: el, start: 'top 85%' },
  });
}

/* ---------- Opening hours, in Nashik time wherever the visitor is ---------- */
function initHours() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata', weekday: 'long', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
    }).formatToParts(new Date()).map((x) => [x.type, x.value]),
  );
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const today = days.indexOf(parts.weekday);
  const now = Number(parts.hour) + Number(parts.minute) / 60;
  const label = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
  const [open, close] = SITE.hours[today];
  const isOpen = now >= open && now < close;

  $('[data-status]').classList.toggle('is-open', isOpen);
  $('[data-status-text]').textContent = isOpen
    ? `Open now, until ${label(close)}`
    : now < open ? `Opens today at ${label(open)}` : `Opens tomorrow at ${label(SITE.hours[(today + 1) % 7][0])}`;

  $('[data-hours]').append(...[1, 2, 3, 4, 5, 6, 0].map((d) => {
    const tr = document.createElement('tr');
    tr.classList.toggle('is-today', d === today);
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = days[d];
    const td = document.createElement('td');
    td.textContent = `${label(SITE.hours[d][0])} to ${label(SITE.hours[d][1])}`;
    tr.append(th, td);
    return tr;
  }));
}

/* ---------- WhatsApp reservation ---------- */
function initReserve() {
  const form = $('#reserve-form');
  const date = $('#r-date');
  const msg = $('#reserve-msg');
  const ist = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d);
  date.min = ist(new Date());
  date.value = ist(new Date(Date.now() + 864e5));

  $$('[data-book]').forEach((a) => a.addEventListener('click', () => { $('#r-what').value = a.dataset.book; }));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(form));
    const day = new Date(`${f.date}T12:00:00`);
    const [open, close] = SITE.hours[day.getDay()];
    const [h, m] = f.time.split(':').map(Number);
    const t = h + m / 60;
    const label = (x) => `${x % 12 || 12} ${x < 12 ? 'AM' : 'PM'}`;
    if (t < open || t >= close) {
      msg.textContent = `Oliv is open from ${label(open)} to ${label(close)} that day. Choose a time in between.`;
      $('#r-time').focus();
      return;
    }
    const nice = day.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
    const time = `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
    const who = `${f.people} ${Number(f.people) === 1 ? 'person' : 'people'}`;
    const text = `Hi Oliv, I'd like ${f.what} for ${who} on ${nice} at ${time}.`;
    window.open(`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    msg.textContent = 'Your message is ready in WhatsApp. Press send there to ask for this booking.';
  });
}

/* ---------- Navigation ---------- */
function initNav() {
  const toggle = $('.bar__toggle');
  const nav = $('.bar__nav');
  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    $('.sr', toggle).textContent = open ? 'Close navigation' : 'Open navigation';
    nav.classList.toggle('is-open', open);
    if (open) lenis?.stop();
    else lenis?.start();
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    setOpen(false);
    scrollTo(target.id === 'top' ? 0 : target);
    history.replaceState(null, '', a.getAttribute('href'));
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });
  $$('a', nav).forEach((a) => {
    ScrollTrigger.create({
      trigger: a.getAttribute('href'), start: 'top 50%', end: 'bottom 50%',
      onToggle: (s) => a.classList.toggle('is-here', s.isActive),
    });
  });
}

/* ---------- Footer letters light up one by one ---------- */
function initFooter() {
  const letters = $$('.foot__word span');
  if (reduced) {
    letters.forEach((l) => l.classList.add('is-lit'));
    return;
  }
  ScrollTrigger.create({
    trigger: '.foot', start: 'top 75%',
    onEnter: () => letters.forEach((l, i) => setTimeout(() => l.classList.add('is-lit'), 250 + i * 260)),
    onLeaveBack: () => letters.forEach((l) => l.classList.remove('is-lit')),
  });
}

/* ---------- Start ---------- */
async function start() {
  initHours();
  initReserve();
  initMenu({ reduced });
  initRooms({ reduced, scrollTo });
  const mocktails = initMocktails({ reduced });
  addLoop(mocktails.el, mocktails);

  // The 3D textures draw letters with this font, so wait for it (briefly).
  const font = Promise.race([
    document.fonts.load('100px "Young Serif"', 'OLIV'),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
  const minimum = new Promise((r) => setTimeout(r, reduced ? 0 : 1250));

  let pod = null;
  try {
    const [podMod, platesMod, balloonsMod] = await Promise.all([
      import('./scenes/pod.js'), import('./scenes/plates.js'), import('./scenes/balloons.js'), font,
    ]);
    pod = initHero(podMod.createPod);
    initPlates(platesMod.createPlates);
    initCelebrate(balloonsMod.createBalloons);
  } catch (err) {
    console.error(err);
  }
  initWords();
  initTheatre();
  initScore();
  initNav();
  initFooter();
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  if (location.hash.length > 1 && $(location.hash)) scrollTo($(location.hash), { immediate: true });

  await minimum;
  playIntro(pod);
}
start();
