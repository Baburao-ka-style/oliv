import gsap from 'gsap';
import { MENU, MENU_COUNT } from '../data/menu.js';

export function initMenu({ reduced }) {
  const page = document.querySelector('#menu-page');
  const cats = document.querySelector('.book__cats');
  const search = document.querySelector('#menu-search');
  const budget = document.querySelector('#menu-budget');
  const out = document.querySelector('#menu-budget-out');
  const MAX = Number(budget.max);
  let active = MENU[0].id;
  let wasFiltering = false;
  let turn = null;

  document.querySelectorAll('[data-menu-count]').forEach((n) => { n.textContent = MENU_COUNT; });

  const buttons = MENU.map((cat) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cat';
    b.textContent = cat.name;
    b.dataset.id = cat.id;
    b.addEventListener('click', () => {
      const forward = MENU.findIndex((c) => c.id === cat.id) >= MENU.findIndex((c) => c.id === active);
      active = cat.id;
      if (filtering()) {
        // Keep the filter and jump to this section in the results.
        const h = page.querySelector(`[data-cat="${cat.id}"]`);
        if (h) page.scrollTo({ top: h.offsetTop - page.offsetTop, behavior: reduced ? 'auto' : 'smooth' });
        sync();
      } else flip(forward);
      if (cats.scrollWidth > cats.clientWidth) {
        cats.scrollTo({ left: b.offsetLeft - cats.offsetLeft - 20, behavior: reduced ? 'auto' : 'smooth' });
      }
    });
    cats.append(b);
    return b;
  });

  const filtering = () => search.value.trim() !== '' || Number(budget.value) < MAX;

  function matches(cat) {
    const q = search.value.trim().toLowerCase();
    const top = Number(budget.value);
    const catHit = q && cat.name.toLowerCase().includes(q);
    return cat.items.filter(
      (it) => (top >= MAX || it.price <= top) && (!q || catHit || it.name.toLowerCase().includes(q)),
    );
  }

  function row(it) {
    const q = search.value.trim();
    const el = document.createElement('div');
    el.className = 'dish';
    const name = document.createElement('span');
    const at = q ? it.name.toLowerCase().indexOf(q.toLowerCase()) : -1;
    if (at >= 0) {
      const mark = document.createElement('mark');
      mark.textContent = it.name.slice(at, at + q.length);
      name.append(it.name.slice(0, at), mark, it.name.slice(at + q.length));
    } else name.textContent = it.name;
    const price = document.createElement('b');
    price.textContent = `₹${it.price}`;
    el.append(name, document.createElement('i'), price);
    return el;
  }

  function render() {
    const on = filtering();
    const groups = (on ? MENU : MENU.filter((c) => c.id === active))
      .map((c) => ({ c, items: on ? matches(c) : c.items }))
      .filter((x) => x.items.length);
    page.replaceChildren();
    for (const { c, items } of groups) {
      const h = document.createElement('h3');
      h.textContent = c.name;
      h.dataset.cat = c.id;
      page.append(h, ...items.map(row));
    }
    if (!groups.length) {
      const p = document.createElement('p');
      p.className = 'book__none';
      p.textContent = 'Nothing matches that. Try a shorter word or raise your budget.';
      page.append(p);
    }
    page.scrollTop = 0;
    sync();
  }

  function sync() {
    const on = filtering();
    buttons.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(!on && b.dataset.id === active));
      b.classList.toggle('is-empty', on && matches(MENU[i]).length === 0);
    });
  }

  // Turns the page around the ring binding.
  function flip(forward = true) {
    turn?.kill();
    if (reduced) return render();
    const from = forward ? -82 : 0;
    turn = gsap.timeline()
      .to(page, { rotationY: forward ? -82 : 0, autoAlpha: 0, duration: forward ? 0.36 : 0.18, ease: 'power2.in' })
      .add(render)
      .set(page, { rotationY: forward ? 0 : -82 })
      .to(page, { rotationY: 0, autoAlpha: 1, duration: forward ? 0.3 : 0.6, ease: 'power3.out' })
      .from(page.children, { y: 12, duration: 0.5, ease: 'power3.out' }, '<');
    return from;
  }

  function onFilter() {
    const v = Number(budget.value);
    out.textContent = v >= MAX ? 'any price' : `₹${v}`;
    const on = filtering();
    turn?.kill();
    gsap.set(page, { rotationY: 0, autoAlpha: 1 });
    render();
    if (on !== wasFiltering && !reduced) gsap.from(page, { autoAlpha: 0.2, duration: 0.4 });
    wasFiltering = on;
  }
  search.addEventListener('input', onFilter);
  budget.addEventListener('input', onFilter);
  // Some browsers restore field values when the page reloads.
  onFilter();
}
