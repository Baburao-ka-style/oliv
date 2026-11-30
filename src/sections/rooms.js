import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ROOMS } from '../data/site.js';

const GAP = 16; // distance between the photo and its ring of light

// Returns [width, height, [tl, tr, br, bl]], each corner as [x, y] in px.
function shapeFor(kind) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const stacked = vw <= 860;
  const H = stacked ? Math.min(vh * 0.43, 430) : Math.min(vh * 0.72, 760);
  const W = stacked ? vw * 0.76 : vw * 0.44;
  const all = (r) => [[r, r], [r, r], [r, r], [r, r]];
  switch (kind) {
    case 'circle': {
      const s = Math.min(H, W);
      return [s, s, all(s / 2)];
    }
    case 'arch': {
      const w = Math.min(H * 0.8, W);
      return [w, H, [[w / 2, w / 2], [w / 2, w / 2], [8, 8], [8, 8]]];
    }
    case 'wave': {
      const w = Math.min(H * 1.28, W * 1.04);
      const h = w * 0.76;
      return [w, h, [[w / 2, h * 0.3], [w / 2, h * 0.3], [8, 8], [8, 8]]];
    }
    case 'panel': {
      const w = Math.min(H * 0.8, W);
      return [w, H, all(5)];
    }
    default: {
      const w = Math.min(H * 0.54, W);
      return [w, H, all(w / 2)];
    }
  }
}

function toProps([w, h, c], grow = 0) {
  const r = c.map(([x, y]) => `${(x + grow).toFixed(1)}px ${(y + grow).toFixed(1)}px`);
  return {
    width: w + grow * 2,
    height: h + grow * 2,
    borderTopLeftRadius: r[0],
    borderTopRightRadius: r[1],
    borderBottomRightRadius: r[2],
    borderBottomLeftRadius: r[3],
  };
}

export function initRooms({ reduced, scrollTo }) {
  const root = document.querySelector('.rooms');
  const frame = root.querySelector('.rooms__frame');
  const halo = root.querySelector('.rooms__halo');
  const tilt = root.querySelector('.rooms__tilt');
  const texts = root.querySelector('.rooms__texts');
  const nav = root.querySelector('.rooms__nav');

  const imgs = ROOMS.map((room, i) => {
    const img = new Image();
    img.src = room.img;
    img.alt = room.alt;
    img.decoding = 'async';
    img.style.objectPosition = room.pos;
    img.setAttribute('aria-hidden', String(i !== 0));
    frame.append(img);
    return img;
  });

  const blocks = ROOMS.map((room) => {
    const el = document.createElement('div');
    el.className = 'room-text';
    const h = document.createElement('h3');
    h.textContent = room.name;
    const p = document.createElement('p');
    p.textContent = room.text;
    el.append(h, p);
    texts.append(el);
    return el;
  });

  const buttons = ROOMS.map((room, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'glyph';
    b.dataset.shape = room.shape;
    b.innerHTML = '<i></i>';
    b.setAttribute('aria-label', room.name);
    b.title = room.name;
    b.addEventListener('click', () => {
      const span = root.offsetHeight - window.innerHeight;
      const top = root.getBoundingClientRect().top + window.scrollY;
      scrollTo(top + span * ((i + 0.5) / ROOMS.length));
    });
    nav.append(b);
    return b;
  });

  let current = -1;
  function show(i, instant = false) {
    if (i === current) return;
    const prev = current;
    current = i;
    const room = ROOMS[i];
    const still = instant || reduced;
    const D = still ? 0 : 1.15;
    const shape = shapeFor(room.shape);
    const ease = 'expo.inOut';

    gsap.to(frame, { ...toProps(shape), duration: D, ease, overwrite: true });
    gsap.to(halo, { ...toProps(shape, GAP), duration: D, ease, overwrite: true });
    gsap.killTweensOf(root);
    gsap.to(root, { '--wall': room.wall, duration: D, ease: 'power2.inOut' });
    // The lamp dims, changes colour while it is low, then comes back up.
    if (still) gsap.set(root, { '--on': 1, '--light': room.halo });
    else {
      gsap.timeline()
        .to(root, { '--on': 0.05, duration: 0.34, ease: 'power2.out' })
        .set(root, { '--light': room.halo })
        .to(root, { '--on': 1, duration: 0.95, ease: 'power3.out' }, '>0.18');
    }

    imgs.forEach((img, k) => {
      const on = k === i;
      img.setAttribute('aria-hidden', String(!on));
      gsap.killTweensOf(img, 'opacity,scale');
      if (on) {
        img.style.zIndex = 2;
        gsap.fromTo(img, { opacity: still ? 1 : 0, scale: room.zoom + (still ? 0 : 0.28) },
          { opacity: 1, scale: room.zoom, duration: still ? 0 : 1.2, delay: still ? 0 : 0.14, ease: 'power3.out' });
      } else {
        img.style.zIndex = k === prev ? 1 : 0;
        gsap.to(img, { opacity: 0, duration: still ? 0 : 0.5, delay: still ? 0 : 0.75 });
      }
    });

    blocks.forEach((b, k) => {
      gsap.killTweensOf([b, b.children]);
      if (k === i) {
        gsap.set(b, { autoAlpha: 1 });
        gsap.fromTo(b.children, { y: still ? 0 : 34, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: still ? 0 : 0.9, delay: still ? 0 : 0.34, stagger: 0.08, ease: 'power3.out' });
      } else {
        gsap.to(b, { autoAlpha: 0, duration: still ? 0 : 0.25 });
      }
    });
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  }

  show(0, true);

  ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => show(Math.min(ROOMS.length - 1, Math.floor(self.progress * ROOMS.length))),
  });

  window.addEventListener('resize', () => {
    const shape = shapeFor(ROOMS[current].shape);
    gsap.set(frame, toProps(shape));
    gsap.set(halo, toProps(shape, GAP));
  });

  if (!reduced && matchMedia('(hover: hover)').matches) {
    const rx = gsap.quickTo(tilt, 'rotationX', { duration: 0.9, ease: 'power3' });
    const ry = gsap.quickTo(tilt, 'rotationY', { duration: 0.9, ease: 'power3' });
    const moves = imgs.map((img) => [
      gsap.quickTo(img, 'x', { duration: 1.1, ease: 'power3' }),
      gsap.quickTo(img, 'y', { duration: 1.1, ease: 'power3' }),
    ]);
    root.addEventListener('pointermove', (e) => {
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      rx(-y * 11);
      ry(x * 15);
      moves.forEach(([mx, my]) => {
        mx(-x * 24);
        my(-y * 24);
      });
    });
  }
}
