/* Vorollumina 流光　產品網站　Fable 5.2
   一、資料　二、切頁　三、燈雕研究（Three.js r180，本地 vendor） */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  /* ---------------------------------------------------------------- 一、五款資料
     「相中見到」以 assets/actual/ 的實物原相為依據。價錢、尺寸、電源逐款未核實，一律不寫數字。
     三種圖：actual＝客人拍攝、只壓縮的實物原相；cutouts＝按原相用 AI 輔助去背的造型圖；editorial＝AI 生成棚拍示意。 */
  var LAMPS = [
    { id: 'A1', name: '單天使', study: 'angel', hole: '菱格孔', pos: '50% 50%',
      line: '一個光環，兩片翼，光由菱格孔流出嚟。',
      seen: ['菱格殼身，圓頭、鐘形身', '頭頂一個半透明光環', '背後兩片平翼', '底部一圈半透明燈座'],
      note: '研究只做殼身。光環同翼係配件，冇建模。' },
    { id: 'A2', name: '雙天使', study: 'angels', hole: '菱格孔', pos: '50% 50%',
      line: '一大一小，企喺同一塊木座。',
      seen: ['兩個菱格天使，一大一小', '各有光環同雙翼', '同放一塊長圓形木座'],
      note: '研究用兩個大小不同嘅殼身並排，冇做光環、翼同木座紋。' },
    { id: 'C1', name: '菱格貓', study: 'cat', hole: '菱格孔', pos: '50% 50%',
      line: '正面坐定定，菱格由頭織到腳。',
      seen: ['正面坐姿，菱格殼身', '兩隻企耳，一個細鼻', '身前兩粒圓腳', '圓形木座', '相中呢盞殼身係啡色，燈光偏藍'],
      note: '研究只做頭同身嘅旋轉體。耳、鼻、腳冇建模。殼色同燈色以原相嗰盞為準，其他版本未核實。' },
    { id: 'C2', name: '側身貓', study: 'irregular', hole: '不規則孔', pos: '50% 50%',
      line: '擰轉頭，成身都係大細唔同嘅孔。',
      seen: ['側身坐姿，頭擰向一邊', '大細不一嘅不規則孔', '圓形木座，下面有深色底座', '相入面有三盞，中間一盞放喺粉色窗盒入面'],
      note: '實物係一件扭身嘅雕塑，唔係旋轉體。研究只借一個直立殼身嚟睇「不規則孔」點樣透光，形狀唔代表實物。' },
    { id: 'S1', name: '雪人', study: 'snowman', hole: '直坑', pos: '50% 50%',
      line: '三個波疊埋，光由一條條直坑透出嚟。',
      seen: ['三層球形殼身，直坑由頂落到底', '紅色高帽，綠色頸巾', '正面一排深色鈕', '底部一圈半透明燈座'],
      note: '研究只做三層直坑殼身。帽、頸巾、鈕冇建模。' }
  ];
  var BY = {}; LAMPS.forEach(function (l, i) { l.i = i; BY[l.id] = l; });
  function act(id) { return 'assets/actual/' + id + '.webp'; }
  function ed(id) { return 'assets/editorial/' + id + '.webp'; }
  var CAP = { editorial: 'AI 棚拍示意　造型情境，細節以實物為準', actual: '實物原相　只做壓縮，冇修圖' };
  var curLamp = null;
  function lampView(v) {
    if (!curLamp) return;
    var img = $('#lamp-img'), isAct = v === 'actual';
    img.src = isAct ? act(curLamp.id) : ed(curLamp.id);
    img.alt = curLamp.name + '燈，' + (isAct ? '實物原相' : 'AI 棚拍示意');
    $('#lamp-fig').classList.toggle('is-actual', isAct);
    $('#lamp-cap').textContent = CAP[v];
    $$('#lamp-view button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-view') === v ? 'true' : 'false'); });
  }

  /* ---------------------------------------------------------------- 二、切頁 */
  var views = $$('.view');
  var TITLES = { home: 'Vorollumina 流光｜五款鏤空燈', lamps: '全系列｜Vorollumina 流光', brand: '品牌｜Vorollumina 流光', visit: '12 月 5 日 康山浸信會｜Vorollumina 流光' };
  var firstRoute = true;

  function fillLamp(l) {
    $('#lamp-code').textContent = (l.i + 1) + ' / 5';
    $('#lamp-name').textContent = l.name;
    $('#lamp-line').textContent = l.line;
    $('#lamp-hole').textContent = l.hole;
    curLamp = l; lampView('editorial');
    $('#lamp-seen').innerHTML = l.seen.map(function (s) { return '<li>' + s + '</li>'; }).join('');
    $('#lamp-note').textContent = l.note;
    var p = LAMPS[(l.i + 4) % 5], n = LAMPS[(l.i + 1) % 5];
    var a = $('#lamp-prev'), b = $('#lamp-next');
    a.href = '#/lamp/' + p.id; a.querySelector('b').textContent = p.name;
    b.href = '#/lamp/' + n.id; b.querySelector('b').textContent = n.name;
    $$('#lamp-tabs a').forEach(function (t) { var on = t.getAttribute('data-id') === l.id; t.classList.toggle('on', on); if (on) { t.setAttribute('aria-current', 'page'); var tb = $('#lamp-tabs'); tb.scrollLeft = Math.max(0, t.offsetLeft - tb.offsetLeft - 20); } else t.removeAttribute('aria-current'); });
  }

  function route() {
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var parts = h.split('/');
    var name = parts[0] || 'home';
    var lamp = null;
    if (name === 'lamp') { lamp = BY[(parts[1] || '').toUpperCase()]; if (!lamp) { name = 'lamps'; } }
    if (!document.getElementById('v-' + name)) name = 'home';
    views.forEach(function (v) { v.hidden = v.id !== 'v-' + name; });
    $$('header nav a').forEach(function (a) {
      var key = a.getAttribute('data-nav');
      var on = key === name || (key === 'lamps' && name === 'lamp');
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (lamp) { fillLamp(lamp); if (parts[2] === 'actual') lampView('actual'); document.title = lamp.name + '｜Vorollumina 流光'; }
    else document.title = TITLES[name] || TITLES.home;
    // 三維台搬去當前頁
    var mount = $('#v-' + name + ' .stage-mount');
    if (mount) Studio.mount(mount, lamp ? lamp.study : null, lamp ? lamp.id : null); else Studio.sleep();
    var v = $('video'); if (v && name !== 'home') v.pause();
    if (!firstRoute) {
      window.scrollTo(0, 0);
      var h1 = $('#v-' + name + ' h1'); if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    }
    firstRoute = false;
  }

  $$('#lamp-view button').forEach(function (b) { b.addEventListener('click', function () { lampView(b.getAttribute('data-view')); }); });
  // 第一屏：五款棚拍切換
  $$('#hero-pick button').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-id'), l = BY[id];
      var img = $('#hero-img'); img.src = ed(id); img.alt = l.name + '燈，AI 棚拍示意';
      var a = $('#hero-link'); a.href = '#/lamp/' + id; a.textContent = '睇' + l.name + ' →';
      $$('#hero-pick button').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
    });
  });
  // 左右鍵換款（焦點不在三維台或表單時）
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'CANVAS' || t.tagName === 'VIDEO' || t.tagName === 'BUTTON')) return;
    if ($('#v-lamp').hidden) return;
    if (e.key === 'ArrowLeft') { location.hash = $('#lamp-prev').getAttribute('href'); }
    if (e.key === 'ArrowRight') { location.hash = $('#lamp-next').getAttribute('href'); }
  });

  /* ---------------------------------------------------------------- 三、燈雕研究 */
  var Studio = (function () {
    var T = window.THREE;
    var box = $('#studio'), canvas = $('#studio-canvas'), fb = $('#studio-fallback');
    var ok = false, renderer, scene, camera, group, light, glow, shellMat, coreMat, amb, key;
    var state = { kind: 'angel', yaw: 0.5, pitch: 0.16, bright: 0.8, warm: 0.75, auto: !REDUCED, visible: false, dirty: true, lampId: null };
    var raf = 0, last = 0;
    var SMALL = Math.min(window.innerWidth, window.innerHeight) < 560;

    function supported() {
      if (/[?&]nowebgl=1/.test(location.search)) return false;
      if (!T) return false;
      try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
    }

    /* ---- 殼身輪廓：r(y)。全部是「旋轉體」的假設，按正面輪廓估，不是掃描。 */
    function spline(pts) { // 單調三次插值
      return function (y) {
        if (y <= pts[0][0]) return pts[0][1];
        for (var i = 0; i < pts.length - 1; i++) {
          var a = pts[i], b = pts[i + 1];
          if (y <= b[0]) { var t = (y - a[0]) / (b[0] - a[0]); t = t * t * (3 - 2 * t); return a[1] + (b[1] - a[1]) * t; }
        }
        return pts[pts.length - 1][1];
      };
    }
    function balls(list) { return function (y) { var m = 0; list.forEach(function (s) { var d = s[1] * s[1] - (y - s[0]) * (y - s[0]); if (d > 0) m = Math.max(m, Math.sqrt(d)); }); return m; }; }
    function either(a, b) { return function (y) { return Math.max(a(y), b(y)); }; }
    var PROFILE = {
      // 天使：鐘形身 + 圓頭
      angel: { H: 2.36, top: 2.25, r: either(spline([[0, .63], [.45, .62], [.95, .53], [1.3, .38], [1.52, .25], [1.7, .1], [2.4, 0]]), balls([[1.88, .43]])) },
      // 貓：梨形身 + 圓頭
      cat: { H: 2.3, top: 2.18, r: either(spline([[0, .43], [.22, .54], [.55, .56], [.95, .43], [1.25, .28], [1.45, .2], [1.62, .1], [2.4, 0]]), balls([[1.82, .41]])) },
      snowman: { H: 2.06, top: 2.0, r: balls([[.52, .66], [1.2, .52], [1.72, .40]]) }
    };

    function merge(list) {
      var n = 0, m = 0; list.forEach(function (g) { n += g.attributes.position.count; m += g.index.count; });
      var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = new Uint32Array(m), o = 0, k = 0;
      list.forEach(function (g) {
        pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
        var ia = g.index.array; for (var i = 0; i < ia.length; i++) idx[k++] = ia[i] + o;
        o += g.attributes.position.count; g.dispose();
      });
      var out = new T.BufferGeometry();
      out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.setIndex(new T.BufferAttribute(idx, 1));
      return out;
    }
    function curve(fn) { var c = new T.Curve(); c.getPoint = function (t, target) { var p = fn(t); return (target || new T.Vector3()).set(p[0], p[1], p[2]); }; return c; }
    function ring(r, y, tr) { var g = new T.TorusGeometry(r, tr, 8, 48); g.rotateX(Math.PI / 2); g.translate(0, y, 0); return g; }
    function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

    /* 菱格：兩組方向相反的螺旋線 */
    function diamond(P, n, turn, tr) {
      var gs = [], seg = SMALL ? 64 : 96;
      for (var s = -1; s <= 1; s += 2) for (var i = 0; i < n; i++) (function (s, i) {
        var a0 = i / n * Math.PI * 2;
        gs.push(new T.TubeGeometry(curve(function (t) { var y = t * P.top, r = P.r(y), a = a0 + s * turn * t; return [r * Math.cos(a), y, r * Math.sin(a)]; }), seg, tr, 5, false));
      })(s, i);
      gs.push(ring(P.r(0), 0, tr * 2.2), ring(P.r(P.top), P.top, tr * 1.6));
      return merge(gs);
    }
    /* 直坑：一條條經線 */
    function ribs(P, n, tr) {
      var gs = [], seg = SMALL ? 50 : 80, y0 = .06;
      for (var i = 0; i < n; i++) (function (i) {
        var a = i / n * Math.PI * 2;
        gs.push(new T.TubeGeometry(curve(function (t) { var y = y0 + t * (P.top - y0), r = Math.max(P.r(y), .1); return [r * Math.cos(a), y, r * Math.sin(a)]; }), seg, tr, 5, false));
      })(i);
      gs.push(ring(Math.max(P.r(y0), .1), y0, tr * 1.8), ring(Math.max(P.r(P.top), .1), P.top, tr * 1.6));
      return merge(gs);
    }
    /* 不規則孔：磚牆式六角網，節點加抖動（固定種子，每次一樣） */
    function irregular(P, nu, nv, tr) {
      var R = rng(20261205), V = [], gs = [];
      for (var j = 0; j <= nv; j++) { V[j] = []; for (var i = 0; i < nu; i++) { var e = (j === 0 || j === nv) ? 0 : 1; V[j][i] = [i + (R() - .5) * .7 * e, j + (((i + j) % 2 === 0) ? .26 : -.26) * e + (R() - .5) * .42 * e]; } }
      function edge(a, b) {
        var du = b[0] - a[0]; if (du > nu / 2) du -= nu; if (du < -nu / 2) du += nu;
        gs.push(new T.TubeGeometry(curve(function (t) { var u = a[0] + du * t, v = a[1] + (b[1] - a[1]) * t, y = v / nv * P.top, r = P.r(y), an = u / nu * Math.PI * 2; return [r * Math.cos(an), y, r * Math.sin(an)]; }), 5, tr, 5, false));
      }
      for (j = 0; j <= nv; j++) for (i = 0; i < nu; i++) {
        edge(V[j][i], V[j][(i + 1) % nu]);
        if (j < nv && (i + j) % 2 === 0) edge(V[j][i], V[j + 1][i]);
      }
      return merge(gs);
    }
    function cap(P) { var r = P.r(P.top), g = new T.SphereGeometry(r, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, (P.H - P.top + r * .55) / r, 1); g.translate(0, P.top, 0); return g; }
    function base(r, h, col) { var m = new T.Mesh(new T.CylinderGeometry(r, r * 1.04, h, 48), new T.MeshStandardMaterial({ color: col, roughness: .7 })); m.position.y = -h / 2 - .02; m.receiveShadow = true; return m; }

    function shell(kind) {
      if (kind === 'cat') return { g: diamond(PROFILE.cat, SMALL ? 18 : 26, 2.15, .0125), P: PROFILE.cat };
      if (kind === 'irregular') return { g: irregular(PROFILE.cat, 16, 17, .019), P: PROFILE.cat };
      if (kind === 'snowman') return { g: ribs(PROFILE.snowman, 30, .034), P: PROFILE.snowman };
      return { g: diamond(PROFILE.angel, SMALL ? 20 : 28, 2.2, .0125), P: PROFILE.angel };
    }
    function addShell(kind, x, sc) {
      var s = shell(kind), part = new T.Group();
      var m = new T.Mesh(s.g, shellMat); m.castShadow = true; part.add(m);
      var c = new T.Mesh(cap(s.P), shellMat); c.castShadow = true; part.add(c);
      part.position.x = x; part.scale.setScalar(sc); group.add(part);
      return s.P;
    }
    function build(kind) {
      while (group.children.length) { var c = group.children.pop(); c.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); }
      var lights = [];
      if (kind === 'angels') {
        addShell('angel', -.62, .74); addShell('angel', .5, 1);
        var b = base(1.0, .12, 0x5B3A2A); b.scale.set(1.35, 1, .72); group.add(b);
        lights = [[-.62, .5 * .74], [.5, .55]];
      } else {
        addShell(kind, 0, 1);
        group.add(base(kind === 'snowman' || kind === 'angel' ? .7 : .78, kind === 'snowman' || kind === 'angel' ? .1 : .16, kind === 'snowman' || kind === 'angel' ? 0xC9A45E : 0x5B3A2A));
        lights = [[0, .55]];
      }
      // 燈芯（最多兩粒）
      light.position.set(lights[0][0], lights[0][1], 0);
      light2.visible = lights.length > 1; if (lights.length > 1) light2.position.set(lights[1][0], lights[1][1], 0);
      glow.position.copy(light.position); glow2.visible = light2.visible; glow2.position.copy(light2.position);
      group.add(light, glow, light2, glow2);
      state.kind = kind; apply(); state.dirty = true;
    }
    var light2, glow2;

    function glowTex() {
      var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d');
      var g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,244,220,1)'); g.addColorStop(.25, 'rgba(255,214,150,.55)'); g.addColorStop(1, 'rgba(255,200,120,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
    }
    function init() {
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, SMALL ? 1.5 : 2));
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
      renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
      scene = new T.Scene(); scene.background = new T.Color(0x18233A);
      camera = new T.PerspectiveCamera(30, 1, .1, 60);
      group = new T.Group(); scene.add(group);
      shellMat = new T.MeshStandardMaterial({ color: 0xF4ECDC, roughness: .82, metalness: 0, emissive: 0xFFD9A0, emissiveIntensity: .3 });
      amb = new T.HemisphereLight(0x8fa3c8, 0x101826, .5); scene.add(amb);
      key = new T.DirectionalLight(0xdfe6f5, .55); key.position.set(-3, 5, 6); scene.add(key);
      var ms = SMALL ? 512 : 1024;
      light = new T.PointLight(0xFFC27A, 30, 0, 2); light.castShadow = true; light.shadow.mapSize.set(ms, ms); light.shadow.bias = -0.004; light.shadow.radius = 2.2; light.shadow.camera.near = .03; light.shadow.camera.far = 14;
      light2 = new T.PointLight(0xFFC27A, 30, 0, 2); light2.castShadow = !SMALL; light2.shadow.mapSize.set(512, 512); light2.shadow.bias = -0.004; light2.shadow.camera.near = .03; light2.shadow.camera.far = 14;
      var tex = glowTex();
      glow = new T.Sprite(new T.SpriteMaterial({ map: tex, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); glow.scale.setScalar(1.5);
      glow2 = new T.Sprite(glow.material); glow2.scale.setScalar(1.2);
      // 地台與後牆：讓孔的光有地方落
      var floor = new T.Mesh(new T.CircleGeometry(9, 64), new T.MeshStandardMaterial({ color: 0x2c3c58, roughness: .95 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.14; floor.receiveShadow = true; scene.add(floor);
      var wall = new T.Mesh(new T.CylinderGeometry(4.2, 4.2, 9, 64, 1, true, Math.PI * .5, Math.PI), new T.MeshStandardMaterial({ color: 0x2c3c58, roughness: 1, side: T.BackSide })); wall.position.y = 4.3; wall.receiveShadow = true; scene.add(wall);
      bind();
    }
    function apply() {
      var b = state.bright, w = state.warm;
      var col = new T.Color(0xFFF2E0).lerp(new T.Color(0xFFB064), w);
      [light, light2].forEach(function (l) { l.color.copy(col); l.intensity = 46 * b * b; });
      shellMat.emissive.copy(col); shellMat.emissiveIntensity = .06 + .5 * b;
      glow.material.opacity = Math.min(1, b * 1.1); glow.material.color.copy(col);
      amb.intensity = .34 + (1 - b) * .5; key.intensity = .34 + (1 - b) * .7;
      state.dirty = true;
    }
    function frame(t) {
      raf = 0; if (!state.visible) return;
      var dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
      if (state.auto) { state.yaw += dt * .32; state.dirty = true; }
      if (state.dirty) {
        var w = box.clientWidth, h = canvas.clientHeight || box.clientHeight;
        if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
        group.rotation.y = state.yaw;
        var d = camera.aspect < .8 ? 8.6 : 7.4, p = state.pitch;
        camera.position.set(0, 1.12 + Math.sin(p) * d, Math.cos(p) * d); camera.lookAt(0, 1.12, 0);
        renderer.render(scene, camera); state.dirty = false;
      }
      if (state.auto) raf = requestAnimationFrame(frame);
    }
    function kick() { state.dirty = true; if (ok && !raf && state.visible) { last = performance.now(); raf = requestAnimationFrame(frame); } }

    function bind() {
      var drag = null;
      canvas.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, yaw: state.yaw, pitch: state.pitch }; canvas.setPointerCapture(e.pointerId); setAuto(false); });
      canvas.addEventListener('pointermove', function (e) { if (!drag) return; state.yaw = drag.yaw + (e.clientX - drag.x) * .01; state.pitch = Math.max(-.08, Math.min(.9, drag.pitch + (e.clientY - drag.y) * .006)); kick(); });
      ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, function () { drag = null; }); });
      canvas.addEventListener('keydown', function (e) {
        var k = e.key, used = true;
        if (k === 'ArrowLeft') state.yaw -= .14; else if (k === 'ArrowRight') state.yaw += .14;
        else if (k === 'ArrowUp') state.pitch = Math.min(.9, state.pitch + .07); else if (k === 'ArrowDown') state.pitch = Math.max(-.08, state.pitch - .07);
        else if (k === '+' || k === '=') setBright(state.bright + .1); else if (k === '-' || k === '_') setBright(state.bright - .1);
        else if (k === ' ') setAuto(!state.auto); else used = false;
        if (used) { e.preventDefault(); if (k.indexOf('Arrow') === 0) setAuto(false); kick(); }
      });
      window.addEventListener('resize', kick);
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { state.onscreen = es[0].isIntersecting; if (state.onscreen) kick(); }, { threshold: .05 }).observe(box);
    }
    function setBright(v) { state.bright = Math.max(0, Math.min(1, v)); $('#ctl-bright').value = Math.round(state.bright * 100); $('#out-bright').textContent = state.bright < .02 ? '熄燈' : Math.round(state.bright * 100) + '%'; if (ok) { apply(); kick(); } }
    function setWarm(v) { state.warm = Math.max(0, Math.min(1, v)); $('#out-warm').textContent = state.warm > .66 ? '暖' : (state.warm < .33 ? '白' : '中間'); if (ok) { apply(); kick(); } }
    function setAuto(v) { state.auto = !!v; var b = $('#ctl-auto'); b.setAttribute('aria-pressed', state.auto ? 'true' : 'false'); b.textContent = state.auto ? '停止轉動' : '自動轉動'; kick(); }
    function setKind(k) { if (ok && k !== state.kind) build(k); $$('#ctl-kind button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-kind') === k ? 'true' : 'false'); }); }

    // 控制（不論有冇 WebGL 都綁，降級時只係冇畫面）
    $('#ctl-bright').addEventListener('input', function () { setBright(this.value / 100); });
    $('#ctl-warm').addEventListener('input', function () { setWarm(this.value / 100); });
    $('#ctl-auto').addEventListener('click', function () { setAuto(!state.auto); });
    $$('#ctl-kind button').forEach(function (b) { b.addEventListener('click', function () { setKind(b.getAttribute('data-kind')); }); });

    ok = supported();
    if (ok) { try { init(); build('angel'); } catch (e) { ok = false; if (window.console) console.warn('WebGL 起唔到，轉用相片', e); } }
    box.classList.toggle('no-gl', !ok);
    setBright(state.bright); setWarm(state.warm); setAuto(state.auto);

    return {
      ok: function () { return ok; },
      mount: function (el, kind, lampId) {
        el.appendChild(box); box.hidden = false; state.visible = true; state.lampId = lampId;
        box.classList.toggle('fixed-kind', !!kind);
        // 降級相：用實物原相。詳情頁上面已經有相，唔重複放
        fb.querySelector('img').src = act(lampId || 'A1');
        fb.querySelector('img').hidden = !!lampId;
        setKind(kind || (state.kind === 'angels' ? 'angel' : state.kind));
        kick();
      },
      sleep: function () { state.visible = false; }
    };
  })();

  window.addEventListener('hashchange', route);
  route();
})();
