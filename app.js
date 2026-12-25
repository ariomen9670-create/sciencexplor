/* ScienceXplor — Orbital carousel, WebGL particle field, and synchronized explorer state */
(function () {
  'use strict';

  var STORAGE_KEY = 'sciencexplor_completed_modules_v1';
  var SPEED_PX_PER_SEC = 42;
  var CLICK_THRESHOLD_PX = 6;

  var reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mobileQuery = window.matchMedia('(max-width: 820px)');

  var state = {
    paused: reduceMotionQuery.matches,
    category: 'All',
    query: '',
    offset: 0,
    targetOffsetDelta: 0,
    vel: 0,
    smoothVel: 0,
    autoOffset: 0,
    pointerX: 0,
    pointerY: 0,
    particleTime: 0,
    lastFrameMs: null,
    drag: null,
    lastDragMoved: 0,
    hoverPaused: false,
    rafId: null,
  };

  function setState(patch) {
    state = Object.assign({}, state, patch);
  }

  var viewport = document.querySelector('.cards-viewport');
  var carouselCards = Array.prototype.slice.call(document.querySelectorAll('.card'));
  var directoryTiles = Array.prototype.slice.call(document.querySelectorAll('.topic-tile'));
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
  var navFilterLinks = Array.prototype.slice.call(document.querySelectorAll('[data-nav-filter]'));
  var toggleMotionBtn = document.getElementById('motion-toggle');
  var prevBtn = document.getElementById('carousel-prev');
  var nextBtn = document.getElementById('carousel-next');
  var carouselLiveEl = document.getElementById('carousel-live');
  var searchInput = document.getElementById('topic-search');
  var resultsCountEl = document.getElementById('results-count');
  var activeFilterLabelEl = document.getElementById('active-filter-label');
  var emptyStateEl = document.getElementById('empty-state');
  var resetFiltersBtn = document.getElementById('reset-filters');
  var completedCountEl = document.getElementById('completed-count');
  var particleCanvas = document.getElementById('sciencexplor-particles');
  var menuToggleBtn = document.getElementById('menu-toggle');
  var mobileDrawer = document.getElementById('mobile-drawer');

  var totalCards = carouselCards.length;
  var animClock = Element.prototype.animate
    ? document.documentElement.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 1e9 })
    : null;

  function currentTimeMs() {
    return animClock ? animClock.currentTime || 0 : performance.now();
  }

  function loadCompletedIds() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function renderCompletionBadges() {
    var completedSet = new Set(loadCompletedIds().map(String));

    directoryTiles.forEach(function (tile) {
      var id = tile.getAttribute('data-topic-id');
      var media = tile.querySelector('.tile-media');
      if (!media) return;
      var existing = media.querySelector('.tile-complete-badge');
      if (completedSet.has(id)) {
        if (!existing) {
          var badge = document.createElement('span');
          badge.className = 'tile-complete-badge';
          badge.textContent = 'Completed';
          media.appendChild(badge);
        }
      } else if (existing) {
        existing.remove();
      }
    });

    if (completedCountEl) {
      var validDone = directoryTiles.filter(function (tile) {
        return completedSet.has(tile.getAttribute('data-topic-id'));
      }).length;
      completedCountEl.textContent = validDone + ' / ' + directoryTiles.length;
    }
  }

  function buildRoundedQuadPath(points, radius) {
    var d = '';
    var count = points.length;
    for (var i = 0; i < count; i++) {
      var curr = points[i];
      var prev = points[(i + count - 1) % count];
      var next = points[(i + 1) % count];
      var lenPrev = Math.hypot(prev[0] - curr[0], prev[1] - curr[1]);
      var lenNext = Math.hypot(next[0] - curr[0], next[1] - curr[1]);
      if (lenPrev === 0 || lenNext === 0) return 'none';
      var k = Math.min(radius, lenPrev / 2, lenNext / 2);
      var p1x = curr[0] + ((prev[0] - curr[0]) / lenPrev) * k;
      var p1y = curr[1] + ((prev[1] - curr[1]) / lenPrev) * k;
      var p2x = curr[0] + ((next[0] - curr[0]) / lenNext) * k;
      var p2y = curr[1] + ((next[1] - curr[1]) / lenNext) * k;
      d +=
        (i ? 'L' : 'M') +
        p1x.toFixed(1) + ' ' + p1y.toFixed(1) +
        'Q' + curr[0].toFixed(1) + ' ' + curr[1].toFixed(1) + ' ' +
        p2x.toFixed(1) + ' ' + p2y.toFixed(1);
    }
    return 'path("' + d + 'Z")';
  }

  function createSeededRng(initialSeed) {
    var seed = initialSeed >>> 0;
    return function () {
      seed = (seed + 0x6d2b79f5) >>> 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function compileShader(gl, type, source) {
    var shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createWebGLRenderer(canvas, gl, rng) {
    var count = 180;
    var vsSrc = [
      'attribute vec4 aSeed;',
      'attribute vec2 aMeta;',
      'uniform float uTime;',
      'uniform vec2 uPointer;',
      'uniform float uVel;',
      'uniform float uRatio;',
      'varying float vAlpha;',
      'varying float vColorIdx;',
      'void main() {',
      '  float ang = aSeed.x + uTime * aSeed.z;',
      '  vec2 p = vec2(cos(ang) * aSeed.y * 1.18, sin(ang) * aSeed.y * 0.78);',
      '  p.x -= uVel * 0.00042 * aMeta.x;',
      '  p.x = mod(p.x + 1.32, 2.64) - 1.32;',
      '  p += uPointer * (0.025 + 0.04 * aMeta.x);',
      '  gl_Position = vec4(p, 0.0, 1.0);',
      '  gl_PointSize = (aSeed.w * 0.96) * (0.72 + aMeta.x * 0.78) * uRatio;',
      '  vAlpha = 0.16 + 0.34 * aMeta.x;',
      '  vColorIdx = aMeta.y;',
      '}',
    ].join('\n');

    var fsSrc = [
      'precision mediump float;',
      'varying float vAlpha;',
      'varying float vColorIdx;',
      'void main() {',
      '  vec2 c = gl_PointCoord - vec2(0.5);',
      '  float d = length(c);',
      '  if (d > 0.5) discard;',
      '  float soft = smoothstep(0.5, 0.05, d);',
      '  vec3 starWhite = vec3(0.886, 0.918, 0.961);',
      '  vec3 iceCyan = vec3(0.220, 0.741, 0.973);',
      '  vec3 solarGold = vec3(0.961, 0.651, 0.137);',
      '  vec3 col = vColorIdx < 0.5 ? starWhite : (vColorIdx < 1.5 ? iceCyan : solarGold);',
      '  gl_FragColor = vec4(col, soft * vAlpha);',
      '}',
    ].join('\n');

    var vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    var fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }

    var program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return null;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return null;
    }

    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    var seeds = new Float32Array(count * 4);
    var meta = new Float32Array(count * 2);
    for (var i = 0; i < count; i++) {
      seeds[i * 4] = rng() * Math.PI * 2;
      seeds[i * 4 + 1] = 0.16 + rng() * 0.96;
      seeds[i * 4 + 2] = (rng() < 0.25 ? -1 : 1) * (0.02 + rng() * 0.07);
      seeds[i * 4 + 3] = 1.9 + rng() * 3.8;
      var pick = rng();
      meta[i * 2] = 0.2 + rng() * 0.8;
      meta[i * 2 + 1] = pick < 0.62 ? 0 : pick < 0.84 ? 1 : 2;
    }

    var seedBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    var locSeed = gl.getAttribLocation(program, 'aSeed');
    gl.enableVertexAttribArray(locSeed);
    gl.vertexAttribPointer(locSeed, 4, gl.FLOAT, false, 0, 0);

    var metaBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
    gl.bufferData(gl.ARRAY_BUFFER, meta, gl.STATIC_DRAW);
    var locMeta = gl.getAttribLocation(program, 'aMeta');
    gl.enableVertexAttribArray(locMeta);
    gl.vertexAttribPointer(locMeta, 2, gl.FLOAT, false, 0, 0);

    var uTime = gl.getUniformLocation(program, 'uTime');
    var uPointer = gl.getUniformLocation(program, 'uPointer');
    var uVel = gl.getUniformLocation(program, 'uVel');
    var uRatio = gl.getUniformLocation(program, 'uRatio');

    return function renderWebGL(timeSec, px, py, dragVel) {
      if (gl.isContextLost()) return;
      var dpr = Math.min(1.5, window.devicePixelRatio || 1);
      var w = Math.floor(window.innerWidth * dpr);
      var h = Math.floor(window.innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uTime, timeSec);
      gl.uniform2f(uPointer, px, -py);
      gl.uniform1f(uVel, dragVel);
      gl.uniform1f(uRatio, dpr);
      gl.drawArrays(gl.POINTS, 0, count);
    };
  }

  function createCanvas2DRenderer(canvas, rng) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return function () {};
    var pts = [];
    for (var i = 0; i < 84; i++) {
      var pick = rng();
      pts.push({
        a: rng() * Math.PI * 2,
        r: 0.14 + rng() * 0.48,
        s: (rng() < 0.25 ? -1 : 1) * (0.02 + rng() * 0.06),
        sz: 1.0 + rng() * 1.9,
        color: pick < 0.65
          ? 'rgba(226, 232, 240, 0.28)'
          : pick < 0.85
            ? 'rgba(56, 189, 248, 0.26)'
            : 'rgba(245, 166, 35, 0.24)',
      });
    }

    return function render2D(timeSec, px, py) {
      var dpr = Math.min(1.5, window.devicePixelRatio || 1);
      var w = window.innerWidth;
      var h = window.innerHeight;
      var bw = Math.floor(w * dpr);
      var bh = Math.floor(h * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      pts.forEach(function (pt) {
        var ang = pt.a + timeSec * pt.s;
        var x = w * 0.5 + Math.cos(ang) * w * pt.r + px * 16;
        var y = h * 0.5 + Math.sin(ang) * h * pt.r * 0.72 + py * 16;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(x, y, pt.sz, 0, Math.PI * 2);
        ctx.fill();
      });
    };
  }

  function createParticleRenderer(canvas) {
    if (!canvas) return function () {};
    var rng = createSeededRng(20261225);
    var gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
    if (gl) {
      var glRenderer = createWebGLRenderer(canvas, gl, rng);
      if (glRenderer) {
        canvas.addEventListener('webglcontextlost', function (e) {
          e.preventDefault();
          renderParticles = createCanvas2DRenderer(canvas, createSeededRng(20261225));
        });
        return glRenderer;
      }
    }
    return createCanvas2DRenderer(canvas, rng);
  }

  var renderParticles = createParticleRenderer(particleCanvas);

  function getCarouselMetrics(rect) {
    var isMobile = mobileQuery.matches;
    var u = Math.min(isMobile ? rect.width / 560 : rect.width / 1440, Math.max(0.54, rect.height / 435));
    var pitch = (isMobile ? 310 : 386) * u;
    return {
      isMobile: isMobile,
      u: u,
      cx: rect.width / 2,
      cy: rect.height / 2,
      span: 720 * u,
      pitch: pitch,
      loopLen: pitch * totalCards,
    };
  }

  function nextPhysicsState(dt, u) {
    var offset = state.offset;
    var targetOffsetDelta = state.targetOffsetDelta;
    var vel = state.vel;
    var autoOffset = state.autoOffset;
    var particleTime = state.particleTime;

    if (!state.drag) {
      if (Math.abs(targetOffsetDelta) > 0.5) {
        var deltaStep = targetOffsetDelta * (1 - Math.exp(-8.5 * dt));
        offset += deltaStep;
        targetOffsetDelta -= deltaStep;
      } else {
        offset += targetOffsetDelta;
        targetOffsetDelta = 0;
      }

      if (Math.abs(vel) > 1) {
        offset += vel * dt;
        vel *= Math.pow(0.05, dt);
      } else {
        vel = 0;
      }
    }

    if (!state.paused && !state.hoverPaused) {
      autoOffset += SPEED_PX_PER_SEC * u * dt;
      particleTime += dt;
    }

    var smoothVel = state.smoothVel + (vel - state.smoothVel) * (1 - Math.exp(-5.5 * dt));
    return {
      offset: offset,
      targetOffsetDelta: targetOffsetDelta,
      vel: vel,
      smoothVel: smoothVel,
      autoOffset: autoOffset,
      particleTime: particleTime,
    };
  }

  function isAnimating() {
    if (!state.paused && !state.hoverPaused) return true;
    if (state.drag) return true;
    return Math.abs(state.vel) > 1 || Math.abs(state.targetOffsetDelta) > 0.5 || Math.abs(state.smoothVel) > 0.5;
  }

  function drawCards(rect, metrics) {
    var scrollPos = state.offset + state.autoOffset;
    var cardHeightAt = function (px) {
      var q = Math.min(1.22, Math.abs(px - metrics.cx) / metrics.span);
      return (304 + 66 * Math.pow(q, 2.3)) * metrics.u;
    };

    var closestIdx = 0;
    var closestDist = Infinity;

    for (var i = 0; i < totalCards; i++) {
      var wrapOrigin = Math.min(metrics.pitch * 3.2, metrics.loopLen / 2);
      var xl0 = (((i * metrics.pitch - scrollPos) % metrics.loopLen) + metrics.loopLen) % metrics.loopLen - wrapOrigin;
      var tt = xl0 - metrics.cx;
      var x = metrics.cx + tt * (1 + 0.068 * (tt / metrics.span) * (tt / metrics.span));
      var distFromCenter = Math.abs(x - metrics.cx);
      if (distFromCenter < closestDist) {
        closestDist = distFromCenter;
        closestIdx = i;
      }

      var d = Math.min(1.2, distFromCenter / metrics.span);
      var width = (352 + 54 * d * d) * metrics.u;
      var xl = x - width / 2;
      var xr = x + width / 2;
      var hl = cardHeightAt(xl);
      var hr = cardHeightAt(xr);
      var hm = Math.max(hl, hr);
      var yc = metrics.cy - 10 * d * d * metrics.u;

      var el = carouselCards[i];
      var clipInsetY = Math.max(0, (hm - Math.min(hl, hr)) / 2);
      var contentEl = el.querySelector('.card-content');
      el.style.width = width.toFixed(2) + 'px';
      el.style.height = hm.toFixed(2) + 'px';
      el.style.transform = 'translate(' + xl.toFixed(2) + 'px,' + (yc - hm / 2).toFixed(2) + 'px)';
      el.style.clipPath = buildRoundedQuadPath(
        [[0, (hm - hl) / 2], [width, (hm - hr) / 2], [width, (hm + hr) / 2], [0, (hm + hl) / 2]],
        18 * metrics.u
      );
      if (contentEl) {
        var basePad = (metrics.isMobile ? 14 : 20) * metrics.u;
        var safePadY = (basePad + clipInsetY).toFixed(1) + 'px';
        var safePadX = ((metrics.isMobile ? 16 : 22) * metrics.u).toFixed(1) + 'px';
        contentEl.style.padding = safePadY + ' ' + safePadX;
      }
    }

    return closestIdx;
  }

  function renderFrame() {
    setState({ rafId: null });
    var nowMs = currentTimeMs();
    var dt = state.lastFrameMs === null ? 0 : Math.max(0, Math.min(0.1, (nowMs - state.lastFrameMs) / 1000));

    if (viewport && totalCards > 0) {
      var rect = viewport.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        var metrics = getCarouselMetrics(rect);
        var physics = nextPhysicsState(dt, metrics.u);
        setState(Object.assign({}, physics, { lastFrameMs: nowMs }));

        var px = state.paused ? 0 : state.pointerX;
        var py = state.paused ? 0 : state.pointerY;
        renderParticles(state.particleTime, px, py, state.smoothVel);
        drawCards(rect, metrics);
      } else {
        setState({ lastFrameMs: nowMs });
      }
    } else {
      var nextParticleTime = state.particleTime + (state.paused ? 0 : dt);
      setState({ particleTime: nextParticleTime, lastFrameMs: nowMs });
      renderParticles(nextParticleTime, state.paused ? 0 : state.pointerX, state.paused ? 0 : state.pointerY, 0);
    }

    if (isAnimating()) {
      ensureLoop();
    } else {
      setState({ lastFrameMs: null });
    }
  }

  function ensureLoop() {
    if (state.rafId === null) {
      var id = window.requestAnimationFrame(renderFrame);
      setState({ rafId: id });
    }
  }

  function announceCenteredCard() {
    if (!carouselLiveEl || !viewport || totalCards === 0) return;
    var rect = viewport.getBoundingClientRect();
    if (rect.width === 0) return;
    var metrics = getCarouselMetrics(rect);
    var scrollPos = state.offset + state.targetOffsetDelta + state.autoOffset;
    var closestIdx = 0;
    var closestDist = Infinity;

    for (var i = 0; i < totalCards; i++) {
      var wrapOrigin = Math.min(metrics.pitch * 3.2, metrics.loopLen / 2);
      var xl0 = (((i * metrics.pitch - scrollPos) % metrics.loopLen) + metrics.loopLen) % metrics.loopLen - wrapOrigin;
      var dist = Math.abs(xl0 - metrics.cx);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }
    var titleEl = carouselCards[closestIdx].querySelector('.card-title');
    if (titleEl) {
      carouselLiveEl.textContent = 'Centered module: ' + titleEl.textContent;
    }
  }

  function nudgeCarousel(direction) {
    if (!viewport) return;
    var metrics = getCarouselMetrics(viewport.getBoundingClientRect());
    setState({
      vel: 0,
      targetOffsetDelta: state.targetOffsetDelta + direction * metrics.pitch,
    });
    announceCenteredCard();
    ensureLoop();
  }

  function applyFilters() {
    var normalizedQuery = state.query.trim().toLowerCase();

    carouselCards.forEach(function (card) {
      var matchesCategory = state.category === 'All' || card.getAttribute('data-category') === state.category;
      card.classList.toggle('is-dimmed', !matchesCategory);
      card.setAttribute('aria-hidden', String(!matchesCategory));
      if (matchesCategory) {
        card.removeAttribute('tabindex');
      } else {
        card.setAttribute('tabindex', '-1');
      }
    });

    var visibleCount = 0;
    directoryTiles.forEach(function (tile) {
      var cat = tile.getAttribute('data-category');
      var haystack = (tile.textContent + ' ' + (tile.getAttribute('data-search') || '')).toLowerCase();
      var matchesCategory = state.category === 'All' || cat === state.category;
      var matchesQuery = !normalizedQuery || haystack.indexOf(normalizedQuery) !== -1;
      var isVisible = matchesCategory && matchesQuery;
      tile.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });

    if (resultsCountEl) {
      resultsCountEl.textContent = 'Showing ' + visibleCount + ' of ' + directoryTiles.length + ' modules';
    }
    if (activeFilterLabelEl) {
      activeFilterLabelEl.textContent = 'Discipline: ' + state.category;
    }
    if (emptyStateEl) {
      emptyStateEl.hidden = visibleCount > 0;
    }

    filterButtons.forEach(function (btn) {
      var isMatch = (btn.getAttribute('data-filter') || 'All') === state.category;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    });

    navFilterLinks.forEach(function (link) {
      var isMatch = (link.getAttribute('data-nav-filter') || 'All') === state.category;
      link.classList.toggle('is-active', isMatch);
    });
  }

  function updateMotionUi() {
    if (!toggleMotionBtn) return;
    toggleMotionBtn.textContent = state.paused ? 'Resume motion' : 'Pause motion';
    toggleMotionBtn.setAttribute('aria-pressed', String(state.paused));
  }

  function toggleMobileDrawer(forceOpen) {
    if (!mobileDrawer || !menuToggleBtn) return;
    var nextOpen = typeof forceOpen === 'boolean' ? forceOpen : !mobileDrawer.classList.contains('is-open');
    mobileDrawer.classList.toggle('is-open', nextOpen);
    menuToggleBtn.setAttribute('aria-expanded', String(nextOpen));
    menuToggleBtn.setAttribute('aria-label', nextOpen ? 'Close navigation menu' : 'Open navigation menu');
  }

  function bindCarouselEvents() {
    if (!viewport) return;

    viewport.addEventListener('mouseenter', function () {
      setState({ hoverPaused: true });
    });
    viewport.addEventListener('mouseleave', function () {
      setState({ hoverPaused: false });
      ensureLoop();
    });

    viewport.addEventListener('pointerdown', function (e) {
      setState({
        drag: { x: e.clientX, t: performance.now(), moved: 0, pointerId: e.pointerId, captured: false },
        vel: 0,
        targetOffsetDelta: 0,
        lastDragMoved: 0,
      });
      ensureLoop();
    });

    viewport.addEventListener('pointermove', function (e) {
      if (!state.drag) return;
      var dx = e.clientX - state.drag.x;
      var nowMs = performance.now();
      var dtMs = Math.max(1, nowMs - state.drag.t);
      var nextMoved = state.drag.moved + Math.abs(dx);
      var nextCaptured = state.drag.captured;

      if (!nextCaptured && nextMoved > CLICK_THRESHOLD_PX) {
        try {
          viewport.setPointerCapture(state.drag.pointerId);
        } catch (_err) {
          /* Ignore capture failures on unsupported devices */
        }
        nextCaptured = true;
        viewport.classList.add('dragging');
      }

      setState({
        drag: { x: e.clientX, t: nowMs, moved: nextMoved, pointerId: state.drag.pointerId, captured: nextCaptured },
        lastDragMoved: nextMoved,
        offset: nextCaptured ? state.offset - dx : state.offset,
        vel: nextCaptured ? (-dx / dtMs) * 1000 : state.vel,
      });
      ensureLoop();
    });

    var endDrag = function () {
      if (!state.drag) return;
      viewport.classList.remove('dragging');
      setState({ drag: null });
      ensureLoop();
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    viewport.addEventListener('click', function (e) {
      if (e.target.closest('.card') && state.lastDragMoved > CLICK_THRESHOLD_PX) {
        e.preventDefault();
      }
    }, true);

    viewport.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        nudgeCarousel(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        nudgeCarousel(-1);
      }
    });
  }

  function bindEvents() {
    window.addEventListener('pointermove', function (e) {
      setState({
        pointerX: (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2,
        pointerY: (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2,
      });
    }, { passive: true });

    window.addEventListener('resize', ensureLoop, { passive: true });

    if (typeof reduceMotionQuery.addEventListener === 'function') {
      reduceMotionQuery.addEventListener('change', function (e) {
        setState({ paused: e.matches });
        updateMotionUi();
        ensureLoop();
      });
    }

    bindCarouselEvents();

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        nudgeCarousel(-1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        nudgeCarousel(1);
      });
    }
    if (toggleMotionBtn) {
      updateMotionUi();
      toggleMotionBtn.addEventListener('click', function () {
        setState({ paused: !state.paused });
        updateMotionUi();
        ensureLoop();
      });
    }

    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setState({ category: btn.getAttribute('data-filter') || 'All' });
        applyFilters();
      });
    });

    navFilterLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        setState({ category: link.getAttribute('data-nav-filter') || 'All' });
        applyFilters();
        toggleMobileDrawer(false);
      });
    });

    if (mobileDrawer) {
      mobileDrawer.addEventListener('click', function (e) {
        if (e.target.closest('a')) toggleMobileDrawer(false);
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        setState({ query: searchInput.value });
        applyFilters();
      });
    }

    if (resetFiltersBtn) {
      resetFiltersBtn.addEventListener('click', function () {
        setState({ category: 'All', query: '' });
        if (searchInput) searchInput.value = '';
        applyFilters();
      });
    }

    if (menuToggleBtn) {
      menuToggleBtn.addEventListener('click', function () {
        toggleMobileDrawer();
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileDrawer && mobileDrawer.classList.contains('is-open')) {
        toggleMobileDrawer(false);
        if (menuToggleBtn) menuToggleBtn.focus();
      }
    });

    window.addEventListener('storage', function (e) {
      if (e.key === STORAGE_KEY) renderCompletionBadges();
    });
    window.addEventListener('pageshow', renderCompletionBadges);
  }

  function runEntranceChoreography() {
    if (reduceMotionQuery.matches || !Element.prototype.animate) return;
    var easing = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
    var animateAll = function (selector, keyframes, opts) {
      Array.prototype.forEach.call(document.querySelectorAll(selector), function (el, idx) {
        el.animate(keyframes, {
          duration: opts.duration,
          delay: opts.delay + idx * (opts.stagger || 0),
          easing: opts.easing || easing,
          fill: 'backwards',
        });
      });
    };

    animateAll('.eyebrow', [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 60 });
    animateAll('.title span', [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 680, delay: 140, stagger: 100 });
    animateAll('.hero .sub, .controls', [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: 320, stagger: 80 });
    animateAll('.cards-viewport', [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 760, delay: 440 });
  }

  bindEvents();
  applyFilters();
  renderCompletionBadges();
  runEntranceChoreography();
  ensureLoop();
})();
