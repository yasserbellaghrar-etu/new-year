/* ══════════════════════════════════════════════════════════════
   US: 2026 → 2027 · a little something for Wizzy, from Yuzi
   Vanilla JS only — no libraries, no trackers, no network calls.
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var docEl = document.documentElement;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function svgIcon(id, cls) {
    return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' aria-hidden="true"><use href="#' + id + '"></use></svg>';
  }
  function vibrate(ms) {
    if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.isActive)) {
      try { navigator.vibrate(ms); } catch (e) {}
    }
  }
  var unlocked = docEl.classList.contains('unlocked');
  var site = $('#site');
  var gate = $('#gate');
  var music = $('#music');
  var musicBtn = $('#musicBtn');
  var musicState = $('#musicState');
  var audio = $('#song');
  var siteStarted = false;

  /* ───────────────────────── 1 · THE GATE (passcode 1011) ───────────────────────── */
  var PASSCODE = '1011';
  var entered = '';
  var wrongTries = 0;
  var gateBusy = false;
  var codeEl = $('#code');
  var errEl = $('#gateError');
  var hintEl = $('#hint');
  var gateCard = gate ? $('.gate__card', gate) : null;
  var dots = $$('.code__dot');
  var dotTimer = null;

  function updateDots() {
    dots.forEach(function (d, i) { d.classList.toggle('is-filled', i < entered.length); });
    if (codeEl) codeEl.setAttribute('aria-label', entered.length + ' of 4 digits entered');
  }
  function setGateError(msg, ok) {
    if (!errEl) return;
    errEl.textContent = msg || '';
    errEl.classList.toggle('is-on', !!msg);
    errEl.classList.toggle('is-ok', !!ok);
  }
  function pressKey(key) {
    if (!gate || gateBusy || gate.classList.contains('is-ok')) return;
    if (key === 'clear') {
      entered = '';
    } else if (key === 'back') {
      entered = entered.slice(0, -1);
    } else if (/^\d$/.test(key) && entered.length < 4) {
      entered += key;
    }
    updateDots();
    if (entered.length < 4) {
      setGateError('');
      if (entered.length > 0 && wrongTries > 0) setGateError('');
      return;
    }
    checkCode();
  }
  function checkCode() {
    gateBusy = true;
    if (entered === PASSCODE) {
      gate.classList.add('is-ok');
      setGateError('there you are, Wizzy ♡', true);
      if (hintEl) hintEl.hidden = true;
      // the gate is deliberately not remembered: every visit starts at the passcode
      tryPlayMusic(true, true); // called inside the tap that unlocked it, so audio is allowed
      dotTimer = window.setTimeout(function () {
        finishUnlock(false);
      }, reduceMotion ? 60 : 900);
    } else {
      wrongTries++;
      gateBusy = true;
      if (gateCard) gateCard.classList.add('is-wrong');
      if (hintEl) hintEl.hidden = false;
      var msg = wrongTries === 1 ? 'not quite, my love. try again.'
        : wrongTries === 2 ? 'hmm, not that one, baby.'
        : 'still not it, Wizzy — the hint\'s for you.';
      setGateError(msg, false);
      window.setTimeout(function () {
        if (gateCard) gateCard.classList.remove('is-wrong');
        entered = '';
        updateDots();
        gateBusy = false;
      }, reduceMotion ? 80 : 520);
    }
  }

  var keypad = $('#keypad');
  if (keypad) {
    keypad.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('button[data-key]') : null;
      if (btn) pressKey(btn.getAttribute('data-key'));
    });
  }
  document.addEventListener('keydown', function (ev) {
    if (unlocked || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (/^\d$/.test(ev.key)) {
      ev.preventDefault();
      pressKey(ev.key);
    } else if (ev.key === 'Backspace') {
      ev.preventDefault();
      pressKey('back');
    } else if (ev.key === 'Escape' || ev.key === 'c' || ev.key === 'C') {
      pressKey('clear');
    }
  });

  function finishUnlock(initial) {
    unlocked = true;
    docEl.classList.add('unlocked');
    if (gate) gate.style.display = 'none';
    if (site) {
      site.removeAttribute('aria-hidden');
      try { site.inert = false; } catch (e) {}
    }
    document.body.classList.remove('is-locked');
    if (music) music.hidden = false;
    syncMusic();
    startSite();
    if (!initial) {
      docEl.scrollTop = 0;
      document.body.scrollTop = 0;
      window.scrollTo(0, 0);
    }
  }

  /* ───────────────────────── 2 · LIVE COUNTER ───────────────────────── */
  function updateCounter() {
    var now = new Date();
    var start = Date.UTC(2023, 10, 10); // 10 November 2023
    var today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    var days = Math.max(0, Math.round((today - start) / 86400000));
    $$('.counter__num').forEach(function (el) {
      el.textContent = days.toLocaleString('en-US');
    });
  }
  updateCounter();
  window.setInterval(updateCounter, 60000);

  /* ───────────────────────── 3 · SCROLL REVEALS ───────────────────────── */
  function startReveals() {
    var els = $$('.reveal');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    $$('.hero .reveal').forEach(function (el, i) {
      el.style.transitionDelay = (i * 90) + 'ms';
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -7% 0px' });
    els.forEach(function (el) {
      if (el.classList.contains('is-in')) return;
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95 && r.bottom > 0) el.classList.add('is-in');
      io.observe(el);
    });
  }

  /* ───────────────────────── 4 · MONTH NOTES ───────────────────────── */
  $$('.note__closed').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var note = btn.closest('.note');
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!note || !panel) return;
      note.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
      panel.setAttribute('tabindex', '-1');
      try { panel.focus({ preventScroll: true }); } catch (e) { panel.focus(); }
      vibrate(8);
      window.setTimeout(function () {
        var r = panel.getBoundingClientRect();
        if (r.bottom > window.innerHeight - 16 || r.top < 12) {
          try { panel.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }); }
          catch (e) { panel.scrollIntoView(); }
        }
      }, 120);
    });
  });

  /* ───────────────────────── 5 · FLIP CARDS ───────────────────────── */
  $$('.flip').forEach(function (card) {
    card.addEventListener('click', function () {
      var flipped = card.classList.toggle('is-flipped');
      card.setAttribute('aria-pressed', flipped ? 'true' : 'false');
      vibrate(6);
    });
  });

  /* ───────────────────────── 6 · TAP HEART ───────────────────────── */
  var heartStage = $('#heartStage');
  var heartBtn = $('#heartBtn');
  var heartMsg = $('#heartMsg');
  if (heartStage && heartBtn && heartMsg) {
    var HEART_MSGS = [
      'Happy New Year, my Wizzy ♡',
      '2026 was my favorite year because of you.',
      "Here's to more shawarma dates in 2027, baby.",
      "You're my favorite person in every single room.",
      "One more year of you? Easiest yes of my life.",
      "I'd find you in every year, in every lifetime.",
      'I still get butterflies when your name pops up on my phone.',
      "Okay, okay — I love you more than shawarma. (Don't tell shawarma.)"
    ];
    var heartTaps = 0, msgIdx = 0, swapTimer = null;
    var burstLayer = document.createElement('div');
    burstLayer.className = 'burst-layer';
    heartStage.appendChild(burstLayer);

    var spawnBurst = function (x, y, count) {
      var kinds = [
        { id: 'heart', color: '#8E1B33' },
        { id: 'heart', color: '#7A1B32' },
        { id: 'flower', color: '#E7A3AE' },
        { id: 'sparkle', color: '#D4AF37' },
        { id: 'star', color: '#F2D27A' },
        { id: 'heart', color: '#5C1226' }
      ];
      for (var i = 0; i < count; i++) {
        var k = kinds[Math.floor(Math.random() * kinds.length)];
        var angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
        var dist = 56 + Math.random() * 92;
        var size = 13 + Math.random() * 15;
        var el = document.createElement('span');
        el.className = 'burst-item';
        el.style.left = x + 'px';
        el.style.top = y + 'px';
        el.style.width = size + 'px';
        el.style.height = size + 'px';
        el.style.color = k.color;
        el.style.setProperty('--tx', (Math.cos(angle) * dist).toFixed(1) + 'px');
        el.style.setProperty('--ty', (Math.sin(angle) * dist - 18).toFixed(1) + 'px');
        el.style.setProperty('--rot', (Math.random() * 140 - 70).toFixed(0) + 'deg');
        el.style.setProperty('--sc', (0.75 + Math.random() * 0.7).toFixed(2));
        el.innerHTML = svgIcon(k.id);
        el.addEventListener('animationend', function () { this.remove(); });
        burstLayer.appendChild(el);
      }
    };

    heartBtn.addEventListener('animationend', function (e) {
      if (e.target === heartBtn && e.animationName === 'heartTap') heartBtn.classList.remove('is-tapped');
    });

    heartBtn.addEventListener('click', function () {
      heartTaps++;
      heartBtn.classList.remove('is-tapped');
      void heartBtn.offsetWidth;
      heartBtn.classList.add('is-tapped');
      var text;
      if (heartTaps % 10 === 0) {
        text = HEART_MSGS[7];
      } else {
        text = HEART_MSGS[msgIdx % 7];
        msgIdx++;
      }
      if (heartMsg.textContent !== text) {
        heartMsg.classList.add('is-swapping');
        window.clearTimeout(swapTimer);
        swapTimer = window.setTimeout(function () {
          heartMsg.textContent = text;
          heartMsg.classList.remove('is-swapping');
        }, reduceMotion ? 0 : 190);
      }
      var sr = heartStage.getBoundingClientRect();
      var br = heartBtn.getBoundingClientRect();
      var cx = br.left - sr.left + br.width / 2;
      var cy = br.top - sr.top + br.height / 2;
      spawnBurst(cx, cy, reduceMotion ? 9 : 16);
      if (!reduceMotion) spawnBurst(cx, cy, 6);
      vibrate(12);
    });
  }

  /* ───────────────────────── 7 · LETTER ENVELOPE ───────────────────────── */
  var letterEnv = $('#letterEnv');
  var letterStage = $('.letter-stage');
  var letterSheet = $('#letterSheet');
  var letterPage = $('#letterPage');
  if (letterEnv && letterStage && letterSheet) {
    var letterStarted = false;
    var unrollMs = reduceMotion ? 420 : 1650;
    var finishUnfold = function () {
      if (letterSheet.classList.contains('is-unfolded')) return;
      letterSheet.style.height = '';
      letterSheet.style.transition = '';
      letterSheet.classList.remove('is-unfolding');
      letterSheet.classList.add('is-unfolded');
    };
    letterSheet.addEventListener('transitionend', function (ev) {
      if (ev.target === letterSheet && ev.propertyName === 'height') finishUnfold();
    });
    letterEnv.addEventListener('click', function () {
      if (letterStarted) return;
      letterStarted = true;
      letterEnv.classList.add('is-open');
      letterEnv.setAttribute('aria-expanded', 'true');
      vibrate(12);

      /* slow version: seal breaks, flap opens, letter rises, envelope fades, sheet unrolls */
      var leaveAt = reduceMotion ? 360 : 1400;
      var sheetAt = reduceMotion ? 600 : 1740;
      window.setTimeout(function () {
        letterStage.classList.add('is-leaving');
      }, leaveAt);

      window.setTimeout(function () {
        letterStage.classList.add('is-open');
        letterSheet.hidden = false;
        letterSheet.setAttribute('tabindex', '-1');
        letterSheet.classList.remove('is-in', 'is-unfolded');
        letterSheet.classList.add('is-unfolding');

        /* measure the whole letter at full height */
        letterSheet.style.transition = 'none';
        letterSheet.style.height = 'auto';
        var sheetRect = letterSheet.getBoundingClientRect();
        var fullH = Math.ceil(sheetRect.height);
        var paragraphs = letterPage ? Array.prototype.slice.call(letterPage.children) : [];
        var inkPos = paragraphs.map(function (p) {
          return p.getBoundingClientRect().top - sheetRect.top;
        });

        /* each paragraph "writes itself in" just before the unrolling edge reaches it */
        paragraphs.forEach(function (p, i) {
          var delay;
          if (reduceMotion) {
            delay = 40 + i * 26;
          } else {
            delay = 110 + (inkPos[i] / fullH) * unrollMs * 0.82;
          }
          p.style.transitionDelay = Math.round(delay) + 'ms';
        });

        /* fold the sheet shut, then let it unroll */
        letterSheet.style.height = '0px';
        void letterSheet.offsetHeight;
        letterSheet.style.transition = 'height ' + unrollMs + 'ms cubic-bezier(.22,.72,.22,1)';
        letterSheet.style.height = fullH + 'px';
        window.requestAnimationFrame(function () {
          letterSheet.classList.add('is-in');
        });
        window.setTimeout(finishUnfold, unrollMs + 180);

        try { letterSheet.focus({ preventScroll: true }); } catch (e) { letterSheet.focus(); }
        var top = letterSheet.getBoundingClientRect().top + window.pageYOffset - 14;
        try { window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' }); }
        catch (e) { window.scrollTo(0, top); }
      }, sheetAt);
    });
  }

  /* ───────────────────────── 8 · FINALE REVEAL + CONFETTI ───────────────────────── */
  var finale = $('#finale');
  var lastBtn = $('#lastBtn');
  var finaleReveal = $('#finaleReveal');
  var confettiHost = $('#finaleConfetti');
  if (lastBtn && finaleReveal) {
    lastBtn.addEventListener('click', function () {
      finaleReveal.hidden = false;
      finaleReveal.classList.add('is-in');
      lastBtn.disabled = true;
      lastBtn.setAttribute('aria-expanded', 'true');
      lastBtn.textContent = 'Happy New Year, my Wizzy ♡';
      vibrate(18);

      if (!reduceMotion && finale && confettiHost) {
        var cols = ['#D4AF37', '#E87A90', '#FFE8EC', '#F4D58A', '#FFB3C2', '#B9516A'];
        var rect = finale.getBoundingClientRect();
        for (var i = 0; i < 56; i++) {
          var c = document.createElement('span');
          c.className = 'finale-confetti';
          c.style.background = cols[Math.floor(Math.random() * cols.length)];
          c.style.width = (5 + Math.random() * 7) + 'px';
          c.style.height = (8 + Math.random() * 9) + 'px';
          c.style.borderRadius = Math.random() < 0.4 ? '50%' : '2px';
          c.style.setProperty('--x', (Math.random() * Math.max(rect.width, 300)).toFixed(0) + 'px');
          c.style.setProperty('--dx', (Math.random() * 170 - 85).toFixed(0) + 'px');
          c.style.setProperty('--fall', (rect.height * (0.75 + Math.random() * 0.35)).toFixed(0) + 'px');
          c.style.setProperty('--dur', (2 + Math.random() * 1.3).toFixed(2) + 's');
          c.style.setProperty('--delay', (Math.random() * 0.35).toFixed(2) + 's');
          c.style.setProperty('--spin', (Math.random() * 900 - 450).toFixed(0) + 'deg');
          c.addEventListener('animationend', function () { this.remove(); });
          confettiHost.appendChild(c);
        }
      }
      window.setTimeout(function () {
        var r = finaleReveal.getBoundingClientRect();
        if (r.bottom > window.innerHeight) {
          try { finaleReveal.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' }); }
          catch (e) {}
        }
      }, 140);
    });
  }

  /* ───────────────────────── 9 · TAP-ONLY CANVAS FIREWORKS ───────────────────────── */
  function initFireworks() {
    var finaleSec = $('#finale');
    var canvas = $('#fwCanvas');
    var fwBtn = $('#fwBtn');
    if (!finaleSec || !canvas || !fwBtn || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var FW = 0, FH = 0, DPR = 1, parts = [], raf = null;
    var FW_COLORS = ['#D4AF37', '#E87A90', '#FFE8EC', '#F4D58A', '#FFB3C2', '#F2C6D0'];

    function sizeCanvas() {
      var r = finaleSec.getBoundingClientRect();
      FW = Math.max(1, r.width);
      FH = Math.max(1, r.height);
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(FW * DPR);
      canvas.height = Math.round(FH * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, FW, FH);
    }
    sizeCanvas();
    window.addEventListener('resize', function () {
      parts = [];
      sizeCanvas();
    });

    function burst(x, y, n) {
      if (reduceMotion) n = Math.max(10, Math.round(n * 0.35));
      for (var i = 0; i < n; i++) {
        var a = (Math.PI * 2 * i) / n + Math.random() * 0.28;
        var sp = 1.5 + Math.random() * 3.6;
        parts.push({
          x: x, y: y, px: x, py: y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life: 1, decay: 0.0085 + Math.random() * 0.0085,
          color: FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)],
          size: 1.5 + Math.random() * 2.1,
          trail: !reduceMotion && Math.random() < 0.55
        });
      }
      if (!raf) raf = window.requestAnimationFrame(loop);
    }

    function loop() {
      ctx.clearRect(0, 0, FW, FH);
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.px = p.x; p.py = p.y;
        p.x += p.vx; p.y += p.vy;
        p.vy += 0.03; p.vx *= 0.985; p.vy *= 0.985;
        p.life -= p.decay;
        if (p.life <= 0 || p.x < -40 || p.x > FW + 40 || p.y > FH + 40) { parts.splice(i, 1); continue; }
        var alpha = Math.max(p.life, 0);
        var rad = p.size * (0.35 + p.life * 0.85);
        ctx.fillStyle = p.color;
        /* soft halo */
        ctx.globalAlpha = alpha * 0.13;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad * 3, 0, Math.PI * 2);
        ctx.fill();
        /* comet trail */
        if (p.trail) {
          ctx.globalAlpha = alpha * 0.5;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1, rad * 0.75);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.px - p.vx * 1.4, p.py - p.vy * 1.4);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
        /* bright core */
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (parts.length) {
        raf = window.requestAnimationFrame(loop);
      } else {
        raf = null;
        ctx.clearRect(0, 0, FW, FH);
      }
    }

    fwBtn.addEventListener('click', function () {
      if (!FW || !FH) sizeCanvas();
      var spots = [
        [FW * (0.16 + Math.random() * 0.1), FH * (0.16 + Math.random() * 0.1), 56, 0],
        [FW * (0.66 + Math.random() * 0.16), FH * (0.14 + Math.random() * 0.12), 60, 180],
        [FW * (0.4 + Math.random() * 0.2), FH * (0.1 + Math.random() * 0.08), 52, 360],
        [FW * (0.24 + Math.random() * 0.1), FH * (0.34 + Math.random() * 0.08), 44, 540],
        [FW * (0.64 + Math.random() * 0.14), FH * (0.32 + Math.random() * 0.08), 46, 710]
      ];
      spots.forEach(function (s) {
        if (!s[3]) burst(s[0], s[1], s[2]);
        else window.setTimeout(function () { burst(s[0], s[1], s[2]); }, s[3]);
      });
      vibrate(10);
    });
  }

  /* ───────────────────────── 10 · AMBIENT SPARKLES + PETALS ───────────────────────── */
  function initAmbient() {
    var ambient = $('#ambient');
    if (!ambient || reduceMotion || ambient.childElementCount) return;
    var frag = document.createDocumentFragment();
    var i, el, w;
    for (i = 0; i < 15; i++) {
      el = document.createElement('span');
      el.className = 'ambient__item ambient__spark';
      w = (i % 4 === 0 ? 11 : 7) + Math.random() * 6;
      el.style.left = (3 + Math.random() * 94) + '%';
      el.style.top = (4 + Math.random() * 90) + '%';
      el.style.width = w + 'px';
      el.style.height = w + 'px';
      el.style.color = i % 3 === 0 ? '#C4536A' : '#D4AF37';
      el.style.setProperty('--dur', (3 + Math.random() * 3.4).toFixed(2) + 's');
      el.style.setProperty('--delay', (-Math.random() * 6).toFixed(2) + 's');
      el.style.setProperty('--op', (0.35 + Math.random() * 0.35).toFixed(2));
      el.innerHTML = svgIcon('sparkle');
      frag.appendChild(el);
    }
    for (i = 0; i < 9; i++) {
      el = document.createElement('span');
      el.className = 'ambient__item ambient__petal';
      w = 9 + Math.random() * 8;
      el.style.left = (2 + Math.random() * 92) + '%';
      el.style.width = w + 'px';
      el.style.height = (w * 1.32).toFixed(1) + 'px';
      el.style.opacity = (0.4 + Math.random() * 0.35).toFixed(2);
      el.style.setProperty('--dur', (11 + Math.random() * 8).toFixed(2) + 's');
      el.style.setProperty('--delay', (-Math.random() * 18).toFixed(2) + 's');
      el.style.setProperty('--drift', (Math.random() * 90 - 45).toFixed(0) + 'px');
      el.style.setProperty('--rot', (Math.random() * 240 + 150).toFixed(0) + 'deg');
      frag.appendChild(el);
    }
    ambient.appendChild(frag);
    document.addEventListener('visibilitychange', function () {
      ambient.classList.toggle('is-paused', document.hidden);
    });
  }

  /* ───────────────────────── 11 · FINGER / POINTER / SCROLL TRAIL ───────────────────────── */
  function initTrail() {
    var trail = $('#trail');
    if (!trail) return;
    var lastAt = 0, lastX = 0, lastY = 0, lastKind = -1;
    var lastPointerAt = 0, lastScrollAt = 0;
    var minGap = reduceMotion ? 92 : 46;
    var kinds = [
      { id: 'flower', color: '#B8405A' },
      { id: 'heart', color: '#8E1B33' },
      { id: 'sparkle', color: '#D4AF37' },
      { id: 'heart', color: '#B8405A' }
    ];

    function spawn(x, y, size) {
      var k = Math.floor(Math.random() * kinds.length);
      if (k === lastKind && Math.random() < 0.6) k = (k + 1) % kinds.length;
      lastKind = k;
      var item = document.createElement('span');
      item.className = 'trail__item';
      item.setAttribute('aria-hidden', 'true');
      item.style.left = x.toFixed(0) + 'px';
      item.style.top = y.toFixed(0) + 'px';
      item.style.width = size.toFixed(1) + 'px';
      item.style.height = size.toFixed(1) + 'px';
      item.style.color = kinds[k].color;
      item.style.setProperty('--dx', (Math.random() * 28 - 18).toFixed(0) + 'px');
      item.style.setProperty('--r', (Math.random() * 54 - 27).toFixed(0) + 'deg');
      item.innerHTML = svgIcon(kinds[k].id);
      item.addEventListener('animationend', function () { this.remove(); });
      trail.appendChild(item);
      while (trail.childElementCount > 30) trail.removeChild(trail.firstElementChild);
    }

    function spawnNear(x, y) {
      var now = performance.now();
      var gap = now - lastAt;
      if (gap < minGap) return;
      var dx = x - lastX, dy = y - lastY;
      if (gap < 220 && dx * dx + dy * dy < 12 * 12) return;
      lastAt = now; lastX = x; lastY = y; lastPointerAt = now;
      spawn(x, y, 11 + Math.random() * 10);
    }

    /* mouse / trackpad / pen */
    window.addEventListener('pointermove', function (ev) {
      if (ev.pointerType === 'touch') return;
      spawnNear(ev.clientX, ev.clientY);
    }, { passive: true });

    /* iPhone Safari does not fire pointermove while a finger scrolls the page — touchmove does */
    window.addEventListener('touchmove', function (ev) {
      var t = ev.touches && ev.touches[0];
      if (t) spawnNear(t.clientX, t.clientY);
    }, { passive: true });

    /* and a few little sparkles drift up while the page itself scrolls (wheel, keys, scrollbar) */
    var lastScrollY = window.pageYOffset || 0;
    window.addEventListener('scroll', function () {
      var now = performance.now();
      var y = window.pageYOffset || 0;
      if (now - lastPointerAt < 150) { lastScrollY = y; return; }
      if (now - lastScrollAt < (reduceMotion ? 150 : 78)) return;
      if (Math.abs(y - lastScrollY) < 10) return;
      lastScrollAt = now; lastScrollY = y;
      var vw = window.innerWidth || 360;
      var vh = window.innerHeight || 640;
      var leftSide = Math.random() < 0.5;
      var x = leftSide ? vw * (0.05 + Math.random() * 0.16) : vw * (0.79 + Math.random() * 0.16);
      var yy = vh * (0.58 + Math.random() * 0.26);
      spawn(x, yy, 8 + Math.random() * 6);
    }, { passive: true });
  }

  /* ───────────────────────── 12 · MUSIC ("Softcore" at 35%) ───────────────────────── */
  var musicTried = false;
  var userPaused = false;
  var wasPlayingBeforeHide = false;

  function musicPlaying() {
    return !!(audio && !audio.paused && !audio.ended);
  }
  function syncMusic() {
    if (!musicBtn) return;
    var playing = musicPlaying();
    musicBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    musicBtn.setAttribute('aria-label', playing ? 'Pause Softcore' : 'Play Softcore');
    if (musicState) {
      musicState.textContent = playing ? 'now playing' : (userPaused ? 'paused · tap to play' : 'tap to play');
    }
  }
  function tryPlayMusic(force, fromGate) {
    if (!audio || (!unlocked && !fromGate)) return;
    if (userPaused && !force) return;
    musicTried = true;
    try {
      var p = audio.play();
      if (p && typeof p.then === 'function') {
        p.catch(function () { syncMusic(); });
      }
    } catch (e) {}
    syncMusic();
  }
  if (audio) {
    audio.volume = 0.35;
    audio.loop = true;
    audio.addEventListener('play', syncMusic);
    audio.addEventListener('playing', syncMusic);
    audio.addEventListener('pause', syncMusic);
    audio.addEventListener('ended', syncMusic);
  }
  if (musicBtn) {
    musicBtn.addEventListener('click', function () {
      if (musicPlaying()) {
        userPaused = true;
        audio.pause();
      } else {
        userPaused = false;
        tryPlayMusic(true);
      }
      syncMusic();
    });
  }
  document.addEventListener('pointerdown', function (ev) {
    if (!unlocked || musicPlaying() || userPaused) return;
    var t = ev.target;
    if (t && t.closest && t.closest('#musicBtn')) return;
    tryPlayMusic(true);
  }, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (musicPlaying()) {
        wasPlayingBeforeHide = true;
        audio.pause();
      }
    } else if (wasPlayingBeforeHide && !userPaused) {
      wasPlayingBeforeHide = false;
      tryPlayMusic(true);
    }
  });

  /* ───────────────────────── 13 · START ───────────────────────── */
  function startSite() {
    if (siteStarted) return;
    siteStarted = true;
    if (site) {
      site.removeAttribute('aria-hidden');
      try { site.inert = false; } catch (e) {}
    }
    startReveals();
    initAmbient();
    initTrail();
    initFireworks();
  }

  if (unlocked) {
    finishUnlock(true);
  } else {
    if (site) { try { site.inert = true; } catch (e) {} }
    syncMusic();
  }
  updateDots();
})();
