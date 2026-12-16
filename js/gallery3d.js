/* ═══════════════════════════════════════════════════════════
   Galerie 3D — le décor du mode exploration (ordinateur)
   Une galerie qu'on parcourt salle par salle : parquet, murs,
   bandeaux lumineux, embrasures numérotées et œuvres accrochées
   (tes affiches de projets, ta photo, des œuvres générées).
   Three.js r128, rendu uniquement quand quelque chose bouge.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  window.Gallery3D = function (host, names, opts) {
    opts = opts || {};
    var THREE = window.THREE;
    var N = names.length, SP = 12, W = 7, H = 3.6, DOOR_W = 3.2, DOOR_H = 2.85, L = N * SP + 6;
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.preserve });
    } catch (e) { return null; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.className = 'g3d';
    host.appendChild(renderer.domElement);
    var maxAniso = renderer.capabilities.getMaxAnisotropy();

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(opts.fov || 62, 1, 0.1, 140);
    scene.fog = new THREE.Fog(0x000000, 10, 46);

    /* ─── Palettes clair / sombre ─────────────────────────── */
    var PAL = {
      light: { bg: 0xf1eee8, wall: 0xeeeae3, ceil: 0xf6f4f0, trim: 0x2b2b33, wood: ['#b88d60', '#b2865a', '#bd9366', '#ae8357'], amb: .62, hemi: .55, pt: .55, exp: 1.02, glow: .32, strip: 0xffffff },
      dark:  { bg: 0x0a0a0f, wall: 0x26252f, ceil: 0x121218, trim: 0x0c0c10, wood: ['#4b3526', '#46311f', '#503828', '#432f22'], amb: .16, hemi: .22, pt: 1.0, exp: 1.1, glow: .85, strip: 0xdfe3ff }
    };
    var pal = PAL.dark;

    /* ─── Textures générées ───────────────────────────────── */
    function canvasTex(w, h, draw, srgb) {
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      var t = new THREE.CanvasTexture(c);
      if (srgb !== false) t.encoding = THREE.sRGBEncoding;
      t.anisotropy = maxAniso;
      return t;
    }
    function woodTex(cols) {
      var t = canvasTex(1024, 1024, function (g, w, h) {
        var rows = 14, rh = h / rows;
        for (var r = 0; r < rows; r++) {
          var x = -Math.random() * 300;
          while (x < w) {
            var len = 420 + Math.random() * 380;
            g.fillStyle = cols[(Math.random() * cols.length) | 0];
            g.fillRect(x, r * rh, len, rh);
            g.globalAlpha = .06;
            for (var k = 0; k < 9; k++) { // veinage
              g.strokeStyle = Math.random() < .5 ? '#000' : '#fff'; g.lineWidth = 1 + Math.random() * 2;
              var y = r * rh + Math.random() * rh;
              g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len * .3, y + 6, x + len * .6, y - 6, x + len, y + 2); g.stroke();
            }
            g.globalAlpha = .22; g.fillStyle = '#000'; g.fillRect(x + len - 2, r * rh, 2, rh); g.globalAlpha = 1;
            x += len;
          }
          g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, r * rh, w, 2);
        }
      });
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(W / 4, L / 4);
      return t;
    }
    var glowTex = canvasTex(256, 512, function (g, w, h) { // halo de spot sur le mur
      var gr = g.createRadialGradient(w / 2, 40, 4, w / 2, 120, h * .62);
      gr.addColorStop(0, 'rgba(255,244,225,.95)'); gr.addColorStop(.35, 'rgba(255,236,205,.35)'); gr.addColorStop(1, 'rgba(255,236,205,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    var poolTex = canvasTex(256, 256, function (g, w, h) { // tache de lumière au sol
      var gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,240,215,.55)'); gr.addColorStop(1, 'rgba(255,240,215,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });

    /* ─── Matériaux ───────────────────────────────────────── */
    var mWall = new THREE.MeshStandardMaterial({ color: pal.wall, roughness: .92 });
    var mCeil = new THREE.MeshStandardMaterial({ color: pal.ceil, roughness: 1 });
    var mTrim = new THREE.MeshStandardMaterial({ color: pal.trim, roughness: .55, metalness: .2 });
    var mFloor = new THREE.MeshStandardMaterial({ map: woodTex(pal.wood), roughness: .62, metalness: .02 });
    var mStrip = new THREE.MeshBasicMaterial({ color: pal.strip, toneMapped: false });
    var glowMats = [];
    function glowMat(tex) {
      var m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: pal.glow, toneMapped: false });
      glowMats.push(m); return m;
    }

    /* ─── Architecture ────────────────────────────────────── */
    var z0 = SP / 2 + 1.5; // mur derrière le point de départ
    function box(w, h, d, x, y, z, m) {
      var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); scene.add(b); return b;
    }
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), mFloor);
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, z0 - L / 2); scene.add(floor);
    var ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, L), mCeil);
    ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, z0 - L / 2); scene.add(ceil);
    [-1, 1].forEach(function (s) {
      var w = new THREE.Mesh(new THREE.PlaneGeometry(L, H), mWall);
      w.rotation.y = -s * Math.PI / 2; w.position.set(s * W / 2, H / 2, z0 - L / 2); scene.add(w);
      box(.04, .12, L, s * (W / 2 - .02), .06, z0 - L / 2, mTrim); // plinthe
    });
    var back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mWall); back.position.set(0, H / 2, z0 - L + .01); scene.add(back);
    var front = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mWall); front.rotation.y = Math.PI; front.position.set(0, H / 2, z0); scene.add(front);

    // cloisons avec embrasure entre deux salles
    var side = (W - DOOR_W) / 2, T = .32;
    function partition(z) {
      box(side, H, T, -W / 2 + side / 2, H / 2, z, mWall);
      box(side, H, T, W / 2 - side / 2, H / 2, z, mWall);
      box(DOOR_W, H - DOOR_H, T, 0, DOOR_H + (H - DOOR_H) / 2, z, mWall);
      box(.07, DOOR_H, T + .04, -DOOR_W / 2, DOOR_H / 2, z, mTrim); // chambranle
      box(.07, DOOR_H, T + .04, DOOR_W / 2, DOOR_H / 2, z, mTrim);
      box(DOOR_W + .07, .07, T + .04, 0, DOOR_H, z, mTrim);
    }

    // éclairage
    var amb = new THREE.AmbientLight(0xffffff, pal.amb); scene.add(amb);
    var hemi = new THREE.HemisphereLight(0xfff7ec, 0x2a2018, pal.hemi); scene.add(hemi);
    var pts = [];
    for (var i = 0; i < N; i++) {
      var zc = -i * SP;
      if (i < N - 1) partition(zc - SP / 2);
      // bandeaux lumineux au plafond
      for (var s = -1; s <= 1; s += 2) box(.12, .03, SP - 3, s * 1.6, H - .02, zc, mStrip);
      var p = new THREE.PointLight(0xfff1dd, pal.pt, 13, 1.6); p.position.set(0, H - .4, zc); scene.add(p); pts.push(p);
    }

    /* ─── Œuvres accrochées ───────────────────────────────── */
    var loader = new THREE.TextureLoader();
    function hang(tex, w, h, sideX, z, y) {
      var g = new THREE.Group(), fw = .07;
      var frame = new THREE.Mesh(new THREE.BoxGeometry(w + fw * 2, h + fw * 2, .05), mTrim); g.add(frame);
      var art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      art.position.z = .027; g.add(art);
      g.position.set(sideX * (W / 2 - .04), y || 1.62, z);
      g.rotation.y = -sideX * Math.PI / 2;
      scene.add(g);
      // halo du spot au-dessus + tache au sol
      var gl = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.7, 3.2), glowMat(glowTex));
      gl.position.set(sideX * (W / 2 - .012), H - 1.55, z); gl.rotation.y = -sideX * Math.PI / 2; scene.add(gl);
      var pool = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.3, 1.6), glowMat(poolTex));
      pool.rotation.x = -Math.PI / 2; pool.position.set(sideX * (W / 2 - 1.1), .005, z); scene.add(pool);
      box(.5, .06, .18, sideX * (W / 2 - .1), H - .05, z, mTrim); // rail du spot
    }
    function hangImg(src, w, h, sideX, z) { // position figée au moment de l'appel
      loader.load(src, function (t) { t.encoding = THREE.sRGBEncoding; t.anisotropy = maxAniso; hang(t, w, h, sideX, z); requestRender(); });
    }
    function poster(w, h, o) { // affiche typographique
      return canvasTex(w, h, function (g) {
        g.fillStyle = o.bg; g.fillRect(0, 0, w, h);
        if (o.art) o.art(g, w, h);
        g.fillStyle = o.kc || '#818cf8'; g.font = '600 ' + (w * .028) + 'px "DM Sans", sans-serif';
        if (o.k) { g.letterSpacing = '6px'; g.fillText(o.k.toUpperCase(), w * .08, h * .17); g.letterSpacing = '0px'; }
        g.fillStyle = o.fg || '#f3f2ff';
        var fs = o.fs || w * .085; g.font = (o.it ? 'italic ' : '') + '600 ' + fs + 'px "Cormorant Garamond", Georgia, serif';
        (o.t || []).forEach(function (line, i) { g.fillText(line, w * .08, h * (o.ty || .4) + i * fs * 1.08); });
        if (o.s) { g.fillStyle = o.sc || 'rgba(255,255,255,.6)'; g.font = '400 ' + (w * .03) + 'px "DM Sans", sans-serif';
          o.s.forEach(function (line, i) { g.fillText(line, w * .08, h * (o.sy || .8) + i * w * .045); }); }
      });
    }
    function netArt(g, w, h) { // réseau de neurones
      var L4 = [3, 6, 6, 3], X = [.18, .4, .62, .84], pts2 = L4.map(function (n, l) {
        var a = []; for (var i = 0; i < n; i++) a.push([X[l] * w, h * (.3 + (n === 1 ? .25 : i / (n - 1) * .5))]); return a;
      });
      g.lineWidth = 1.2;
      for (var l = 1; l < 4; l++) pts2[l].forEach(function (b) { pts2[l - 1].forEach(function (a) {
        g.strokeStyle = 'rgba(129,140,248,' + (.12 + Math.random() * .35) + ')'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }); });
      pts2.forEach(function (c) { c.forEach(function (p) { g.fillStyle = '#a5b4fc'; g.beginPath(); g.arc(p[0], p[1], w * .014, 0, 6.3); g.fill(); }); });
    }
    function circuitArt(g, w, h) { // circuit IoT
      g.strokeStyle = 'rgba(52,211,153,.55)'; g.lineWidth = 3;
      for (var i = 0; i < 14; i++) {
        var x = w * (.1 + Math.random() * .8), y = h * (.25 + Math.random() * .4);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * (Math.random() * .2 - .1), y); g.lineTo(x + w * (Math.random() * .2 - .1), y + h * .12); g.stroke();
        g.fillStyle = '#34d399'; g.beginPath(); g.arc(x, y, 5, 0, 6.3); g.fill();
      }
      g.strokeStyle = 'rgba(52,211,153,.9)'; g.lineWidth = 4; g.strokeRect(w * .38, h * .32, w * .24, h * .22);
      g.fillStyle = 'rgba(52,211,153,.9)'; g.font = '600 ' + (w * .035) + 'px "DM Sans", sans-serif'; g.fillText('ESP32', w * .43, h * .45);
    }

    function buildArt() {
      var DK = '#14141c', zc;
      // 00 Accueil
      zc = 0;
      hangImg('img/photo.webp', 1.45, 1.42, -1, zc - 1.5);
      hang(poster(1200, 760, { bg: DK, k: 'Portfolio', t: ['Jeremy', 'Itshimbu'], fs: 130, ty: .42, s: ['Développeur Front-End', 'IA & Robotique (IoT)'], sy: .78 }), 2.3, 1.46, 1, zc - 1.5);
      // 01 À propos
      zc = -SP;
      hang(poster(1200, 760, { bg: '#1a1530', k: 'Approche', t: ['Performance,', 'accessibilité,', 'détail.'], fs: 110, ty: .36 }), 2.2, 1.4, -1, zc - 1.2);
      hang(poster(1200, 760, { bg: '#f4efe6', fg: '#1a1a2e', kc: '#6366f1', k: 'Manifeste', it: true, t: ['« Un bon design', 'n\'est pas seulement', 'beau — il doit', 'être juste. »'], fs: 88, ty: .34 }), 2.2, 1.4, 1, zc - 1.2);
      // 02 Domaine
      zc = -2 * SP;
      hang(poster(1200, 900, { bg: '#0f0f1a', k: 'Intelligence artificielle', art: netArt, t: [], s: ['Python · TensorFlow · OpenCV'], sy: .9, sc: '#a5b4fc' }), 2.1, 1.58, -1, zc - 1.3);
      hang(poster(1200, 900, { bg: '#0c1714', kc: '#34d399', k: 'Robotique & IoT', art: circuitArt, t: [], s: ['C++ · Arduino · ESP32 · MQTT'], sy: .9, sc: '#6ee7b7' }), 2.1, 1.58, 1, zc - 1.3);
      // 03 Projets : les affiches
      zc = -3 * SP;
      hangImg('img/tonapp-poster.webp', 1.28, 1.6, -1, zc - .6);
      hangImg('img/jengatech-poster.webp', 1.2, 1.6, 1, zc - 1.9);
      hangImg('img/alegria-poster.webp', 1.28, 1.6, -1, zc - 3.7);
      // 04 Expérience
      zc = -4 * SP;
      hang(poster(1200, 760, { bg: DK, k: '2025 — aujourd\'hui', t: ['Fondateur', 'JengaTech'], fs: 120, ty: .45, s: ['Agence web · direction d\'équipe'], sy: .82 }), 2.2, 1.4, -1, zc - 1.3);
      hang(poster(1200, 760, { bg: '#f4efe6', fg: '#1a1a2e', kc: '#6366f1', k: '2024 — aujourd\'hui', t: ['Freelance,', 'UI Designer,', 'étudiant UNH'], fs: 104, ty: .38 }), 2.2, 1.4, 1, zc - 1.3);
      // 05 Contact
      zc = -5 * SP;
      hang(poster(1200, 760, { bg: '#1a1530', k: 'Contact', t: ['Travaillons', 'ensemble.'], fs: 130, ty: .45, s: ['WhatsApp +243 903 933 737'], sy: .82 }), 2.2, 1.4, -1, zc - 1.4);
      // mur du fond
      var end = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.2), new THREE.MeshBasicMaterial({ map: poster(1400, 400, { bg: '#0f0f16', k: 'Merci de votre visite', t: ['Jeremy Itshimbu'], fs: 150, ty: .78 }), toneMapped: false }));
      end.position.set(0, 1.9, z0 - L + .03); scene.add(end);
      // enseignes au-dessus des portes
      for (var i = 0; i < N - 1; i++) {
        var sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .4), new THREE.MeshBasicMaterial({
          map: canvasTex(1040, 160, (function (n, label) { return function (g, w, h) {
            g.fillStyle = '#a5b4fc'; g.font = '700 92px "Cormorant Garamond", serif'; g.fillText(n, 20, 112);
            g.fillStyle = '#e8e8f6'; g.font = '500 52px "DM Sans", sans-serif'; g.letterSpacing = '10px'; g.fillText(label.toUpperCase(), 150, 106);
          }; })(('0' + (i + 1)).slice(-2), names[i + 1])), transparent: true, toneMapped: false }));
        sign.position.set(0, DOOR_H + (H - DOOR_H) / 2, -i * SP - SP / 2 + T / 2 + .01);
        scene.add(sign); signs.push(sign);
      }
      requestRender();
    }
    var signs = [];
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(buildArt); else buildArt();

    /* ─── Caméra : marche + regard ────────────────────────── */
    var prog = 0, mx = 0, my = 0, yaw = 0, pitch = 0, raf = 0, active = true, lastZ = null;
    function standZ(p) { return -p * SP + SP / 2 - .6; }
    function place() {
      var z = standZ(prog), moving = lastZ !== null && Math.abs(z - lastZ) > .001;
      lastZ = z;
      yaw += (-mx * .2 - yaw) * .08; pitch += (-my * .07 - pitch) * .08;
      var bob = moving ? Math.abs(Math.sin(z * 1.35)) * .035 : 0;
      camera.position.set(0, 1.6 + bob, z);
      camera.lookAt(Math.sin(yaw) * 10, 1.55 + pitch * 10, z - Math.cos(yaw) * 10);
      return moving || Math.abs(-mx * .2 - yaw) > .001 || Math.abs(-my * .07 - pitch) > .001;
    }
    function frame() {
      raf = 0;
      if (!active) return;
      var again = place();
      renderer.render(scene, camera);
      if (again) raf = requestAnimationFrame(frame);
    }
    function requestRender() { if (!raf && active) raf = requestAnimationFrame(frame); }

    function resize() {
      var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); requestRender();
    }
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', function (e) {
      mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; requestRender();
    }, { passive: true });

    function setTheme(light) {
      pal = light ? PAL.light : PAL.dark;
      scene.background = new THREE.Color(pal.bg); scene.fog.color.setHex(pal.bg);
      mWall.color.setHex(pal.wall); mCeil.color.setHex(pal.ceil); mTrim.color.setHex(pal.trim); mStrip.color.setHex(pal.strip);
      if (mFloor.map) mFloor.map.dispose(); mFloor.map = woodTex(pal.wood); mFloor.needsUpdate = true;
      amb.intensity = pal.amb; hemi.intensity = pal.hemi; renderer.toneMappingExposure = pal.exp;
      pts.forEach(function (p) { p.intensity = pal.pt; });
      glowMats.forEach(function (m) { m.opacity = pal.glow; });
      requestRender();
    }

    setTheme(document.documentElement.getAttribute('data-theme') === 'light');
    resize();

    return {
      setProgress: function (p) { prog = p; requestRender(); },
      setTheme: setTheme,
      setActive: function (a) { active = a; if (a) { resize(); requestRender(); } },
      resize: resize
    };
  };
})();
