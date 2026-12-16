/* ═══════════════════════════════════════════════════════════
   Mode exploration — le portfolio comme un couloir de jeu vidéo
   Chaque section est une salle derrière une porte numérotée.
   Ordinateur : on avance avec la molette (en bas de la salle), les
   flèches ← →, le bouton « Salle suivante » ou la barre d'étapes.
   Mobile : des salles plein écran qu'on fait glisser ← → (défilement
   natif du téléphone), chacune ouverte par une vraie image de la
   galerie 3D ; on fait défiler vers le bas pour lire la salle.
   Le mode classique (page qui défile, sans décor) reste disponible.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var root = document.documentElement;
  var main = document.getElementById('main');
  if (!main) return;
  var rooms = Array.prototype.slice.call(main.children).filter(function (el) { return el.tagName === 'SECTION'; });
  var NAMES = { home: 'Accueil', about: 'À propos', lab: 'Domaine', projects: 'Projets', experience: 'Expérience', contact: 'Contact' };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // mobile / écran tactile : version allégée du couloir (moins d'effets 3D, transitions plus courtes)
  var liteMQ = window.matchMedia('(max-width: 860px), (pointer: coarse)');
  function lite() { return liteMQ.matches; }
  var g = null, gLoading = false; // galerie 3D (ordinateur uniquement)
  function syncLite() {
    root.classList.toggle('corridor-lite', lite());
    root.classList.toggle('gallery-3d', !!g && !lite());
    if (g) g.setActive(!lite() && on());
    if (!lite() && on()) loadGallery();
  }
  syncLite();
  // rotation / redimensionnement : on bascule entre couloir (ordinateur) et marche (mobile)
  function onLiteChange() { var was = active(); if (was) exit(false); syncLite(); if (was) enter(false); }
  if (liteMQ.addEventListener) liteMQ.addEventListener('change', onLiteChange);
  var D = 1600;              // distance entre deux portes
  var k = 0, cam = 0, busy = false;
  var hdr = document.getElementById('hdr');
  var sP = document.getElementById('sP');

  function store(v) { try { if (v == null) return localStorage.getItem('mode'); localStorage.setItem('mode', v); } catch (e) { return null; } }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function roomOf(el) { while (el && el.parentElement !== main) el = el.parentElement; return el && rooms.indexOf(el) > -1 ? el : null; }

  // le pied de page fait partie de la dernière salle (même rendu en mode classique)
  var footer = document.querySelector('.site-footer');
  if (footer) rooms[rooms.length - 1].appendChild(footer);

  /* ─── Scène : couloir 3D ─────────────────────────────── */
  var scene = document.createElement('div');
  scene.className = 'scene'; scene.setAttribute('aria-hidden', 'true');
  var tunnel = document.createElement('div'); tunnel.className = 'tunnel';
  ['floor', 'ceil', 'wall-l', 'wall-r'].forEach(function (c) {
    var w = document.createElement('div'); w.className = 'plane ' + c; tunnel.appendChild(w);
  });
  var doors = rooms.map(function (r, i) {
    var d = document.createElement('div');
    d.className = 'door';
    d.innerHTML = '<span class="door-n">' + pad(i) + '</span><span class="door-t">' + (NAMES[r.id] || r.id) + '</span>';
    tunnel.appendChild(d);
    return d;
  });
  scene.appendChild(tunnel);
  document.body.insertBefore(scene, document.body.firstChild);
  var planes = tunnel.querySelectorAll('.plane');

  function paintScene() {
    if (g) g.setProgress(cam / D);
    // le quadrillage défile vers nous : impression d'avancer
    var off = (-cam % 120) + 'px';
    planes[0].style.backgroundPosition = '0 ' + off; planes[1].style.backgroundPosition = '0 ' + off;
    planes[2].style.backgroundPosition = off + ' 0'; planes[3].style.backgroundPosition = off + ' 0';
    doors.forEach(function (d, i) {
      var rel = cam - i * D; // > 0 : porte déjà franchie
      var op = rel > 0 ? Math.max(0, 1 - rel / 260) : Math.max(0, 1 + rel / (D * 3.2));
      d.style.transform = 'translateZ(' + (rel - 320).toFixed(1) + 'px)';
      d.style.opacity = op.toFixed(3);
      d.style.visibility = op < .01 ? 'hidden' : 'visible';
      d.classList.toggle('here', Math.abs(rel) < D / 2);
    });
  }

  /* ─── Galerie 3D réaliste (chargée à la demande) ──────── */
  var NAMES_LIST = rooms.map(function (r) { return NAMES[r.id] || r.id; });
  function makeGallery() {
    if (g || !window.Gallery3D || !window.THREE) return;
    g = window.Gallery3D(scene, NAMES_LIST);
    if (!g) return; // WebGL indisponible : on garde le couloir CSS
    g.setProgress(cam / D);
    syncLite();
  }
  function loadGallery() {
    if (g || gLoading || lite() || !window.Gallery3D) return;
    if (window.THREE) { makeGallery(); return; }
    gLoading = true;
    var sc = document.createElement('script');
    sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    sc.crossOrigin = 'anonymous';
    sc.onload = function () { gLoading = false; makeGallery(); };
    sc.onerror = function () { gLoading = false; };
    document.head.appendChild(sc);
  }
  new MutationObserver(function () { if (g) g.setTheme(root.getAttribute('data-theme') === 'light'); })
    .observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  /* ─── Barre d'étapes (HUD) ───────────────────────────── */
  var hud = document.createElement('nav');
  hud.className = 'hudnav'; hud.setAttribute('aria-label', 'Étapes du parcours');
  hud.innerHTML =
    '<button type="button" class="hn-arrow" data-dir="-1" aria-label="Étape précédente"><i class="fas fa-chevron-left" aria-hidden="true"></i></button>' +
    '<ol class="hn-steps">' + rooms.map(function (r, i) {
      return '<li><button type="button" data-room="' + i + '"><span class="hn-n">' + pad(i) + '</span><span class="hn-l">' + (NAMES[r.id] || r.id) + '</span></button></li>';
    }).join('') + '</ol>' +
    '<button type="button" class="hn-arrow" data-dir="1" aria-label="Étape suivante"><i class="fas fa-chevron-right" aria-hidden="true"></i></button>' +
    '<span class="hn-bar" aria-hidden="true"><i></i></span>';
  document.body.appendChild(hud);
  var hint = document.createElement('p');
  hint.className = 'hn-hint';
  hint.innerHTML = '<i class="fas fa-gamepad" aria-hidden="true"></i> Molette, flèches <kbd>←</kbd> <kbd>→</kbd> ou glisser pour avancer';
  document.body.appendChild(hint);
  var stepBtns = hud.querySelectorAll('[data-room]');
  rooms.forEach(function (r, i) {
    if (i === rooms.length - 1) return;
    var n = document.createElement('div');
    n.className = 'room-next';
    n.innerHTML = '<button type="button"><span>Salle suivante</span><b>' + pad(i + 1) + ' · ' + (NAMES[rooms[i + 1].id] || rooms[i + 1].id) + '</b><i class="fas fa-arrow-right" aria-hidden="true"></i></button>';
    n.querySelector('button').addEventListener('click', function () { go(i + 1); });
    r.appendChild(n);
  });

  hud.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.room) go(+b.dataset.room);
    else if (b.dataset.dir) go(k + +b.dataset.dir);
  });

  function updateUI() {
    if (k < 0) return;
    stepBtns.forEach(function (b, i) {
      b.classList.toggle('on', i === k);
      b.classList.toggle('done', i < k);
      if (i === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    hud.style.setProperty('--prog', (k / (rooms.length - 1)).toFixed(3));
    hud.querySelector('[data-dir="-1"]').disabled = k === 0;
    hud.querySelector('[data-dir="1"]').disabled = k === rooms.length - 1;
    if (sP) sP.style.transform = 'scaleX(' + (k / (rooms.length - 1)) + ')';
    document.querySelectorAll('.nav-links a').forEach(function (a) {
      a.classList.toggle('act', a.getAttribute('href') === '#' + rooms[k].id);
    });
    if (history.replaceState) history.replaceState(null, '', k ? '#' + rooms[k].id : location.pathname + location.search);
  }

  /* ─── Déplacement de la caméra ───────────────────────── */
  var tw = 0;
  function flyTo(target, ms) {
    cancelAnimationFrame(tw);
    if (reduce || !ms) { cam = target; paintScene(); return; }
    var from = cam, t0 = 0;
    (function f(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / ms, 1), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      cam = from + (target - from) * e; paintScene();
      if (p < 1) tw = requestAnimationFrame(f);
    })(performance.now());
  }

  function show(i) {
    rooms.forEach(function (r, j) { r.classList.toggle('on', j === i); });
    rooms[i].scrollTop = 0;
  }

  function go(i, el) {
    i = Math.max(0, Math.min(rooms.length - 1, i));
    if (swiping()) {
      if (i === k) { // déjà dans cette salle : on remonte en haut (ou jusqu'à l'élément visé)
        var rr = rooms[i];
        rr.scrollTo({ top: el ? Math.max(0, el.getBoundingClientRect().top - rr.getBoundingClientRect().top + rr.scrollTop - 80) : 0, behavior: reduce ? 'auto' : 'smooth' });
        return;
      }
      main.scrollTo({ left: i * main.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
      if (el) setTimeout(function () {
        var r = rooms[i];
        r.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top - r.getBoundingClientRect().top + r.scrollTop - 80), behavior: reduce ? 'auto' : 'smooth' });
      }, 450);
      return;
    }
    if (walking()) {
      var t = el || rooms[i];
      window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 64, behavior: reduce ? 'auto' : 'smooth' });
      return;
    }
    if (!on()) return;
    if (i === k) { // déjà dans cette salle (ex. « Travaillons ensemble » en bas de Contact)
      if (el) reach(el); else rooms[k].scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      return;
    }
    if (busy) return;
    busy = true; hint.classList.add('gone');
    var dir = i > k ? 1 : -1, out = rooms[k], inn = rooms[i], span = Math.abs(i - k);
    flyTo(i * D, reduce ? 0 : lite() ? Math.min(450 + span * 90, 800) : Math.min(800 + span * 180, 1500));
    if (reduce) { show(i); k = i; updateUI(); busy = false; if (el) reach(el); focusRoom(); return; }
    out.classList.add(dir > 0 ? 'out-f' : 'out-b');
    var outMs = lite() ? 200 : 360, inMs = lite() ? 380 : 620;
    setTimeout(function () {
      out.classList.remove('on', 'out-f', 'out-b');
      inn.classList.add('on', dir > 0 ? 'in-f' : 'in-b'); inn.scrollTop = 0;
      k = i; updateUI();
      setTimeout(function () {
        inn.classList.remove('in-f', 'in-b'); busy = false;
        if (el) reach(el);
        focusRoom();
      }, inMs);
    }, outMs);
  }
  function reach(el) {
    var r = rooms[k], top = el.getBoundingClientRect().top - r.getBoundingClientRect().top + r.scrollTop - 100;
    r.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
  }
  function focusRoom() {
    var h = rooms[k].querySelector('h1, h2');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }

  /* ─── Commandes : molette, clavier, glisser, liens ───── */
  function on() { return root.classList.contains('corridor'); }        // couloir par salles (ordinateur)
  function walking() { return root.classList.contains('corridor-walk'); } // marche au défilement (mobile)
  function swiping() { return root.classList.contains('corridor-swipe'); } // salles à glisser (mobile)
  function active() { return on() || walking() || swiping(); }

  /* ─── Mobile : salles à glisser ──────────────────────── */
  var covers = [], sTick = false;
  function theme() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  function buildCovers() {
    if (covers.length) return;
    covers = rooms.map(function (r, i) {
      var c = document.createElement('div');
      c.className = 'room-cover'; c.setAttribute('aria-hidden', 'true');
      c.innerHTML = '<div class="rc-img"></div><div class="rc-txt"><span class="rc-n">' + pad(i) + '</span><span class="rc-t">' + (NAMES[r.id] || r.id) + '</span></div>';
      r.insertBefore(c, r.firstChild);
      return c;
    });
  }
  function paintCovers() { // seulement la salle visible et ses voisines (chargement léger)
    covers.forEach(function (c, i) {
      var img = c.firstChild, want = Math.abs(i - k) <= 1 ? 'url(img/rooms/' + theme() + '-' + i + '.webp)' : '';
      if (want && img.dataset.src !== want) { img.style.backgroundImage = want; img.dataset.src = want; }
    });
  }
  function swipeSync() {
    sTick = false;
    if (!swiping()) return;
    var i = Math.round(main.scrollLeft / Math.max(main.clientWidth, 1));
    i = Math.max(0, Math.min(rooms.length - 1, i));
    if (i !== k) {
      if (k >= 0) { hint.classList.add('gone'); store2('swipeHint', '1'); }
      k = i; updateUI(); paintCovers();
      rooms[i].classList.add('seen');
    }
  }
  main.addEventListener('scroll', function () {
    if (swiping() && !sTick) { sTick = true; requestAnimationFrame(swipeSync); }
  }, { passive: true });
  window.addEventListener('resize', function () {
    if (swiping() && k >= 0) main.scrollLeft = k * main.clientWidth;
  });
  function store2(key, v) { try { if (v == null) return localStorage.getItem(key); localStorage.setItem(key, v); } catch (e) { return null; } }
  new MutationObserver(paintCovers).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  // mode marche : la position de défilement fait avancer la caméra dans le couloir
  var wTick = false;
  function walkFrame() {
    wTick = false;
    if (!walking()) return;
    var y = window.scrollY + innerHeight * .45, i = 0;
    for (var j = 0; j < rooms.length; j++) if (rooms[j].offsetTop <= y) i = j;
    var r = rooms[i], f = Math.min(Math.max((y - r.offsetTop) / r.offsetHeight, 0), 1);
    cam = (i + f) * D; paintScene();
    if (i !== k) { k = i; updateUI(); }
    if (window.scrollY > 160) hint.classList.add('gone');
  }
  window.addEventListener('scroll', function () {
    if (walking() && !wTick) { wTick = true; requestAnimationFrame(walkFrame); }
  }, { passive: true });
  window.addEventListener('resize', function () { if (walking()) walkFrame(); });
  var acc = 0, accT = 0;
  window.addEventListener('wheel', function (e) {
    if (!on() || e.ctrlKey) return;
    if (e.target.closest && e.target.closest('.skx-stage')) return;
    var r = rooms[k], atBottom = r.scrollTop + r.clientHeight >= r.scrollHeight - 2, atTop = r.scrollTop <= 1;
    var dy = e.deltaY;
    if ((dy > 0 && !atBottom) || (dy < 0 && !atTop)) { acc = 0; return; }
    e.preventDefault();
    if (busy) return;
    clearTimeout(accT); accT = setTimeout(function () { acc = 0; }, 260);
    acc += dy;
    if (acc > 120) { acc = 0; go(k + 1); }
    if (acc < -120) { acc = 0; go(k - 1); }
  }, { passive: false });

  document.addEventListener('keydown', function (e) {
    if (!on() || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || e.target.isContentEditable) return;
    if (document.getElementById('mNav').classList.contains('open')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(k + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(k - 1); }
    else if (e.key === 'Home' && t !== 'BUTTON') { e.preventDefault(); go(0); }
    else if (e.key === 'End' && t !== 'BUTTON') { e.preventDefault(); go(rooms.length - 1); }
  });

  var tx = 0, ty = 0, tt = 0;
  document.addEventListener('touchstart', function (e) {
    if (!on() || e.touches.length !== 1) return;
    tx = e.touches[0].clientX; ty = e.touches[0].clientY; tt = Date.now();
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!on() || !tt) return;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty, dt = Date.now() - tt; tt = 0;
    if (dt < 700 && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) go(k + (dx < 0 ? 1 : -1));
  }, { passive: true });

  // les liens internes (#projects, #contact…) mènent à la bonne salle
  document.addEventListener('click', function (e) {
    if (!on() && !swiping()) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (id === 'main') { e.preventDefault(); if (on()) focusRoom(); return; }
    var tgt = id ? document.getElementById(id) : rooms[0];
    var room = tgt && roomOf(tgt);
    if (!room) return;
    e.preventDefault();
    go(rooms.indexOf(room), tgt !== room ? tgt : null);
  }, true);

  // la ligne de l'expérience se dessine aussi quand on défile dans la salle
  var tl = document.querySelector('.tl');
  rooms.forEach(function (r) {
    r.addEventListener('scroll', function () {
      if (!tl || !r.contains(tl) || reduce) return;
      var b = tl.getBoundingClientRect(), p = Math.min(Math.max((innerHeight * .75 - b.top) / b.height, 0), 1);
      tl.style.setProperty('--p', p.toFixed(3));
    }, { passive: true });
  });

  /* ─── Entrée / sortie du mode exploration ────────────── */
  var gBtn = document.getElementById('gBtn');
  function pressed(p) {
    if (!gBtn) return;
    gBtn.setAttribute('aria-pressed', String(p));
    gBtn.setAttribute('aria-label', p ? 'Passer en mode classique (sans décor)' : 'Passer en mode exploration (couloir)');
    gBtn.title = p ? 'Mode classique' : 'Mode exploration';
  }
  function enter(save) {
    if (save) store('corridor');
    pressed(true);
    if (lite()) { // mobile : salles plein écran à glisser
      var idx0 = 0, y0 = window.scrollY;
      rooms.forEach(function (r, i) { if (r.offsetTop - 200 <= y0) idx0 = i; });
      if (location.hash) { var t0 = document.getElementById(location.hash.slice(1)); var r0 = t0 && roomOf(t0); if (r0) idx0 = rooms.indexOf(r0); }
      buildCovers();
      root.classList.add('corridor-swipe');
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (hdr) { hdr.classList.add('sc'); hdr.classList.remove('hide'); }
      hint.innerHTML = '<i class="fas fa-hand-pointer" aria-hidden="true"></i> Glissez <b>←&nbsp;→</b> pour changer de salle';
      if (store2('swipeHint')) hint.classList.add('gone');
      k = -1;
      main.scrollLeft = idx0 * main.clientWidth;
      swipeSync();
      return;
    }
    hint.innerHTML = '<i class="fas fa-gamepad" aria-hidden="true"></i> Molette, flèches <kbd>←</kbd> <kbd>→</kbd> ou « Salle suivante »';
    var y = window.scrollY, idx = 0;
    rooms.forEach(function (r, i) { if (r.offsetTop - 200 <= y) idx = i; });
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); var rm = t && roomOf(t); if (rm) idx = rooms.indexOf(rm); }
    root.classList.add('corridor');
    window.scrollTo({ top: 0, behavior: 'instant' });
    k = idx; show(k); cam = k * D; paintScene(); updateUI();
    if (hdr) { hdr.classList.add('sc'); hdr.classList.remove('hide'); }
    syncLite();
  }
  function exit(save) {
    if (save) store('classic');
    pressed(false);
    if (walking()) { root.classList.remove('corridor-walk'); return; }
    if (swiping()) {
      var cur0 = rooms[Math.max(k, 0)];
      root.classList.remove('corridor-swipe');
      window.scrollTo({ top: cur0.offsetTop - 64, behavior: 'instant' });
      return;
    }
    var cur = rooms[k];
    root.classList.remove('corridor');
    rooms.forEach(function (r) { r.classList.remove('on', 'in-f', 'in-b', 'out-f', 'out-b'); });
    window.scrollTo({ top: cur.offsetTop - 70, behavior: 'instant' });
    if (g) g.setActive(false);
  }
  if (gBtn) gBtn.addEventListener('click', function () { active() ? exit(true) : enter(true); });

  var pref = store();
  if (pref ? pref === 'corridor' : !reduce) enter(false);
  else pressed(false);
})();
