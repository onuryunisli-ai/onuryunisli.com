(() => {
  'use strict';

  /* ===== Gate: the page opens only with the right link (…/#KEY) ===== */
  const KEY_HASH = '19ce473d754f845e0338fbb6f2ff71ba090973d19d55c48bffc83754dc3c3c7a';
  const STORE = 'ag-invite-key';
  async function sha256(t) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  async function gate() {
    let stored = null;
    try { stored = localStorage.getItem(STORE); } catch (e) {}
    const fromLink = decodeURIComponent(location.hash.replace(/^#/, ''));
    for (const k of [fromLink, stored]) {
      if (!k) continue;
      try {
        if ((await sha256(k)) === KEY_HASH) {
          try { localStorage.setItem(STORE, k); } catch (e) {}
          if (location.hash) history.replaceState(null, '', location.pathname + location.search);
          return true;
        }
      } catch (e) {}
    }
    return false;
  }
  gate().then((ok) => {
    if (!ok) {
      document.body.classList.add('denied');
      window.addEventListener('hashchange', () => location.reload());
      return;
    }
    document.body.classList.remove('gated');
    app();
  });

  function app() {

  /* ===== Məlumatlar ===== */
  const WEDDING = new Date('2026-12-18T18:00:00+04:00'); // başlama saatı dəqiqləşəndə dəyiş
  const TITLE = 'Əli & Gültac — Toy';
  const PLACE = '«Grand Opera» şadlıq sarayı, Kristal zal, Bakı';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ===== Handwriting timing: each line writes after the previous ===== */
  function prepWrite(el, base = 0) {
    const fast = el.dataset.speed === 'fast';
    let t = base;
    $$('span', el).forEach((sp) => {
      const len = sp.textContent.trim().length;
      const dur = fast ? Math.min(1.0, 0.3 + len * 0.055) : Math.min(2.4, 0.45 + len * 0.1);
      sp.style.setProperty('--del', t.toFixed(2) + 's');
      sp.style.setProperty('--dur', dur.toFixed(2) + 's');
      t += dur * (fast ? 0.6 : 0.85);
    });
  }
  $$('.write').forEach((el) => prepWrite(el, parseFloat(el.dataset.d || 0)));
  $$('.fade[data-d]').forEach((el) => { el.style.transitionDelay = el.dataset.d + 's'; });

  /* ===== Countdown ===== */
  const cd = { d: $('#cd-d'), h: $('#cd-h'), m: $('#cd-m'), s: $('#cd-s') };
  const pad = (n) => String(n).padStart(2, '0');
  function tick() {
    let s = Math.max(0, Math.floor((WEDDING - Date.now()) / 1000));
    cd.d.textContent = pad(Math.floor(s / 86400));
    cd.h.textContent = pad(Math.floor(s / 3600) % 24);
    cd.m.textContent = pad(Math.floor(s / 60) % 60);
    cd.s.textContent = pad(s % 60);
  }
  tick();
  setInterval(tick, 1000);

  /* ===== Add to calendar (Google) ===== */
  const z = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const end = new Date(WEDDING.getTime() + 6 * 3600 * 1000);
  $('#calBtn').href = 'https://calendar.google.com/calendar/render?action=TEMPLATE'
    + '&text=' + encodeURIComponent(TITLE)
    + '&dates=' + z(WEDDING) + '/' + z(end)
    + '&location=' + encodeURIComponent(PLACE);

  /* ===== Scroll reveals ===== */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });

  function observeAll() {
    $$('.reveal, .photo, .block .write, .cal').forEach((el) => io.observe(el));
  }

  /* stagger reveals that sit together in one block */
  $$('.block').forEach((b) => {
    $$('.reveal', b).forEach((el, i) => { el.style.transitionDelay = (i * 0.12).toFixed(2) + 's'; });
  });

  let started = false, finished = false;

  /* ===== Music: on after the invitation opens, toggle with the corner button ===== */
  const music = $('#music');
  music.src = music.dataset.src;
  music.preload = 'auto';
  const musicBtn = $('#musicBtn');
  let musicOn = true, musicOk = true, fadeT = null;
  music.addEventListener('error', () => { musicOk = false; musicBtn.hidden = true; });
  function fadeTo(target, ms) {
    clearInterval(fadeT);
    const start = music.volume, t0 = performance.now();
    fadeT = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      try { music.volume = start + (target - start) * k; } catch (e) {}
      if (k >= 1) { clearInterval(fadeT); if (target === 0) music.pause(); }
    }, 40);
  }
  function playMusic() {
    if (!musicOk) return;
    try { music.volume = 0; } catch (e) {}
    const p = music.play();
    if (p && p.then) p.then(() => fadeTo(0.8, 2500)).catch(() => setMusicUi(false));
  }
  function setMusicUi(on) {
    musicOn = on;
    musicBtn.classList.toggle('off', !on);
    musicBtn.setAttribute('aria-pressed', String(on));
    musicBtn.setAttribute('aria-label', on ? 'Musiqini söndür' : 'Musiqini aç');
  }
  // unlock audio inside the first tap (needed on iPhone), start it for real after the intro
  function unlockMusic() {
    if (!musicOk) return;
    try { music.volume = 0; } catch (e) {}
    const p = music.play();
    if (p && p.then) p.then(() => { if (!finished) music.pause(); }).catch(() => {});
  }
  musicBtn.addEventListener('click', () => {
    if (musicOn) { setMusicUi(false); fadeTo(0, 500); }
    else { setMusicUi(true); playMusic(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (!musicOk || !musicOn || !finished) return;
    if (document.hidden) music.pause(); else music.play().catch(() => {});
  });

  /* ===== Intro: envelope → video → page ===== */
  const intro = $('#intro');
  const video = $('#introVideo');
  video.preload = 'auto';
  video.load();
  const skip = $('#skipBtn');
  const hero = $('#hero');

  function startHero() {
    hero.classList.add('in');
    $$('.write, .fade', hero).forEach((el) => el.classList.add('in'));
  }

  const flash = $('#flash');
  function finish() {
    if (finished) return;
    finished = true;
    // white light bloom: brighten the last frame, flash to white, then reveal the card
    intro.classList.add('bloom');
    flash.classList.add('on');
    setTimeout(() => {
      window.scrollTo(0, 0);
      document.body.classList.remove('locked');
      intro.classList.add('done');
      try { video.pause(); } catch (e) {}
      startHero();
      observeAll();
      if (music.error || music.networkState === 3) musicOk = false;
      if (musicOk) { musicBtn.hidden = false; requestAnimationFrame(() => musicBtn.classList.add('show')); }
      if (musicOn) playMusic();
      flash.classList.remove('on');
      flash.classList.add('off');
    }, reduced ? 0 : 520);
  }

  /* keep the tap target on the wax seal whatever the screen ratio (poster is 1080x1920, seal centre 49.2% / 48.8%, size 27.3% x 17.4%) */
  function placeSeal() {
    const W = intro.clientWidth, H = intro.clientHeight;
    const s = Math.max(W / 1080, H / 1920);
    const ox = (1080 * s - W) / 2, oy = (1920 * s - H) / 2;
    intro.style.setProperty('--sx', (531 * s - ox) + 'px');
    intro.style.setProperty('--sy', (937 * s - oy) + 'px');
    intro.style.setProperty('--sw', (300 * s) + 'px');
    intro.style.setProperty('--sh', (340 * s) + 'px');
  }
  placeSeal();
  window.addEventListener('resize', placeSeal);

  function open() {
    if (started) return;
    started = true;
    unlockMusic();
    if (reduced || broken) { finish(); return; }
    // safety net: if the video does not start within 4s, open the page anyway
    setTimeout(() => { if (!intro.classList.contains('playing')) finish(); }, 4000);
    const p = video.play();
    if (p && p.then) {
      p.then(() => {
        intro.classList.add('playing');
        skip.hidden = false;
      }).catch(() => finish());
    } else {
      intro.classList.add('playing');
    }
  }

  video.addEventListener('ended', finish);
  let broken = false;
  const fail = () => { broken = true; if (started) finish(); };
  video.addEventListener('error', fail);
  const src = $('source', video);
  if (src) src.addEventListener('error', fail);
  // finish slightly before the very end so the fade lands on the last frame
  video.addEventListener('timeupdate', () => {
    if (video.duration && video.currentTime > video.duration - 0.45) finish();
  });
  intro.addEventListener('click', open);
  $('#openBtn').addEventListener('click', (e) => { e.stopPropagation(); open(); });
  skip.addEventListener('click', (e) => { e.stopPropagation(); finish(); });
  document.addEventListener('keydown', (e) => {
    if (finished) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); started ? finish() : open(); }
    if (e.key === 'Escape') finish();
  });
  }
})();
