/* ═══════════════════════════════════════════════════════════
   Explorateur de compétences — Jeremy Itshimbu
   Carte interactive : 5 pôles, chaque outil relié à son pôle
   et aux outils voisins. Survol = met en évidence les liens,
   clic = détails, glisser = réorganiser.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var host = document.getElementById('skx');
  if (!host) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ─── Où chaque compétence est utilisée ───────────────── */
  var USES = {
    tonapp:    { t: 'TonApp — réservation & rappels WhatsApp', href: '#projects', i: 'fas fa-calendar-check' },
    jengatech: { t: 'JengaTech — mon agence web', href: '#projects', i: 'fas fa-building' },
    alegria:   { t: "Alegria Shop Flower's — boutique en ligne", href: '#projects', i: 'fas fa-seedling' },
    portfolio: { t: 'Ce portfolio', href: '#home', i: 'fas fa-user' },
    lab:       { t: 'La simulation « Du capteur à l\'interface »', href: '#lab', i: 'fas fa-microchip' },
    unh:       { t: 'Formation IA & Robotique (IoT) — UNH', href: '#experience', i: 'fas fa-graduation-cap' },
    startup:   { t: 'UI Designer en startup', href: '#experience', i: 'fas fa-briefcase' },
    freelance: { t: 'Missions freelance', href: '#experience', i: 'fas fa-briefcase' },
    github:    { t: 'Mes dépôts sur GitHub', href: 'https://github.com/Jeremy-itshimbu796-ai', i: 'fab fa-github', ext: true }
  };

  /* ─── Pôles ───────────────────────────────────────────── */
  var HUBS = [
    { id: 'web',    name: 'Développement web',        i: 'fas fa-code',               c: '#818cf8', at: [.25, .28],
      d: 'Des sites et des applications rapides, accessibles et responsives — de la page vitrine à l\'application complète.' },
    { id: 'design', name: 'Design & UX',              i: 'fas fa-palette',            c: '#f472b6', at: [.2, .78],
      d: 'Des interfaces pensées pour l\'utilisateur : maquettes, prototypes et systèmes de design cohérents.' },
    { id: 'tools',  name: 'Outils & qualité',         i: 'fas fa-screwdriver-wrench', c: '#fbbf24', at: [.5, .55],
      d: 'Ce qui rend un projet fiable : versionnement, outillage moderne, performance, référencement et accessibilité.' },
    { id: 'ai',     name: 'Intelligence artificielle', i: 'fas fa-brain',             c: '#22d3ee', at: [.78, .25],
      d: 'Des modèles qui analysent, voient et dialoguent : réseaux de neurones, vision par ordinateur et assistants conversationnels.' },
    { id: 'iot',    name: 'Robotique & IoT',          i: 'fas fa-microchip',          c: '#34d399', at: [.8, .76],
      d: 'Des objets connectés et des robots qui mesurent et agissent dans le monde réel, reliés au réseau en temps réel.' }
  ];

  /* ─── Compétences ─────────────────────────────────────── */
  var SKILLS = [
    // Développement web
    { id: 'html', h: 'web', name: 'HTML5', i: 'fab fa-html5', u: ['alegria', 'portfolio'], l: [],
      d: 'La structure sémantique de chaque page, pensée pour l\'accessibilité et le référencement.' },
    { id: 'css', h: 'web', name: 'CSS3', i: 'fab fa-css3-alt', u: ['alegria', 'portfolio'], l: ['html'],
      d: 'Mises en page modernes (Grid, Flexbox), thèmes clair et sombre, animations fluides.' },
    { id: 'sass', h: 'web', name: 'Sass / SCSS', i: 'fab fa-sass', u: [], l: ['css'],
      d: 'Des feuilles de style organisées et réutilisables pour les projets plus importants.' },
    { id: 'js', h: 'web', name: 'JavaScript', i: 'fab fa-js', u: ['alegria', 'portfolio', 'lab'], l: ['html'],
      d: 'L\'interactivité : panier, filtres, formulaires… et les simulations de cette page.' },
    { id: 'react', h: 'web', name: 'React', i: 'fab fa-react', u: ['tonapp'], l: ['js'],
      d: 'Des interfaces en composants réutilisables, faciles à faire évoluer.' },
    { id: 'next', h: 'web', name: 'Next.js', i: 'fas fa-n', u: ['tonapp'], l: ['react'],
      d: 'Des applications React complètes : rendu serveur, routage, application installable (PWA).' },
    { id: 'vue', h: 'web', name: 'Vue.js', i: 'fab fa-vuejs', u: ['jengatech'], l: ['js'],
      d: 'Des sites dynamiques et réactifs, avec une base de code claire.' },
    { id: 'tw', h: 'web', name: 'Tailwind CSS', i: 'fas fa-wind', u: [], l: ['css'],
      d: 'Une mise en forme rapide et cohérente, directement dans les composants.' },
    // Design & UX
    { id: 'figma', h: 'design', name: 'Figma', i: 'fab fa-figma', u: ['tonapp', 'startup'], l: [],
      d: 'Maquettes, prototypes cliquables et passage de relais aux développeurs.' },
    { id: 'uiux', h: 'design', name: 'UI / UX', i: 'fas fa-object-group', u: ['tonapp', 'startup'], l: ['figma'],
      d: 'Des parcours simples : comprendre le besoin, réduire les frictions, tester.' },
    { id: 'resp', h: 'design', name: 'Responsive', i: 'fas fa-mobile-screen', u: ['tonapp', 'alegria'], l: ['css'],
      d: 'Des interfaces pensées d\'abord pour le mobile, puis adaptées à tous les écrans.' },
    { id: 'ds', h: 'design', name: 'Design systems', i: 'fas fa-layer-group', u: ['startup'], l: ['uiux'],
      d: 'Composants, couleurs et typographies cohérents d\'un écran à l\'autre.' },
    { id: 'gsap', h: 'design', name: 'GSAP', i: 'fas fa-bolt', u: ['freelance'], l: ['js'],
      d: 'Des animations et micro-interactions soignées, qui guident sans distraire.' },
    // Outils & qualité
    { id: 'git', h: 'tools', name: 'Git & GitHub', i: 'fab fa-git-alt', u: ['github'], l: [],
      d: 'Versionnement du code et publication des projets.' },
    { id: 'vite', h: 'tools', name: 'Vite', i: 'fas fa-bolt-lightning', u: ['jengatech'], l: ['vue'],
      d: 'Un outil de build rapide pour les projets web modernes.' },
    { id: 'seo', h: 'tools', name: 'SEO', i: 'fas fa-magnifying-glass', u: ['freelance'], l: ['html', 'perf'],
      d: 'Structure, contenus et métadonnées pour être trouvé sur Google.' },
    { id: 'perf', h: 'tools', name: 'Performance', i: 'fas fa-gauge-high', u: ['unh', 'freelance'], l: [],
      d: 'Des pages légères et rapides, mesurées avec Lighthouse.' },
    { id: 'a11y', h: 'tools', name: 'Accessibilité', i: 'fas fa-universal-access', u: ['portfolio'], l: ['uiux', 'html'],
      d: 'Des sites utilisables par tous : contrastes, navigation au clavier, lecteurs d\'écran.' },
    // Intelligence artificielle
    { id: 'py', h: 'ai', name: 'Python', i: 'fab fa-python', u: ['unh'], l: [],
      d: 'Le langage de base de mes projets d\'IA et de traitement de données.' },
    { id: 'tf', h: 'ai', name: 'TensorFlow', i: 'fas fa-network-wired', u: ['unh', 'lab'], l: ['py'],
      d: 'Entraîner des réseaux de neurones — le principe illustré dans la simulation.' },
    { id: 'cv', h: 'ai', name: 'OpenCV', i: 'fas fa-eye', u: ['unh'], l: ['py', 'rpi'],
      d: 'La vision par ordinateur : analyser des images et des flux vidéo.' },
    { id: 'oai', h: 'ai', name: 'OpenAI', i: 'fas fa-comment-dots', u: ['jengatech'], l: ['lc'],
      d: 'Des modèles de langage pour créer des assistants et des chatbots.' },
    { id: 'lc', h: 'ai', name: 'LangChain', i: 'fas fa-link', u: ['jengatech'], l: ['py'],
      d: 'Assembler modèles de langage, données et outils dans des assistants IA.' },
    // Robotique & IoT
    { id: 'cpp', h: 'iot', name: 'C++', i: 'fas fa-code', u: ['unh'], l: [],
      d: 'La programmation des microcontrôleurs, au plus près du matériel.' },
    { id: 'ard', h: 'iot', name: 'Arduino', i: 'fas fa-microchip', u: ['unh'], l: ['cpp'],
      d: 'Le prototypage rapide de capteurs et d\'actionneurs.' },
    { id: 'esp', h: 'iot', name: 'ESP32', i: 'fas fa-wifi', u: ['unh', 'lab'], l: ['cpp', 'mqtt'],
      d: 'Un microcontrôleur Wi-Fi au cœur des objets connectés.' },
    { id: 'rpi', h: 'iot', name: 'Raspberry Pi', i: 'fab fa-raspberry-pi', u: ['unh'], l: ['py', 'mqtt'],
      d: 'Un mini-ordinateur pour piloter robots et passerelles IoT, et y faire tourner de l\'IA.' },
    { id: 'mqtt', h: 'iot', name: 'MQTT', i: 'fas fa-tower-cell', u: ['unh', 'lab'], l: [],
      d: 'Un protocole léger pour faire circuler les mesures entre objets connectés et serveurs.' }
  ];

  /* ─── Construction du graphe ──────────────────────────── */
  var stage = host.querySelector('.skx-stage');
  var canvas = host.querySelector('canvas');
  var panel = host.querySelector('.skx-panel');
  var legend = host.querySelector('.skx-legend');
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, DPR = 1;

  var nodes = [], byId = {}, edges = [];
  HUBS.forEach(function (h) { var n = node(h, true); n.c = h.c; byId[h.id] = n; });
  SKILLS.forEach(function (s) { var n = node(s, false); n.c = byId[s.h].c; n.hub = byId[s.h]; byId[s.id] = n; });
  SKILLS.forEach(function (s) {
    edges.push({ a: byId[s.id], b: byId[s.h], hub: true });
    s.l.forEach(function (o) { edges.push({ a: byId[s.id], b: byId[o], hub: false }); });
  });
  nodes.forEach(function (n) { n.adj = []; });
  edges.forEach(function (e) { e.a.adj.push(e.b); e.b.adj.push(e.a); });

  function node(d, isHub) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'skn' + (isHub ? ' hub' : '');
    b.innerHTML = '<i class="' + d.i + '" aria-hidden="true"></i><span>' + d.name + '</span>';
    b.style.setProperty('--c', isHub ? d.c : HUBS.filter(function (h) { return h.id === d.h; })[0].c);
    stage.appendChild(b);
    var n = { d: d, el: b, isHub: isHub, x: 0, y: 0, vx: 0, vy: 0, w: 0, h: 0, fixed: false, ph: Math.random() * 6.28 };
    nodes.push(n);
    return n;
  }

  // légende / filtres
  HUBS.forEach(function (h) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'skx-tag'; b.style.setProperty('--c', h.c);
    b.innerHTML = '<i aria-hidden="true"></i>' + h.name;
    b.addEventListener('click', function () { select(byId[h.id]); });
    legend.appendChild(b); byId[h.id].tag = b;
  });

  /* ─── Physique (ressorts + collisions) ────────────────── */
  function measure() {
    W = stage.clientWidth; H = stage.clientHeight; DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    nodes.forEach(function (n) { n.w = n.el.offsetWidth; n.h = n.el.offsetHeight; });
  }
  function place() {
    nodes.forEach(function (n) {
      var h = n.isHub ? n : n.hub, a = Math.random() * 6.28;
      n.x = h.d.at[0] * W + (n.isHub ? 0 : Math.cos(a) * 90);
      n.y = h.d.at[1] * H + (n.isHub ? 0 : Math.sin(a) * 70);
      n.vx = n.vy = 0;
    });
  }
  function tick(alpha) {
    var i, j, a, b, s = Math.min(W / 760, 1.2), L = 108 * s;
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      if (a.isHub) { a.vx += (a.d.at[0] * W - a.x) * .04; a.vy += (a.d.at[1] * H - a.y) * .04; }
    }
    edges.forEach(function (e) { // ressorts
      var dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, d = Math.hypot(dx, dy) || 1;
      var rest = e.hub ? L : L * 1.2, k = e.hub ? .02 : .004, f = (d - rest) * k;
      dx /= d; dy /= d;
      e.a.vx += dx * f; e.a.vy += dy * f; e.b.vx -= dx * f; e.b.vy -= dy * f;
    });
    for (i = 0; i < nodes.length; i++) for (j = i + 1; j < nodes.length; j++) { // répulsion + collisions
      a = nodes[i]; b = nodes[j];
      var dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy || 1, d = Math.sqrt(d2);
      var rep = 900 * s / d2; a.vx -= dx / d * rep; a.vy -= dy / d * rep; b.vx += dx / d * rep; b.vy += dy / d * rep;
      var ox = (a.w + b.w) / 2 + 10 - Math.abs(dx), oy = (a.h + b.h) / 2 + 10 - Math.abs(dy);
      if (ox > 0 && oy > 0) {
        if (ox / (a.w + b.w) < oy / (a.h + b.h)) { var px = ox / 2 * (dx < 0 ? -1 : 1); a.x -= px; b.x += px; }
        else { var py = oy / 2 * (dy < 0 ? -1 : 1); a.y -= py; b.y += py; }
      }
    }
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      if (a.fixed) { a.vx = a.vy = 0; continue; }
      a.vx *= .82; a.vy *= .82;
      a.x += a.vx * alpha; a.y += a.vy * alpha;
      a.x = Math.max(a.w / 2 + 8, Math.min(W - a.w / 2 - 8, a.x));
      a.y = Math.max(a.h / 2 + 8, Math.min(H - a.h / 2 - 8, a.y));
    }
  }

  /* ─── Rendu ───────────────────────────────────────────── */
  var active = null, selected = null, t = 0;
  function rgba(hex, al) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + al + ')'; }
  function pos(n) { // léger flottement, purement visuel
    if (reduce || n.fixed) return { x: n.x, y: n.y };
    return { x: n.x + Math.sin(t * .6 + n.ph) * 2.2, y: n.y + Math.cos(t * .5 + n.ph) * 2.2 };
  }
  function render() {
    var focus = active || selected, light = document.documentElement.getAttribute('data-theme') === 'light';
    var P = {};
    nodes.forEach(function (n) {
      var p = pos(n); P[n.d.id] = p;
      n.el.style.transform = 'translate(' + (p.x - n.w / 2).toFixed(1) + 'px,' + (p.y - n.h / 2).toFixed(1) + 'px)';
    });
    ctx.clearRect(0, 0, W, H);
    edges.forEach(function (e) {
      var on = focus && (e.a === focus || e.b === focus || (focus.isHub && (e.a.hub === focus || e.b.hub === focus) && e.hub));
      var col = e.hub ? e.a.c : (light ? '#6b6b7a' : '#a1a1aa');
      var al = focus ? (on ? .85 : .05) : (e.hub ? .28 : .16);
      ctx.strokeStyle = rgba(col, al); ctx.lineWidth = on ? 1.6 : 1;
      ctx.setLineDash(e.hub ? [] : [3, 4]);
      var a = P[e.a.d.id], b = P[e.b.d.id];
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });
    ctx.setLineDash([]);
  }
  function highlight() {
    var focus = active || selected, lit = {};
    if (focus) {
      lit[focus.d.id] = 1;
      focus.adj.forEach(function (n) { lit[n.d.id] = 1; });
      if (focus.isHub) nodes.forEach(function (n) { if (n.hub === focus) lit[n.d.id] = 1; });
    }
    host.classList.toggle('focus', !!focus);
    nodes.forEach(function (n) {
      n.el.classList.toggle('lit', !!lit[n.d.id]);
      n.el.classList.toggle('sel', n === selected);
      n.el.setAttribute('aria-pressed', String(n === selected));
    });
    HUBS.forEach(function (h) { byId[h.id].tag.classList.toggle('on', selected === byId[h.id] || (selected && selected.hub === byId[h.id])); });
  }

  /* ─── Panneau de détails ──────────────────────────────── */
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function showPanel(n) {
    var html;
    if (!n) {
      html = '<p class="skp-k">Explorer</p><h3 class="skp-t">' + SKILLS.length + ' compétences, ' + HUBS.length + ' domaines</h3>' +
        '<p class="skp-d">Survolez un élément pour voir ses liens, cliquez pour le découvrir, faites-le glisser pour réorganiser la carte.</p>' +
        '<div class="skp-hubs">' + HUBS.map(function (h) {
          return '<button type="button" data-go="' + h.id + '" style="--c:' + h.c + '"><i class="' + h.i + '" aria-hidden="true"></i>' + esc(h.name) +
            '<small>' + SKILLS.filter(function (s) { return s.h === h.id; }).length + '</small></button>';
        }).join('') + '</div>';
    } else if (n.isHub) {
      var list = nodes.filter(function (m) { return m.hub === n; });
      html = '<p class="skp-k" style="--c:' + n.c + '"><i aria-hidden="true"></i>Domaine</p><h3 class="skp-t">' + esc(n.d.name) + '</h3>' +
        '<p class="skp-d">' + esc(n.d.d) + '</p><p class="skp-s">Outils</p><div class="skp-chips">' +
        list.map(function (m) { return chip(m); }).join('') + '</div>';
    } else {
      var uses = n.d.u.map(function (k) { return USES[k]; });
      var rel = n.adj.filter(function (m) { return !m.isHub; });
      html = '<p class="skp-k" style="--c:' + n.c + '"><i aria-hidden="true"></i>' + esc(n.hub.d.name) + '</p>' +
        '<h3 class="skp-t"><span class="skp-ic" style="--c:' + n.c + '"><i class="' + n.d.i + '" aria-hidden="true"></i></span>' + esc(n.d.name) + '</h3>' +
        '<p class="skp-d">' + esc(n.d.d) + '</p>' +
        (uses.length ? '<p class="skp-s">Où je l\'utilise</p><ul class="skp-uses">' + uses.map(function (u) {
          return '<li><a href="' + u.href + '"' + (u.ext ? ' target="_blank" rel="noopener"' : '') + '><i class="' + u.i + '" aria-hidden="true"></i>' + esc(u.t) + '</a></li>';
        }).join('') + '</ul>' : '') +
        (rel.length ? '<p class="skp-s">Lié à</p><div class="skp-chips">' + rel.map(function (m) { return chip(m); }).join('') + '</div>' : '') +
        '<button type="button" class="skp-back" data-go="' + n.hub.d.id + '"><i class="fas fa-arrow-left" aria-hidden="true"></i> ' + esc(n.hub.d.name) + '</button>';
    }
    panel.innerHTML = '<div class="skp-in">' + html + '</div>';
  }
  function chip(m) { return '<button type="button" data-go="' + m.d.id + '" style="--c:' + m.c + '"><i class="' + m.d.i + '" aria-hidden="true"></i>' + esc(m.d.name) + '</button>'; }
  panel.addEventListener('click', function (e) {
    var b = e.target.closest('[data-go]'); if (b) select(byId[b.dataset.go]);
  });

  function select(n) {
    selected = selected === n ? null : n;
    showPanel(selected); highlight(); wake();
  }

  /* ─── Interactions : survol, clic, glisser ────────────── */
  var drag = null;
  nodes.forEach(function (n) {
    n.el.addEventListener('pointerenter', function () { if (!drag) { active = n; highlight(); wake(); } });
    n.el.addEventListener('pointerleave', function () { if (!drag) { active = null; highlight(); wake(); } });
    n.el.addEventListener('focus', function () { active = n; highlight(); wake(); });
    n.el.addEventListener('blur', function () { active = null; highlight(); wake(); });
    n.el.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      var r = stage.getBoundingClientRect();
      drag = { n: n, sx: e.clientX, sy: e.clientY, ox: n.x - (e.clientX - r.left), oy: n.y - (e.clientY - r.top), moved: false };
      n.el.setPointerCapture(e.pointerId);
    });
    n.el.addEventListener('pointermove', function (e) {
      if (!drag || drag.n !== n) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5) return;
      var r = stage.getBoundingClientRect();
      drag.moved = true; n.fixed = true; host.classList.add('dragging');
      n.x = e.clientX - r.left + drag.ox; n.y = e.clientY - r.top + drag.oy;
      heat = 1; wake();
    });
    n.el.addEventListener('pointerup', function () {
      if (!drag || drag.n !== n) return;
      var wasDrag = drag.moved; drag = null; n.fixed = false; host.classList.remove('dragging');
      if (wasDrag) n.el.dataset.dragged = '1';
    });
    n.el.addEventListener('click', function () {
      if (n.el.dataset.dragged) { delete n.el.dataset.dragged; return; }
      select(n);
    });
  });
  host.querySelector('.skx-reset').addEventListener('click', function () {
    place(); for (var k = 0; k < 400; k++) tick(1); selected = null; showPanel(null); highlight(); heat = 0; wake();
  });

  /* ─── Boucle : ne tourne que si la carte est visible ──── */
  var heat = 0, visible = false, raf = 0, last = 0;
  function frame(ts) {
    var dt = Math.min((ts - (last || ts)) / 1000, .05); last = ts; t += dt;
    if (heat > .01) { tick(Math.max(heat, .2)); heat *= .97; }
    render();
    raf = (visible && !document.hidden && (!reduce || heat > .01 || drag)) ? requestAnimationFrame(frame) : 0;
  }
  function wake() { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); } else if (!visible) render(); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; wake(); }, { threshold: .05 }).observe(stage);
  } else { visible = true; }
  document.addEventListener('visibilitychange', wake);
  new MutationObserver(function () { render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* ─── Démarrage ───────────────────────────────────────── */
  function init() {
    if (!stage.offsetWidth) return; // carte masquée (mobile)
    var first = !W;
    var oldW = W, oldH = H;
    measure();
    if (first) { place(); for (var k = 0; k < 500; k++) tick(1); }
    else { nodes.forEach(function (n) { n.x *= W / oldW; n.y *= H / oldH; }); for (var k2 = 0; k2 < 120; k2++) tick(1); }
    render();
  }
  host.classList.add('ready');
  showPanel(null); highlight();
  if ('ResizeObserver' in window) new ResizeObserver(init).observe(stage); else window.addEventListener('resize', init);
  // les polices changent la taille des étiquettes : on remesure une fois chargées
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (W) { measure(); for (var k = 0; k < 150; k++) tick(1); render(); } });
  init();
})();
