/* ═══════════════════════════════════════════════════════════
   Simulations du portfolio — Jeremy Itshimbu
   1. Réseau IoT interactif en fond de l'accueil
   2. Laboratoire « Du capteur à l'interface » :
      capteurs IoT → réseau de neurones → bras robotique
   Canvas 2D, sans dépendance. Pause automatique hors écran.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  var SANS = "'DM Sans', system-ui, sans-serif";
  var WARN = '#f59e0b', OK = '#4ade80';
  var LITE = window.matchMedia('(max-width: 860px), (pointer: coarse)').matches; // mobile : rendu allégé

  /* ─── Couleurs : lues dans les variables CSS (suivent le thème) ── */
  var C = {};
  function readColors() {
    var cs = getComputedStyle(root);
    ['acc', 'acc2', 'accl', 'txt', 'mut', 'mut2', 'bgc', 'bg2'].forEach(function (k) {
      C[k] = cs.getPropertyValue('--' + k).trim() || '#818cf8';
    });
    C.dark = root.getAttribute('data-theme') !== 'light';
  }
  function rgba(hex, a) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  readColors();

  /* ─── Outils ───────────────────────────────────────────── */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function quad(p0, c, p1, t) {
    var u = 1 - t;
    return { x: u * u * p0.x + 2 * u * t * c.x + t * t * p1.x, y: u * u * p0.y + 2 * u * t * c.y + t * t * p1.y };
  }

  // Canvas net à toute densité d'écran, redimensionné automatiquement
  function Surface(canvas, onResize) {
    var self = this;
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.w = 0; this.h = 0;
    function fit() {
      var cw = canvas.clientWidth, ch = canvas.clientHeight, d = Math.min(window.devicePixelRatio || 1, LITE ? 1.5 : 2);
      if (!cw || !ch) return;
      self.w = cw; self.h = ch;
      canvas.width = Math.round(cw * d); canvas.height = Math.round(ch * d);
      self.ctx.setTransform(d, 0, 0, d, 0, 0);
      onResize && onResize(self);
    }
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(canvas); else window.addEventListener('resize', fit);
    fit();
  }

  // Boucle d'animation qui ne tourne que si l'élément est visible
  function Loop(el, step) {
    var running = false, visible = false, paused = false, last = 0, raf = 0;
    function frame(ts) {
      var dt = Math.min((ts - (last || ts)) / 1000, 0.05); last = ts;
      step(dt);
      raf = requestAnimationFrame(frame);
    }
    function sync() {
      var should = visible && !paused && !document.hidden;
      if (should && !running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
      if (!should && running) { running = false; cancelAnimationFrame(raf); }
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; sync(); }, { threshold: 0.05 }).observe(el);
    } else { visible = true; }
    document.addEventListener('visibilitychange', sync);
    this.setPaused = function (p) { paused = p; sync(); };
    this.isPaused = function () { return paused; };
    sync();
  }

  /* ══════════════════════════════════════════════════════════
     1. RÉSEAU IoT — fond de l'accueil
     ══════════════════════════════════════════════════════════ */
  function HeroNetwork(canvas, host) {
    var S, nodes = [], pulses = [], mouse = { x: -999, y: -999, on: false }, spawn = 0, LINK = 140;

    function build() {
      var count = LITE ? clamp(Math.round(S.w * S.h / 26000), 14, 26) : clamp(Math.round(S.w * S.h / 17000), 22, 72);
      LINK = S.w < 640 ? 110 : 140;
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({ x: rnd(0, S.w), y: rnd(0, S.h), vx: rnd(-12, 12), vy: rnd(-12, 12), hub: Math.random() < .12, ph: rnd(0, 6.28) });
      }
      pulses = [];
    }
    S = new Surface(canvas, function (s) { S = s; build(); draw(0); });

    host.addEventListener('pointermove', function (e) {
      var r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true;
    });
    host.addEventListener('pointerleave', function () { mouse.on = false; });

    function neighbour(n) {
      var best = [], i, m, d;
      for (i = 0; i < nodes.length; i++) {
        m = nodes[i]; if (m === n) continue;
        d = Math.hypot(m.x - n.x, m.y - n.y); if (d < LINK) best.push(m);
      }
      return best.length ? best[(Math.random() * best.length) | 0] : null;
    }

    function step(dt) {
      var i, n;
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        n.x += n.vx * dt; n.y += n.vy * dt; n.ph += dt * 2;
        if (n.x < -20) n.x = S.w + 20; if (n.x > S.w + 20) n.x = -20;
        if (n.y < -20) n.y = S.h + 20; if (n.y > S.h + 20) n.y = -20;
        if (mouse.on) { // les nœuds proches de la souris s'en écartent légèrement
          var dx = n.x - mouse.x, dy = n.y - mouse.y, d = Math.hypot(dx, dy);
          if (d < 90 && d > 0) { n.x += dx / d * 30 * dt; n.y += dy / d * 30 * dt; }
        }
      }
      // paquets de données qui circulent entre objets connectés
      spawn -= dt;
      if (spawn <= 0) {
        spawn = LITE ? rnd(.6, 1.1) : rnd(.25, .55);
        var hubs = nodes.filter(function (x) { return x.hub; });
        var a = hubs[(Math.random() * hubs.length) | 0] || nodes[0], b = neighbour(a);
        if (b) pulses.push({ a: a, b: b, t: 0, hops: 3 });
      }
      for (i = pulses.length - 1; i >= 0; i--) {
        var p = pulses[i]; p.t += dt * 1.6;
        if (p.t >= 1) {
          var nx = p.hops > 0 ? neighbour(p.b) : null;
          if (nx) { p.a = p.b; p.b = nx; p.t = 0; p.hops--; } else pulses.splice(i, 1);
        }
      }
      draw(dt);
    }

    function draw() {
      var ctx = S.ctx, i, j, a, b, d, al = C.dark ? 1 : .8;
      ctx.clearRect(0, 0, S.w, S.h);
      ctx.lineWidth = 1;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        for (j = i + 1; j < nodes.length; j++) {
          b = nodes[j]; d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) {
            ctx.strokeStyle = rgba(C.acc2, (1 - d / LINK) * .22 * al);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        if (mouse.on) {
          d = Math.hypot(a.x - mouse.x, a.y - mouse.y);
          if (d < 190) {
            ctx.strokeStyle = rgba(C.accl, (1 - d / 190) * .45 * al);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
          }
        }
      }
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        if (a.hub) {
          var s = 1 + Math.sin(a.ph) * .5;
          ctx.strokeStyle = rgba(C.accl, .35 * al); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(a.x, a.y, 6 + s * 3, 0, 6.283); ctx.stroke();
          ctx.fillStyle = rgba(C.accl, .9 * al);
          ctx.beginPath(); ctx.arc(a.x, a.y, 2.6, 0, 6.283); ctx.fill();
        } else {
          ctx.fillStyle = rgba(C.acc2, .55 * al);
          ctx.beginPath(); ctx.arc(a.x, a.y, 1.6, 0, 6.283); ctx.fill();
        }
      }
      for (i = 0; i < pulses.length; i++) {
        var p = pulses[i], x = lerp(p.a.x, p.b.x, p.t), y = lerp(p.a.y, p.b.y, p.t);
        var g = ctx.createRadialGradient(x, y, 0, x, y, 9);
        g.addColorStop(0, rgba(C.accl, .9 * al)); g.addColorStop(1, rgba(C.accl, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.283); ctx.fill();
      }
    }

    var loop = new Loop(canvas, step);
    if (reduce) loop.setPaused(true);
    this.redraw = function () { draw(0); };
  }

  /* ══════════════════════════════════════════════════════════
     2. LABORATOIRE — capteurs → IA → robot
     ══════════════════════════════════════════════════════════ */
  function Lab(panel) {
    var canvas = panel.querySelector('canvas');
    var hud = {
      decision: panel.querySelector('[data-hud="decision"]'),
      conf: panel.querySelector('[data-hud="conf"]'),
      lat: panel.querySelector('[data-hud="lat"]'),
      count: panel.querySelector('[data-hud="count"]'),
      state: panel.querySelector('[data-hud="state"]'),
      dot: panel.querySelector('.lab-live')
    };
    var btnPlay = panel.querySelector('[data-act="play"]');
    var btnHeat = panel.querySelector('[data-act="heat"]');

    var S, L = {};
    var LAYERS = [3, 6, 6, 3], OUT = ['Saisir', 'Attendre', 'Alerte'];
    var net = [], weights = [];
    var sensors = [
      { key: 'TEMP', unit: '°C', v: 24, hist: [], span: 3 },
      { key: 'DIST', unit: 'cm', v: 40, hist: [], span: 20 },
      { key: 'LUX', unit: 'lx', v: 320, hist: [], span: 90 }
    ];
    var cycle = { t: 0, P: 2.4 }, heat = 0, decision = 1, conf = .5, sorted = 0;
    var robot = { state: 'idle', ex: 0, ey: 0, gx: 0, gy: 0, grip: 0, hold: false, wait: 0 };
    var cube = { x: 0, y: 0, vy: 0, on: true, fall: false }, bin = { x: 0, y: 0, n: 0 };

    // poids fixes (aléatoires mais stables) pour dessiner le réseau
    for (var l = 0; l < LAYERS.length; l++) {
      net.push(new Array(LAYERS[l]).fill(0));
      if (l) {
        var m = [];
        for (var i = 0; i < LAYERS[l]; i++) { m.push([]); for (var j = 0; j < LAYERS[l - 1]; j++) m[i].push(rnd(-1, 1)); }
        weights.push(m);
      }
    }

    function layout() {
      var w = S.w, h = S.h, narrow = w < 640;
      L.narrow = narrow;
      if (!narrow) {
        L.lab = [{ x: w * .04, t: '01 · Capteurs IoT' }, { x: w * .3, t: '02 · IA — réseau de neurones' }, { x: w * .64, t: '03 · Robotique' }];
        L.labY = 30;
        L.sens = [0, 1, 2].map(function (i) { return { x: w * .04, y: h * (.22 + i * .25), w: w * .2, h: h * .19 }; });
        L.netX = [w * .29, w * .37, w * .45, w * .53]; L.netY0 = h * .2; L.netY1 = h * .86;
        L.zone = { x0: w * .64, x1: w * .97, top: h * .14, ground: h * .86 };
        L.base = { x: w * .69, y: L.zone.ground };
        bin.x = w * .925;
      } else {
        L.lab = [{ x: 14, y: 22, t: '01 · Capteurs IoT' }, { x: 14, y: h * .27, t: '02 · IA — réseau de neurones' }, { x: 14, y: h * .58, t: '03 · Robotique' }];
        var cw = (w - 14 * 2 - 16) / 3;
        L.sens = [0, 1, 2].map(function (i) { return { x: 14 + i * (cw + 8), y: 34, w: cw, h: h * .17 }; });
        L.netX = [w * .1, w * .3, w * .5, w * .7]; L.netY0 = h * .32; L.netY1 = h * .52;
        L.zone = { x0: 14, x1: w - 14, top: h * .62, ground: h * .94 };
        L.base = { x: w * .24, y: L.zone.ground };
        bin.x = w * .84;
      }
      bin.y = L.zone.ground;
      var zh = L.zone.ground - L.zone.top, zw = L.zone.x1 - L.zone.x0;
      L.seg = Math.min(zh * .48, zw * .42);
      L.cube = clamp(L.seg * .22, 12, 22);
      L.rest = { x: L.base.x + L.seg * .7, y: L.base.y - L.seg * 1.45 };
      // tout ce que le bras doit atteindre reste dans sa portée réelle
      L.shY = L.base.y - L.seg * .28;
      L.reachX = function (ty) { var dy = Math.abs(ty - L.shY), R = L.seg * 2 * .9; return L.base.x + Math.sqrt(Math.max(R * R - dy * dy, 0)); };
      bin.x = Math.min(bin.x, L.reachX(L.zone.ground - L.seg * .95));
      // neurones
      L.neu = LAYERS.map(function (n, li) {
        var pts = [];
        for (var i = 0; i < n; i++) pts.push({ x: L.netX[li], y: lerp(L.netY0, L.netY1, n === 1 ? .5 : i / (n - 1)) });
        return pts;
      });
      L.ctrl = { x: L.base.x, y: L.base.y - 6 };
      robot.ex = robot.gx = L.rest.x; robot.ey = robot.gy = L.rest.y; robot.state = 'idle'; robot.hold = false; robot.grip = 0;
      placeCube();
    }

    function placeCube(x) {
      var minX = L.base.x + L.seg * .75, maxX = Math.min(bin.x - L.cube * 2.6, L.reachX(L.zone.ground - L.cube - 6));
      cube.x = x != null ? clamp(x, minX, maxX) : rnd(minX, maxX);
      cube.y = L.zone.ground - L.cube / 2; cube.on = true; cube.fall = false; cube.vy = 0;
    }

    S = new Surface(canvas, function (s) { S = s; layout(); draw(); });

    // Clic dans la zone robot : déplace l'objet à saisir
    canvas.addEventListener('click', function (e) {
      var r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (x > L.zone.x0 && x < L.zone.x1 && y > L.zone.top && !robot.hold && robot.state !== 'release') {
        placeCube(x); robot.state = 'idle'; robot.gx = L.rest.x; robot.gy = L.rest.y;
        if (loop.isPaused()) draw();
      }
    });
    canvas.addEventListener('pointermove', function (e) {
      var r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      canvas.style.cursor = (x > L.zone.x0 && y > L.zone.top) ? 'crosshair' : 'default';
    });

    /* ── Logique : capteurs, inférence, robot ── */
    function readSensors(dt) {
      var t = performance.now() / 1000;
      heat = Math.max(0, heat - dt * .18);
      sensors[0].v = lerp(sensors[0].v, 24 + Math.sin(t * .5) * .5 + heat * 22, .08) + rnd(-.03, .03);
      var d = cube.on && !robot.hold ? (cube.x - L.base.x) / L.seg * 18 : 80;
      sensors[1].v = lerp(sensors[1].v, d + rnd(-.5, .5), .15);
      sensors[2].v = lerp(sensors[2].v, 320 + Math.sin(t * .3) * 35, .08) + rnd(-1, 1);
    }
    function sample() { sensors.forEach(function (s) { s.hist.push(s.v); if (s.hist.length > 40) s.hist.shift(); }); }

    function infer() {
      var tN = clamp((sensors[0].v - 24) / 20, 0, 1), dN = clamp(sensors[1].v / 80, 0, 1), lN = clamp((sensors[2].v - 260) / 120, 0, 1);
      net[0] = [tN, 1 - dN, lN];
      for (var l = 1; l < LAYERS.length; l++) {
        for (var i = 0; i < LAYERS[l]; i++) {
          var s = 0; for (var j = 0; j < LAYERS[l - 1]; j++) s += weights[l - 1][i][j] * net[l - 1][j];
          net[l][i] = 1 / (1 + Math.exp(-s * 2.2));
        }
      }
      // sortie « lisible » : règles cohérentes avec les capteurs
      var alert = 1 / (1 + Math.exp(-(sensors[0].v - 36) / 1.5));
      var seize = (cube.on && !robot.hold && !cube.fall ? .92 : .2) * (1 - alert);
      var wait = clamp(1 - seize - alert, .04, 1);
      var tot = alert + seize + wait;
      net[3] = [seize / tot, wait / tot, alert / tot];
      decision = net[3].indexOf(Math.max.apply(null, net[3]));
      conf = net[3][decision];
    }

    function act() {
      if (decision === 2) { robot.state = 'safe'; robot.gx = L.rest.x; robot.gy = L.rest.y; return; }
      if (robot.state === 'safe') robot.state = robot.hold ? 'carry' : 'idle';
      if (decision === 0 && robot.state === 'idle' && cube.on) robot.state = 'reach';
    }

    function updateRobot(dt) {
      var top = cube.y - L.cube / 2 - 6;
      switch (robot.state) {
        case 'idle': robot.gx = L.rest.x; robot.gy = L.rest.y; robot.grip = Math.max(0, robot.grip - dt * 3); break;
        case 'reach':
          robot.gx = cube.x; robot.gy = top;
          if (Math.hypot(robot.ex - robot.gx, robot.ey - robot.gy) < 3) { robot.state = 'grab'; robot.wait = .35; }
          break;
        case 'grab':
          robot.grip = Math.min(1, robot.grip + dt * 4); robot.wait -= dt;
          if (robot.wait <= 0) { robot.hold = true; robot.state = 'carry'; }
          break;
        case 'carry':
          robot.gx = bin.x; robot.gy = bin.y - L.seg * .95;
          if (Math.hypot(robot.ex - robot.gx, robot.ey - robot.gy) < 3) { robot.state = 'release'; robot.wait = .3; }
          break;
        case 'release':
          robot.grip = Math.max(0, robot.grip - dt * 4); robot.wait -= dt;
          if (robot.wait <= 0 && robot.hold) { robot.hold = false; cube.fall = true; cube.vy = 0; }
          if (robot.wait <= -.6) { robot.state = 'idle'; }
          break;
        case 'safe': robot.gx = L.rest.x; robot.gy = L.rest.y; break;
      }
      var k = 1 - Math.pow(.004, dt); // approche douce
      robot.ex = lerp(robot.ex, robot.gx, k); robot.ey = lerp(robot.ey, robot.gy, k);
      if (robot.hold) { cube.x = robot.ex; cube.y = robot.ey + L.cube / 2 + 6; }
      if (cube.fall) {
        cube.vy += 900 * dt; cube.y += cube.vy * dt;
        if (cube.y >= bin.y - L.cube / 2 - 2) { cube.fall = false; cube.on = false; sorted++; bin.n = Math.min(bin.n + 1, 3); setTimeout(function () { placeCube(); }, 700); }
      }
    }

    function ik(tx, ty) {
      var bx = L.base.x, by = L.shY, a = L.seg, b = L.seg;
      var dx = tx - bx, dy = ty - by, d = clamp(Math.hypot(dx, dy), 10, a + b - 1);
      var c2 = clamp((d * d - a * a - b * b) / (2 * a * b), -1, 1), best = null;
      [1, -1].forEach(function (sg) { // deux solutions : on garde celle dont le coude est le plus haut
        var q2 = sg * Math.acos(c2), q1 = Math.atan2(dy, dx) - Math.atan2(b * Math.sin(q2), a + b * Math.cos(q2));
        var ex = bx + a * Math.cos(q1), ey = by + a * Math.sin(q1);
        if (!best || ey < best.ey) best = { sx: bx, sy: by, ex: ex, ey: ey, hx: ex + b * Math.cos(q1 + q2), hy: ey + b * Math.sin(q1 + q2) };
      });
      return best;
    }

    var STATE_TXT = { idle: 'En attente d\'une décision', reach: 'Approche de l\'objet', grab: 'Saisie de l\'objet', carry: 'Transport vers le bac', release: 'Dépôt dans le bac', safe: 'Sécurité : surchauffe détectée' };

    function updateHud() {
      hud.decision.textContent = OUT[decision];
      hud.decision.dataset.kind = decision === 2 ? 'warn' : decision === 0 ? 'ok' : '';
      hud.conf.textContent = Math.round(conf * 100) + ' %';
      hud.lat.textContent = Math.round(rnd(11, 19)) + ' ms';
      hud.count.textContent = sorted;
      hud.state.textContent = STATE_TXT[robot.state];
      panel.classList.toggle('is-alert', robot.state === 'safe');
    }

    var lastPhase = -1, smp = 0;
    function step(dt) {
      readSensors(dt);
      cycle.t += dt;
      if (cycle.t >= cycle.P) { cycle.t -= cycle.P; lastPhase = -1; }
      var ph = cycle.t / cycle.P;
      if (ph > .05 && lastPhase < 0) { lastPhase = 0; }
      smp += dt; if (smp > .2) { smp = 0; sample(); }
      if (ph > .2 && lastPhase < 1) { infer(); lastPhase = 1; }
      if (ph > .66 && lastPhase < 2) { act(); updateHud(); lastPhase = 2; }
      updateRobot(dt);
      draw();
    }

    /* ── Rendu ── */
    function label(ctx, x, y, t) {
      ctx.font = '600 10.5px ' + SANS; ctx.fillStyle = rgba(C.acc2, 1);
      ctx.textBaseline = 'alphabetic'; ctx.fillText(t.toUpperCase(), x, y);
    }

    function draw() {
      var ctx = S.ctx, w = S.w, h = S.h, i, j, l;
      if (!w) return;
      ctx.clearRect(0, 0, w, h);

      // grille de points discrète
      ctx.fillStyle = rgba(C.mut, C.dark ? .12 : .18);
      for (i = 12; i < w; i += 24) for (j = 12; j < h; j += 24) ctx.fillRect(i, j, 1, 1);

      // titres des étapes
      ctx.save(); ctx.letterSpacing = '1.5px';
      L.lab.forEach(function (o) { label(ctx, o.x, o.y || L.labY, o.t); });
      ctx.restore();

      var ph = cycle.t / cycle.P;

      // ── liaisons capteurs → entrées du réseau
      L.sens.forEach(function (s, k) {
        var p0 = L.narrow ? { x: s.x + s.w / 2, y: s.y + s.h } : { x: s.x + s.w, y: s.y + s.h / 2 };
        var p1 = L.neu[0][k], c = L.narrow ? { x: p0.x, y: (p0.y + p1.y) / 2 } : { x: (p0.x + p1.x) / 2, y: p0.y };
        ctx.strokeStyle = rgba(C.acc2, .25); ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.quadraticCurveTo(c.x, c.y, p1.x, p1.y); ctx.stroke(); ctx.setLineDash([]);
        if (ph < .22) glow(ctx, quad(p0, c, p1, ease(clamp(ph / .2, 0, 1))), 7, C.accl);
      });

      // ── réseau de neurones
      var wave = clamp((ph - .2) / .4, 0, 1) * (LAYERS.length - 1); // propagation couche par couche
      for (l = 1; l < LAYERS.length; l++) {
        var active = wave > l - 1 && wave < l + .15;
        for (i = 0; i < LAYERS[l]; i++) for (j = 0; j < LAYERS[l - 1]; j++) {
          var a = L.neu[l - 1][j], b = L.neu[l][i], wgt = weights[l - 1][i][j];
          var al = .06 + Math.abs(wgt) * net[l - 1][j] * .22 + (active ? .18 : 0);
          ctx.strokeStyle = rgba(wgt > 0 ? C.acc2 : C.mut, al); ctx.lineWidth = active ? 1.2 : .8;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        if (active) { // front de propagation
          var f = clamp(wave - (l - 1), 0, 1);
          for (j = 0; j < LAYERS[l - 1]; j++) {
            var a2 = L.neu[l - 1][j], b2 = L.neu[l][(j * 7 + l) % LAYERS[l]];
            glow(ctx, { x: lerp(a2.x, b2.x, f), y: lerp(a2.y, b2.y, f) }, 5, C.accl);
          }
        }
      }
      var r = L.narrow ? 6 : 7.5;
      for (l = 0; l < LAYERS.length; l++) for (i = 0; i < LAYERS[l]; i++) {
        var n = L.neu[l][i], v = net[l][i] || 0, lit = wave >= l - .1;
        ctx.fillStyle = C.bgc; ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 6.283); ctx.fill();
        ctx.fillStyle = rgba(l === 3 && i === 2 && v > .4 ? WARN : C.acc2, lit ? .15 + v * .85 : .15);
        ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 6.283); ctx.fill();
        ctx.strokeStyle = rgba(C.acc2, .6); ctx.lineWidth = 1; ctx.stroke();
      }
      // étiquettes de sortie
      ctx.font = '500 11px ' + SANS; ctx.textBaseline = 'middle';
      L.neu[3].forEach(function (n, k) {
        var on = k === decision;
        ctx.fillStyle = on ? (k === 2 ? WARN : C.txt) : rgba(C.mut, .9);
        ctx.textAlign = 'left'; ctx.fillText(OUT[k] + (on ? '  ' + Math.round(conf * 100) + '%' : ''), n.x + 14, n.y);
      });
      ctx.textAlign = 'left';

      // ── commande IA → robot
      var o = L.neu[3][decision], cc = L.ctrl;
      var cp = L.narrow ? { x: o.x, y: (o.y + cc.y) / 2 } : { x: (o.x + cc.x) / 2, y: o.y };
      ctx.strokeStyle = rgba(decision === 2 ? WARN : C.acc2, .35); ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.quadraticCurveTo(cp.x, cp.y, cc.x, cc.y); ctx.stroke(); ctx.setLineDash([]);
      if (ph > .6 && ph < .7) glow(ctx, quad(o, cp, cc, ease(clamp((ph - .6) / .08, 0, 1))), 8, decision === 2 ? WARN : C.accl);

      drawSensors(ctx);
      drawRobot(ctx);
    }

    function glow(ctx, p, rad, col) {
      var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
      g.addColorStop(0, rgba(col, 1)); g.addColorStop(.35, rgba(col, .6)); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 6.283); ctx.fill();
    }

    function drawSensors(ctx) {
      L.sens.forEach(function (b, k) {
        var s = sensors[k], hot = k === 0 && s.v > 32;
        ctx.fillStyle = C.bgc; rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
        ctx.strokeStyle = hot ? rgba(WARN, .7) : rgba(C.acc2, .28); ctx.lineWidth = 1; ctx.stroke();
        var pad = L.narrow ? 8 : 12;
        ctx.font = '600 9.5px ' + MONO; ctx.fillStyle = hot ? WARN : rgba(C.mut, 1); ctx.textBaseline = 'top';
        ctx.fillText(s.key, b.x + pad, b.y + pad);
        // voyant d'émission
        ctx.fillStyle = (cycle.t / cycle.P) < .1 ? OK : rgba(OK, .25);
        ctx.beginPath(); ctx.arc(b.x + b.w - pad, b.y + pad + 4, 3, 0, 6.283); ctx.fill();
        ctx.font = '600 ' + (L.narrow ? 13 : 16) + 'px ' + SANS; ctx.fillStyle = hot ? WARN : C.txt;
        var val = k === 2 ? Math.round(s.v) : s.v.toFixed(1);
        ctx.fillText(val + (L.narrow ? '' : ' ' + s.unit), b.x + pad, b.y + pad + 14);
        // mini-courbe
        if (s.hist.length > 1 && b.h > 48) {
          var mn = Math.min.apply(null, s.hist), mx = Math.max.apply(null, s.hist), mid = (mn + mx) / 2, rg = Math.max(mx - mn, s.span); mn = mid - rg / 2;
          var x0 = b.x + pad, x1 = b.x + b.w - pad, y1 = b.y + b.h - pad, hh = Math.max(8, b.h - pad * 2 - 34);
          ctx.strokeStyle = hot ? WARN : rgba(C.acc2, .8); ctx.lineWidth = 1.2; ctx.beginPath();
          s.hist.forEach(function (v, i) {
            var x = lerp(x0, x1, i / 39), y = y1 - (v - mn) / rg * hh;
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          });
          ctx.stroke();
        }
      });
    }

    function drawRobot(ctx) {
      var z = L.zone, cs = L.cube;
      // sol
      ctx.strokeStyle = rgba(C.mut, .35); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(z.x0, z.ground + .5); ctx.lineTo(z.x1, z.ground + .5); ctx.stroke();
      // bac de tri
      var bw = cs * 2.6, bh = cs * 1.5;
      ctx.strokeStyle = rgba(C.acc2, .7); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(bin.x - bw / 2, bin.y - bh); ctx.lineTo(bin.x - bw / 2 + 3, bin.y); ctx.lineTo(bin.x + bw / 2 - 3, bin.y); ctx.lineTo(bin.x + bw / 2, bin.y - bh); ctx.stroke();
      ctx.font = '500 9.5px ' + MONO; ctx.fillStyle = rgba(C.mut, 1); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('BAC · ' + sorted, bin.x, bin.y + 6); ctx.textAlign = 'left';
      for (var i = 0; i < bin.n; i++) {
        ctx.fillStyle = rgba(C.acc2, .35 + i * .15);
        rr(ctx, bin.x - bw / 2 + 5 + i * (cs * .7), bin.y - cs * .55 - 2, cs * .6, cs * .55, 3); ctx.fill();
      }
      // objet
      if (cube.on) {
        ctx.fillStyle = rgba(C.acc, .9); rr(ctx, cube.x - cs / 2, cube.y - cs / 2, cs, cs, 4); ctx.fill();
        ctx.strokeStyle = rgba(C.accl, .9); ctx.lineWidth = 1; ctx.stroke();
        if (!robot.hold && robot.state !== 'safe') { // zone détectée par le capteur de distance
          ctx.strokeStyle = rgba(OK, .5); ctx.setLineDash([2, 3]);
          rr(ctx, cube.x - cs / 2 - 5, cube.y - cs / 2 - 5, cs + 10, cs + 10, 6); ctx.stroke(); ctx.setLineDash([]);
        }
      }
      // bras robotique (cinématique inverse à 2 segments)
      var k = ik(robot.ex, robot.ey), alert = robot.state === 'safe';
      var armCol = alert ? WARN : C.txt;
      ctx.lineCap = 'round';
      ctx.strokeStyle = rgba(armCol, .9); ctx.lineWidth = Math.max(5, L.seg * .1);
      ctx.beginPath(); ctx.moveTo(k.sx, k.sy); ctx.lineTo(k.ex, k.ey); ctx.lineTo(k.hx, k.hy); ctx.stroke();
      ctx.lineWidth = Math.max(2, L.seg * .045); ctx.strokeStyle = C.bgc;
      ctx.beginPath(); ctx.moveTo(k.sx, k.sy); ctx.lineTo(k.ex, k.ey); ctx.lineTo(k.hx, k.hy); ctx.stroke();
      // articulations
      [[k.sx, k.sy], [k.ex, k.ey]].forEach(function (p) {
        ctx.fillStyle = C.bgc; ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(5, L.seg * .09), 0, 6.283); ctx.fill();
        ctx.strokeStyle = alert ? WARN : C.acc2; ctx.lineWidth = 2; ctx.stroke();
      });
      // pince
      var g = (1 - robot.grip) * cs * .45 + cs * .5;
      ctx.strokeStyle = rgba(armCol, .9); ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(k.hx - g, k.hy + 2); ctx.lineTo(k.hx - g, k.hy + 12); ctx.moveTo(k.hx - g, k.hy + 2); ctx.lineTo(k.hx + g, k.hy + 2);
      ctx.moveTo(k.hx + g, k.hy + 2); ctx.lineTo(k.hx + g, k.hy + 12); ctx.stroke();
      ctx.lineCap = 'butt';
      // socle + contrôleur
      var sw = L.seg * .55;
      ctx.fillStyle = C.bgc; rr(ctx, L.base.x - sw / 2, L.base.y - L.seg * .28, sw, L.seg * .28, 6); ctx.fill();
      ctx.strokeStyle = rgba(C.acc2, .6); ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = alert ? WARN : (robot.state === 'idle' ? rgba(C.mut, .8) : OK);
      ctx.beginPath(); ctx.arc(L.base.x, L.base.y - L.seg * .14, 3, 0, 6.283); ctx.fill();
    }

    /* ── Commandes ── */
    var loop = new Loop(canvas, step);
    function setPlay(p) {
      loop.setPaused(!p);
      btnPlay.setAttribute('aria-pressed', String(!p));
      btnPlay.innerHTML = p ? '<i class="fas fa-pause" aria-hidden="true"></i> Pause' : '<i class="fas fa-play" aria-hidden="true"></i> Lancer';
      hud.dot.classList.toggle('off', !p);
      hud.dot.lastChild.textContent = p ? ' En direct' : ' En pause';
    }
    btnPlay.addEventListener('click', function () { setPlay(loop.isPaused()); });
    btnHeat.addEventListener('click', function () {
      heat = 1;
      if (loop.isPaused()) setPlay(true);
    });

    // état initial : une inférence déjà calculée pour que l'image fixe soit parlante
    for (var s = 0; s < 40; s++) { readSensors(.05); sample(); }
    infer(); cycle.t = cycle.P * .45; updateHud(); draw();
    setPlay(!reduce);

    this.redraw = draw;
  }

  /* ─── Démarrage ──────────────────────────────────────── */
  var sims = [];
  var heroCanvas = document.getElementById('heroNet');
  if (heroCanvas) sims.push(new HeroNetwork(heroCanvas, heroCanvas.parentElement));
  var lab = document.getElementById('labPanel');
  if (lab) sims.push(new Lab(lab));

  // changement de thème : on relit les couleurs et on redessine
  new MutationObserver(function () { readColors(); sims.forEach(function (s) { s.redraw(); }); })
    .observe(root, { attributes: true, attributeFilter: ['data-theme'] });
})();
