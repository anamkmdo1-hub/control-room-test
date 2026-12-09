/* =====================================================================
   CONTROL ROOM · TEMPLATE  —  app logic (you should not need to edit this)
   ===================================================================== */
(() => {
  'use strict';
  const C = window.SITE || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* blocked */ } } };
  const worlds = C.worlds || {};
  const channels = (C.channels || []).filter((c) => c && c.label);

  /* ---------- page head ---------- */
  document.title = C.title || C.alias || 'YOUR ALIAS';
  const setMeta = (sel, val) => { const m = $(sel); if (m && val) m.setAttribute('content', val); };
  setMeta('meta[name="description"]', C.description);
  if (C.favicon) $('link[rel="icon"]').href = C.favicon;
  [$('#bootLogo'), $('#brandLogo'), $('#stingLogo'), $('#camImg')].forEach((i) => { if (i && C.logo) i.src = C.logo; });
  $('#bootTitle').textContent = C.alias || 'YOUR ALIAS';
  $('#brandName').textContent = C.alias || 'YOUR ALIAS';

  /* =====================================================================
     SOUND: one audio element, a master fader that is remembered, per-song gain, real level meter
     ===================================================================== */
  const A = new Audio();
  A.preload = 'auto';
  const lobbyTrack = Object.assign({ title: 'Lobby', gain: 1 }, (C.audio && C.audio.lobby) || {});
  let queue = [lobbyTrack], qi = 0, playing = false, fade = 1, muted = false;
  let master = clamp(C.audio && typeof C.audio.volume === 'number' ? C.audio.volume : 0.3);
  { const sv = parseFloat(store.get('cr-vol')); if (isFinite(sv)) master = clamp(sv); }
  const mixer = $('#mixer'), vol = $('#vol'), titleEl = $('#trackTitle');
  const applyVol = () => {
    const g = queue[qi] && typeof queue[qi].gain === 'number' ? queue[qi].gain : 1;
    A.volume = clamp(master * g * fade); A.muted = muted;
    mixer.classList.toggle('muted', muted || master === 0);
    vol.value = master; vol.style.setProperty('--fill', (master * 100).toFixed(0) + '%');
  };
  const showTrack = () => {
    titleEl.textContent = queue[qi] ? queue[qi].title || '—' : '—';
    $('#prevBtn').hidden = $('#nextBtn').hidden = queue.length < 2;
  };
  const loadTrack = (i) => { qi = (i + queue.length) % queue.length; A.src = queue[qi].src; showTrack(); applyVol(); };
  const play = () => { playing = true; initAnalyser(); const p = A.play(); if (p && p.catch) p.catch(() => { playing = false; sync(); }); };
  const pause = () => { playing = false; A.pause(); };
  const sync = () => mixer.classList.toggle('playing', !A.paused);
  A.addEventListener('play', sync); A.addEventListener('pause', sync);
  A.addEventListener('ended', () => { loadTrack(qi + 1); if (playing) play(); });
  A.addEventListener('error', () => { titleEl.textContent = 'Song file not found'; });

  let fadeRaf = 0;
  const fadeTo = (to, ms, done) => {
    cancelAnimationFrame(fadeRaf);
    const from = fade, t0 = performance.now();
    const step = (t) => { const p = clamp((t - t0) / ms); fade = from + (to - from) * p; applyVol(); if (p < 1) fadeRaf = requestAnimationFrame(step); else if (done) done(); };
    fadeRaf = requestAnimationFrame(step);
  };
  const sameQueue = (list) => list.map((t) => t.src).join('|') === queue.map((t) => t.src).join('|');
  const switchQueue = (list) => {
    if (!list || !list.length || sameQueue(list)) return;
    const go = () => { queue = list; loadTrack(0); if (playing) play(); fadeTo(1, 700); };
    if (playing && !A.paused) fadeTo(0, 320, go); else go();
  };

  vol.addEventListener('input', () => { master = parseFloat(vol.value); muted = false; applyVol(); store.set('cr-vol', String(master)); });
  const toggleMute = () => { muted = !muted; if (!muted && master === 0) master = 0.25; applyVol(); };
  $('#muteBtn').addEventListener('click', toggleMute);
  $('#playBtn').addEventListener('click', () => { if (A.paused) play(); else pause(); });
  $('#prevBtn').addEventListener('click', () => { loadTrack(qi - 1); play(); });
  $('#nextBtn').addEventListener('click', () => { loadTrack(qi + 1); play(); });

  /* real level meter (only where the browser allows it: a web server, not a double-clicked file) */
  let an = null, freq = null, peak = 0.05, ctx = null;
  function initAnalyser() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
    if (!/^https?:$/.test(location.protocol)) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); const src = ctx.createMediaElementSource(A);
      an = ctx.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = 0.82;
      src.connect(an); an.connect(ctx.destination); freq = new Uint8Array(an.frequencyBinCount);
    } catch (e) { an = null; }
  }
  let lvl = 0, bars = new Float32Array(48);
  const sample = (t) => {
    let raw = 0;
    if (an && !A.paused) {
      an.getByteFrequencyData(freq);
      let s = 0; for (let i = 0; i < 20; i++) s += freq[i];
      raw = s / 20 / 255;
      for (let i = 0; i < bars.length; i++) bars[i] += ((freq[Math.min(freq.length - 1, 1 + i * 2)] / 255) - bars[i]) * 0.5;
      peak = Math.max(peak * 0.996, raw, 0.04);
      raw = clamp(raw / peak);
    } else if (!A.paused && !muted) {                       // no analyser: a calm moving pattern instead
      raw = clamp(0.42 + 0.26 * Math.sin(t / 420) + 0.14 * Math.sin(t / 173 + 1));
      for (let i = 0; i < bars.length; i++) bars[i] += ((0.25 + 0.5 * Math.abs(Math.sin(t / 600 + i * 0.5)) * (1 - i / bars.length * 0.6)) - bars[i]) * 0.2;
    } else {
      for (let i = 0; i < bars.length; i++) bars[i] *= 0.9;
    }
    lvl += (raw - lvl) * 0.25;
  };

  /* =====================================================================
     PRE-SHOW: starting soon → hold to go live
     ===================================================================== */
  const boot = $('#boot'), goBtn = $('#goBtn'), goFill = $('#goFill'), goLabel = $('#goLabel'), hint = $('#bootHint');
  const checks = ['video engine', 'audio engine', 'music library', 'channels online'];
  const list = $('#bootList');
  list.innerHTML = checks.map((c) => '<li>' + esc(c) + '</li>').join('');
  checks.forEach((_, i) => setTimeout(() => list.children[i].classList.add('on'), 380 + i * 360));
  const fontsReady = (document.fonts && document.fonts.ready) ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
  let live = false;
  Promise.all([fontsReady, new Promise((r) => setTimeout(r, 380 + checks.length * 360 + 250))]).then(() => {
    goBtn.disabled = false; goLabel.textContent = 'HOLD'; hint.textContent = 'Hold the button to go live';
    goBtn.focus({ preventScroll: true });
  });
  const HOLD = reduce ? 1 : 950, CIRC = 339.3;
  let prog = 0, holdRaf = 0, holding = false, t0 = 0;
  const setProg = (p) => { prog = p; goFill.style.strokeDashoffset = (CIRC * (1 - p)).toFixed(1); };
  const holdLoop = (t) => {
    if (!holding) return;
    setProg(clamp((t - t0) / HOLD));
    if (prog >= 1) { holding = false; goLive(); return; }
    holdRaf = requestAnimationFrame(holdLoop);
  };
  const startHold = () => { if (goBtn.disabled || live || holding) return; holding = true; goBtn.classList.add('hold'); hint.textContent = 'Keep holding…'; t0 = performance.now() - prog * HOLD; holdRaf = requestAnimationFrame(holdLoop); };
  const endHold = () => {
    if (!holding) return; holding = false; cancelAnimationFrame(holdRaf); goBtn.classList.remove('hold'); hint.textContent = 'Hold the button to go live';
    const from = prog, s = performance.now();
    const back = (t) => { if (holding || live) return; const p = clamp((t - s) / 350); setProg(from * (1 - p)); if (p < 1) requestAnimationFrame(back); };
    requestAnimationFrame(back);
  };
  goBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); try { goBtn.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } startHold(); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => goBtn.addEventListener(ev, endHold));
  goBtn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); startHold(); } });
  goBtn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') endHold(); });
  goBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  $('#skipBtn').addEventListener('click', () => goLive());
  window.addEventListener('keydown', (e) => { if (!live && e.key === 'Escape') goLive(); });

  /* =====================================================================
     STINGER (the scene transition) and SCENES
     ===================================================================== */
  const stingerEl = $('#stinger');
  let stingerTimer = 0;
  const stinger = (mid) => {
    if (reduce) { mid(); return; }
    clearTimeout(stingerTimer);
    stingerEl.classList.remove('run'); void stingerEl.offsetWidth; stingerEl.classList.add('run');
    setTimeout(mid, 600);
    stingerTimer = setTimeout(() => stingerEl.classList.remove('run'), 1300);
  };

  const app = $('#app'), sceneTag = $('#sceneTag'), scenesNav = $('#scenes');
  const SCENES = [{ id: 'lobby', label: 'Lobby' }, { id: 'about', label: 'About' }, { id: 'channels', label: 'Channels' }];
  let cur = null, busy = false;
  const buildDock = () => {
    scenesNav.innerHTML = SCENES.map((s, i) => '<button type="button" class="sbtn" data-go="' + s.id + '"><kbd>' + (i + 1) + '</kbd><span>' + esc(s.label) + '</span></button>').join('');
  };
  const setScene = (id, instant) => {
    if (!SCENES.some((s) => s.id === id) || id === cur || busy) return;
    const apply = () => {
      const prev = cur; cur = id;
      $$('.scene').forEach((s) => s.classList.toggle('on', s.dataset.scene === id));
      $$('.sbtn').forEach((b) => b.classList.toggle('on', b.dataset.go === id));
      const idx = SCENES.findIndex((s) => s.id === id);
      sceneTag.textContent = 'SCENE ' + pad(idx + 1) + ' · ' + SCENES[idx].label.toUpperCase();
      try { history.replaceState(null, '', '#' + id); } catch (e) { /* file:// */ }
      if (id === 'about') enterAbout();
      if (prev === 'about') leaveAbout();
      sizeSpectrum();
    };
    if (instant) { apply(); return; }
    busy = true; setTimeout(() => { busy = false; }, 1000);
    stinger(apply);
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { e.preventDefault(); setScene(b.dataset.go); } });

  /* ---------- go live ---------- */
  let startedAt = 0, tcTimer = 0;
  function goLive() {
    if (live) return; live = true; holding = false; setProg(1);
    startedAt = Date.now();
    loadTrack(0); applyVol(); play();
    stinger(() => {
      boot.classList.add('out'); document.body.classList.remove('is-boot');
      app.hidden = false; requestAnimationFrame(() => app.classList.add('on'));
      const air = $('#air'); air.classList.add('on'); $('#airText').textContent = C.live ? 'LIVE' : 'ON AIR';
      buildDock(); cur = null; busy = false;
      const h = (location.hash || '').slice(1);
      setScene(SCENES.some((s) => s.id === h) ? h : 'lobby', true);
      tcTimer = setInterval(tick, 1000); tick();
      requestAnimationFrame(frame);
    });
  }
  const tick = () => {
    const s = Math.floor((Date.now() - startedAt) / 1000);
    $('#tc').textContent = pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60);
    const st = $('#sessionTime'); if (st) st.textContent = pad(Math.floor(s / 60)) + ':' + pad(s % 60);
    updateLocalTime();
  };

  /* =====================================================================
     LOBBY: the name breathes with the music, a spectrum rises behind it
     ===================================================================== */
  const mega = $('#mega');
  mega.innerHTML = Array.from(C.alias || 'YOUR ALIAS').map((ch, i) => '<span style="--w:' + (i % 3) + ';--d:' + (1 + (i % 2) * 0.6).toFixed(1) + '">' + esc(ch) + '</span>').join('');
  mega.setAttribute('aria-label', C.alias || 'YOUR ALIAS');
  $('#tagline').textContent = C.tagline || '';
  { const words = (C.roles && C.roles.length) ? C.roles : [C.alias], wEl = $('#roleWord'); let wi = 0, timer = 0;
    const type = (txt) => { clearInterval(timer); let n = 0; timer = setInterval(() => { n++; wEl.textContent = txt.slice(0, n); if (n >= txt.length) clearInterval(timer); }, 55); };
    type(words[0]); if (words.length > 1 && !reduce) setInterval(() => { wi = (wi + 1) % words.length; type(words[wi]); }, 2800); else wEl.textContent = words[0]; }

  const spec = $('#spectrum'), sx = spec.getContext('2d'), vu = $('#vu'), vx = vu.getContext('2d');
  let accentCol = '243,240,234', dpr = 1;
  const sizeSpectrum = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = spec.getBoundingClientRect(); if (!r.width) return;
    spec.width = Math.round(r.width * dpr); spec.height = Math.round(r.height * dpr);
  };
  window.addEventListener('resize', sizeSpectrum);
  const drawSpectrum = () => {
    const w = spec.width, h = spec.height; if (!w) return;
    sx.clearRect(0, 0, w, h);
    const n = bars.length * 2, bw = w / n;
    for (let i = 0; i < n; i++) {
      const v = bars[i < bars.length ? bars.length - 1 - i : i - bars.length];
      const bh = Math.max(2 * dpr, v * h * 0.95);
      const g = sx.createLinearGradient(0, h, 0, h - bh);
      g.addColorStop(0, 'rgba(' + accentCol + ',.0)'); g.addColorStop(1, 'rgba(' + accentCol + ',.75)');
      sx.fillStyle = g; sx.fillRect(i * bw + bw * 0.2, h - bh, bw * 0.6, bh);
    }
  };
  const drawVU = (t) => {
    const w = vu.width, h = vu.height; vx.clearRect(0, 0, w, h);
    const segs = 14, sw = w / segs - 2, active = !A.paused && !muted;
    [0, 1].forEach((row) => {
      const l = active ? clamp(lvl * (row ? 0.92 : 1.0) * (0.85 + 0.15 * Math.sin(t / 130 + row * 2))) : 0;
      for (let i = 0; i < segs; i++) {
        const on = i / segs < l;
        vx.fillStyle = on ? (i > segs * 0.82 ? '#ff4d4d' : i > segs * 0.6 ? '#ffd166' : '#6dffa8') : 'rgba(255,255,255,.12)';
        vx.fillRect(i * (sw + 2), row * 15, sw, 11);
      }
    });
  };

  let lastT = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    if (t - lastT < 30) return; lastT = t;
    sample(t);
    root.style.setProperty('--lvl', lvl.toFixed(3));
    if (cur === 'lobby') drawSpectrum();
    drawVU(t);
    if (cur === 'channels') meters();
  }

  /* =====================================================================
     ABOUT: lower-third, terminal, local time
     ===================================================================== */
  const P = C.profile || {};
  const arr = (a) => '[' + (a || []).map((x) => '<span class="s">"' + esc(x) + '"</span>').join('<span class="p">, </span>') + ']';
  const termHTML =
    '<span class="c">// profile.js</span>\n' +
    '<span class="k">const</span> <span class="p">' + esc((C.name || 'me').toLowerCase()) + ' = {</span>\n' +
    '  alias: <span class="s">"' + esc(C.alias) + '"</span>,\n' +
    '  status: <span class="s">"' + esc(P.status || 'online') + '"</span>,\n' +
    '  focus: ' + arr(P.focus) + ',\n' +
    '  stack: ' + arr(P.stack) + ',\n' +
    '  languages: ' + arr(P.languages) + ',\n' +
    (C.city ? '  city: <span class="s">"' + esc(C.city) + '"</span>,\n' : '') +
    '<span class="p">};</span>\n\n' +
    '<span class="c">// ready when you are → open the channels</span>';
  $('#thirdName').textContent = C.name || C.alias;
  $('#thirdRole').textContent = (C.roles || []).slice(0, 2).join(' · ');
  $('#bio').textContent = C.bio || '';
  $('#localCity').textContent = C.city || '';
  if (C.email) { const m = $('#mailTile'); m.hidden = false; m.href = 'mailto:' + C.email; $('#mailText').textContent = C.email.length > 18 ? 'Email me' : C.email; }
  let typeTimer = 0;
  function enterAbout() {
    const el = $('#termBody'); clearInterval(typeTimer);
    if (reduce) { el.innerHTML = termHTML; return; }
    let i = 0, out = '';
    typeTimer = setInterval(() => {
      for (let k = 0; k < 3 && i < termHTML.length; k++) {
        if (termHTML[i] === '<') { const j = termHTML.indexOf('>', i); out += termHTML.slice(i, j + 1); i = j + 1; } else { out += termHTML[i++]; }
      }
      el.innerHTML = out; if (i >= termHTML.length) clearInterval(typeTimer);
    }, 16);
  }
  function leaveAbout() { clearInterval(typeTimer); }
  function updateLocalTime() {
    const el = $('#localTime'); if (!el) return;
    try { el.textContent = new Intl.DateTimeFormat('en-GB', { timeZone: C.timezone || undefined, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()); }
    catch (e) { el.textContent = new Date().toTimeString().slice(0, 5); }
  }
  if (!C.timezone) $$('.tile')[0].hidden = true;

  /* =====================================================================
     CHANNELS: a mixing console. S = solo = the whole room switches to that channel's world
     ===================================================================== */
  const consoleEl = $('#console');
  const mtr = '<i></i>'.repeat(8);
  consoleEl.innerHTML = channels.map((c, i) => {
    const w = worlds[c.world];
    return '<div class="strip" data-i="' + i + '">' +
      '<span class="ch mono">CH ' + pad(i + 1) + '</span>' +
      '<button type="button" class="s-btn" aria-pressed="false" aria-label="Solo ' + esc(c.label) + '" title="Solo">S</button>' +
      '<div class="face"><img src="' + esc(c.icon || '') + '" alt=""><span class="lab">' + esc(c.label) + '</span><span class="meter">' + mtr + '</span></div>' +
      '<div class="body">' +
        '<div class="big"><img src="' + esc(c.icon || '') + '" alt=""><div><h3>' + esc(c.label) + '</h3><p class="handle mono">' + esc(c.handle || '') + '</p></div></div>' +
        '<p class="note">' + esc(c.note || '') + '</p>' +
        (c.embed ? '<div class="embed" data-embed="' + esc(c.embed) + '"></div>' : '<div class="spacer"><div class="eq">' + Array.from({ length: 28 }, (_, k) => '<i style="--k:' + (0.35 + ((k * 53 + i * 17) % 65) / 100).toFixed(2) + '"></i>').join('') + '</div></div>') +
        '<div class="row"><a class="btn solid" href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer"><span>Open ' + esc(c.label) + '</span><svg viewBox="0 0 24 24"><path d="M7 17L17 7M8 7h9v9"/></svg></a>' +
        (w ? '<span class="mono" style="color:var(--mute)">WORLD · ' + esc(w.name) + '</span>' : '') + '</div>' +
      '</div></div>';
  }).join('');
  const strips = $$('.strip', consoleEl), kick = strips.map((_, i) => 0.55 + ((i * 37) % 45) / 100);
  let soloIdx = -1, musicWasPlaying = false, pausedForEmbed = false;

  function setWorld(id) {
    const chip = $('#worldChip'), v = [$('#vidA'), $('#vidB')];
    setWorld.i = setWorld.i || 0;
    const w = id && worlds[id];
    if (!w) {
      document.body.classList.remove('has-world'); root.style.removeProperty('--accent'); accentCol = '243,240,234'; chip.hidden = true;
      v.forEach((x) => x.classList.remove('on')); setTimeout(() => { if (!document.body.classList.contains('has-world')) v.forEach((x) => x.pause()); }, 1100);
      return;
    }
    const nv = v[(setWorld.i + 1) % 2], ov = v[setWorld.i];
    setWorld.i = (setWorld.i + 1) % 2;
    nv.poster = w.poster || ''; nv.src = w.video; nv.load(); const p = nv.play(); if (p && p.catch) p.catch(() => {});
    nv.classList.add('on'); ov.classList.remove('on'); setTimeout(() => { if (!ov.classList.contains('on')) ov.pause(); }, 1100);
    document.body.classList.add('has-world');
    root.style.setProperty('--accent', w.accent || '#fff');
    const m = /^#?([0-9a-f]{6})$/i.exec(w.accent || ''); accentCol = m ? [0, 2, 4].map((k) => parseInt(m[1].substr(k, 2), 16)).join(',') : '243,240,234';
    chip.hidden = false; chip.textContent = w.name + ' ×'; chip.title = 'Back to the plain room';
  }
  $('#worldChip').addEventListener('click', () => unsolo());

  function solo(i) {
    if (i === soloIdx) { unsolo(); return; }
    const c = channels[i]; if (!c) return;
    // leaving a Kick embed: remove its player
    clearEmbeds();
    soloIdx = i; consoleEl.classList.add('has-solo');
    strips.forEach((s, k) => { s.classList.toggle('solo', k === i); s.classList.toggle('dim', k !== i); $('.s-btn', s).setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
    setWorld(c.world);
    const w = worlds[c.world];
    if (c.embed) { const box = $('.embed', strips[i]); box.innerHTML = '<iframe title="' + esc(c.label) + '" src="' + esc(c.embed) + '" allowfullscreen allow="autoplay; fullscreen"></iframe>'; if (playing && !A.paused) { pause(); pausedForEmbed = true; } }
    else if (w && w.tracks) { if (pausedForEmbed) { pausedForEmbed = false; playing = true; } switchQueue(w.tracks); if (!playing) { /* keep the visitor's choice: stay paused */ } }
  }
  function clearEmbeds() { $$('.embed', consoleEl).forEach((b) => { b.innerHTML = ''; }); }
  function unsolo() {
    if (soloIdx < 0) return;
    clearEmbeds(); soloIdx = -1; consoleEl.classList.remove('has-solo');
    strips.forEach((s) => { s.classList.remove('solo', 'dim'); $('.s-btn', s).setAttribute('aria-pressed', 'false'); });
    setWorld(null);
    switchQueue([lobbyTrack]);
    if (pausedForEmbed) { pausedForEmbed = false; play(); }
  }
  consoleEl.addEventListener('click', (e) => {
    const s = e.target.closest('.strip'); if (!s) return;
    if (e.target.closest('a')) return;
    const i = +s.dataset.i;
    if (e.target.closest('.s-btn')) { solo(i); return; }
    if (!s.classList.contains('solo') && !e.target.closest('.embed')) solo(i);
  });
  const meters = () => {
    const on = !A.paused && !muted;
    strips.forEach((s, k) => {
      if (s.classList.contains('solo')) return;
      const n = on ? Math.round(clamp(lvl * kick[k] * (0.8 + 0.2 * Math.sin(performance.now() / 160 + k))) * 8) : 0;
      $$('.meter i', s).forEach((el, j) => { const lit = (7 - j) < n; el.style.background = lit ? (j < 2 ? '#ff4d4d' : j < 4 ? '#ffd166' : 'var(--accent)') : ''; });
    });
  };

  /* =====================================================================
     REEL (shown only if there are photos that really load)
     ===================================================================== */
  (async () => {
    const ok = [];
    await Promise.all((C.reel || []).map((p, i) => new Promise((res) => { const im = new Image(); im.onload = () => { ok[i] = p; res(); }; im.onerror = res; im.src = p.src; })));
    const good = ok.filter(Boolean);
    if (!good.length) { const s = $('#s-reel'); if (s) s.remove(); return; }
    SCENES.push({ id: 'reel', label: 'Reel' });
    const reel = $('#reel');
    reel.innerHTML = good.map((p) => '<figure><img src="' + esc(p.src) + '" alt="' + esc(p.caption || '') + '" loading="lazy">' + (p.caption ? '<figcaption>' + esc(p.caption) + '</figcaption>' : '') + '</figure>').join('');
    const count = $('#reelCount'), upd = () => { const f = $$('figure', reel); const mid = reel.scrollLeft + reel.clientWidth / 2; let best = 0, d = 1e9; f.forEach((el, i) => { const dd = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid); if (dd < d) { d = dd; best = i; } }); count.textContent = 'CLIP ' + pad(best + 1) + ' / ' + pad(good.length); };
    reel.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true }); upd();
    if (live) buildDockKeep();
  })();
  function buildDockKeep() { const c = cur; buildDock(); $$('.sbtn').forEach((b) => b.classList.toggle('on', b.dataset.go === c)); }

  /* =====================================================================
     COMMAND PALETTE (Ctrl/Cmd + K, or "/")
     ===================================================================== */
  const pal = $('#palette'), palInput = $('#palInput'), palList = $('#palList');
  let palItems = [], palSel = 0;
  const commands = () => {
    const out = SCENES.map((s, i) => ({ t: 'Go to ' + s.label, k: 'Scene ' + (i + 1), run: () => setScene(s.id) }));
    channels.forEach((c, i) => {
      out.push({ t: 'Solo ' + c.label, k: 'Channel', run: () => { setScene('channels'); setTimeout(() => solo(i), 700); } });
      out.push({ t: 'Open ' + c.label + ' ↗', k: 'Link', run: () => window.open(c.url, '_blank', 'noopener') });
    });
    if (soloIdx >= 0) out.push({ t: 'Back to the plain room', k: 'World', run: unsolo });
    out.push({ t: muted ? 'Unmute' : 'Mute', k: 'Sound', run: toggleMute });
    out.push({ t: A.paused ? 'Play music' : 'Pause music', k: 'Sound', run: () => (A.paused ? play() : pause()) });
    out.push({ t: 'Toggle fullscreen', k: 'View', run: toggleFs });
    return out;
  };
  const renderPal = () => {
    const q = palInput.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    palItems = commands().filter((c) => q.every((w) => (c.t + ' ' + c.k).toLowerCase().includes(w)));
    palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
    palList.innerHTML = palItems.length ? palItems.map((c, i) => '<li role="option" class="' + (i === palSel ? 'sel' : '') + '" data-i="' + i + '"><span>' + esc(c.t) + '</span><small>' + esc(c.k) + '</small></li>').join('') : '<li>No match</li>';
    const s = $('.sel', palList); if (s) s.scrollIntoView({ block: 'nearest' });
  };
  const openPal = () => { if (!live) return; pal.hidden = false; palInput.value = ''; palSel = 0; renderPal(); palInput.focus(); };
  const closePal = () => { pal.hidden = true; };
  const runPal = (i) => { const c = palItems[i]; closePal(); if (c) c.run(); };
  palInput.addEventListener('input', () => { palSel = 0; renderPal(); });
  palList.addEventListener('click', (e) => { const li = e.target.closest('li[data-i]'); if (li) runPal(+li.dataset.i); });
  pal.addEventListener('mousedown', (e) => { if (e.target === pal) closePal(); });
  $('#paletteBtn').addEventListener('click', openPal);

  const toggleFs = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen(); } catch (e) { /* ignore */ } };
  $('#fsBtn').addEventListener('click', toggleFs);

  /* ---------- keyboard ---------- */
  window.addEventListener('keydown', (e) => {
    if (!live) return;
    if (!pal.hidden) {
      if (e.key === 'Escape') { closePal(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); palSel = Math.min(palItems.length - 1, palSel + 1); renderPal(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); palSel = Math.max(0, palSel - 1); renderPal(); }
      else if (e.key === 'Enter') { e.preventDefault(); runPal(palSel); }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPal(); return; }
    if (e.target.closest && e.target.closest('input,textarea')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '/') { e.preventDefault(); openPal(); }
    else if (/^[1-9]$/.test(e.key) && SCENES[+e.key - 1]) setScene(SCENES[+e.key - 1].id);
    else if (e.key.toLowerCase() === 'm') toggleMute();
    else if (e.key.toLowerCase() === 'f') toggleFs();
    else if (e.key === 'Escape') unsolo();
  });

  /* ---------- the stage follows the pointer with a soft light ---------- */
  const stage = $('#stage');
  stage.addEventListener('pointermove', (e) => { const r = stage.getBoundingClientRect(); stage.style.setProperty('--mx', (e.clientX - r.left) + 'px'); stage.style.setProperty('--my', (e.clientY - r.top) + 'px'); });

  /* ---------- init ---------- */
  applyVol(); showTrack();
  document.addEventListener('visibilitychange', () => { if (document.hidden && !A.paused) { /* music keeps playing, like a stream */ } });
})();
