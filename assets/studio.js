/* Vorollumina 流光　展廳
   舞台、鏡頭、打光、三個場景、拖轉、撳燈、滑動行近、路由。
   造型幾何由 assets/models.js（window.VoroModels）提供，呢度唔改佢。 */
(function () {
  'use strict';

  var D = document, root = D.documentElement;
  function $(id) { return D.getElementById(id); }
  function all(sel, el) { return Array.prototype.slice.call((el || D).querySelectorAll(sel)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  var qs = new URLSearchParams(location.search);
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var STILL = reduce.matches || qs.get('still') === '1';
  if (STILL) root.classList.add('still');

  /* front：造型正面對住鏡頭要轉幾多。models.js 0.1.0 入面雪人啲鈕向 -Z，其餘四款正面向 +Z。 */
  var LAMPS = [
    { sku: 'A1', word: '報喜', kind: '單天使', price: 168, front: 0,
      form: '圓頭、雙翼，頭頂一圈光環；全身菱格。',
      see: '圓頭、雙翼，頭頂一圈光環；全身菱格，底部透出暖光。',
      cap: ['菱格', '兩組斜線反方向繞上去，交出一格格菱形孔。'] },
    { sku: 'A2', word: '同行', kind: '雙天使', price: 268, front: 0,
      form: '一高一矮兩個天使，同放一個長圓底座。',
      see: '一高一矮兩個天使，同放一個深色長圓底座。',
      cap: ['菱格', '一大一細，同一種菱形孔，同一個底座。'] },
    { sku: 'C1', word: '靜坐', kind: '菱格貓', price: 148, front: 0, cool: true,
      form: '正面坐，尖耳，兩隻圓腳掌；全身菱格。',
      see: '正面坐，尖耳，兩隻圓腳掌；全身菱格。相中呢盞殼身係啡色，燈光偏藍。',
      cap: ['菱格', '由腳到頭一路收窄，格仔跟住變細。'] },
    { sku: 'C2', word: '回眸', kind: '側身貓', price: 158, front: 0,
      form: '側身坐，抬頭；不規則鏤空紋。',
      see: '側身坐，抬頭；不規則鏤空紋。相入面有三盞，中間一盞放喺粉色窗盒入面。',
      cap: ['不規則孔', '大細唔同嘅孔，冇兩格一樣。'] },
    { sku: 'S1', word: '初雪', kind: '雪人', price: 138, front: Math.PI,
      form: '三層圓身直坑紋，紅色高帽、綠色頸巾。',
      see: '三層圓身直坑紋，紅色高帽、綠色頸巾，三粒深色鈕。',
      cap: ['直坑', '一條條直坑由底到頂，光由坑縫透出嚟。'] }
  ];
  var BY = {};
  LAMPS.forEach(function (l, i) { l.i = i; BY[l.sku] = l; });

  /* 三個場景。每個都改實際 WebGL 環境：牆、檯面材質、主光位置同顏色、窗影、霧、遠景。 */
  var SCENES = {
    morning: {
      name: '晨禱', tone: 'light', bg: 0xD6CCBB, fog: [0xD6CCBB, 15, 34],
      wall: 0xD9CFBE, wallZ: -3.2, word: '#A99C86', wordA: 0.34,
      table: { map: 'stone', color: 0xC2BAAD, rough: 0.66 },
      sun: { color: 0xFFF0D8, i: 3.4, pos: [-4.6, 3.9, 6.2], radius: 7, gobo: 'arch' },
      hemi: { sky: 0xFFF5E6, ground: 0xA79D8E, i: 1.25 }, rim: { color: 0xFFFFFF, i: 0.5, pos: [4, 3.5, -2.5] },
      env: 0.75, exposure: 1.0, lamp: 4.5, sunDim: 0.25, pillars: 0xD3C9B8, bokeh: false
    },
    silence: {
      name: '靜默', tone: 'dark', bg: 0x131B2C, fog: [0x131B2C, 13, 34],
      wall: 0x2E4166, wallZ: -3.2, word: '#4C6088', wordA: 0.4,
      table: { map: 'stone', color: 0x27324A, rough: 0.34 },
      sun: { color: 0xBCCDFF, i: 2.6, pos: [-4.2, 3.6, 5.6], radius: 2, gobo: 'lancet' },
      hemi: { sky: 0x5A72A8, ground: 0x141C30, i: 1.5 }, rim: { color: 0xCFA96E, i: 0.9, pos: [4.5, 3, -2.5] },
      env: 0.5, exposure: 1.05, lamp: 5.5, sunDim: 0.5, pillars: 0x22304A, bokeh: false
    },
    advent: {
      name: '將臨', tone: 'dark', bg: 0x1A110A, fog: [0x1A110A, 10, 30],
      wall: 0x2B1C11, wallZ: -9, word: '#7A5530', wordA: 0.36,
      table: { map: 'wood', color: 0xC08A4C, rough: 0.48 },
      sun: { color: 0xFFC98E, i: 1.7, pos: [5.2, 4.4, 5.4], radius: 6, gobo: null },
      hemi: { sky: 0x7A5330, ground: 0x120A05, i: 0.55 }, rim: { color: 0xFFB56B, i: 1.0, pos: [-4.5, 3, -3] },
      env: 0.4, exposure: 1.0, lamp: 6, sunDim: 0.45, pillars: null, bokeh: true
    }
  };
  var SCENE_KEYS = ['morning', 'silence', 'advent'];


  const stage = document.querySelector('.room'), canvas = $('view');
  let fallbackMode = false, closeView = false;
  const pref = qs.get('lang') || localStorage.getItem('voro-lang');
  const state = { sku: BY[qs.get('sku')] ? qs.get('sku') : 'A1', scene: SCENE_KEYS.includes(qs.get('scene')) ? qs.get('scene') : 'silence', lang: pref === 'en' ? 'en' : 'zh', lit: qs.get('lit') !== '0', explode: clamp(Number(qs.get('explode')) || 0,0,1) };
  var GL = (function () {
    var T = window.THREE, api = {};
    var ok = false, renderer, scene, camera, env;
    var turntable, room = {}, sun, hemi, rim, halo;
    var models = {}, current = null, curBox = null;
    var W = 1, H = 1, dirty = true, visible = true, raf = 0;
    var yaw = 0, yawVel = 0, pitch = 0, lastTouch = 0, auto = false;
    var litK = state.lit ? 1 : 0, litTo = litK, pS = 0, pTo = 0;
    var KF = [];
    var small = Math.min(window.innerWidth, window.innerHeight) < 700;

    function fail(why) {
      ok = false;
      stage.classList.add('no-gl');
      stage.classList.remove('gl-ready');
      fallbackMode = true; paint();
      if (window.console && why) console.info('[展廳] 立體未能開：' + why);
    }

    /* ---- 程序材質：石、木、灰泥。固定種子，每次一樣。 ---- */
    function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function tex(w, h, draw, rep) {
      var c = D.createElement('canvas'); c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      var t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping;
      if (rep) t.repeat.set(rep[0], rep[1]);
      t.anisotropy = 4;
      return t;
    }
    function stoneTex() {
      return tex(512, 512, function (g, w, h) {
        var r = rng(7);
        g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, w, h);
        for (var i = 0; i < 26000; i++) { var v = 200 + r() * 55 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.25 + r() * 0.4) + ')'; g.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1 + r() * 1.6); }
        for (var k = 0; k < 9; k++) {
          g.strokeStyle = 'rgba(150,150,150,' + (0.1 + r() * 0.14) + ')'; g.lineWidth = 0.6 + r() * 1.6; g.beginPath();
          var x = r() * w, y = r() * h; g.moveTo(x, y);
          for (var s = 0; s < 7; s++) { x += (r() - 0.3) * 150; y += (r() - 0.5) * 80; g.lineTo(x, y); }
          g.stroke();
        }
      }, [3, 1.4]);
    }
    function woodTex() {
      return tex(1024, 512, function (g, w, h) {
        var r = rng(21);
        g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, h);
        for (var y = 0; y < h; y += 1) {
          var v = 175 + r() * 70 | 0, a = 0.08 + r() * 0.22, ph = r() * 6.28, amp = 1 + r() * 3;
          g.strokeStyle = 'rgba(' + v + ',' + (v - 12) + ',' + (v - 30) + ',' + a + ')'; g.lineWidth = 0.6 + r() * 1.8; g.beginPath();
          for (var x = 0; x <= w; x += 32) { var yy = y + Math.sin(x / w * 6.28 * 2 + ph) * amp; if (x) g.lineTo(x, yy); else g.moveTo(x, yy); }
          g.stroke();
        }
        for (var k = 0; k < 5; k++) { g.fillStyle = 'rgba(120,96,70,0.10)'; g.fillRect(0, r() * h, w, 6 + r() * 26); }
      }, [1.4, 1.1]);
    }
    function plasterTex() {
      return tex(512, 512, function (g, w, h) {
        var r = rng(3);
        g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h);
        for (var i = 0; i < 9000; i++) { var v = 215 + r() * 40 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.12 + r() * 0.2) + ')'; var s = 2 + r() * 9; g.fillRect(r() * w, r() * h, s, s * (0.4 + r())); }
      }, [5, 2.5]);
    }
    function dotTex() {
      var c = D.createElement('canvas'); c.width = c.height = 128;
      var g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    }
    function makeEnv() {
      var s = new T.Scene();
      s.add(new T.Mesh(new T.SphereGeometry(30, 24, 16), new T.MeshBasicMaterial({ color: 0x202a3c, side: T.BackSide })));
      function panel(hex, gain, x, y, z, w, h) {
        var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(hex).multiplyScalar(gain), side: T.DoubleSide }));
        m.position.set(x, y, z); m.lookAt(0, 1, 0); s.add(m);
      }
      panel(0xfff3e0, 7, -9, 8, 7, 9, 6);
      panel(0xffd7a6, 4, 10, 4, -5, 5, 8);
      panel(0xaebfe0, 2.5, 0, 14, 0, 16, 16);
      panel(0xffffff, 3, 6, 2, 10, 4, 6);
      var pm = new T.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.035);
      pm.dispose();
      return rt.texture;
    }

    /* ---- 窗：用真幾何擋光，影落牆同檯面。鏡頭睇唔到佢，只留影。 ---- */
    function archHole(cx, w, h) {
      var p = new T.Path(), x0 = cx - w / 2, x1 = cx + w / 2, y0 = -h / 2, y1 = h / 2 - w / 2;
      p.moveTo(x0, y0); p.lineTo(x1, y0); p.lineTo(x1, y1); p.absarc(cx, y1, w / 2, 0, Math.PI, false); p.lineTo(x0, y0);
      return p;
    }
    function makeGobo(holes, bars) {
      var ghost = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide });
      var s = new T.Shape(); s.moveTo(-24, -24); s.lineTo(24, -24); s.lineTo(24, 24); s.lineTo(-24, 24); s.lineTo(-24, -24);
      holes.forEach(function (hh) { s.holes.push(archHole(hh[0], hh[1], hh[2])); });
      var g = new T.Group(), plane = new T.Mesh(new T.ShapeGeometry(s, 20), ghost);
      plane.castShadow = true; g.add(plane);
      bars.forEach(function (b) { var m = new T.Mesh(new T.BoxGeometry(b[2], b[3], 0.04), ghost); m.position.set(b[0], b[1], 0); m.castShadow = true; g.add(m); });
      g.visible = false;
      return g;
    }

    function buildRoom() {
      room.stone = stoneTex(); room.wood = woodTex(); room.plaster = plasterTex();
      room.tableMat = new T.MeshStandardMaterial({ map: room.stone, roughness: 0.6, metalness: 0 });
      room.table = new T.Mesh(new T.BoxGeometry(12, 0.8, 4.7), room.tableMat);
      room.table.position.set(0, -0.4, -0.55); room.table.receiveShadow = true;
      scene.add(room.table);

      room.wallMat = new T.MeshStandardMaterial({ map: room.plaster, roughness: 0.96, metalness: 0 });
      room.wall = new T.Mesh(new T.PlaneGeometry(70, 34), room.wallMat);
      room.wall.receiveShadow = true; scene.add(room.wall);


      room.pillarMat = new T.MeshStandardMaterial({ map: room.plaster, roughness: 0.92 });
      room.pillars = new T.Group();
      [-1, 1].forEach(function (s) {
        var p = new T.Mesh(new T.BoxGeometry(0.9, 14, 0.7), room.pillarMat);
        p.position.set(s * 5.6, 5, -2.85); p.receiveShadow = true; p.castShadow = true; room.pillars.add(p);
        var c = new T.Mesh(new T.BoxGeometry(1.15, 0.22, 0.9), room.pillarMat);
        c.position.set(s * 5.6, 0.11, -2.8); c.receiveShadow = true; room.pillars.add(c);
      });
      scene.add(room.pillars);

      /* 將臨：遠處一點點暖光 */
      room.bokeh = new T.Group();
      var dot = dotTex(), r = rng(11);
      for (var i = 0; i < 16; i++) {
        var m = new T.SpriteMaterial({ map: dot, color: new T.Color().setHSL(0.075 + r() * 0.03, 0.85, 0.55 + r() * 0.12), transparent: true, opacity: 0.2 + r() * 0.32, blending: T.AdditiveBlending, depthWrite: false, fog: false });
        var sp = new T.Sprite(m), sc = 0.3 + r() * 0.5;
        /* 鏡頭係俯視，遠處嘅光要擺低啲先入到畫面，啱啱喺檯邊對上 */
        sp.position.set((r() - 0.5) * 19, -1.3 + r() * 3.7, -6.5 - r() * 2.2);
        sp.scale.set(sc, sc, 1); room.bokeh.add(sp);
      }
      scene.add(room.bokeh);

      room.gobo = {
        arch: makeGobo([[0, 3.3, 4.8]], [[0, -0.2, 0.07, 4.9], [0, 0.35, 3.4, 0.07]]),
        lancet: makeGobo([[-0.05, 1.25, 4.6], [1.75, 1.25, 4.6]], [[-0.05, -0.55, 1.3, 0.06], [1.75, -0.55, 1.3, 0.06], [-0.05, 0.75, 1.3, 0.06], [1.75, 0.75, 1.3, 0.06]])
      };
      scene.add(room.gobo.arch, room.gobo.lancet);

      hemi = new T.HemisphereLight(0xffffff, 0x000000, 1); scene.add(hemi);
      rim = new T.DirectionalLight(0xffffff, 1); scene.add(rim);
      sun = new T.DirectionalLight(0xffffff, 1);
      sun.castShadow = true;
      var sh = sun.shadow, sz = small ? 1024 : 2048;
      sh.mapSize.set(sz, sz); sh.camera.left = -6.5; sh.camera.right = 6.5; sh.camera.top = 6.5; sh.camera.bottom = -6.5; sh.camera.near = 0.5; sh.camera.far = 30;
      sh.bias = -0.0008; sh.normalBias = 0.02;
      sun.target.position.set(0, 1, 0); scene.add(sun, sun.target);

      halo = new T.Sprite(new T.SpriteMaterial({ map: dot, color: 0xffc27a, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, fog: false }));
      halo.position.set(0, 1.05, 0); halo.scale.set(4.6, 4.6, 1); halo.renderOrder = 5;
      scene.add(halo);
    }

    function applyScene(key) {
      var s = SCENES[key];
      scene.background = new T.Color(s.bg);
      scene.fog = new T.Fog(s.fog[0], s.fog[1], s.fog[2]);
      scene.environmentIntensity = s.env;
      renderer.toneMappingExposure = s.exposure;
      room.tableMat.map = s.table.map === 'wood' ? room.wood : room.stone;
      room.tableMat.color.setHex(s.table.color); room.tableMat.roughness = s.table.rough; room.tableMat.needsUpdate = true;
      room.wallMat.color.setHex(s.wall); room.wall.position.set(0, 8, s.wallZ);
      room.pillars.visible = !!s.pillars; if (s.pillars) room.pillarMat.color.setHex(s.pillars);
      room.bokeh.visible = !!s.bokeh;
      sun.color.setHex(s.sun.color); sun.position.set(s.sun.pos[0], s.sun.pos[1], s.sun.pos[2]); sun.shadow.radius = s.sun.radius;
      hemi.color.setHex(s.hemi.sky); hemi.groundColor.setHex(s.hemi.ground); hemi.intensity = s.hemi.i;
      rim.color.setHex(s.rim.color); rim.position.set(s.rim.pos[0], s.rim.pos[1], s.rim.pos[2]); rim.intensity = s.rim.i;
      ['arch', 'lancet'].forEach(function (k) {
        var g = room.gobo[k]; g.visible = s.sun.gobo === k;
        if (g.visible) { g.position.copy(sun.position).multiplyScalar(0.55).add(new T.Vector3(0, 0.45, 0)); g.lookAt(sun.position); }
      });
      applyLight();
      dirty = true;
    }


    function mergeStaticPart(model) {
      model.updateMatrixWorld(true);
      var inv = new T.Matrix4().copy(model.matrixWorld).invert();

      var buckets = {}, order = [], meshes = [];
      model.traverse(function (o) { if (o.isMesh) meshes.push(o); });
      var v = new T.Vector3(), mtx = new T.Matrix4(), nm = new T.Matrix3();
      meshes.forEach(function (m) {
        var g = m.geometry, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
        if (!pos || !nor || Array.isArray(m.material)) return;
        var b = buckets[m.material.uuid];
        if (!b) { b = buckets[m.material.uuid] = { mat: m.material, P: [], N: [], U: [], I: [], n: 0 }; order.push(b); }
        mtx.multiplyMatrices(inv, m.matrixWorld); nm.getNormalMatrix(mtx);
        for (var i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(mtx); b.P.push(v.x, v.y, v.z);
          v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); b.N.push(v.x, v.y, v.z);
          b.U.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
        }
        if (g.index) { var ix = g.index; for (var j = 0; j < ix.count; j++) b.I.push(ix.getX(j) + b.n); }
        else { for (var q = 0; q < pos.count; q++) b.I.push(q + b.n); }
        b.n += pos.count;
        m.removeFromParent(); g.dispose();
      });
      order.forEach(function (b) {
        var g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(b.P, 3));
        g.setAttribute('normal', new T.Float32BufferAttribute(b.N, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(b.U, 2));
        g.setIndex(b.n > 65535 ? new T.Uint32BufferAttribute(b.I, 1) : new T.Uint16BufferAttribute(b.I, 1));
        var m = new T.Mesh(g, b.mat);
        model.add(m);
      });
    }
    function prepareModel(model) {
      model.traverse(part => {
        if (part.isGroup && part.children.length > 12 && part.children.every(n => n.isMesh && n.material === part.children[0].material)) mergeStaticPart(part);
      });
      const mats = model.userData.materials;
      for (const wood of [mats.wood,mats.woodDark]) { wood.map = room.wood; wood.bumpMap = room.wood; wood.bumpScale = 0.008; }

      model.traverse(node => {
        if (!node.isMesh) return;
        const solid = node.material !== mats.glow && node.material !== mats.glowCool;
        node.castShadow = solid;
        node.receiveShadow = solid;
      });
      /* 光環同翼唔用透射：慳一次全景重畫，白色磨砂更似實物 */
      ['halo', 'wing'].forEach(function (k) { if (mats[k] && 'transmission' in mats[k]) { mats[k].transmission = 0; mats[k].needsUpdate = true; } });
      (model.userData.getLightRig ? model.userData.getLightRig() : []).forEach(function (l) {
        l.castShadow = true; l.shadow.mapSize.set(small ? 512 : 1024, small ? 512 : 1024);
        l.shadow.camera.near = 0.05; l.shadow.camera.far = 6; l.shadow.bias = -0.004; l.shadow.radius = 3.5;
        l.distance = 3.7; /* 光落檯面，向外慢慢收，唔好搶過盞燈 */
      });
    }

    function getModel(sku) {
      if (models[sku]) return models[sku];
      var m = window.VoroModels.make(T, sku);
      var holder = new T.Group(); holder.add(m); holder.rotation.y = BY[sku].front;
      prepareModel(m);
      var box = new T.Box3().setFromObject(holder), r = Math.max(Math.abs(box.min.x), Math.abs(box.max.x), Math.abs(box.min.z), Math.abs(box.max.z));
      models[sku] = { holder: holder, model: m, r: r, top: box.max.y, hit: new T.Box3(new T.Vector3(-r, 0, -r), new T.Vector3(r, box.max.y, r)) };
      return models[sku];
    }

    function illuminate(it, l, k, lampI) {
      it.model.setIllumination({ intensity: k, warm: 0.72, lightIntensity: lampI });
      var mats = it.model.userData.materials || {};
      for (const key of ['shell','cat','c2','gold','wing','halo']) { if (mats[key]) mats[key].emissiveIntensity = 0.018 * k; }
      if (l.cool) {
        (it.model.userData.getLightRig ? it.model.userData.getLightRig() : []).forEach(function (pl) { pl.color.setHex(0x9fd0ff); });
        /* 啡色殼身唔好成隻染藍或者染白：殼只留少少自身顏色，藍光留畀入面盞燈 */
        if (mats.shell && mats.shell.emissive) { mats.shell.emissive.setHex(0x6d4630); mats.shell.emissiveIntensity = 0.018 * k; }
      }
      [mats.glow, mats.glowCool].forEach(function (g) { if (g) { g.opacity = 0.9 * k; g.visible = k > 0.01; } });
    }

    function applyLight() {
      if (!current) return;
      var s = SCENES[state.scene], l = BY[state.sku], k = litK;
      illuminate(current, l, k, s.lamp);
      sun.intensity = s.sun.i * (1 - s.sunDim * k);
      halo.material.opacity = 0.018 * k;
      halo.material.color.setHex(l.cool ? 0x8fc4ff : 0xffc27a);
      dirty = true;
    }

    /* ---- 鏡頭：三個位，滑動時喺中間行 ---- */
    function frame() {
      var aspect = W / H, portrait = aspect < 0.8, t = Math.tan(28 * Math.PI / 360);
      var cur = current || { r: 0.8, top: 2.6 };
      var visH = 2.6 / (portrait ? 0.65 : 0.73);
      var needW = cur.r * 2 + (portrait ? 0.5 : 1.2);
      if (visH * aspect < needW) visH = needW / aspect;
      KF[0] = { ty: 1.3, dist: visH / 2 / t, az: 0, el: portrait ? 0.33 : 0.34, off: portrait ? 0.075 : 0.045 };
      KF[1] = { ty: 0.98, dist: (portrait ? 1.7 : 1.3) / 2 / t / (portrait ? Math.max(aspect, 0.45) / 0.55 : 1), az: 0.46, el: 0.1, off: 0 };
      KF[2] = { ty: 0.78, dist: (portrait ? 5.8 : 4.6) / 2 / t, az: -0.42, el: 0.46, off: portrait ? 0.06 : -0.03 };
      camera.aspect = aspect;
    }
    function placeCamera() {
      var p = pS, a, b, u;
      if (p < 0.5) { a = KF[0]; b = KF[1]; u = smooth(p / 0.5); } else { a = KF[1]; b = KF[2]; u = smooth((p - 0.5) / 0.5); }
      var ty = lerp(a.ty, b.ty, u), dist = lerp(a.dist, b.dist, u), az = lerp(a.az, b.az, u), el = lerp(a.el, b.el, u) + pitch, off = lerp(a.off, b.off, u);
      dist *= 1 + state.explode * 0.14; ty += state.explode * 0.04;
      camera.position.set(Math.sin(az) * Math.cos(el) * dist, ty + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
      camera.lookAt(0, ty, 0);
      camera.setViewOffset(W, H, 0, off * H, W, H);
    }

    function render() {
      if (current) current.holder.rotation.y = BY[state.sku].front + yaw;
      placeCamera();
      renderer.render(scene, camera);
      dirty = false;
    }

    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      var moving = false;
      if (Math.abs(litTo - litK) > 0.001) { litK = STILL ? litTo : lerp(litK, litTo, 0.14); if (Math.abs(litTo - litK) < 0.004) litK = litTo; applyLight(); moving = true; }
      if (Math.abs(pTo - pS) > 0.0005) { pS = STILL ? pTo : lerp(pS, pTo, 0.16); moving = true; }
      if (Math.abs(yawVel) > 0.0002) { yaw += yawVel; yawVel *= 0.93; moving = true; }
      if (auto && !api.dragging && pS < 0.08 && now - lastTouch > 5000) { yaw += 0.0022; moving = true; }
      if (moving || dirty) render();
    }

    function resize() {
      var r = stage.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2));
      renderer.setSize(W, H, false);
      frame(); dirty = true;
    }

    /* ---- 互動：拖係轉，撳係開關燈 ---- */
    var ray, ndc;
    function overLamp(ev) {
      if (!current) return false;
      var r = canvas.getBoundingClientRect();
      ndc.set((ev.clientX - r.left) / r.width * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      return ray.intersectObject(current.holder,true).length > 0;
    }
    function bind() {
      ray = new T.Raycaster(); ndc = new T.Vector2();
      var down = null;
      canvas.addEventListener('pointerdown', function (e) {
        if (e.button) return;
        down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: false, id: e.pointerId };
        yawVel = 0; lastTouch = performance.now();
      });
      canvas.addEventListener('pointermove', function (e) {
        if (!down || e.pointerId !== down.id) {
          if (e.pointerType === 'mouse') canvas.style.cursor = 'grab';
          return;
        }
        var dx = e.clientX - down.lx, dy = e.clientY - down.ly;
        if (!down.moved && Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 7) {
          down.moved = true; api.dragging = true; canvas.classList.add('dragging');
          try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
          $('hint').classList.add('gone');
        }
        if (down.moved) {
          yaw += dx * 0.0085; yawVel = STILL ? 0 : dx * 0.0085 * 0.6;
          if (e.pointerType === 'mouse') pitch = clamp(pitch + dy * 0.0022, -0.08, 0.3);
          dirty = true;
        }
        down.lx = e.clientX; down.ly = e.clientY; lastTouch = performance.now();
      });
      function up(e) {
        if (!down || e.pointerId !== down.id) return;
        var tap = !down.moved && performance.now() - down.t < 600 && e.type === 'pointerup';
        down = null; api.dragging = false; canvas.classList.remove('dragging');
        lastTouch = performance.now();
        if (tap && overLamp(e)) { setLit(!state.lit); $('hint').classList.add('gone'); }
      }
      canvas.addEventListener('pointerup', up);
      canvas.addEventListener('pointercancel', up);
      canvas.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { yaw += (e.key === 'ArrowLeft' ? -1 : 1) * 0.22; lastTouch = performance.now(); dirty = true; e.preventDefault(); }
        else if (e.key === 'Enter' || e.key === ' ') { setLit(!state.lit); e.preventDefault(); }
      });
      canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); cancelAnimationFrame(raf); fail('context lost'); });
      if (window.ResizeObserver) new ResizeObserver(resize).observe(stage); else window.addEventListener('resize', resize);
      if (window.IntersectionObserver) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) dirty = true; }).observe(stage);
      D.addEventListener('visibilitychange', function () { if (!D.hidden) dirty = true; });
    }

    /* ---- 系列同揀款用嘅細圖：由同一個立體造型即場影，唔用相 ---- */
    api.init = function () {
      if (qs.get('nowebgl') === '1') return fail('模擬無 WebGL');
      if (!T || !window.VoroModels || !window.VoroModels.make) return fail('未有 Three.js 或者 models.js');
      try {
        renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
      } catch (e) { return fail('WebGL 開唔到'); }
      try {
        renderer.outputColorSpace = T.SRGBColorSpace;
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
        scene = new T.Scene();
        camera = new T.PerspectiveCamera(28, 1, 0.1, 80);
        scene.environment = makeEnv();
        buildRoom();
        ok = true;
        var r = stage.getBoundingClientRect(); W = Math.round(r.width) || 1; H = Math.round(r.height) || 1;
        api.setSku(state.sku, true);
        resize();
        applyScene(state.scene);
        bind();
        render();
        stage.classList.add('gl-ready');
        raf = requestAnimationFrame(tick);

      } catch (e) {
        if (window.console) console.error(e);
        fail('舞台建立失敗');
      }
    };
    api.setSku = function (sku, instant) {
      if (!ok) return;
      function swap() {
        var it;
        try { it = getModel(sku); } catch (e) { if (window.console) console.error(e); return fail('造型建立失敗'); }
        if (current) scene.remove(current.holder);
        current = it; scene.add(it.holder);
        yaw = 0.42; yawVel = 0; pitch = 0; lastTouch = performance.now() - 3500;
        api.explode(); frame(); applyLight(); dirty = true;
        stage.classList.remove('gl-swap');
      }
      if (instant || STILL) return swap();
      stage.classList.add('gl-swap'); setTimeout(swap, 190);
    };
    api.setLit = function (on) { litTo = on ? 1 : 0; if (!ok) return; dirty = true; };
    api.setScene = function (key) { if (ok) applyScene(key); };
    api.setP = function (p) { pTo = p; if (ok && STILL) { pS = p; dirty = true; } };
    api.explode = function () {
      if (!current) return;
      current.model.setExplode?.(state.explode); dirty = true;
    };
    api.rotate = function () { yaw += Math.PI / 4; dirty = true; };
    api.dragging = false;
    return api;
  }());

  const english = {
    A1:['Herald','Single angel','A ring of gold above two ivory wings. Small diamonds open up along the curves of the shade.'],
    A2:['Companions','Twin angels','Two figures share an oval base. Turn the pair to see how their wings frame the space between them.'],
    C1:['Stillness','Lattice cat','Two round paws meet a tapering lattice. Turn the lamp to follow the raised tail around the back.'],
    C2:['Glance','Turning cat','The head turns away from the seated body. Each opening follows a different curve.'],
    S1:['First Snow','Snowman','Vertical ribs rise towards a red top hat. Light falls through the gaps beneath the green scarf.']
  };
  function setLit(on) { state.lit = on; GL.setLit(on); paint(); }
  function options(id,entries,value) {
    $(id).replaceChildren(...entries.map(([key,label]) => new Option(label,key)));
    $(id).value = value;
  }
  function paint() {
    const en = state.lang === 'en', say = (zh,eng) => en ? eng : zh;
    const lamp = BY[state.sku], entry = english[state.sku];
    root.lang = en ? 'en' : 'zh-Hant-HK';
    $('lang').textContent = en ? '繁體中文' : 'English';
    $('back').textContent = say('← 返回系列','← Back to the collection');
    $('back').href = $('home').href = 'index.html?lang='+state.lang+'&sku='+state.sku+'#five';
    $('name').textContent = say(lamp.word,entry[0]);
    document.title = $('name').textContent + ' · Vorollumina';
    $('explain').textContent = say(lamp.form,entry[2]);
    $('productLabel').textContent = say('款式','Object');
    $('sceneLabel').textContent = say('場景','Setting');
    options('product',LAMPS.map(l=>[l.sku,l.sku+' · '+say(l.word+'・'+l.kind,english[l.sku][0]+' · '+english[l.sku][1])]),state.sku);
    options('scene',SCENE_KEYS.map((key,i)=>[key,say(SCENES[key].name,['Morning prayer','Evening quiet','Advent'][i])]),state.scene);
    $('lit').textContent = state.lit ? say('熄燈','Switch off') : say('亮燈','Switch on');
    $('turn').textContent = say('轉 45°','Turn 45°');
    $('zoom').textContent = closeView ? say('睇全盞','Full view') : say('近看紋理','Close-up');
    $('zoom').setAttribute('aria-pressed',String(closeView));
    $('partsLabel').textContent = say('分開看結構','Explore the layers');
    $('explode').value = Math.round(state.explode*100);
    $('partsNote').textContent = say('按實物相片重建。分層只作造型示意。','Reconstructed from product photographs. Layers illustrate the form.');
    $('order').textContent = say('查詢訂購','Request an order')+' · HK$'+lamp.price;
    $('order').href = 'order.html?sku='+lamp.sku+'&lang='+state.lang;
    $('hint').textContent = fallbackMode ? say('此裝置顯示實物相片','Product photograph on this device') : say('拖動旋轉 · 點燈切換光暗','Drag to rotate · Tap the lamp to switch it on or off');
    canvas.setAttribute('aria-label',say('立體燈具，左右鍵旋轉，空白鍵開關','Lamp in 3D. Arrow keys rotate. Space toggles the light.'));
    $('fallback').alt = say(lamp.kind+'實物相片',entry[1]+' product photograph'); $('fallback').hidden = !fallbackMode;
    if(fallbackMode) $('fallback').src='assets/actual/'+lamp.sku+'.webp';
    for(const id of ['scene','lit','turn','zoom','explode']) $(id).disabled=fallbackMode;
    const u=new URL(location.href); for(const key of ['sku','lang','scene','explode']) u.searchParams.set(key,state[key]);
    u.searchParams.set('lit',state.lit?'1':'0'); history.replaceState(null,'',u);
  }
  $('lang').onclick=()=>{state.lang=state.lang==='en'?'zh':'en';localStorage.setItem('voro-lang',state.lang);paint();};
  $('product').onchange=e=>{state.sku=e.target.value;GL.setSku(state.sku,true);paint();};
  $('scene').onchange=e=>{state.scene=e.target.value;GL.setScene(state.scene);paint();};
  $('zoom').onclick=()=>{ closeView=!closeView; GL.setP(closeView ? .5 : 0); paint(); };
  $('turn').onclick=()=>GL.rotate(); $('lit').onclick=()=>setLit(!state.lit);
  $('explode').oninput=e=>{state.explode=Number(e.target.value)/100;GL.explode();paint();};
  paint(); GL.init();
}());
