/*
 * Vorollumina 流光 — reference-informed 3D product set
 *
 * Classic browser script.  Requires a loaded Three.js namespace (r180 or
 * compatible) and exposes:
 *
 *   const model = window.VoroModels.make(THREE, 'A1');
 *   model.setIllumination({ intensity: 0.8, warm: 0.75 });
 *   model.userData.getLightRig();
 *
 * The five objects are procedural visual reconstructions from the supplied
 * product photographs and cut-outs.  They are not scans or manufacturing
 * CAD.  Every returned Group is upright on +Y, centred on X/Z, and normalised
 * to approximately 2.6 world units tall with its bottom at Y=0.
 */
(function (global) {
  'use strict';

  var VERSION = '0.1.0';
  var TARGET_HEIGHT = 2.6;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function val(v, fallback) { return Number.isFinite(v) ? v : fallback; }

  function curve(THREE, fn) {
    var c = new THREE.Curve();
    c.getPoint = function (t, target) {
      var p = fn(t);
      return (target || new THREE.Vector3()).set(p[0], p[1], p[2]);
    };
    return c;
  }

  function tube(THREE, fn, radius, material, tubular, radial) {
    var g = new THREE.TubeGeometry(
      curve(THREE, fn),
      tubular || 32,
      radius || 0.02,
      radial || 5,
      false
    );
    var m = new THREE.Mesh(g, material);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function mesh(THREE, geometry, material) {
    var m = new THREE.Mesh(geometry, material);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function spline(points) {
    return function (y) {
      if (y <= points[0][0]) return points[0][1];
      for (var i = 0; i < points.length - 1; i += 1) {
        var a = points[i], b = points[i + 1];
        if (y <= b[0]) {
          var t = (y - a[0]) / (b[0] - a[0]);
          t = t * t * (3 - 2 * t);
          return a[1] + (b[1] - a[1]) * t;
        }
      }
      return points[points.length - 1][1];
    };
  }

  function ball(cy, radius) {
    return function (y) {
      var d = radius * radius - (y - cy) * (y - cy);
      return d > 0 ? Math.sqrt(d) : 0;
    };
  }

  function maxRadius(a, b) {
    return function (y) { return Math.max(a(y), b(y)); };
  }

  function bodyPoint(profile, y, angle) {
    var r = Math.max(0.035, profile.radius(y));
    var c = profile.center ? profile.center(y) : [0, 0];
    return [c[0] + r * Math.cos(angle), y, c[1] + r * Math.sin(angle)];
  }

  function addHorizontalRing(THREE, group, profile, y, radius, material, tubeRadius) {
    var r = radius || profile.radius(y);
    if (r <= 0.025) return;
    var g = new THREE.TorusGeometry(Math.max(0.04, r), tubeRadius || 0.018, 7, 40);
    g.rotateX(Math.PI / 2);
    var c = profile.center ? profile.center(y) : [0, 0];
    var m = mesh(THREE, g, material);
    m.position.set(c[0], y, c[1]);
    group.add(m);
  }

  /* Two opposing diagonal passes form the open diamond lattice used by A1,
     A2 and C1.  The empty cells keep the interior light visible. */
  function diamondLattice(THREE, profile, material, opts) {
    opts = opts || {};
    var group = new THREE.Group();
    var count = opts.count || 26;
    var turn = opts.turn || 2.1;
    var y0 = profile.y0;
    var y1 = profile.y1;
    var lineRadius = opts.lineRadius || 0.014;
    var tubular = opts.tubular || 48;
    var radial = opts.radial || 4;
    [-1, 1].forEach(function (direction) {
      for (var i = 0; i < count; i += 1) {
        (function (direction, i) {
          var a0 = i / count * Math.PI * 2;
          group.add(tube(THREE, function (t) {
            var y = y0 + (y1 - y0) * t;
            var p = bodyPoint(profile, y, a0 + direction * turn * t);
            return p;
          }, lineRadius, material, tubular, radial));
        }(direction, i));
      }
    });
    addHorizontalRing(THREE, group, profile, y0, profile.radius(y0), material, lineRadius * 2.2);
    addHorizontalRing(THREE, group, profile, y1, profile.radius(y1), material, lineRadius * 1.7);
    return group;
  }

  /* Vertical ribs are used for the translucent three-ball snowman. */
  function ribbedLattice(THREE, profile, material, opts) {
    opts = opts || {};
    var group = new THREE.Group();
    var count = opts.count || 28;
    var y0 = profile.y0;
    var y1 = profile.y1;
    var lineRadius = opts.lineRadius || 0.023;
    for (var i = 0; i < count; i += 1) {
      (function (i) {
        var angle = i / count * Math.PI * 2;
        group.add(tube(THREE, function (t) {
          var y = y0 + (y1 - y0) * t;
          return bodyPoint(profile, y, angle);
        }, lineRadius, material, opts.tubular || 44, 5));
      }(i));
    }
    addHorizontalRing(THREE, group, profile, y0, profile.radius(y0), material, lineRadius * 2.1);
    addHorizontalRing(THREE, group, profile, y1, profile.radius(y1), material, lineRadius * 1.7);
    return group;
  }

  /* Irregular cells: deliberately non-periodic rows, with a gently bent
     centreline so C2 reads as a turned organic shell rather than a second
     diamond cat. */
  function irregularLattice(THREE, profile, material, opts) {
    opts = opts || {};
    var group = new THREE.Group();
    var columns = opts.columns || 15;
    var rows = opts.rows || 18;
    var radius = opts.lineRadius || 0.019;
    var points = [];
    for (var j = 0; j <= rows; j += 1) {
      var row = [];
      var t = j / rows;
      var y = profile.y0 + (profile.y1 - profile.y0) * t;
      var offset = (j % 2 ? 0.21 : -0.11) + Math.sin(j * 1.73) * 0.05;
      for (var i = 0; i < columns; i += 1) {
        var jitter = Math.sin((i + 1) * 14.19 + j * 4.71) * 0.14;
        var a = (i + offset + jitter) / columns * Math.PI * 2;
        row.push({ y: y, a: a });
      }
      points.push(row);
    }
    function edge(a, b) {
      group.add(tube(THREE, function (t) {
        var y = a.y + (b.y - a.y) * t;
        var angle = a.a + (b.a - a.a) * t;
        return bodyPoint(profile, y, angle);
      }, radius, material, 7, 4));
    }
    for (var r = 0; r <= rows; r += 1) {
      for (var c = 0; c < columns; c += 1) {
        edge(points[r][c], points[r][(c + 1) % columns]);
        if (r < rows) {
          edge(points[r][c], points[r + 1][c]);
          if ((c + r) % 2 === 0) edge(points[r][c], points[r + 1][(c + 1) % columns]);
        }
      }
    }
    addHorizontalRing(THREE, group, profile, profile.y0, profile.radius(profile.y0), material, radius * 2.2);
    addHorizontalRing(THREE, group, profile, profile.y1, profile.radius(profile.y1), material, radius * 1.8);
    return group;
  }

  function roundedPlinth(THREE, width, depth, height, corner, material) {
    var g = new THREE.Group();
    var r = Math.min(corner, width * 0.5, depth * 0.5);
    var a = mesh(THREE, new THREE.BoxGeometry(width - 2 * r, height, depth), material);
    var b = mesh(THREE, new THREE.BoxGeometry(width, height, depth - 2 * r), material);
    a.position.y = height * 0.5;
    b.position.y = height * 0.5;
    g.add(a, b);
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (p) {
      var c = mesh(THREE, new THREE.CylinderGeometry(r, r, height, 20), material);
      c.position.set(p[0] * (width * 0.5 - r), height * 0.5, p[1] * (depth * 0.5 - r));
      g.add(c);
    });
    return g;
  }

  function roundBase(THREE, mats, radius, dark) {
    var g = new THREE.Group();
    var foot = mesh(THREE, new THREE.CylinderGeometry(radius * 1.02, radius * 1.06, 0.12, 40), dark ? mats.woodDark : mats.wood);
    foot.position.y = 0.06;
    var cap = mesh(THREE, new THREE.CylinderGeometry(radius, radius * 0.95, 0.075, 40), mats.gold);
    cap.position.y = 0.145;
    g.add(foot, cap);
    return g;
  }

  function wing(THREE, mats, side) {
    var s = new THREE.Shape();
    var k = side;
    s.moveTo(0, 0);
    s.bezierCurveTo(k * 0.13, 0.27, k * 0.42, 0.64, k * 0.55, 0.90);
    s.bezierCurveTo(k * 0.31, 0.84, k * 0.06, 0.60, 0, 0.34);
    s.bezierCurveTo(k * -0.04, 0.18, k * -0.04, 0.08, 0, 0);
    var g = new THREE.ExtrudeGeometry(s, {
      depth: 0.055,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.015,
      bevelThickness: 0.012,
      curveSegments: 8,
    });
    var m = mesh(THREE, g, mats.wing);
    m.position.set(side * 0.26, 1.05, 0.06);
    m.rotation.y = side * 0.20;
    m.rotation.z = side * -0.12;
    return m;
  }

  function halo(THREE, mats, y, radius, stemHeight) {
    var g = new THREE.Group();
    var ring = mesh(THREE, new THREE.TorusGeometry(radius, 0.045, 10, 42), mats.halo);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    var stem = mesh(THREE, new THREE.CylinderGeometry(0.022, 0.022, stemHeight || 0.16, 8), mats.halo);
    stem.position.y = y - (stemHeight || 0.16) * 0.5;
    g.add(ring, stem);
    return g;
  }

  function makeProfile(y0, y1, radius, center) {
    return { y0: y0, y1: y1, radius: radius, center: center || function () { return [0, 0]; } };
  }

  function angelUnit(THREE, mats, lights, scale) {
    var g = new THREE.Group();
    var bodyRadius = maxRadius(
      spline([[0.15, 0.42], [0.52, 0.47], [0.92, 0.43], [1.28, 0.34], [1.53, 0.24], [1.66, 0.12], [1.72, 0.06]]),
      ball(1.91, 0.31)
    );
    var profile = makeProfile(0.15, 2.16, bodyRadius);
    g.add(diamondLattice(THREE, profile, mats.shell, { count: 25, turn: 2.18, lineRadius: 0.014, tubular: 38 }));
    var base = mesh(THREE, new THREE.CylinderGeometry(0.48, 0.51, 0.14, 44), mats.gold);
    base.position.y = 0.08;
    g.add(base);
    g.add(wing(THREE, mats, -1), wing(THREE, mats, 1));
    g.add(halo(THREE, mats, 2.40, 0.31, 0.19));
    var light = new THREE.PointLight(0xffbd72, 0.95, 3.4, 2);
    light.position.set(0, 0.95, 0);
    lights.push(light);
    g.add(light);
    var glow = mesh(THREE, new THREE.SphereGeometry(0.07, 10, 8), mats.glow);
    glow.position.copy(light.position);
    g.add(glow);
    if (scale && scale !== 1) g.scale.setScalar(scale);
    return g;
  }

  function buildA1(THREE, mats, lights) {
    var g = angelUnit(THREE, mats, lights, 1);
    g.name = 'Voro_A1_SingleAngel';
    return g;
  }

  function buildA2(THREE, mats, lights) {
    var g = new THREE.Group();
    var plinth = roundedPlinth(THREE, 1.65, 0.70, 0.18, 0.18, mats.woodDark);
    g.add(plinth);
    var small = angelUnit(THREE, mats, lights, 0.72);
    small.position.set(-0.45, 0.18, 0.0);
    var large = angelUnit(THREE, mats, lights, 0.98);
    large.position.set(0.40, 0.18, 0.0);
    g.add(small, large);
    g.name = 'Voro_A2_DoubleAngel';
    return g;
  }

  function catEars(THREE, mats) {
    var g = new THREE.Group();
    [-1, 1].forEach(function (side) {
      var ear = mesh(THREE, new THREE.ConeGeometry(0.18, 0.43, 4), mats.shell);
      ear.position.set(side * 0.22, 2.25, -0.015);
      ear.rotation.y = Math.PI * 0.25;
      ear.scale.z = 0.72;
      g.add(ear);
    });
    return g;
  }

  function catTail(THREE, mats, organic) {
    var pts;
    if (organic) {
      pts = [
        new THREE.Vector3(0.34, 0.34, 0.24),
        new THREE.Vector3(0.58, 0.55, 0.36),
        new THREE.Vector3(0.66, 0.94, 0.40),
        new THREE.Vector3(0.43, 1.28, 0.38),
        new THREE.Vector3(0.62, 1.62, 0.28),
        new THREE.Vector3(0.86, 1.72, 0.15),
        new THREE.Vector3(0.93, 1.50, 0.03),
      ];
    } else {
      pts = [
        new THREE.Vector3(0.37, 0.30, 0.22),
        new THREE.Vector3(0.65, 0.44, 0.34),
        new THREE.Vector3(0.77, 0.78, 0.37),
        new THREE.Vector3(0.72, 1.13, 0.33),
        new THREE.Vector3(0.58, 1.40, 0.25),
      ];
    }
    var c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.55);
    var m = mesh(THREE, new THREE.TubeGeometry(c, 32, organic ? 0.078 : 0.075, 6, false), mats.shell);
    return m;
  }

  function buildC1(THREE, mats, lights) {
    var g = new THREE.Group();
    var r = maxRadius(
      maxRadius(spline([[0.17, 0.39], [0.44, 0.52], [0.83, 0.54], [1.15, 0.43], [1.42, 0.28], [1.58, 0.20]]), ball(1.86, 0.43)),
      ball(1.93, 0.36)
    );
    var profile = makeProfile(0.17, 2.18, r);
    g.add(diamondLattice(THREE, profile, mats.cat, { count: 28, turn: 2.22, lineRadius: 0.016, tubular: 38 }));
    g.add(roundBase(THREE, mats, 0.56, true));
    g.add(catEars(THREE, mats));
    var nose = mesh(THREE, new THREE.SphereGeometry(0.065, 14, 10), mats.nose);
    nose.scale.set(1.15, 0.8, 0.65);
    // The supplied product photographs read from the +Z-facing side in the
    // studio camera, so keep the recognisable face on +Z for the default 360
    // viewer start angle.
    nose.position.set(0, 1.78, 0.38);
    g.add(nose);
    [-1, 1].forEach(function (side) {
      var foot = mesh(THREE, new THREE.SphereGeometry(0.145, 16, 10), mats.cat);
      foot.scale.set(0.82, 0.65, 1.05);
      foot.position.set(side * 0.18, 0.27, 0.36);
      g.add(foot);
    });
    g.add(catTail(THREE, mats, false));
    var light = new THREE.PointLight(0x91c8ff, 0.82, 3.2, 2);
    light.position.set(0, 0.95, 0);
    lights.push(light);
    g.add(light);
    var glow = mesh(THREE, new THREE.SphereGeometry(0.065, 10, 8), mats.glowCool);
    glow.position.copy(light.position);
    g.add(glow);
    g.name = 'Voro_C1_DiamondCat';
    return g;
  }

  function buildC2(THREE, mats, lights) {
    var g = new THREE.Group();
    var r = maxRadius(
      spline([[0.18, 0.38], [0.48, 0.48], [0.82, 0.51], [1.12, 0.39], [1.42, 0.25], [1.64, 0.18], [1.78, 0.12]]),
      ball(1.93, 0.36)
    );
    var center = function (y) {
      var t = clamp((y - 0.18) / 1.82, 0, 1);
      return [0.16 * Math.sin(t * Math.PI * 1.55), 0.08 * Math.cos(t * Math.PI * 1.15)];
    };
    var profile = makeProfile(0.18, 2.18, r, center);
    g.add(irregularLattice(THREE, profile, mats.c2, { columns: 16, rows: 19, lineRadius: 0.018 }));
    g.add(roundBase(THREE, mats, 0.54, true));
    var earL = mesh(THREE, new THREE.ConeGeometry(0.17, 0.38, 5), mats.c2);
    earL.position.set(-0.20, 2.26, 0.02);
    earL.rotation.y = 0.22;
    var earR = earL.clone();
    earR.position.x = 0.24;
    earR.rotation.y = -0.22;
    g.add(earL, earR);
    g.add(catTail(THREE, mats, true));
    var light = new THREE.PointLight(0xffc16d, 0.92, 3.4, 2);
    light.position.set(-0.04, 1.02, 0.02);
    lights.push(light);
    g.add(light);
    var glow = mesh(THREE, new THREE.SphereGeometry(0.07, 10, 8), mats.glow);
    glow.position.copy(light.position);
    g.add(glow);
    g.name = 'Voro_C2_OrganicCurlCat';
    return g;
  }

  function snowRadius() {
    var a = ball(0.56, 0.56);
    var b = ball(1.24, 0.45);
    var c = ball(1.83, 0.35);
    return function (y) { return Math.max(a(y), b(y), c(y)); };
  }

  function scarf(THREE, mats) {
    var g = new THREE.Group();
    var ring = mesh(THREE, new THREE.TorusGeometry(0.44, 0.075, 10, 48), mats.green);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.47;
    g.add(ring);
    var pts = [
      new THREE.Vector3(0.35, 1.44, -0.08),
      new THREE.Vector3(0.47, 1.20, -0.10),
      new THREE.Vector3(0.45, 0.96, -0.11),
      new THREE.Vector3(0.30, 0.78, -0.09),
    ];
    g.add(mesh(THREE, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, 0.095, 7, false), mats.green));
    return g;
  }

  function buildS1(THREE, mats, lights) {
    var g = new THREE.Group();
    var profile = makeProfile(0.12, 2.17, snowRadius());
    g.add(ribbedLattice(THREE, profile, mats.shell, { count: 30, lineRadius: 0.025, tubular: 40 }));
    var base = mesh(THREE, new THREE.CylinderGeometry(0.53, 0.56, 0.15, 42), mats.gold);
    base.position.y = 0.075;
    g.add(base);
    var brim = mesh(THREE, new THREE.CylinderGeometry(0.47, 0.50, 0.12, 42), mats.red);
    brim.position.y = 2.20;
    var crown = mesh(THREE, new THREE.CylinderGeometry(0.36, 0.34, 0.39, 36), mats.red);
    crown.position.y = 2.42;
    g.add(brim, crown, scarf(THREE, mats));
    [0.52, 1.20, 1.78].forEach(function (y) {
      var b = mesh(THREE, new THREE.SphereGeometry(0.075, 14, 10), mats.button);
      b.position.set(0, y, -snowRadius()(y) - 0.04);
      b.scale.set(0.82, 1, 0.48);
      g.add(b);
    });
    var light = new THREE.PointLight(0xffb969, 1.0, 3.5, 2);
    light.position.set(0, 0.92, 0);
    lights.push(light);
    g.add(light);
    var glow = mesh(THREE, new THREE.SphereGeometry(0.07, 10, 8), mats.glow);
    glow.position.copy(light.position);
    g.add(glow);
    g.name = 'Voro_S1_Snowman';
    return g;
  }

  function materials(THREE, sku) {
    var shellColor = sku === 'C1' ? 0x6d4630 : (sku === 'C2' ? 0xe8dfd0 : 0xf3eddf);
    var shell = new THREE.MeshPhysicalMaterial({
      color: shellColor,
      roughness: sku === 'C1' ? 0.68 : 0.56,
      metalness: 0.02,
      clearcoat: 0.12,
      clearcoatRoughness: 0.45,
      emissive: shellColor,
      emissiveIntensity: 0.10,
    });
    var cat = sku === 'C1' ? shell : new THREE.MeshPhysicalMaterial({
      color: 0x6d4630,
      roughness: 0.65,
      metalness: 0.03,
      clearcoat: 0.10,
      emissive: 0x6d4630,
      emissiveIntensity: 0.08,
    });
    var c2 = sku === 'C2' ? shell : new THREE.MeshPhysicalMaterial({
      color: 0xe8dfd0,
      roughness: 0.55,
      metalness: 0.01,
      clearcoat: 0.10,
      emissive: 0xe8dfd0,
      emissiveIntensity: 0.10,
    });
    var wood = new THREE.MeshPhysicalMaterial({ color: 0x825230, roughness: 0.60, clearcoat: 0.18, clearcoatRoughness: 0.38 });
    var woodDark = new THREE.MeshPhysicalMaterial({ color: 0x3e2518, roughness: 0.58, clearcoat: 0.22, clearcoatRoughness: 0.32 });
    var gold = new THREE.MeshPhysicalMaterial({ color: 0xc99b54, metalness: 0.62, roughness: 0.30, clearcoat: 0.22, clearcoatRoughness: 0.25, emissive: 0x4e2d13, emissiveIntensity: 0.06 });
    var haloMat = new THREE.MeshPhysicalMaterial({ color: 0xd3a35c, metalness: 0.20, roughness: 0.25, transmission: 0.12, thickness: 0.08, clearcoat: 0.22, emissive: 0x8c4b19, emissiveIntensity: 0.08 });
    var wingMat = new THREE.MeshPhysicalMaterial({ color: 0xfffaf1, roughness: 0.44, transmission: 0.10, thickness: 0.12, clearcoat: 0.14, emissive: 0x6b3515, emissiveIntensity: 0.03, side: THREE.DoubleSide });
    var red = new THREE.MeshPhysicalMaterial({ color: 0xa91620, roughness: 0.42, clearcoat: 0.30, clearcoatRoughness: 0.28, emissive: 0x31070a, emissiveIntensity: 0.05 });
    var green = new THREE.MeshPhysicalMaterial({ color: 0x1a8a59, roughness: 0.58, clearcoat: 0.16, emissive: 0x062b18, emissiveIntensity: 0.04 });
    var button = new THREE.MeshPhysicalMaterial({ color: 0x251d19, roughness: 0.50, clearcoat: 0.20, emissive: 0x080504, emissiveIntensity: 0.02 });
    var nose = new THREE.MeshPhysicalMaterial({ color: 0x33211b, roughness: 0.52, clearcoat: 0.10 });
    var glow = new THREE.MeshBasicMaterial({ color: 0xffe5b1, transparent: true, opacity: 0.72 });
    var glowCool = new THREE.MeshBasicMaterial({ color: 0x97d7ff, transparent: true, opacity: 0.72 });
    return { shell: shell, cat: cat, c2: c2, wood: wood, woodDark: woodDark, gold: gold, halo: haloMat, wing: wingMat, red: red, green: green, button: button, nose: nose, glow: glow, glowCool: glowCool };
  }

  function normalise(THREE, group) {
    var box = new THREE.Box3().setFromObject(group);
    var size = box.getSize(new THREE.Vector3());
    var center = box.getCenter(new THREE.Vector3());
    var scale = size.y > 0 ? TARGET_HEIGHT / size.y : 1;
    group.scale.setScalar(scale);
    group.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    group.userData.normalizedHeight = TARGET_HEIGHT;
    group.userData.boundsBeforeNormalise = { minY: box.min.y, maxY: box.max.y, height: size.y };
  }

  function attachRig(THREE, group, mats, lights, sku) {
    // Keep identity accents (the snowman's red hat and green scarf) on their
    // own base colours; only the warm shell/metal materials track the lamp
    // illumination control.
    var emissive = [mats.shell, mats.cat, mats.c2, mats.gold, mats.halo, mats.wing];
    var rig = { intensity: 1, warm: 0.72 };
    group.userData.sku = sku;
    group.userData.version = VERSION;
    group.userData.approximation = true;
    group.userData.sourceNote = 'Reference-informed reconstruction from supplied product photographs; not a scan or manufacturing CAD.';
    group.userData.materials = mats;
    group.userData.emitters = lights;
    group.userData.getLightRig = function () { return lights.slice(); };
    group.setIllumination = function (options) {
      options = options || {};
      rig.intensity = clamp(val(options.intensity, rig.intensity), 0, 2);
      rig.warm = clamp(val(options.warm, rig.warm), 0, 1);
      var c = new THREE.Color(0xfff2d8).lerp(new THREE.Color(0xffa35f), rig.warm);
      emissive.forEach(function (m) {
        if (!m || !m.emissive) return;
        m.emissive.copy(c);
        m.emissiveIntensity = 0.035 + 0.34 * rig.intensity;
      });
      lights.forEach(function (l) {
        l.color.copy(c);
        l.intensity = (val(options.lightIntensity, 1.05)) * rig.intensity;
      });
      group.userData.illumination = { intensity: rig.intensity, warm: rig.warm };
      return group;
    };
    group.userData.setIllumination = group.setIllumination;
    group.setIllumination({ intensity: 1, warm: 0.72 });
  }

  function make(THREE, sku) {
    if (!THREE) throw new Error('VoroModels.make requires a THREE namespace.');
    sku = String(sku || '').toUpperCase();
    if (['A1', 'A2', 'C1', 'C2', 'S1'].indexOf(sku) < 0) throw new Error('Unknown Vorollumina SKU: ' + sku);
    var mats = materials(THREE, sku);
    var lights = [];
    var group;
    if (sku === 'A1') group = buildA1(THREE, mats, lights);
    else if (sku === 'A2') group = buildA2(THREE, mats, lights);
    else if (sku === 'C1') group = buildC1(THREE, mats, lights);
    else if (sku === 'C2') group = buildC2(THREE, mats, lights);
    else group = buildS1(THREE, mats, lights);
    normalise(THREE, group);
    attachRig(THREE, group, mats, lights, sku);
    return group;
  }

  global.VoroModels = {
    VERSION: VERSION,
    TARGET_HEIGHT: TARGET_HEIGHT,
    make: make,
  };
}(typeof window !== 'undefined' ? window : globalThis));
