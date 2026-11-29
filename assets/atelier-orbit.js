/*
 * Vorollumina 流光 · Atelier Orbit
 *
 * A small, dependency-light classic script for the homepage hero.  It uses
 * the local Three.js r180 IIFE and the reference-informed models.js.  It
 * deliberately owns only the product hit/drag gesture; the surrounding page
 * keeps ownership of carousel swipes, arrows, copy and scroll choreography.
 *
 * Inbound window events:
 *   atelier:sku    { sku: 'A1' }
 *   atelier:scroll { progress: 0..1 }
 *   atelier:turn   { degrees: 45 }       // incremental turn
 *   atelier:reset
 * Outbound window events:
 *   atelier:ready  { sku, version, webgl: true }
 *   atelier:failed { reason }
 *   atelier:drag   { active, sku }       // model was hit, so outer swipe can pause
 *   atelier:rotated { sku, degrees, source }
 *
 * The page may auto-create #atelier-view before this script is loaded, or it
 * may call window.VoroAtelierOrbit.init({container:'#atelier-view'}).
 */
(function (global) {
  'use strict';

  var VERSION = '0.1.0';
  var SKUS = ['A1', 'A2', 'C1', 'C2', 'S1'];
  var FRONT = { A1: 0, A2: 0, C1: 0, C2: 0, S1: Math.PI };
  var instance = null;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function finite(v, fallback) { return Number.isFinite(v) ? v : fallback; }
  function asSku(v) {
    v = String(v || '').toUpperCase();
    return SKUS.indexOf(v) >= 0 ? v : 'A1';
  }
  function emit(name, detail) {
    try { global.dispatchEvent(new CustomEvent(name, { detail: detail || {} })); } catch (e) {}
  }
  function note(container, reason) {
    if (!container) return;
    container.classList.add('atelier-fallback', 'atelier-no-webgl');
    container.setAttribute('data-atelier-failure', reason || 'WebGL unavailable');
    emit('atelier:failed', { reason: reason || 'WebGL unavailable' });
  }
  function makeMaterial(T, spec) {
    var Ctor = T.MeshPhysicalMaterial || T.MeshStandardMaterial;
    return new Ctor(spec);
  }

  function createEnvironment(T) {
    /* A local, deterministic twilight gradient gives brass and ivory a real
       reflection even when the page is offline. It is not a flat backdrop. */
    var c = document.createElement('canvas');
    c.width = 768; c.height = 384;
    var g = c.getContext('2d');
    var grad = g.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, '#050b17');
    grad.addColorStop(.48, '#0b1730');
    grad.addColorStop(1, '#1b2131');
    g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);
    var glow = g.createRadialGradient(c.width * .22, c.height * .40, 4, c.width * .22, c.height * .40, c.width * .55);
    glow.addColorStop(0, 'rgba(255,204,137,.36)');
    glow.addColorStop(.35, 'rgba(109,145,205,.11)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow; g.fillRect(0, 0, c.width, c.height);
    var tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    if (T.EquirectangularReflectionMapping) tex.mapping = T.EquirectangularReflectionMapping;
    tex.needsUpdate = true;
    return tex;
  }

  function createInstance(options) {
    options = options || {};
    var T = global.THREE;
    var modelsApi = global.VoroModels;
    var root = options.container;
    if (typeof root === 'string') root = document.querySelector(root);
    if (!root) root = document.getElementById('atelier-view');
    if (!root) return null;
    if (!T || !modelsApi || !modelsApi.make) {
      note(root, 'Three.js r180 or VoroModels is not loaded');
      return null;
    }

    var canvas = root.querySelector('canvas[data-atelier-canvas]');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.setAttribute('data-atelier-canvas', 'true');
      canvas.className = 'atelier-orbit-canvas';
      canvas.setAttribute('aria-label', 'Interactive 3D lamp. Drag the lamp to turn it.');
      canvas.setAttribute('role', 'img');
      root.appendChild(canvas);
    }
    root.classList.add('atelier-orbit');

    var isolated = root.hasAttribute('data-isolated');
    var renderer, scene, camera, stage, modelRoot, current, raf = 0;
    var shadowReceiver = null;
    var plateTextures = {};
    var activePlateMode = '';
    var raycaster = new T.Raycaster();
    var pointer = new T.Vector2();
    var models = {};
    var resizeObserver = null;
    var intersectionObserver = null;
    var viewportVisible = true;
    var destroyed = false;
    var transition = null;
    var pendingReady = null;
    var reducedMotion = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var state = {
      sku: asSku(options.sku || root.getAttribute('data-sku') || document.documentElement.getAttribute('data-sku') || 'A1'),
      yaw: finite(Number(options.yaw), .12),
      targetYaw: finite(Number(options.yaw), .12),
      pitch: finite(Number(options.pitch), global.innerWidth > 760 ? .12 : .08),
      targetPitch: finite(Number(options.pitch), global.innerWidth > 760 ? .12 : .08),
      // The approved Cycles plate projects the product at about 0.626 of a
      // wide frame and 0.526 of a phone frame, so keep a generous first-frame
      // camera distance for the full halo, wings and foot.
      radius: isolated ? 7.8 : global.innerWidth <= 760 ? 12.5 : 9.0,
      targetRadius: isolated ? 7.8 : global.innerWidth <= 760 ? 12.5 : 9.0,
      scroll: 0,
      lastInteraction: 0,
      dragging: false,
      pointerId: null,
      pointerStart: null,
      pointerLast: null,
      pointerAxis: null,
      rotationReported: 0,
      drift: !reducedMotion,
      offsetX: 0,
    };

    // The live camera maps one world unit to roughly 190 desktop pixels at
    // the fitted radius; 1.4 places the visual centre at ~68% of a 1440 hero.
    function compositionX() { if (isolated) return 0; return global.innerWidth > 760 ? 1.4 : 0; }
    function compositionTargetY() { if (isolated) return 1.42; return global.innerWidth > 760 ? 1.34 : .25; }
    function baseRadius() { if (isolated) return 7.8; return global.innerWidth > 760 ? 9.0 : 12.5; }

    function safeDispose(obj) {
      if (!obj || !obj.traverse) return;
      obj.traverse(function (node) {
        if (node.geometry && node.geometry.dispose) node.geometry.dispose();
        /* Models are cached by SKU, so materials remain intentionally alive. */
      });
    }

    function tuneModel(group, sku) {
      var mats = group.userData && group.userData.materials || {};
      var ivory = new T.Color(0xf7f2e8);
      var brass = new T.Color(0xb98a4a);
      var footGold = new T.Color(0x8e6337);
      if (mats.wing && mats.wing.color) mats.wing.color.copy(ivory);
      if (mats.halo && mats.halo.color) mats.halo.color.copy(brass);
      if (mats.gold && mats.gold.color) mats.gold.color.copy(footGold);
      if (mats.wing) {
        mats.wing.roughness = .40;
        mats.wing.transmission = .10;
        mats.wing.thickness = .12;
        mats.wing.needsUpdate = true;
      }
      if (mats.halo) {
        mats.halo.metalness = .44;
        mats.halo.roughness = .24;
        mats.halo.clearcoat = .42;
        mats.halo.needsUpdate = true;
      }
      if (mats.gold) {
        mats.gold.metalness = .72;
        mats.gold.roughness = .32;
        mats.gold.clearcoat = .30;
        mats.gold.needsUpdate = true;
      }
      if (mats.glow) mats.glow.opacity = sku === 'C1' ? .18 : .28;
      if (mats.glowCool) mats.glowCool.opacity = .20;
      group.traverse(function (node) {
        if (!node.isMesh) return;
        node.castShadow = true;
        node.receiveShadow = true;
        if (/^Accent_Wing_[LR]$/.test(node.name || '')) {
          node.scale.x *= .82;
          node.scale.y *= .82;
          node.scale.z *= .94;
        }
        var material = node.material;
        if (Array.isArray(material)) material.forEach(function (m) { if (m) m.envMapIntensity = 1.15; });
        else if (material) material.envMapIntensity = 1.15;
      });
      if (group.setIllumination) {
        group.setIllumination({
          intensity: sku === 'C1' ? .52 : .64,
          warm: sku === 'C1' ? .26 : .72,
          lightIntensity: sku === 'C1' ? .58 : .68,
        });
      }
      if (global.VoroAtelierSurface) global.VoroAtelierSurface(T, group, sku);
    }

    function plateAssetUrl(name) {
      var explicit = root.getAttribute('data-atelier-asset-base');
      if (explicit) return new URL(name, new URL(explicit, document.baseURI)).href;
      var scripts = document.scripts || [];
      for (var i = scripts.length - 1; i >= 0; i--) {
        var src = scripts[i].src || '';
        if (src.indexOf('atelier-orbit.js') >= 0) return new URL('./renders/' + name, src).href;
      }
      return new URL('assets/renders/' + name, document.baseURI).href;
    }

    function stageVisibility(usePlate) {
      if (!scene) return;
      var names = ['Atelier deep navy wall', 'Atelier procedural side', 'Midnight linen surface', 'Atelier procedural trim', 'Warm ivory product plinth', 'Atelier brass plinth edge'];
      names.forEach(function (name) {
        var node = scene.getObjectByName(name);
        if (node) node.visible = !usePlate;
      });
      var contact = scene.getObjectByName('Atelier contact shadow');
      if (contact) contact.visible = !usePlate;
      if (shadowReceiver) shadowReceiver.visible = !!usePlate;
    }

    function loadPlate(mode) {
      if (!scene || !renderer) return;
      if (isolated) { scene.background = null; scene.fog = null; renderer.setClearColor(0, 0); stageVisibility(true); return; }
      mode = mode === 'phone' ? 'phone' : 'wide';
      if (activePlateMode === mode && plateTextures[mode]) return;
      activePlateMode = mode;
      var file = mode === 'phone' ? 'stage-phone.webp' : 'stage-wide.webp';
      if (plateTextures[mode]) {
        scene.background = plateTextures[mode];
        stageVisibility(true);
        return;
      }
      var loader = new T.TextureLoader();
      loader.load(plateAssetUrl(file), function (texture) {
        texture.colorSpace = T.SRGBColorSpace;
        texture.minFilter = T.LinearFilter;
        texture.magFilter = T.LinearFilter;
        texture.needsUpdate = true;
        plateTextures[mode] = texture;
        if (activePlateMode === mode) {
          scene.background = texture;
          stageVisibility(true);
        }
      }, undefined, function () {
        if (activePlateMode === mode) stageVisibility(false);
      });
    }

    function createStage() {
      scene = new T.Scene();
      scene.background = new T.Color(0x050b17);
      scene.fog = new T.Fog(0x07101f, 8, 18);
      scene.environment = createEnvironment(T);

      var wallMat = makeMaterial(T, { color: 0x0a1428, roughness: .88, metalness: .02, envMapIntensity: .28 });
      var sideMat = makeMaterial(T, { color: 0x121d31, roughness: .72, metalness: .05, envMapIntensity: .40 });
      var clothMat = makeMaterial(T, { color: 0x07152d, roughness: .64, metalness: .05, clearcoat: .16, clearcoatRoughness: .48, envMapIntensity: .52 });
      var ivoryMat = makeMaterial(T, { color: 0xe8ddc9, roughness: .42, metalness: .04, clearcoat: .30, clearcoatRoughness: .34, envMapIntensity: .72 });
      var brassMat = makeMaterial(T, { color: 0xa97b3c, roughness: .24, metalness: .78, clearcoat: .46, clearcoatRoughness: .24, envMapIntensity: 1.35 });

      var wall = new T.Mesh(new T.PlaneGeometry(12, 8), wallMat);
      wall.position.set(0, 3.2, -2.3); wall.receiveShadow = true; wall.name = 'Atelier deep navy wall'; scene.add(wall);
      var side = new T.Mesh(new T.BoxGeometry(.16, 4.2, 3.6), sideMat);
      side.position.set(-2.6, 2.1, -1.2); side.receiveShadow = true; side.name = 'Atelier procedural side'; scene.add(side);
      var table = new T.Mesh(new T.BoxGeometry(5.4, .16, 3.2), clothMat);
      table.position.set(0, -.08, 0); table.receiveShadow = true; table.castShadow = true; table.name = 'Midnight linen surface'; scene.add(table);
      var trim = new T.Mesh(new T.BoxGeometry(5.45, .075, 3.24), brassMat);
      trim.position.set(0, -.13, 0); trim.receiveShadow = true; trim.castShadow = true; trim.name = 'Atelier procedural trim'; scene.add(trim);
      var plinth = new T.Mesh(new T.CylinderGeometry(.78, .78, .085, 72), ivoryMat);
      plinth.position.set(0, .082, 0); plinth.receiveShadow = true; plinth.castShadow = true; plinth.name = 'Warm ivory product plinth'; scene.add(plinth);
      var plinthEdge = new T.Mesh(new T.TorusGeometry(.72, .014, 8, 72), brassMat);
      plinthEdge.rotation.x = Math.PI / 2; plinthEdge.position.set(0, .13, 0); plinthEdge.receiveShadow = true; plinthEdge.name = 'Atelier brass plinth edge'; scene.add(plinthEdge);
      var contact = new T.Mesh(new T.CircleGeometry(.74, 64), new T.MeshBasicMaterial({ color: 0x020510, transparent: true, opacity: .18, depthWrite: false }));
      contact.rotation.x = -Math.PI / 2; contact.position.set(0, .132, 0); contact.renderOrder = 1; contact.name = 'Atelier contact shadow'; scene.add(contact);

      // Only the transparent receiver remains when the approved Cycles plate
      // is active; this lets the live model cast a real contact shadow without
      // duplicating the photographed wall/table geometry.
      shadowReceiver = new T.Mesh(new T.PlaneGeometry(12, 12), new T.ShadowMaterial({ color: 0x020510, opacity: .22, depthWrite: false }));
      shadowReceiver.rotation.x = -Math.PI / 2;
      shadowReceiver.position.y = -.002;
      shadowReceiver.receiveShadow = true;
      shadowReceiver.renderOrder = 2;
      shadowReceiver.name = 'Atelier live shadow receiver';
      shadowReceiver.visible = false;
      scene.add(shadowReceiver);

      var key = new T.SpotLight(0xfffaf2, 26, 12, Math.PI / 4.2, .68, 1.25);
      key.position.set(-3.4, 4.4, 3.4); key.target.position.set(0, 1.15, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0015; key.shadow.normalBias = .025; scene.add(key, key.target);
      var fill = new T.HemisphereLight(0x9ebbe6, 0x050a16, .42); scene.add(fill);
      var rim = new T.SpotLight(0x6c9de2, 28, 12, Math.PI / 5.4, .72, 1.1);
      rim.position.set(2.9, 2.8, -3.6); rim.target.position.set(0, 1.35, 0); rim.castShadow = false; scene.add(rim, rim.target);
      var warmBounce = new T.PointLight(0xffc080, 3, 5.4, 2); warmBounce.position.set(-1.8, .7, 2.2); scene.add(warmBounce);
      loadPlate(global.innerWidth <= 760 ? 'phone' : 'wide');
    }

    function resize() {
      if (!renderer || !camera) return;
      var rect = root.getBoundingClientRect();
      var w = Math.max(1, Math.round(rect.width || root.clientWidth || global.innerWidth));
      var h = Math.max(1, Math.round(rect.height || root.clientHeight || global.innerHeight));
      state.offsetX = compositionX();
      if (!transition && current) current.position.x = state.offsetX;
      var plinth = scene && scene.getObjectByName('Warm ivory product plinth');
      var plinthEdge = scene && scene.getObjectByName('Atelier brass plinth edge');
      var contact = scene && scene.getObjectByName('Atelier contact shadow');
      if (plinth) plinth.position.x = state.offsetX;
      if (plinthEdge) plinthEdge.position.x = state.offsetX;
      if (contact) contact.position.x = state.offsetX;
      renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, global.innerWidth <= 760 ? 1.35 : 1.8));
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      loadPlate(global.innerWidth <= 760 ? 'phone' : 'wide');
    }

    function installModel(sku, direction) {
      sku = asSku(sku);
      // A fast carousel can interrupt a 430ms exchange.  Hide both endpoints
      // before starting the next one so abandoned transitions never stack.
      if (transition) {
        transition.old.visible = false;
        transition.next.visible = false;
        transition = null;
      }
      var previous = current;
      state.sku = sku;
      if (!models[sku]) {
        models[sku] = modelsApi.make(T, sku);
        tuneModel(models[sku], sku);
        models[sku].position.set(state.offsetX, .14, 0);
        models[sku].rotation.order = 'YXZ';
        scene.add(models[sku]);
      }
      current = models[sku];
      current.visible = true;
      current.position.y = .14;
      current.position.z = 0;
      current.rotation.x = 0;
      current.rotation.z = 0;
      current.rotation.y = FRONT[sku] + state.yaw;
      var dir = Number(direction) < 0 ? -1 : 1;
      if (previous && previous !== current && direction != null && !reducedMotion) {
        previous.visible = true;
        previous.position.x = state.offsetX;
        current.position.x = state.offsetX + dir * 2.35;
        transition = { old: previous, next: current, dir: dir, baseX: state.offsetX, start: performance.now(), duration: 430 };
      } else {
        if (previous && previous !== current) previous.visible = false;
        transition = null;
        current.position.x = state.offsetX;
      }
      canvas.setAttribute('aria-label', sku + ' interactive lamp. Drag the lamp to turn it.');
      root.setAttribute('data-atelier-sku', sku);
      pendingReady = { sku: sku, version: VERSION, models: modelsApi.VERSION, webgl: true, direction: direction == null ? 0 : dir };
    }

    function orbitCamera() {
      var p = state.pitch;
      var targetY = compositionTargetY();
      camera.position.set(0, targetY + Math.sin(p) * state.radius * .42, state.radius * Math.cos(p));
      camera.lookAt(0, targetY + (state.scroll - .5) * .10, 0);
    }

    function pointerNdc(e) {
      var r = canvas.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1, -((e.clientY - r.top) / Math.max(1, r.height)) * 2 + 1);
      return pointer;
    }
    function hitLamp(e) {
      if (!current) return false;
      pointerNdc(e); raycaster.setFromCamera(pointer, camera);
      var hits = raycaster.intersectObject(current, true);
      return hits.some(function (h) { return h.object && h.object.isMesh && h.object.visible; });
    }
    function beginDrag(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (!hitLamp(e)) return; // leave blank-space swipe to the outer carousel
      try { e.__atelierProduct = true; } catch (err) {}
      canvas.setAttribute('data-atelier-pointer', 'down');
      state.pointerId = e.pointerId; state.pointerStart = { x: e.clientX, y: e.clientY }; state.pointerLast = { x: e.clientX, y: e.clientY }; state.pointerAxis = null; state.dragging = false; state.lastInteraction = performance.now();
      try { canvas.setPointerCapture(e.pointerId); } catch (err2) {}
      emit('atelier:drag', { active: true, sku: state.sku });
    }
    function moveDrag(e) {
      if (state.pointerId !== e.pointerId || !state.pointerStart) return;
      var dx = e.clientX - state.pointerStart.x, dy = e.clientY - state.pointerStart.y;
      if (!state.pointerAxis && Math.hypot(dx, dy) >= 5) state.pointerAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      if (e.pointerType === 'touch' && state.pointerAxis === 'y' && !state.dragging) return; // native page scroll
      if (!state.pointerAxis) return;
      if (e.cancelable) e.preventDefault();
      state.dragging = true;
      var last = state.pointerLast || state.pointerStart;
      var ddx = e.clientX - last.x, ddy = e.clientY - last.y;
      state.pointerLast = { x: e.clientX, y: e.clientY };
      state.targetYaw += ddx * .008;
      state.targetPitch = clamp(state.targetPitch + ddy * .004, -.34, .36);
      state.lastInteraction = performance.now(); state.drift = false;
    }
    function endDrag(e) {
      if (state.pointerId !== e.pointerId) return;
      var moved = state.dragging;
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
      state.pointerId = null; state.pointerStart = null; state.pointerLast = null; state.pointerAxis = null; state.dragging = false; state.drift = !reducedMotion; state.lastInteraction = performance.now();
      canvas.setAttribute('data-atelier-pointer', 'up');
      emit('atelier:drag', { active: false, sku: state.sku });
      if (moved) {
        state.rotationReported += state.targetYaw - state.yaw;
        emit('atelier:rotated', { sku: state.sku, degrees: state.rotationReported * 180 / Math.PI, source: 'pointer' });
      }
    }

    function setSku(sku, direction) { installModel(asSku(sku), direction); return state.sku; }
    function setScroll(progress) {
      state.scroll = clamp(finite(Number(progress), 0), 0, 1);
      state.targetRadius = baseRadius() + .16 - state.scroll * .36;
      state.targetPitch = clamp((global.innerWidth > 760 ? .12 : .08) + (state.scroll - .5) * .12, -.34, .36);
    }
    function turn(degrees, source) {
      var deg = finite(Number(degrees), 0);
      state.targetYaw += deg * Math.PI / 180;
      state.lastInteraction = performance.now(); state.drift = false;
      state.rotationReported += deg * Math.PI / 180;
      emit('atelier:rotated', { sku: state.sku, degrees: state.rotationReported * 180 / Math.PI, source: source || 'event' });
      state.drift = !reducedMotion;
    }
    function reset() {
      state.targetYaw = finite(Number(options.yaw), .12); state.targetPitch = finite(Number(options.pitch), global.innerWidth > 760 ? .12 : .08); state.targetRadius = baseRadius(); state.rotationReported = 0; state.drift = !reducedMotion;
      emit('atelier:rotated', { sku: state.sku, degrees: 0, source: 'reset' });
    }
    function resumeRender() {
      if (!destroyed && !raf && !document.hidden && viewportVisible) raf = global.requestAnimationFrame(render);
    }
    function render(now) {
      if (destroyed) return;
      if (document.hidden || !viewportVisible) { raf = 0; return; }
      var dt = Math.min(34, now - (state.lastFrame || now)); state.lastFrame = now;
      if (!state.dragging && state.drift) state.targetYaw += dt * .000018;
      state.yaw += (state.targetYaw - state.yaw) * .13;
      state.pitch += (state.targetPitch - state.pitch) * .12;
      state.radius += (state.targetRadius - state.radius) * .10;
      if (current) current.rotation.y = FRONT[state.sku] + state.yaw;
      if (transition) {
        var progress = clamp((now - transition.start) / transition.duration, 0, 1);
        var eased = progress * progress * (3 - 2 * progress);
        transition.old.position.x = transition.baseX - transition.dir * 2.35 * eased;
        transition.next.position.x = transition.baseX + transition.dir * 2.35 * (1 - eased);
        if (progress >= 1) {
          transition.old.visible = false;
          transition.next.position.x = transition.baseX;
          transition = null;
        }
      }
      orbitCamera();
      renderer.render(scene, camera);
      if (pendingReady) {
        emit('atelier:ready', pendingReady);
        pendingReady = null;
      }
      raf = global.requestAnimationFrame(render);
    }

    try {
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = .94;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      canvas.setAttribute('data-atelier-webgl', 'true');
      camera = new T.PerspectiveCamera(27, 1, .1, 50);
      createStage();
      installModel(state.sku);
      resize(); orbitCamera();
      root.classList.remove('atelier-fallback', 'atelier-no-webgl');
      root.classList.add('atelier-webgl-ready');
      canvas.addEventListener('pointerdown', beginDrag, { passive: true });
      canvas.addEventListener('pointermove', moveDrag, { passive: false });
      canvas.addEventListener('pointerup', endDrag, { passive: true });
      canvas.addEventListener('pointercancel', endDrag, { passive: true });
      global.addEventListener('atelier:sku', function (e) { var d = e.detail || {}; setSku(d.sku || d.value || d, d.direction); });
      global.addEventListener('atelier:scroll', function (e) { setScroll((e.detail || {}).progress); });
      global.addEventListener('atelier:turn', function (e) { turn((e.detail || {}).degrees, 'event'); });
      global.addEventListener('atelier:reset', reset);
      if (global.ResizeObserver) { resizeObserver = new ResizeObserver(resize); resizeObserver.observe(root); } else global.addEventListener('resize', resize);
      document.addEventListener('visibilitychange', resumeRender);
      if (global.IntersectionObserver) {
        intersectionObserver = new IntersectionObserver(function (entries) {
          viewportVisible = !entries.length || entries[0].isIntersecting;
          if (!viewportVisible && raf) { global.cancelAnimationFrame(raf); raf = 0; }
          if (viewportVisible) resumeRender();
        }, { threshold: 0.01 });
        intersectionObserver.observe(root);
      }
      raf = global.requestAnimationFrame(render);
    } catch (err3) {
      note(root, err3 && err3.message || 'WebGL renderer failed');
      return null;
    }

    var api = {
      version: VERSION,
      canvas: canvas,
      get sku() { return state.sku; },
      get visibleModelCount() {
        return Object.keys(models).filter(function (key) { return !!models[key].visible; }).length;
      },
      // Small deterministic QA hook; it does not claim the outer swipe and is
      // intentionally read-only for pointer coordinates.
      hitProductAt: function (clientX, clientY) { return hitLamp({ clientX: clientX, clientY: clientY }); },
      setSku: setSku,
      setScroll: setScroll,
      turn: turn,
      reset: reset,
      state: state,
      dispose: function () {
        destroyed = true; if (raf) global.cancelAnimationFrame(raf); if (resizeObserver) resizeObserver.disconnect(); if (intersectionObserver) intersectionObserver.disconnect();
        Object.keys(models).forEach(function (key) { safeDispose(models[key]); });
        if (renderer) renderer.dispose(); root.classList.remove('atelier-webgl-ready');
      },
    };
    return api;
  }

  function init(options) {
    if (instance) return instance;
    instance = createInstance(options || {});
    return instance;
  }
  global.VoroAtelierOrbit = { VERSION: VERSION, init: init, get instance() { return instance; } };

  function autoInit() {
    if (document.getElementById('atelier-view')) init({ container: '#atelier-view' });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoInit, { once: true });
  else autoInit();
}(window));
