/* On phones the page plays as levels: one section per screen, Next and Back at the bottom,
   a level menu at the top. On wider screens it stays one long page. Also adds the "Try me" tags. */
(() => {
  const PHONE = '(max-width: 760px), (max-height: 500px) and (pointer: coarse)'; // phones, also held sideways
  const $ = (s) => document.querySelector(s), sfx = window.sfx || (() => {}), still = () => document.documentElement.classList.contains('still');
  const svg = (d, w = 3, c = 'currentColor') => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const FINGER = svg('<path d="M9 11V5a2 2 0 0 1 4 0v5"/><path d="M13 10a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v4a7 7 0 0 1-7 7h-1a7 7 0 0 1-6-3l-3-5a2 2 0 0 1 3-2l2 2"/>', 2.2);

  /* "Try me" on every demo; it goes away once you've tried it */
  // [where the tag goes, what it says, the demo that dismisses it, 'in']. Most sit just above their demo; 'in' puts it on top of a 3D view,
  // so it never becomes an extra item in a grid layout
  const TRY = [['#hang', 'Smash the piñata', '#hang', 'in'], ['#lab .play', matchMedia('(pointer:coarse)').matches ? 'Tap a bus below the picture' : 'Click a bus below the picture', '#lab'], ['#toyroom', 'Tap it to break it', '#toyroom', 'in'], ['#shelf', 'Give the customer a toy', '#shelf'], ['#games .games', 'Tap a game to play it', '#games .games'], ['#teaching .book', matchMedia('(pointer:coarse)').matches ? 'Tap Draw, then scribble' : 'Scribble on it', '#teaching .book'], ['#gems', 'Swap two pieces', '#gems'], ['#purr', 'Tap the owl', '#contact']];
  const phone0 = matchMedia(PHONE).matches;
  for (const [sel, say, demo, inside] of TRY) {
    const el = $(sel), d = $(demo); if (!el || !d || (phone0 && sel !== '#lab .play')) continue;
    const t = document.createElement('span'); t.className = 'tryme'; t.setAttribute('aria-hidden', 'true'); t.innerHTML = `${FINGER}Try me: ${say}`; if (inside) { t.classList.add('in'); el.append(t); } else el.before(t);
    d.addEventListener('pointerdown', () => { t.classList.add('done'); setTimeout(() => (t.hidden = true), 450); }, { once: true });
  }
  // the line under the first screen also mentions the piñata: once its tag shows, one hint is enough
  const say0 = document.getElementById('say'), first = say0?.textContent, hushSay = () => { if (say0 && say0.textContent === first) say0.textContent = ''; };
  if (matchMedia(PHONE).matches) hushSay();
  // the piñata's tag waits, so "Press Play" is the first thing you read: it shows after your first run, or after a while
  const pt = document.querySelector('#hang>.tryme');
  if (pt && !matchMedia(PHONE).matches) {
    pt.classList.add('later'); const show = () => { pt.classList.remove('later'); mo.disconnect(); hushSay(); };
    const mo = new MutationObserver(() => { if (!document.body.classList.contains('playing') && !document.body.classList.contains('calling')) show(); });
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'] }); setTimeout(show, 14000);
  }

  const LV = [['scene', 'Start'], ['generator', 'Level generator'], ['voxels', 'Text to 3D level'], ['kids-game', '3D game for kids'], ['games', 'Studio games'], ['match3', 'Match-3'], ['teaching', 'Teaching'], ['contact', "Let's talk"]]
    .map(([id, name]) => ({ id, name, el: document.getElementById(id) })).filter((l) => l.el);
  const ICON = { // simple line icons, one per level
    scene: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', generator: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 4v16M15 4v16"/>',
    voxels: '<path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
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
  const sheet = make('div', 'lv-sheet', `<div class="lv-card" role="dialog" aria-modal="true" aria-label="Pick a level"><div class="lv-head"><h2>Pick a section</h2><button type="button" class="lv-x" aria-label="Close">${svg('<path d="M6 6l12 12M18 6 6 18"/>')}</button></div><ol></ol></div>`);
  const dots = top.querySelector('.lv-dots'), list = sheet.querySelector('ol');
  for (let i = 0; i < N; i++) { dots.append(document.createElement('i')); const li = document.createElement('li'); li.innerHTML = `<button type="button"><b>${svg(ICON[LV[i].id] || '', 2.2)}</b><span><small>Level ${i + 1}</small>${LV[i].name}</span><em></em></button>`; li.firstChild.onclick = () => { menu(false); go(i); }; list.append(li); }
  { const li = document.createElement('li'); li.className = 'lv-cv'; li.innerHTML = `<a href="Itay_Klainman_CV.pdf" target="_blank" rel="noopener"><b>${svg('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>', 2.2)}</b><span>Read my CV</span></a>`; list.append(li); } // the CV is one tap away from anywhere

  function draw() {
    top.querySelector('.lv-which span').textContent = `${cur + 1}. ${LV[cur].name}`; top.querySelector('.lv-which').setAttribute('aria-label', `Level ${cur + 1} of ${N}: ${LV[cur].name}. Pick a level`);
    [...dots.children].forEach((d, i) => { d.className = i === cur ? 'cur' : seen.has(i) ? 'seen' : ''; });
    [...list.children].filter((li) => !li.classList.contains('lv-cv')).forEach((li, i) => { const b = li.firstChild; b.classList.toggle('cur', i === cur); b.querySelector('em').textContent = seen.has(i) && i !== cur ? 'Seen' : ''; });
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
  for (const [sel, label] of [['#generator .how ol:not(.steps)', 'How to play'], ['#generator .behind .pair', 'How I built it in Unity'], ['#match3 .duo ul', 'What I did there'], ['#tiers', 'Pick a difficulty']]) {
    const el = $(sel); if (!el) continue; el.classList.add('lv-fold');
    const b = make('button', 'lv-more', `<span>${label}</span>${svg('<path d="M6 9l6 6 6-6"/>', 3)}`); b.type = 'button'; b.setAttribute('aria-expanded', 'false');
    b.onclick = () => { const open = el.classList.toggle('open'); b.setAttribute('aria-expanded', open); if (open) dispatchEvent(new Event('resize')); }; el.before(b);
  }

  /* the Play button inside the Level editor tray: step 2 is the button itself */
  document.addEventListener('click', (e) => { if (e.target.closest?.('.tplay')) document.getElementById('play')?.click(); });

  /* level 1: on desktop the platforms start in a "Level editor" tray under the buttons. On a phone they wait as stairs and show when you press Play */
  const scene = document.getElementById('scene'), blocks = [...document.querySelectorAll('.toyblock')], deskTray = document.querySelector('.hi .tray');
  const stairs = () => { // phones: three steps from the floor up to the buttons, on the free side of the piñata
    const s = scene.getBoundingClientRect(), go = document.querySelector('.hi .go')?.getBoundingClientRect(), F = scene.clientHeight, w = blocks[0].offsetWidth; if (!go) return;
    const top = go.bottom - s.top, step = Math.min(120, (F - top) / 4), X = [10, 22, 10];
    blocks.forEach((b, i) => { b.style.left = `${X[i]}px`; b.style.top = `${F - step * (i + 1)}px`; window.blockPos?.set(b, [0, 0]); b.style.translate = ''; });
  };
  const shelve = () => {
    if (document.body.classList.contains('playing')) return; if (on) return stairs();
    const box = deskTray; if (!box?.isConnected) return;
    const s = scene.getBoundingClientRect(), t = box.getBoundingClientRect(), y = box.querySelector('span').getBoundingClientRect().bottom + (on ? 6 : 12);
    blocks.forEach((b, i) => { if (!on && [...fill.values()].includes(b)) return; b.style.left = `${t.left - s.left + (on ? 10 : 12) + i * (b.offsetWidth + (on ? 8 : 10))}px`; b.style.top = `${y - s.top}px`; }); path();
  };
  addEventListener('resize', () => requestAnimationFrame(shelve)); document.fonts?.ready.then(() => requestAnimationFrame(shelve));

  /* a faint dotted jump path: from the Press Play character, over the platforms, to the CV door. It follows the platforms as you drag */
  const NS = 'http://www.w3.org/2000/svg', jp = document.createElementNS(NS, 'svg'); jp.setAttribute('class', 'jpath'); jp.setAttribute('aria-hidden', 'true'); jp.innerHTML = '<path/><circle r="6"/>';
  document.getElementById('hang')?.before(jp);
  const mid = (e, top) => { const r = e.getBoundingClientRect(), s = scene.getBoundingClientRect(); return { x: r.left - s.left + r.width / 2, y: (top ? r.top : r.bottom) - s.top }; };
  function path() {
    const hint = document.querySelector('#hint .guide'), door = document.getElementById('door'); if (!hint || !door || !hint.getClientRects().length) return;
    const a = mid(hint, false), z = mid(door, true), pts = blocks.map((b) => mid(b, true)); z.y += 6;
    // the shortest order through the three platforms
    const perms = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => perms([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r])));
    const len = (o) => [a, ...o, z].reduce((n, q, i, all) => (i ? n + Math.hypot(q.x - all[i - 1].x, q.y - all[i - 1].y) : 0), 0);
    const best = perms(pts).sort((p, q) => len(p) - len(q))[0], all = [a, ...best, z];
    // the first hop drops down the right side, behind the piñata, so the path never crosses the text; the rest are jumps
    let d = `M${a.x} ${a.y} Q${a.x} ${all[1].y} ${all[1].x} ${all[1].y - 4}`; for (let i = 2; i < all.length; i++) { const p = all[i - 1], q = all[i], top = Math.min(p.y, q.y) - 40 - Math.abs(q.x - p.x) * 0.1; d += ` Q${(p.x + q.x) / 2} ${top} ${q.x} ${q.y}`; }
    jp.querySelector('path').setAttribute('d', d); const c = jp.querySelector('circle'); c.setAttribute('cx', z.x); c.setAttribute('cy', z.y);
  }
  let pf = 0; document.addEventListener('pointermove', () => { if (!pf && document.body.classList.contains('calling')) pf = requestAnimationFrame(() => { pf = 0; path(); }); }, { passive: true });

  /* desktop: three dashed marks show a good spot for each platform, measured from the name so the layout keeps its shape at any width.
     Drop a platform near a mark and it snaps on. With all three on their marks, Play lights up */
  const SPOT = [[0.4, 0.56], [2.71, 1.78], [0.76, 3.63]], h1 = document.getElementById('name'), marks = SPOT.map(() => { const m = document.createElement('div'); m.className = 'mark'; m.textContent = 'Platform here'; m.setAttribute('aria-hidden', 'true'); scene.append(m); return m; });
  // SPOT: [x from the name's right edge, y from its top], in units of the name's font size
  const fill = new Map(); // mark -> platform on it
  function setMarks() {
    const hi = h1.offsetParent; if (!hi) { marks.forEach((m) => (m.hidden = true)); return; }
    const fs = parseFloat(getComputedStyle(h1).fontSize), x0 = hi.offsetLeft + h1.offsetLeft + h1.offsetWidth, y0 = hi.offsetTop + h1.offsetTop, w = blocks[0].offsetWidth, h = blocks[0].offsetHeight;
    const show = !on && innerWidth > 860 && x0 + SPOT[1][0] * fs + w < scene.clientWidth - 20;
    const lbl = deskTray?.querySelector('span')?.firstChild; if (lbl?.nodeType === 3) lbl.nodeValue = show ? '1. Drag to the marks. 2. ' : '1. Drag them anywhere. 2. ';
    marks.forEach((m, i) => { m.hidden = !show; m.style.cssText = `left:${x0 + SPOT[i][0] * fs}px;top:${y0 + SPOT[i][1] * fs}px;width:${w}px;height:${h}px`; });
    fill.forEach((b, m) => put(b, m)); // platforms already on a mark move with it
  }
  const put = (b, m) => { b.style.left = m.style.left; b.style.top = m.style.top; window.blockPos?.set(b, [0, 0]); b.style.translate = ''; };
  const near = (b) => { const r = b.getBoundingClientRect(); let best = null, d = 90; for (const m of marks) { if (m.hidden || (fill.has(m) && fill.get(m) !== b)) continue; const q = m.getBoundingClientRect(), k = Math.hypot(r.left - q.left, r.top - q.top); if (k < d) { d = k; best = m; } } return best; };
  document.addEventListener('pointermove', (e) => { const b = e.buttons && e.target.closest?.('.toyblock'); marks.forEach((m) => m.classList.toggle('hot', !!b && near(b) === m)); }, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(setMarks)); document.fonts?.ready.then(() => requestAnimationFrame(setMarks)); requestAnimationFrame(setMarks);
  document.getElementById('reset')?.addEventListener('click', () => { fill.clear(); marks.forEach((m) => m.classList.remove('full', 'hot')); document.body.classList.remove('ready'); requestAnimationFrame(shelve); });

  /* each platform you place: the character reacts, and points at Play once the level is ready */
  let cheered = false;
  const cheer = (text, big) => {
    const h = document.getElementById('hint'), say = h?.querySelector('.say'), g = h?.querySelector('.guide'); document.getElementById('say').textContent = text; if (!say) return;
    say.innerHTML = `${text}${big && innerWidth > 860 && !on ? svg('<path d="M12 19V5M6 11l6-6 6 6"/>', 3) : ''}`;
    say.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.15)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,1.6,.4,1)' });
    g?.animate([{ transform: 'none' }, { transform: `translateY(${big ? -44 : -24}px) rotate(-12deg)` }, { transform: 'none' }, { transform: `translateY(${big ? -30 : -14}px) rotate(10deg)` }, { transform: 'none' }], { duration: big ? 1000 : 700, easing: 'ease-out' });
  };
  window.placed = (b) => {
    marks.forEach((m) => m.classList.remove('hot'));
    for (const [m, x] of fill) if (x === b) { fill.delete(m); m.classList.remove('full'); }
    const m = b && near(b);
    if (m) { fill.set(m, b); put(b, m); m.classList.add('full'); b.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,1.8,.4,1)' }); }
    const n = fill.size, ready = n === marks.length && !marks[0].hidden; document.body.classList.toggle('ready', ready); path();
    if (ready) { sfx('magic'); cheer('Perfect level! Now press Play', true); }
    else if (m) { sfx('pop'); cheer(`${n} of 3 on the marks`); }
    else if (!cheered) { sfx('yum'); cheer(marks[0].hidden ? 'Nice level! Now press Play' : 'Nice! Try the dotted marks', marks[0].hidden); }
    cheered = true;
  };
  // only change the class when needed: any change to it re-runs this observer
  new MutationObserver(() => { const c = document.body.classList; if (c.contains('playing') && c.contains('ready')) c.remove('ready'); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  document.querySelector('.ideas')?.addEventListener('click', (e) => { if (on && e.target.closest('button')) setTimeout(() => $('#toyroom')?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'center' }), 60); });
  /* the 3D ideas scroll sideways on a phone: show that once */
  const ideas = document.querySelector('.ideas'); let hinted = false, peeking = false;
  if (ideas) { const h = make('p', 'lv-swipe', `Swipe for more ideas ${svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 2.6)}`); h.setAttribute('aria-hidden', 'true'); ideas.after(h); ideas.addEventListener('scroll', () => { if (!peeking) h.classList.add('done'); }, { passive: true }); }
  const peek = () => { if (hinted || !ideas || still() || ideas.scrollWidth <= ideas.clientWidth) return; hinted = true; setTimeout(() => { peeking = true; ideas.scrollTo({ left: 90, behavior: 'smooth' }); setTimeout(() => ideas.scrollTo({ left: 0, behavior: 'smooth' }), 650); setTimeout(() => (peeking = false), 1500); }, 700); };

  /* desktop: a small down arrow if nobody has scrolled after 4 seconds. It leaves on the first scroll and doesn't come back */
  const cue = make('button', 'scrollcue', svg('<path d="M6 9l6 6 6-6"/>', 3)); cue.type = 'button'; cue.setAttribute('aria-label', 'Scroll down to my projects'); document.body.append(cue);
  let scrolled = scrollY > 40; const gone = () => { scrolled = true; cue.classList.remove('show'); clearInterval(ct); };
  addEventListener('scroll', () => { if (scrollY > 40) gone(); }, { passive: true });
  const ct = setInterval(() => { if (scrolled) return; cue.classList.toggle('show', !on && !document.body.classList.contains('playing')); }, 1000);
  cue.classList.add('wait'); setTimeout(() => cue.classList.remove('wait'), 4000);
  cue.onclick = () => { gone(); document.querySelector('nav.quick')?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' }); };

  /* desktop: the candy counter steps aside when it would cover something (the shop's coins, text, a hidden candy) */
  const jar = document.getElementById('jar'), BUSY = 'p,li,a,button,input,label,h1,h2,h3,h4,img,video,summary,dt,dd,.till,.candy,#shelf canvas,#gems,.lab,.tryme,.pipe';
  const busyAt = (r) => { for (const fx of [0.08, 0.5, 0.92]) for (const fy of [0.15, 0.85]) for (const e of document.elementsFromPoint(r.left + r.width * fx, r.top + r.height * fy)) { if (e === jar || jar.contains(e) || e.closest('.scrollcue,#toast')) continue; if (e.matches(BUSY)) return true; } return false; };
  let jt = 0; const dodge = () => { jt = 0; if (on || !jar || document.body.classList.contains('playing')) { jar?.classList.remove('high', 'tuck'); return; }
    const w = jar.offsetWidth, h = jar.offsetHeight, low = { left: innerWidth - 18 - w, top: innerHeight - 18 - h, width: w, height: h };
    const want = !busyAt(low) ? '' : !busyAt({ ...low, top: 18 }) ? 'high' : 'tuck'; jar.classList.toggle('high', want === 'high'); jar.classList.toggle('tuck', want === 'tuck'); };
  addEventListener('scroll', () => { if (!jt) jt = requestAnimationFrame(dodge); }, { passive: true }); addEventListener('resize', () => { if (!jt) jt = requestAnimationFrame(dodge); });

  /* the candy jar and the sound button move into the top bar */
  if (jar) { const has = () => jar.classList.toggle('has', !/^0\b/.test(jar.textContent.trim())); new MutationObserver(has).observe(jar, { childList: true, characterData: true, subtree: true }); has(); }
  const motion = document.getElementById('motion'); // the "Turn on animations" button sits in the phone's Play bar
  const moved = ['jar', 'sound'].map((id) => { const e = document.getElementById(id); return e && { e, parent: e.parentNode, next: e.nextSibling }; }).filter(Boolean);
  function set(want) {
    if (want === on) return; on = want; document.body.classList.toggle('levels', on);
    if (on) {
      const seenAt = booted ? LV.findIndex((l) => { const r = l.el.getBoundingClientRect(); return r.top <= innerHeight * 0.4 && r.bottom > innerHeight * 0.4; }) : -1;
      document.body.append(top, nav, sheet); moved.forEach(({ e }) => top.insertBefore(e, dots)); requestAnimationFrame(shelve); if (motion) scene.querySelector('.bar')?.append(motion);
      const t = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      go(seenAt >= 0 ? seenAt : t ? Math.max(0, of(t)) : 0, { quiet: true });
    } else {
      moved.forEach(({ e, parent, next }) => parent.insertBefore(e, next)); if (motion && deskTray) deskTray.after(motion); const back = LV[cur]?.el; top.remove(); nav.remove(); sheet.remove(); LV.forEach((l) => l.el.classList.remove('lv-on')); requestAnimationFrame(shelve); if (cur) requestAnimationFrame(() => into.call(back, { block: 'start' }));
    }
  }
  let booted = false; const mq = matchMedia(PHONE); set(mq.matches); booted = true; if (!on) requestAnimationFrame(shelve); mq.addEventListener?.('change', (e) => set(e.matches));
  window.levels = { go: (i) => on && go(i), get on() { return on; } };
})();
