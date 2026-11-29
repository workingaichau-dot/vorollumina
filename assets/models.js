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

  var VERSION = '0.2.5';
  var TARGET_HEIGHT = 2.6;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function val(v, fallback) { return Number.isFinite(v) ? v : fallback; }
  function lerp(a, b, t) { return a + (b - a) * t; }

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
          // Offset the return pass by half a cell.  Starting both passes at
          // the same points creates a duplicated bottom seam and makes the
          // shell look filled even though it is made from open ribs.
          var passOffset = direction < 0 ? 0.5 : 0;
          var a0 = (i + passOffset) / count * Math.PI * 2;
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
    group.name = 'Shell_OpenDiamondRibs';
    group.userData.openShell = true;
    group.userData.throughHoles = true;
    group.userData.ribCount = count * 2;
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
    // Each fluted strip has a rounded face. Its angular width follows the
    // sphere, so the open slot stays proportional even near its poles.
    var positions = [], indices = [];
    var rows = opts.tubular || 36, sides = 10, step = Math.PI * 2 / count;
    for (var rib = 0; rib < count; rib++) {
      var base = positions.length / 3;
      for (var row = 0; row <= rows; row++) {
        var y = y0 + (y1 - y0) * row / rows;
        var radius = Math.max(.012, profile.radius(y));
        for (var side = 0; side < sides; side++) {
          var phase = Math.PI * 2 * side / sides;
          var angle = rib * step + .385 * step * Math.cos(phase);
          var r = radius + Math.sin(phase) * Math.min(lineRadius, radius * .2);
          positions.push(r * Math.cos(angle), y, r * Math.sin(angle));
          if (row < rows) {
            var a = base + row * sides + side, b = base + row * sides + (side + 1) % sides;
            indices.push(a, b, a + sides, b, b + sides, a + sides);
          }
        }
      }
    }
    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    group.add(mesh(THREE, geometry, material));
    addHorizontalRing(THREE, group, profile, y0, profile.radius(y0), material, lineRadius * 2.1);
    addHorizontalRing(THREE, group, profile, y1, profile.radius(y1), material, lineRadius * 1.7);
    group.name = 'Shell_OpenVerticalRibs';
    group.userData.openShell = true;
    group.userData.throughHoles = true;
    group.userData.ribCount = count;
    return group;
  }

  // Keep the three snowman balls visually separate.  One continuous profile
  // makes ribs bridge the joins and leaves a dense, almost solid horizontal
  // band; separate shells preserve the same silhouette while exposing the
  // real open interior at each ball-to-ball seam.
  function snowBallShell(THREE, material, cy, radius, y0, y1, opts) {
    var profile = makeProfile(y0, y1, ball(cy, radius));
    var shell = ribbedLattice(THREE, profile, material, opts);
    shell.name = 'Shell_SnowBall_' + cy.toFixed(2);
    shell.userData.ballCenterY = cy;
    shell.userData.ballRadius = radius;
    shell.userData.seamRange = [y0, y1];
    return shell;
  }

  // Each patch occupies a periodic Voronoi cell on the unwrapped shell.
  // The rounded inner contour is a through-hole with its own bevel and wall.
  function cellularShell(THREE, profile, material) {
    var perimeter = 2.55, height = profile.y1 - profile.y0;
    var seeds = [], positions = [], indices = [];
    var random = 18497;
    function jitter() { random = (Math.imul(random, 1664525) + 1013904223) >>> 0; return random / 4294967296; }
    // C2 is an organic perforated shell, not a wireframe.  Fewer cells make
    // the real light source and the S-shaped negative space legible from the
    // storefront camera; each cell still has a rounded bevel wall.
    var cols = 22, rows = 24;
    for (var row = 0; row < rows; row++) {
      for (var col = 0; col < cols; col++) {
        seeds.push([(col + 0.32 + 0.38 * (row % 2) + (jitter() - 0.5) * 0.80) / cols * perimeter,
                    (row + 0.5 + (jitter() - 0.5) * 0.76) / rows * height]);
      }
    }
    function clip(poly, dx, dy, boundary) {
      var result = [];
      for (var i = 0; i < poly.length; i++) {
        var a = poly[i], b = poly[(i + 1) % poly.length];
        var da = a[0]*dx + a[1]*dy - boundary, db = b[0]*dx + b[1]*dy - boundary;
        if (da <= 0) result.push(a);
        if ((da <= 0) !== (db <= 0)) {
          var t = da / (da-db);
          result.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)]);
        }
      }
      return result;
    }
    function mid(a,b) { return [(a[0]+b[0])/2, (a[1]+b[1])/2]; }
    function mix(a,b,t) { return [lerp(a[0],b[0],t),lerp(a[1],b[1],t)]; }
    function vertex(uv, inset) {
      var y = profile.y0 + uv[1], a = 2*Math.PI*uv[0]/perimeter;
      var r = Math.max(0.001, profile.radius(y) - inset), c = profile.center(y);
      var depth = Math.max(0.002, profile.depth(y) - inset);
      positions.push(c[0] + r*Math.cos(a), y, c[1] + depth*Math.sin(a));
    }
    seeds.forEach(function(s) {
      var poly = [[s[0]-.55,0],[s[0]+.55,0],[s[0]+.55,height],[s[0]-.55,height]];
      seeds.forEach(function(q) {
        if (q === s) return;
        var dx = q[0]-s[0];
        dx -= Math.round(dx/perimeter)*perimeter;
        var dy = q[1]-s[1];
        if (Math.abs(dx)>.58 || Math.abs(dy)>.58) return;
        poly = clip(poly,dx,dy,s[0]*dx+s[1]*dy+(dx*dx+dy*dy)/2);
      });
      if (poly.length<3) return;
      var center=[0,0];
      poly.forEach(function(v) {center[0]+=v[0]/poly.length;center[1]+=v[1]/poly.length;});
      var start=positions.length/3, samples=6;
      poly.forEach(function(v,i) {
        var prev=mid(poly[(i+poly.length-1)%poly.length],v), next=mid(v,poly[(i+1)%poly.length]);
        for (var j=0;j<samples;j++) {
          var t=j/samples;
          var outer=t<.5 ? mix(prev,v,t*2) : mix(v,next,(t-.5)*2);
          var curve=mix(mix(prev,v,t),mix(v,next,t),t);
          vertex(outer,0.003);
          vertex(mix(center,curve,.87),0);
          vertex(mix(center,curve,.80),.008);
          vertex(mix(center,curve,.79),.024);
          vertex(mix(center,curve,.84),.032);
          vertex(outer,.032);
        }
      });
      var count=poly.length*samples;
      for (var k=0;k<count;k++) {
        var m=start+k*6, n=start+((k+1)%count)*6;
        for (var l=0;l<5;l++) indices.push(m+l,m+l+1,n+l, n+l,m+l+1,n+l+1);
      }
    });
    var g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setIndex(indices); g.computeVertexNormals();
    var shell = mesh(THREE,g,material);
    shell.name = 'Shell_OpenOrganicCells';
    shell.userData.openShell = true;
    shell.userData.throughHoles = true;
    shell.userData.openCellColumns = cols;
    shell.userData.openCellRows = rows;
    shell.userData.openCellCount = seeds.length;
    return shell;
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
    var cap = mesh(THREE, new THREE.CylinderGeometry(radius, radius * 0.95, 0.075, 40), dark ? mats.wood : mats.gold);
    cap.position.y = 0.145;
    g.add(foot, cap);
    g.name = 'Base_RoundWood';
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
    g.name = 'Accent_Halo';
    return g;
  }

  function makeProfile(y0, y1, radius, center) {
    return { y0: y0, y1: y1, radius: radius, center: center || function () { return [0, 0]; } };
  }

  function angelUnit(THREE, mats, lights, scale, lattice) {
    var g = new THREE.Group();
    var bodyRadius = maxRadius(
      spline([[0.15, 0.42], [0.52, 0.47], [0.92, 0.43], [1.28, 0.34], [1.53, 0.24], [1.66, 0.12], [1.72, 0.06]]),
      ball(1.91, 0.31)
    );
    var profile = makeProfile(0.15, 2.16, bodyRadius);
    var shell = diamondLattice(THREE, profile, mats.shell, lattice || { count: 22, turn: 2.18, lineRadius: 0.012, tubular: 38 });
    g.add(shell);
    var base = mesh(THREE, new THREE.CylinderGeometry(0.48, 0.51, 0.14, 44), mats.gold);
    base.position.y = 0.08;
    base.name = 'Base_Gold';
    g.add(base);
    var leftWing = wing(THREE, mats, -1), rightWing = wing(THREE, mats, 1);
    leftWing.name = 'Accent_Wing_L';
    rightWing.name = 'Accent_Wing_R';
    g.add(leftWing, rightWing);
    g.add(halo(THREE, mats, 2.40, 0.31, 0.19));
    var light = new THREE.PointLight(0xffbd72, 0.95, 3.4, 2);
    light.position.set(0, 0.95, 0);
    lights.push(light);
    light.name = 'Emitter_Point';
    light.userData.explodeIgnore = true;
    g.add(light);
    var glow = mesh(THREE, new THREE.SphereGeometry(0.07, 10, 8), mats.glow);
    glow.position.copy(light.position);
    glow.name = 'Emitter_Glow';
    glow.userData.explodeIgnore = true;
    g.add(glow);
    if (scale && scale !== 1) g.scale.setScalar(scale);
    return g;
  }

  function buildA1(THREE, mats, lights) {
    var g = angelUnit(THREE, mats, lights, 1, { count: 36, turn: 2.18, lineRadius: 0.0092, tubular: 48 });
    g.name = 'Voro_A1_SingleAngel';
    return g;
  }

  function buildA2(THREE, mats, lights) {
    var g = new THREE.Group();
    var plinth = roundedPlinth(THREE, 1.65, 0.70, 0.18, 0.18, mats.woodDark);
    plinth.name = 'Base_SharedWoodPlinth';
    g.add(plinth);
    var small = angelUnit(THREE, mats, lights, 0.72);
    small.position.set(-0.45, 0.18, 0.0);
    small.name = 'Part_AngelSmall';
    var large = angelUnit(THREE, mats, lights, 0.98);
    large.position.set(0.40, 0.18, 0.0);
    large.name = 'Part_AngelLarge';
    g.add(small, large);
    g.name = 'Voro_A2_DoubleAngel';
    return g;
  }

  function roundedEar(THREE, material, side, opts) {
    opts = opts || {};
    var profile = [
      new THREE.Vector2(0.025, 0.00),
      new THREE.Vector2(0.105, 0.045),
      new THREE.Vector2(0.155, 0.13),
      new THREE.Vector2(0.135, 0.235),
      new THREE.Vector2(0.090, 0.335),
      new THREE.Vector2(0.042, 0.415),
      new THREE.Vector2(0.008, 0.455)
    ];
    var m = mesh(THREE, new THREE.LatheGeometry(profile, 16), material);
    var s = opts.scale || 1;
    m.position.set((opts.x || 0) + side * 0.19 * s, opts.y || 2.02, opts.z || 0);
    m.rotation.z = side * -0.19;
    m.rotation.y = opts.yaw || 0;
    m.scale.set(s, s, s * 0.78);
    return m;
  }

  function catEars(THREE, mats, opts) {
    opts = opts || {};
    var g = new THREE.Group();
    [-1, 1].forEach(function (side) {
      g.add(roundedEar(THREE, mats.shell, side, opts));
    });
    g.name = 'Accent_IntegratedEars';
    return g;
  }

  function catTail(THREE, mats, organic) {
    var pts;
    if (organic) {
      pts = [
        new THREE.Vector3(0.27, 0.23, -0.20),
        new THREE.Vector3(0.42, 0.29, -0.28),
        new THREE.Vector3(0.46, 0.42, -0.34),
        new THREE.Vector3(0.35, 0.58, -0.37),
        new THREE.Vector3(0.18, 0.70, -0.34),
      ];
    } else {
      pts = [
        new THREE.Vector3(0.30, 0.24, -0.18),
        new THREE.Vector3(0.44, 0.30, -0.27),
        new THREE.Vector3(0.47, 0.43, -0.34),
        new THREE.Vector3(0.38, 0.58, -0.37),
        new THREE.Vector3(0.23, 0.69, -0.34),
      ];
    }
    var c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.55);
    var m = mesh(THREE, new THREE.TubeGeometry(c, 32, organic ? 0.078 : 0.075, 6, false), mats.shell);
    return m;
  }

  function buildC1(THREE, mats, lights) {
    var g = new THREE.Group();
    var radius = spline([[0.17,0.39],[0.53,0.49],[0.78,0.48],[1.12,0.35],[1.46,0.215],[1.59,0.185],
                         [1.69,0.20],[1.81,0.29],[1.97,0.345],[2.10,0.32],[2.17,0.27]]);
    var profile = makeProfile(0.17, 2.17, radius);
    var shell = diamondLattice(THREE, profile, mats.cat, { count: 28, turn: 2.38, lineRadius: 0.0105, tubular: 58 });
    shell.name = 'Shell_OpenDiamondRibs_C1';
    g.add(shell);
    var dome = mesh(THREE,new THREE.SphereGeometry(1,32,12,0,Math.PI*2,0,Math.PI/2),mats.shell);
    dome.scale.set(.27,.12,.27); dome.position.y=2.17; dome.name='Shell_HeadCap'; g.add(dome);
    g.add(roundBase(THREE, mats, 0.56, true));
    g.add(catEars(THREE, mats, { x: 0, y: 2.055, z: -0.01, scale: 1.13 }));
    var nose = mesh(THREE, new THREE.SphereGeometry(0.065, 14, 10), mats.shell);
    nose.scale.set(1.45, 0.92, 0.95);
    // The supplied product photographs read from the +Z-facing side in the
    // studio camera, so keep the recognisable face on +Z for the default 360
    // viewer start angle.
    nose.position.set(0, 1.91, 0.356);
    nose.name = 'Accent_Nose';
    g.add(nose);
    [-1, 1].forEach(function (side) {
      var foot = mesh(THREE, new THREE.SphereGeometry(0.145, 16, 10), mats.shell);
      foot.scale.set(1.01, 0.93, 1.10);
      foot.position.set(side * 0.18, 0.285, 0.398);
      foot.name = side < 0 ? 'Accent_Paw_L' : 'Accent_Paw_R';
      g.add(foot);
    });
    var tail = catTail(THREE, mats, false);
    tail.name = 'Accent_Tail_CloseToBase';
    g.add(tail);
    var light = new THREE.PointLight(0x91c8ff, 0.82, 3.2, 2);
    light.position.set(0, 0.95, 0);
    lights.push(light);
    light.name = 'Emitter_Point';
    light.userData.explodeIgnore = true;
    g.add(light);
    var glow = mesh(THREE, new THREE.SphereGeometry(0.065, 10, 8), mats.glowCool);
    glow.position.copy(light.position);
    glow.name = 'Emitter_Glow';
    glow.userData.explodeIgnore = true;
    g.add(glow);
    g.name = 'Voro_C1_DiamondCat';
    return g;
  }

  function buildC2(THREE, mats, lights) {
    var g = new THREE.Group();
    // Sampled left and right edges of the photographed seated cat, in display units.
    // Both ear tips and the tucked front foot belong to this single openwork shell.
    var contour = [[0.38,-0.493,0.464],[0.3974,-0.493,0.464],[0.4148,-0.493,0.464],[0.438,-0.5046,0.4814],[0.4786,-0.5278,0.493],[0.5134,-0.5336,0.4872],[0.5482,-0.5336,0.4814],[0.5772,-0.5394,0.4524],[0.6178,-0.551,0.4002],[0.6642,-0.5568,0.3654],[0.7106,-0.5626,0.348],[0.7976,-0.5742,0.3248],[0.9078,-0.5684,0.3248],[1.0064,-0.551,0.3364],[1.0934,-0.5278,0.3654],[1.1804,-0.4872,0.406],[1.2616,-0.4292,0.4582],[1.3312,-0.3712,0.4988],[1.3892,-0.3132,0.5336],[1.453,-0.2378,0.5568],[1.511,-0.1508,0.5742],[1.5458,-0.0754,0.58],[1.569,-0.029,0.58],[1.5864,-0.0174,0.5858],[1.6038,-0.0174,0.5858],[1.6212,-0.0232,0.5858],[1.656,-0.058,0.58],[1.6966,-0.1102,0.58],[1.743,-0.1624,0.5684],[1.7894,-0.203,0.5568],[1.8358,-0.2378,0.5394],[1.8764,-0.2668,0.522],[1.9286,-0.2958,0.5046],[1.9692,-0.3248,0.4872],[2.004,-0.3422,0.4756],[2.033,-0.3538,0.464],[2.0504,-0.3538,0.4582],[2.0678,-0.348,0.4524],[2.0852,-0.3248,0.4466],[2.0968,-0.2784,0.4408],[2.1084,-0.203,0.435],[2.1258,-0.1102,0.4234],[2.1432,-0.0696,0.4118],[2.1664,-0.029,0.3944],[2.207,0.0058,0.3654],[2.2534,0.0232,0.3248],[2.2998,0.0406,0.2784],[2.3578,0.058,0.232],[2.4042,0.0754,0.203],[2.4332,0.087,0.1798],[2.4506,0.0986,0.1682],[2.468,0.116,0.1392]];
    function edge(y, k) {
      if (y <= contour[0][0]) return contour[0][k];
      for (var i=1;i<contour.length;i++) {
        if (y<=contour[i][0]) {
          var lo=contour[i-1], hi=contour[i];
          return lerp(lo[k],hi[k],(y-lo[0])/(hi[0]-lo[0]));
        }
      }
      return contour[contour.length-1][k];
    }
    var profile=makeProfile(contour[0][0],contour[contour.length-1][0],
      function(y){return (edge(y,2)-edge(y,1))*.5;},
      function(y){return [(edge(y,2)+edge(y,1))*.5,0];});
    // Depth is inferred from the other views. The ears narrow at the top.
    profile.depth=function(y){
      var w=profile.radius(y);
      var maxDepth=y<1.45?.365:y<1.82?.295:.285;
      return Math.min(maxDepth,w*(y>2.1?.74:.91));
    };
    var shell=cellularShell(THREE,profile,mats.c2);
    shell.name='Shell_OpenOrganicCells_C2';
    g.add(shell);
    var foot=mesh(THREE,new THREE.CylinderGeometry(.484,.48,.20,64),mats.woodDark);
    foot.position.y=.10;foot.name='Base_LowerHousing';g.add(foot);
    var cap=mesh(THREE,new THREE.CylinderGeometry(.62,.617,.18,80),mats.wood);
    cap.position.y=.29;cap.name='Base_WoodenRim';g.add(cap);
    var light = new THREE.PointLight(0xffc16d, 0.92, 3.4, 2);
    light.position.set(-0.04, .71, 0.02);
    lights.push(light);
    light.name = 'Emitter_Point';
    light.userData.explodeIgnore = true;
    g.add(light);
    var glow = mesh(THREE, new THREE.SphereGeometry(0.07, 10, 8), mats.glow);
    glow.position.copy(light.position);
    glow.name = 'Emitter_Glow';
    glow.userData.explodeIgnore = true;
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
    // Three independently ribbed shells keep the snowman reads as stacked
    // balls with open holes instead of one continuous dense mesh.
    var bottom = snowBallShell(THREE, mats.shell, 0.56, 0.56, 0.16, 1.03, { count: 22, lineRadius: 0.017, tubular: 36 });
    var middle = snowBallShell(THREE, mats.shell, 1.24, 0.45, 1.00, 1.64, { count: 20, lineRadius: 0.016, tubular: 34 });
    var top = snowBallShell(THREE, mats.shell, 1.83, 0.35, 1.61, 2.18, { count: 18, lineRadius: 0.015, tubular: 32 });
    bottom.name = 'Part_SnowShellBottom';
    middle.name = 'Part_SnowShellMiddle';
    top.name = 'Part_SnowShellTop';
    g.add(bottom, middle, top);
    var base = mesh(THREE, new THREE.CylinderGeometry(0.53, 0.56, 0.15, 42), mats.gold);
    base.position.y = 0.075;
    base.name = 'Base_Gold';
    g.add(base);
    var brim = mesh(THREE, new THREE.CylinderGeometry(0.47, 0.50, 0.12, 42), mats.red);
    brim.position.y = 2.20;
    var crown = mesh(THREE, new THREE.CylinderGeometry(0.36, 0.34, 0.39, 36), mats.red);
    crown.position.y = 2.42;
    brim.name = 'Accent_HatBrim';
    crown.name = 'Accent_HatCrown';
    var scarfPart = scarf(THREE, mats);
    scarfPart.name = 'Accent_GreenScarf';
    g.add(brim, crown, scarfPart);
    [0.52, 1.20, 1.78].forEach(function (y) {
      var b = mesh(THREE, new THREE.SphereGeometry(0.075, 14, 10), mats.button);
      b.position.set(0, y, -snowRadius()(y) - 0.04);
      b.scale.set(0.82, 1, 0.48);
      b.name = 'Accent_Button_' + y.toFixed(2);
      g.add(b);
    });
    var light = new THREE.PointLight(0xffb969, 1.0, 3.5, 2);
    light.position.set(0, 0.92, 0);
    lights.push(light);
    light.name = 'Emitter_Point';
    light.userData.explodeIgnore = true;
    g.add(light);
    var glow = mesh(THREE, new THREE.SphereGeometry(0.07, 10, 8), mats.glow);
    glow.position.copy(light.position);
    glow.name = 'Emitter_Glow';
    glow.userData.explodeIgnore = true;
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

  // Expose a reversible, visual-only exploded view.  The actual joinery and
  // lamp internals are unknown, so parts are the authored top-level visual
  // groups/meshes rather than claims about manufacturing components.  Vectors
  // are captured once in local coordinates; every later call is based on the
  // same origin, so setExplode(0) is exactly reversible after any number of
  // intermediate values.
  function attachExplode(THREE, group, sku) {
    var parts = [];
    var overall = new THREE.Box3().setFromObject(group);
    var overallCenter = overall.getCenter(new THREE.Vector3());
    group.worldToLocal(overallCenter);

    group.children.forEach(function (child, index) {
      if (!child || child.userData.explodeIgnore || child.isLight || child.visible === false) return;
      if (/^(Emitter|Glow)/i.test(child.name || '')) return;

      var box = new THREE.Box3().setFromObject(child);
      var center = box.getCenter(new THREE.Vector3());
      group.worldToLocal(center);
      var direction = center.sub(overallCenter);
      if (direction.lengthSq() < 1e-8) {
        // A centred shell still needs a stable layer direction when there are
        // multiple nested visual parts at its origin.
        direction.set(0, index % 2 === 0 ? 1 : -1, 0);
      } else {
        direction.normalize();
      }

      var size = box.getSize(new THREE.Vector3());
      var distance = 0.12 + Math.min(0.16, (size.x + size.y + size.z) * 0.018);
      child.userData.explodeOrigin = child.position.clone();
      child.userData.explodeVector = direction.multiplyScalar(distance);
      child.userData.explodePart = true;
      child.userData.explodeIndex = parts.length;
      parts.push(child);
    });

    group.userData.explodeParts = parts;
    group.userData.explodePartNames = parts.map(function (part) { return part.name || 'part'; });
    group.userData.explodeT = 0;
    group.userData.explodeSku = sku;
    group.setExplode = function (t) {
      t = clamp(val(t, 0), 0, 1);
      parts.forEach(function (part) {
        part.position.copy(part.userData.explodeOrigin).addScaledVector(part.userData.explodeVector, t);
      });
      group.userData.explodeT = t;
      return group;
    };
    group.getExplodeParts = function () { return parts.slice(); };
    group.userData.setExplode = group.setExplode;
    group.userData.getExplodeParts = group.getExplodeParts;
    group.userData.explodeReversible = true;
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
    attachExplode(THREE, group, sku);
    attachRig(THREE, group, mats, lights, sku);
    group.userData.geometryAudit = {
      sku: sku,
      visualOnly: true,
      throughHoles: true,
      note: 'Open rib/cell shells are visual references; part boundaries are not manufacturing claims.',
    };
    return group;
  }

  global.VoroModels = {
    VERSION: VERSION,
    TARGET_HEIGHT: TARGET_HEIGHT,
    make: make,
  };
}(typeof window !== 'undefined' ? window : globalThis));
