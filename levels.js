/* On phones the page plays as levels: one section per screen, Next and Back at the bottom,
   a level menu at the top. On wider screens it stays one long page. Also adds the "Try me" tags. */
(() => {
  const $ = (s) => document.querySelector(s), sfx = window.sfx || (() => {}), still = () => document.documentElement.classList.contains('still');
  const svg = (d, w = 3, c = 'currentColor') => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const FINGER = svg('<path d="M9 11V5a2 2 0 0 1 4 0v5"/><path d="M13 10a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v4a7 7 0 0 1-7 7h-1a7 7 0 0 1-6-3l-3-5a2 2 0 0 1 3-2l2 2"/>', 2.2);

  /* "Try me" on every demo; it goes away once you've tried it */
  // [where the tag goes, what it says, the demo that dismisses it, 'in']. Most sit just above their demo; 'in' puts it on top of a 3D view,
  // so it never becomes an extra item in a grid layout
  const TRY = [['#hang', 'Smash the piñata', '#hang', 'in'], ['#lab .play', 'Tap a bus', '#lab'], ['#toyroom', 'Tap it to break it', '#toyroom', 'in'], ['#shelf', 'Give the customer a toy', '#shelf'], ['#games .games', 'Tap a game to play it', '#games .games'], ['#teaching .book', matchMedia('(pointer:coarse)').matches ? 'Tap Draw, then scribble' : 'Scribble on it', '#teaching .book'], ['#gems', 'Swap two pieces', '#gems'], ['#purr', 'Tap the owl', '#contact']];
  for (const [sel, say, demo, inside] of TRY) {
    const el = $(sel), d = $(demo); if (!el || !d) continue;
    const t = document.createElement('span'); t.className = 'tryme'; t.setAttribute('aria-hidden', 'true'); t.innerHTML = `${FINGER}Try me: ${say}`; if (inside) { t.classList.add('in'); el.append(t); } else el.before(t);
    d.addEventListener('pointerdown', () => { t.classList.add('done'); setTimeout(() => (t.hidden = true), 450); }, { once: true });
  }

  const LV = [['scene', 'Start'], ['generator', 'Level generator'], ['projects', 'Level tools in Unity'], ['voxels', 'Text to 3D level'], ['kids-game', '3D game for kids'], ['games', 'Studio games'], ['match3', 'Match-3'], ['teaching', 'Teaching'], ['contact', "Let's talk"]]
    .map(([id, name]) => ({ id, name, el: document.getElementById(id) })).filter((l) => l.el);
  const ICON = { // simple line icons, one per level
    scene: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', generator: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 4v16M15 4v16"/>',
    projects: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5z"/>', voxels: '<path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
    'kids-game': '<path d="M4 10h16l-1.5-5h-13zM5 10v10h14V10M10 20v-5h4v5"/>', games: '<rect x="3" y="7" width="18" height="11" rx="5"/><path d="M8 10.5v4M6 12.5h4M15.5 11.5h.01M18 13.5h.01"/>',
    teaching: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/>', match3: '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M10 3 8 9l4 12 4-12-2-6"/>',
    contact: '<path d="M4 5h16v11H9l-5 4z"/>',
  };
  LV.forEach((l) => l.el.setAttribute('data-lv', ''));
  const N = LV.length, of = (node) => LV.findIndex((l) => l.el === node || l.el.contains(node));
  let cur = 0, on = false, seen = new Set([0]);
  try { seen = new Set(JSON.parse(sessionStorage.lvSeen || '[0]')); } catch {}

  /* the bars and the level menu */
  const make = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
  const top = make('div', 'lv-top', `<button type="button" class="lv-which" aria-haspopup="dialog">${svg('<path d="M4 7h16M4 12h16M4 17h16"/>', 2.6)}<span></span></button><div class="lv-dots" aria-hidden="true"></div>`);
  const nav = make('nav', 'lv-nav', `<button type="button" class="lv-back" aria-label="Previous level">${svg('<path d="M15 5l-7 7 7 7"/>')}</button><button type="button" class="lv-next"><span></span>${svg('<path d="M5 12h14M13 6l6 6-6 6"/>')}</button>`);
  nav.setAttribute('aria-label', 'Levels');
  const sheet = make('div', 'lv-sheet', `<div class="lv-card" role="dialog" aria-modal="true" aria-label="Pick a level"><div class="lv-head"><h2>Pick a level</h2><button type="button" class="lv-x" aria-label="Close">${svg('<path d="M6 6l12 12M18 6 6 18"/>')}</button></div><ol></ol></div>`);
  const dots = top.querySelector('.lv-dots'), list = sheet.querySelector('ol');
  for (let i = 0; i < N; i++) { dots.append(document.createElement('i')); const li = document.createElement('li'); li.innerHTML = `<button type="button"><b>${svg(ICON[LV[i].id] || '', 2.2)}</b><span><small>Level ${i + 1}</small>${LV[i].name}</span><em></em></button>`; li.firstChild.onclick = () => { menu(false); go(i); }; list.append(li); }

  function draw() {
    top.querySelector('.lv-which span').textContent = `${cur + 1}. ${LV[cur].name}`; top.querySelector('.lv-which').setAttribute('aria-label', `Level ${cur + 1} of ${N}: ${LV[cur].name}. Pick a level`);
    [...dots.children].forEach((d, i) => { d.className = i === cur ? 'cur' : seen.has(i) ? 'seen' : ''; });
    [...list.children].forEach((li, i) => { const b = li.firstChild; b.classList.toggle('cur', i === cur); b.querySelector('em').textContent = seen.has(i) && i !== cur ? 'Seen' : ''; });
    nav.querySelector('.lv-back').disabled = cur === 0;
    nav.querySelector('.lv-next span').textContent = cur < N - 1 ? `Next: ${LV[cur + 1].name}` : 'Email me';
  }
  function go(n, { quiet = false, keep = false } = {}) {
    n = Math.max(0, Math.min(N - 1, n)); const was = cur; cur = n; seen.add(n); try { sessionStorage.lvSeen = JSON.stringify([...seen]); } catch {}
    LV.forEach((l, i) => l.el.classList.toggle('lv-on', i === n)); draw(); document.body.classList.toggle('lv-first', n === 0); if (n === 0) requestAnimationFrame(shelve); if (LV[n].id === 'voxels') peek();
    if (!keep) scrollTo({ top: 0, behavior: 'instant' });
    history.replaceState(null, '', n ? `#${LV[n].id}` : location.pathname + location.search);
    if (!quiet && n !== was) { sfx('whoosh'); if (!still()) LV[n].el.animate([{ opacity: 0, transform: `translateX(${n > was ? 36 : -36}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,1,.3,1)' }); }
    dispatchEvent(new Event('resize')); // 3D views size themselves once they're shown
  }
  const menu = (open) => { sheet.classList.toggle('open', open); if (open) { sfx('select'); setTimeout(() => list.children[cur].firstChild.focus(), 50); } };
  top.querySelector('.lv-which').onclick = () => menu(true);
  sheet.querySelector('.lv-x').onclick = () => menu(false);
  sheet.onclick = (e) => { if (e.target === sheet) menu(false); };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet.classList.contains('open')) menu(false); });
  nav.querySelector('.lv-back').onclick = () => go(cur - 1);
  nav.querySelector('.lv-next').onclick = () => { if (cur < N - 1) go(cur + 1); else location.href = 'mailto:Itay038@gmail.com'; };

  /* links to a section, and code that scrolls to something, open its level first */
  document.addEventListener('click', (e) => {
    const a = on && e.target.closest?.('a[href^="#"]'); if (!a || a.closest('.lv-sheet')) return;
    const t = document.getElementById(decodeURIComponent(a.hash.slice(1))), i = t ? of(t) : -1; if (i < 0) return;
    e.preventDefault(); go(i); if (t !== LV[i].el) requestAnimationFrame(() => t.scrollIntoView({ block: 'start' }));
  }, true);
  const into = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (o) { if (on) { const i = of(this); if (i >= 0 && i !== cur) go(i, { keep: true }); } return into.call(this, o); };

  /* longer extras fold away behind a button on phones */
  for (const [sel, label] of [['#generator .how ol', 'How to play'], ['#projects .block', 'Watch it make a batch of levels'], ['#match3 .duo ul', 'What I did there']]) {
    const el = $(sel); if (!el) continue; el.classList.add('lv-fold');
    const b = make('button', 'lv-more', `<span>${label}</span>${svg('<path d="M6 9l6 6 6-6"/>', 3)}`); b.type = 'button'; b.setAttribute('aria-expanded', 'false');
    b.onclick = () => { const open = el.classList.toggle('open'); b.setAttribute('aria-expanded', open); if (open) dispatchEvent(new Event('resize')); }; el.before(b);
  }

  /* level 1 on a phone: the drag blocks sit in a labelled tray, and Play stays in reach */
  const scene = document.getElementById('scene'), blocks = [...document.querySelectorAll('.toyblock')], saved = blocks.map((b) => b.style.cssText);
  const tray = make('div', 'lv-tray', '<b>Level editor</b><span>Drag a block anywhere, then press Play</span>'); tray.setAttribute('aria-hidden', 'true');
  const fab = make('button', 'lv-play', `${svg('<path d="M7 4v16l13-8z"/>', 2.4)}<span>Play</span>`); fab.type = 'button';
  fab.onclick = () => document.getElementById('play')?.click();
  const shelve = () => { if (!on || !tray.isConnected) return; const s = scene.getBoundingClientRect(), t = tray.getBoundingClientRect(); blocks.forEach((b, i) => { b.style.left = `${t.left - s.left + 10 + i * (b.offsetWidth + 8)}px`; b.style.top = `${t.top - s.top + 44}px`; }); };
  addEventListener('resize', () => requestAnimationFrame(shelve));
  if ('IntersectionObserver' in window && document.getElementById('play')) new IntersectionObserver((e) => fab.classList.toggle('show', !e[0].isIntersecting)).observe(document.getElementById('play'));

  /* the 3D ideas scroll sideways on a phone: show that once */
  const ideas = document.querySelector('.ideas'); let hinted = false, peeking = false;
  if (ideas) { const h = make('p', 'lv-swipe', `Swipe for more ideas ${svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 2.6)}`); h.setAttribute('aria-hidden', 'true'); ideas.after(h); ideas.addEventListener('scroll', () => { if (!peeking) h.classList.add('done'); }, { passive: true }); }
  const peek = () => { if (hinted || !ideas || still() || ideas.scrollWidth <= ideas.clientWidth) return; hinted = true; setTimeout(() => { peeking = true; ideas.scrollTo({ left: 90, behavior: 'smooth' }); setTimeout(() => ideas.scrollTo({ left: 0, behavior: 'smooth' }), 650); setTimeout(() => (peeking = false), 1500); }, 700); };

  /* the candy jar and the sound button move into the top bar */
  const moved = ['jar', 'sound'].map((id) => { const e = document.getElementById(id); return e && { e, parent: e.parentNode, next: e.nextSibling }; }).filter(Boolean);
  function set(want) {
    if (want === on) return; on = want; document.body.classList.toggle('levels', on);
    if (on) {
      document.body.append(top, nav, sheet, fab); moved.forEach(({ e }) => top.insertBefore(e, dots)); scene.append(tray); requestAnimationFrame(shelve);
      const t = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      go(t ? Math.max(0, of(t)) : 0, { quiet: true });
    } else {
      moved.forEach(({ e, parent, next }) => parent.insertBefore(e, next)); top.remove(); nav.remove(); sheet.remove(); fab.remove(); tray.remove(); blocks.forEach((b, i) => (b.style.cssText = saved[i])); LV.forEach((l) => l.el.classList.remove('lv-on'));
    }
  }
  const mq = matchMedia('(max-width: 760px)'); set(mq.matches); mq.addEventListener?.('change', (e) => set(e.matches));
  window.levels = { go: (i) => on && go(i), get on() { return on; } };
})();
