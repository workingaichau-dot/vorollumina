/* Vorollumina 流光　首頁（maison，12 月市集版）
   語言切換、五款目錄配一幅大圖（方向鍵、點選、左右掃都可換款）、金線引導、幾何分層線圖、
   實物原相三處放大與棚拍對照、所選款式跟住走、舊入口。
   沒有外部依賴；首頁不載 Three.js，立體交給 studio.html。減少動作時所有功能照用，只是不做過場。 */
(function () {
  'use strict';

  var D = document, R = D.documentElement, W = window;
  function $(s, el) { return (el || D).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || D).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function bi(o) { return '<span class="en">' + esc(o.en) + '</span><span class="zh">' + esc(o.zh) + '</span>'; }
  function store(kind, k, v) { try { var s = W[kind]; if (v === undefined) return s.getItem(k); s.setItem(k, v); } catch (e) { return null; } }

  var qs = new URLSearchParams(location.search);
  var STILL = W.matchMedia('(prefers-reduced-motion: reduce)').matches || qs.get('still') === '1';
  R.classList.toggle('still', STILL);

  /* ---------------- 五款 ----------------
     英文款名由首頁定：Herald／Companions／Stillness／Glance／First Snow。
     zones 的 x、y 是實物原相上的百分比位置，s 是放大倍數；文字只按實物原相所見。 */
  var LAMPS = [
    { sku: 'A1', price: 168, cut: [1086, 1448], drop: 0.5,
      name: { en: 'Herald', zh: '報喜' }, kind: { en: 'Single angel', zh: '單天使' },
      form: { en: 'Round head, two wings and a halo above; diamond lattice all over.', zh: '圓頭、雙翼，頭頂一圈光環；全身菱格。' },
      zones: [
        { x: 43.5, y: 19.5, s: 2.3, n: { en: 'Halo', zh: '光環' }, d: { en: 'A translucent amber ring held above the head.', zh: '頭頂一圈琥珀色的半透明圓環。' } },
        { x: 47, y: 56, s: 2.2, n: { en: 'Diamond lattice', zh: '菱格殼身' }, d: { en: 'A white shell pierced with diamond openings. Lit, the light shows through every one.', zh: '白色殼身滿佈菱形孔，亮燈時光從每一格透出。' } },
        { x: 50, y: 79, s: 2.4, n: { en: 'Base band', zh: '底環' }, d: { en: 'An amber translucent band at the foot; it glows with the lamp.', zh: '底部一圈琥珀色半透明環，亮燈時一同透光。' } }
      ],
      see: [
        { en: 'White diamond-lattice shell, round head, two wings', zh: '白色菱格殼身，圓頭、雙翼' },
        { en: 'Amber translucent halo and base band', zh: '琥珀色半透明的光環和底環' },
        { en: 'Warm yellow light when lit', zh: '亮燈時透出暖黃光' }
      ] },
    { sku: 'A2', price: 268, cut: [1312, 1199], drop: 2.2,
      name: { en: 'Companions', zh: '同行' }, kind: { en: 'Angel pair', zh: '雙天使' },
      form: { en: 'Two angels, one tall and one small, sharing one oval base.', zh: '一高一矮兩個天使，同放一個長圓底座。' },
      zones: [
        { x: 46, y: 33, s: 1.8, n: { en: 'Two halos', zh: '兩個光環' }, d: { en: 'Each angel carries its own amber ring.', zh: '兩個天使各有一圈琥珀色圓環。' } },
        { x: 52, y: 58, s: 2.0, n: { en: 'Lattice and wings', zh: '菱格與翼' }, d: { en: 'White diamond-lattice shells, with flat wings set behind.', zh: '白色菱格殼身，背後是平面的翼。' } },
        { x: 47, y: 77, s: 2.0, n: { en: 'Wooden base', zh: '木座' }, d: { en: 'Both stand on one dark oval wooden base. They are not lit in this photo.', zh: '兩個天使同立於一塊深色長圓木座上。這張相沒有亮燈。' } }
      ],
      see: [
        { en: 'Two white lattice angels, one tall and one small', zh: '一高一矮兩個白色菱格天使' },
        { en: 'An amber halo each; one dark oval wooden base', zh: '各有琥珀色光環，同立於深色長圓木座' },
        { en: 'Not lit in this photo', zh: '這張相沒有亮燈' }
      ] },
    { sku: 'C1', price: 148, cut: [1086, 1449], drop: 2,
      name: { en: 'Stillness', zh: '靜坐' }, kind: { en: 'Lattice cat', zh: '菱格貓' },
      form: { en: 'Sitting upright, pointed ears, two round paws; diamond lattice all over.', zh: '正面坐，尖耳，兩隻圓腳掌；全身菱格。' },
      zones: [
        { x: 47, y: 21, s: 2.2, n: { en: 'Ears and head', zh: '耳與頭' }, d: { en: 'Solid ears and nose on an openwork head. Fine print lines show up close.', zh: '鏤空的頭配上實心的耳和鼻，近看可見打印留下的細紋。' } },
        { x: 47, y: 58, s: 2.2, n: { en: 'Diamond lattice', zh: '菱格殼身' }, d: { en: 'A brown diamond-lattice shell. In this photo the light inside is blue.', zh: '啡色菱格殼身。這張相內裡的燈光是藍色。' } },
        { x: 47, y: 79, s: 2.2, n: { en: 'Paws and base', zh: '腳掌與木座' }, d: { en: 'Two round paws resting on a round wooden base.', zh: '兩隻圓腳掌，坐在圓形木座上。' } }
      ],
      see: [
        { en: 'Brown diamond-lattice shell, pointed ears, two round paws', zh: '啡色菱格殼身，尖耳、兩隻圓腳掌' },
        { en: 'Round wooden base', zh: '圓形木座' },
        { en: 'The light is blue in this photo', zh: '這張相的燈光是藍色' }
      ] },
    { sku: 'C2', price: 158, cut: [1000, 1500], drop: 3.2,
      name: { en: 'Glance', zh: '回眸' }, kind: { en: 'Turning cat', zh: '側身貓' },
      form: { en: 'Seated side-on with the head raised; irregular openwork.', zh: '側身坐，抬頭；不規則鏤空紋。' },
      zones: [
        { x: 24, y: 56, s: 2.3, n: { en: 'Irregular openwork', zh: '不規則鏤空' }, d: { en: 'Openings of many sizes; no two look the same.', zh: '孔洞大小不一，沒有兩格相同。' } },
        { x: 73, y: 69, s: 2.4, n: { en: 'Wooden base', zh: '木座' }, d: { en: 'A round wooden base on a dark stand.', zh: '圓形木座，下面是一截深色底座。' } },
        { x: 50, y: 50, s: 1.9, n: { en: 'In the box', zh: '盒中的一隻' }, d: { en: 'The middle one is photographed inside a windowed box, lit pink.', zh: '中間一隻放在開窗紙盒內拍攝，亮粉紅色光。' } }
      ],
      see: [
        { en: 'Three of the same piece appear in this photo', zh: '這張相共有三隻，款式相同' },
        { en: 'White irregular openwork shell on a round wooden base', zh: '白色不規則鏤空殼身，圓形木座' },
        { en: 'Left and right are lit warm yellow; the middle one, in a windowed box, is lit pink', zh: '左右兩隻亮暖黃光；中間一隻在開窗紙盒內，亮粉紅光' }
      ] },
    { sku: 'S1', price: 138, cut: [1086, 1448], drop: 0.6,
      name: { en: 'First Snow', zh: '初雪' }, kind: { en: 'Snowman', zh: '雪人' },
      form: { en: 'Three ribbed spheres, a red top hat and a green scarf.', zh: '三層圓身直紋，紅色高帽、綠色圍巾。' },
      zones: [
        { x: 46, y: 27, s: 1.9, n: { en: 'Hat and scarf', zh: '帽與圍巾' }, d: { en: 'A red top hat and a green scarf, both in solid colour.', zh: '紅色高帽、綠色圍巾，都是實色。' } },
        { x: 46, y: 62, s: 2.2, n: { en: 'Ribbed spheres', zh: '直紋圓身' }, d: { en: 'Vertical ribs run round each sphere; the light comes through the slits between them.', zh: '每層圓身滿佈直紋，光從直縫之間透出。' } },
        { x: 47, y: 84, s: 2.4, n: { en: 'Base ring', zh: '底環' }, d: { en: 'A translucent ring at the foot; it glows with the lamp.', zh: '底部一圈半透明環，亮燈時一同透光。' } }
      ],
      see: [
        { en: 'Three white ribbed spheres', zh: '三層白色直紋圓身' },
        { en: 'Red top hat, green scarf, dark buttons', zh: '紅色高帽、綠色圍巾、深色鈕扣' },
        { en: 'Warm yellow light when lit; the base ring glows too', zh: '亮燈時透出暖黃光，底環一同透光' }
      ] }
  ];
  var BY = {}, ORDER = [];
  LAMPS.forEach(function (l) { BY[l.sku] = l; ORDER.push(l.sku); });

  var TXT = {
    title: { en: 'Vorollumina 流光 — 3D-printed light sculptures', zh: 'Vorollumina 流光｜3D 打印鏤空燈雕' },
    desc: { en: 'Vorollumina: five 3D-printed openwork light sculptures with a built-in lithium battery. HK$138 to HK$268.', zh: 'Vorollumina 流光：五款 3D 打印鏤空燈雕，內置鋰電池。HK$138 至 HK$268。' },
    actual: { en: 'Actual photo: ', zh: '實物原相：' },
    editorial: { en: 'AI-generated studio visual: ', zh: 'AI 生成棚拍示意：' },
    cutout: { en: 'Cutout: ', zh: '去背造型圖：' },
    cmp: { en: function (v) { return v + '% actual photo, ' + (100 - v) + '% studio visual'; }, zh: function (v) { return '實物原相 ' + v + '%，棚拍示意 ' + (100 - v) + '%'; } }
  };

  var state = {
    lang: R.getAttribute('data-lang') === 'zh' ? 'zh' : 'en',
    sku: 'A1', zone: -1, e: 0, cut: 60, mode: 'close'
  };

  /* ---------------- 幾何線圖 ---------------- */
  function f(n) { return (Math.round(n * 10) / 10).toString(); }
  function ell(cx, cy, rx, ry) { return 'M' + f(cx - rx) + ' ' + f(cy) + 'a' + f(rx) + ' ' + f(ry) + ' 0 1 0 ' + f(rx * 2) + ' 0a' + f(rx) + ' ' + f(ry) + ' 0 1 0 ' + f(-rx * 2) + ' 0Z'; }
  function circ(cx, cy, r) { return ell(cx, cy, r, r); }
  function angel(cx, B, s) {
    function X(v) { return f(cx + v * s); }
    function Y(v) { return f(B - v * s); }
    function wing(k) { return 'M' + X(45 * k) + ' ' + Y(262) + 'L' + X(110 * k) + ' ' + Y(340) + 'Q' + X(152 * k) + ' ' + Y(256) + ' ' + X(69 * k) + ' ' + Y(194) + 'Z'; }
    return {
      halo: ell(cx, B - 408 * s, 68 * s, 25 * s) + ell(cx, B - 407 * s, 52 * s, 15 * s),
      head: circ(cx, B - 316 * s, 67 * s),
      wingL: wing(-1), wingR: wing(1),
      body: 'M' + X(-45) + ' ' + Y(262) + 'C' + X(-70) + ' ' + Y(215) + ' ' + X(-78) + ' ' + Y(140) + ' ' + X(-76) + ' ' + Y(52) + 'L' + X(76) + ' ' + Y(52) + 'C' + X(78) + ' ' + Y(140) + ' ' + X(70) + ' ' + Y(215) + ' ' + X(45) + ' ' + Y(262) + 'Q' + X(0) + ' ' + Y(274) + ' ' + X(-45) + ' ' + Y(262) + 'Z',
      band: 'M' + X(-77) + ' ' + Y(50) + 'L' + X(77) + ' ' + Y(50) + 'L' + X(77) + ' ' + Y(8) + 'Q' + X(0) + ' ' + Y(-8) + ' ' + X(-77) + ' ' + Y(8) + 'Z',
      pt: { halo: [cx + 60 * s, B - 406 * s], head: [cx, B - 316 * s], wing: [cx + 92 * s, B - 268 * s], body: [cx, B - 150 * s], band: [cx, B - 27 * s] }
    };
  }
  /* 每層：n 名稱、pin 號碼位置、pcs 件（d 路徑、f 填色、pat 紋、dx／dy 分開時的位移、z 疊放次序） */
  function layersFor(sku) {
    var a, b;
    if (sku === 'A1') {
      a = angel(220, 512, 1.02);
      return [
        { n: { en: 'Halo ring', zh: '光環' }, pin: a.pt.halo, pcs: [{ d: a.halo, f: 'glass', eo: 1, dy: -58 }] },
        { n: { en: 'Round head, diamond lattice', zh: '圓頭・菱格' }, pin: a.pt.head, pcs: [{ d: a.head, f: 'shell', pat: 'pd', dy: -24 }] },
        { n: { en: 'Flat wings', zh: '平面雙翼' }, pin: a.pt.wing, on: 1, pcs: [{ d: a.wingL, f: 'plain', dx: -46, dy: -6, z: 0 }, { d: a.wingR, f: 'plain', dx: 46, dy: -6, z: 0 }] },
        { n: { en: 'Bell-shaped shell, diamond lattice', zh: '鐘形殼身・菱格' }, pin: a.pt.body, pcs: [{ d: a.body, f: 'shell', pat: 'pd', dy: 16 }] },
        { n: { en: 'Base band', zh: '底環' }, pin: a.pt.band, pcs: [{ d: a.band, f: 'glass', dy: 54 }] }
      ];
    }
    if (sku === 'A2') {
      a = angel(130, 476, 0.68); b = angel(300, 476, 0.88);
      return [
        { n: { en: 'Two halo rings', zh: '兩個光環' }, pin: b.pt.halo, on: 1, pcs: [{ d: a.halo, f: 'glass', eo: 1, dy: -64 }, { d: b.halo, f: 'glass', eo: 1, dy: -64 }] },
        { n: { en: 'Round heads, diamond lattice', zh: '圓頭・菱格' }, pin: b.pt.head, on: 1, pcs: [{ d: a.head, f: 'shell', pat: 'pd', dy: -36 }, { d: b.head, f: 'shell', pat: 'pd', dy: -36 }] },
        { n: { en: 'Flat wings', zh: '平面翼' }, pin: b.pt.wing, on: 3, pcs: [{ d: a.wingL, f: 'plain', dy: -14, z: 0 }, { d: a.wingR, f: 'plain', dy: -14, z: 0 }, { d: b.wingL, f: 'plain', dy: -14, z: 0 }, { d: b.wingR, f: 'plain', dy: -14, z: 0 }] },
        { n: { en: 'Bell-shaped shells', zh: '鐘形殼身' }, pin: b.pt.body, on: 1, pcs: [{ d: a.body, f: 'shell', pat: 'pd', dy: 0 }, { d: b.body, f: 'shell', pat: 'pd', dy: 0 }] },
        { n: { en: 'Base bands', zh: '底環' }, pin: b.pt.band, on: 1, pcs: [{ d: a.band, f: 'glass', dy: 26 }, { d: b.band, f: 'glass', dy: 26 }] },
        { n: { en: 'Oval wooden base', zh: '長圓木座' }, pin: [214, 491], pcs: [{ d: 'M60 472H386a19 19 0 0 1 0 38H60a19 19 0 0 1 0-38Z', f: 'wood', dy: 58, z: -1 }] }
      ];
    }
    if (sku === 'C1') {
      return [
        { n: { en: 'Pointed ears', zh: '尖耳' }, pin: [262, 98], on: 1, pcs: [{ d: 'M170 132L160 62Q198 80 214 106Z', f: 'brown', dx: -6, dy: -52, z: 1 }, { d: 'M270 132L280 62Q242 80 226 106Z', f: 'brown', dx: 6, dy: -52, z: 1 }] },
        { n: { en: 'Round head, diamond lattice', zh: '圓頭・菱格' }, pin: [220, 126], pcs: [{ d: circ(220, 152, 62), f: 'brown', pat: 'pd', dy: -26 }, { d: 'M212 156h16l-8 12Z', f: 'brown', dy: -26, z: 9.1 }] },
        { n: { en: 'Body, diamond lattice', zh: '殼身・菱格' }, pin: [220, 340], pcs: [{ d: 'M192 204C188 250 142 300 142 380C142 420 152 442 164 454L276 454C288 442 298 420 298 380C298 300 252 250 248 204Z', f: 'brown', pat: 'pd', dy: 0 }] },
        { n: { en: 'Two round paws', zh: '兩隻圓腳掌' }, pin: [254, 452], on: 1, pcs: [{ d: circ(186, 452, 20), f: 'brown', dx: -20, dy: 22, z: 8.5 }, { d: circ(254, 452, 20), f: 'brown', dx: 20, dy: 22, z: 8.5 }] },
        { n: { en: 'Round wooden base', zh: '圓形木座' }, pin: [220, 486], pcs: [{ d: 'M112 470a108 22 0 0 1 216 0v26a108 22 0 0 1-216 0Z', f: 'wood', dy: 52 }, { d: 'M112 470a108 22 0 0 0 216 0', f: 'none', dy: 52 }] }
      ];
    }
    if (sku === 'C2') {
      return [
        { n: { en: 'Raised head and ears', zh: '抬起的頭與耳' }, pin: [250, 152], pcs: [{ d: 'M154 147Q175 142 191 137Q206 131 216 119L245 69Q249 66 252 71L274 105Q288 122 296 141Q310 162 317 184Q324 202 328 220Q300 232 278 229Q245 226 220 216Q205 210 195 202Q182 192 173 180Q162 168 155 159Q150 152 154 147Z', f: 'shell', pat: 'pc', dx: -4, dy: -40 }] },
        { n: { en: 'Seated body, irregular openwork', zh: '側坐殼身・不規則鏤空' }, pin: [214, 352], pcs: [{ d: 'M220 216Q216 226 213 231Q200 243 184 252Q164 266 148 285Q132 304 123 328Q113 352 112 378Q111 406 116 429Q120 446 134 454L312 452Q316 446 312 440Q304 436 299 429Q286 416 285 400Q283 378 288 357Q296 334 306 314Q318 292 324 270Q329 244 328 220Q300 232 278 229Q245 226 220 216Z', f: 'shell', pat: 'pc', dy: 0 }] },
        { n: { en: 'Round wooden base', zh: '圓形木座' }, pin: [218, 475], pcs: [{ d: 'M101 461a117 17 0 0 1 234 0v22a117 17 0 0 1-234 0Z', f: 'wood', dy: 28 }, { d: 'M101 461a117 17 0 0 0 234 0', f: 'none', dy: 28 }] },
        { n: { en: 'Dark stand', zh: '深色底座' }, pin: [218, 522], pcs: [{ d: 'M116 498a102 14 0 0 1 204 0v32a102 14 0 0 1-204 0Z', f: 'dark', dy: 44 }] }
      ];
    }
    return [
      { n: { en: 'Top hat', zh: '高帽' }, pin: [220, 112], pcs: [{ d: 'M187 80L253 80L249 142L191 142Z', f: 'red', dy: -64 }, { d: ell(220, 144, 60, 11), f: 'red', dy: -64, z: 10.1 }] },
      { n: { en: 'Head, ribbed', zh: '頭・直紋' }, pin: [190, 186], pcs: [{ d: circ(220, 196, 50), f: 'shell', pat: 'pr', dy: -42 }, { d: circ(220, 202, 5), f: 'dot', dy: -42, z: 9.1 }] },
      { n: { en: 'Scarf', zh: '圍巾' }, pin: [259, 300], pcs: [{ d: 'M172 238Q220 262 268 238L273 254Q262 262 268 322L250 326Q246 280 252 266Q220 276 168 254Z', f: 'green', dx: 14, dy: -24, z: 9.5 }] },
      { n: { en: 'Middle sphere, ribbed', zh: '中層圓身・直紋' }, pin: [188, 304], pcs: [{ d: circ(220, 300, 64), f: 'shell', pat: 'pr', dy: -8 }, { d: circ(220, 286, 6), f: 'dot', dy: -8, z: 7.1 }, { d: circ(220, 326, 6), f: 'dot', dy: -8, z: 7.1 }] },
      { n: { en: 'Lower sphere, ribbed', zh: '底層圓身・直紋' }, pin: [188, 408], pcs: [{ d: circ(220, 404, 82), f: 'shell', pat: 'pr', dy: 14 }, { d: circ(220, 394, 6), f: 'dot', dy: 14, z: 6.1 }] },
      { n: { en: 'Base ring', zh: '底環' }, pin: [220, 490], pcs: [{ d: 'M146 476L294 476L294 500Q220 514 146 500Z', f: 'glass', dy: 56 }] }
    ];
  }
  var PATTERNS = '<defs>' +
    '<pattern id="pd" width="13" height="21" patternUnits="userSpaceOnUse"><path d="M0 10.5L6.5 0L13 10.5L6.5 21Z" fill="none" stroke="rgba(251,242,223,.5)" stroke-width=".9"/></pattern>' +
    '<pattern id="pr" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M4.5 0V9" fill="none" stroke="rgba(251,242,223,.5)" stroke-width="1"/></pattern>' +
    '<pattern id="pc" width="46" height="46" patternUnits="userSpaceOnUse"><path d="M3 6L17 2L26 11L20 23L7 20ZM30 4L43 7L44 20L32 22L28 12ZM4 26L18 27L22 40L10 45L2 38ZM26 28L40 25L45 38L34 44L25 40Z" fill="none" stroke="rgba(251,242,223,.5)" stroke-width=".9" stroke-linejoin="round"/></pattern>' +
    '</defs>';
  function drawLamp(l) {
    var parts = layersFor(l.sku), list = [], marks = '', i, j, p, pc;
    for (i = 0; i < parts.length; i++) {
      p = parts[i];
      for (j = 0; j < p.pcs.length; j++) {
        pc = p.pcs[j];
        list.push({ z: pc.z === undefined ? 10 - i : pc.z, pc: pc });
      }
      pc = p.pcs[p.on || 0];
      marks += '<g class="pc mk" style="--dx:' + (pc.dx || 0) + ';--dy:' + (pc.dy || 0) + '"><circle cx="' + f(p.pin[0]) + '" cy="' + f(p.pin[1]) + '" r="11"/><text x="' + f(p.pin[0]) + '" y="' + f(p.pin[1] + 0.5) + '">' + (i + 1) + '</text></g>';
    }
    list.sort(function (x, y) { return x.z - y.z; });
    var out = '<svg viewBox="0 0 440 600" focusable="false" aria-hidden="true">' + PATTERNS;
    list.forEach(function (it) {
      var c = it.pc, rule = c.eo ? ' fill-rule="evenodd"' : '';
      out += '<g class="pc" style="--dx:' + (c.dx || 0) + ';--dy:' + (c.dy || 0) + '">';
      if (c.f === 'dot') out += '<path class="f-dot" d="' + c.d + '"/>';
      else {
        if (c.f !== 'none') out += '<path class="f-' + c.f + '" d="' + c.d + '"' + rule + '/>';
        if (c.pat) out += '<path d="' + c.d + '" fill="url(#' + c.pat + ')"/>';
        out += '<path class="ol" d="' + c.d + '"/>';
      }
      out += '</g>';
    });
    out += marks + '</svg>';
    $('#draw').innerHTML = out;
    $('#legend').innerHTML = parts.map(function (p) { return '<li><span>' + bi(p.n) + '</span></li>'; }).join('');
    setExplode(state.e);
  }
  function setExplode(e) {
    state.e = clamp(e, 0, 1);
    var svg = $('#draw svg'), input = $('#explode');
    if (svg) svg.style.setProperty('--e', state.e.toFixed(3));
    if (input) {
      var v = Math.round(state.e * 100);
      if (String(v) !== input.value) input.value = v;
      input.style.setProperty('--pct', v + '%');
    }
  }

  /* ---------------- 連結、文字、圖 ---------------- */
  function href(kind, sku) {
    var s = sku || state.sku, l = state.lang;
    if (kind === 'studio') return 'studio.html?sku=' + s + '&lang=' + l;
    if (kind === 'explode') return 'studio.html?sku=' + s + '&lang=' + l + '&explode=1';
    if (kind === 'group') return 'order.html?mode=group&lang=' + l;
    return 'order.html?sku=' + s + '&lang=' + l;
  }
  function syncLinks() {
    $$('[data-go]').forEach(function (a) { a.setAttribute('href', href(a.getAttribute('data-go'), a.getAttribute('data-sku'))); });
  }
  function label(o, l) { return o.name[l] + (l === 'zh' ? '・' : ', ') + (l === 'zh' ? o.kind[l] : o.kind[l].toLowerCase()); }
  function syncAttrs() {
    var l = state.lang, lamp = BY[state.sku];
    $$('[data-' + l + '-label]').forEach(function (el) { el.setAttribute('aria-label', el.getAttribute('data-' + l + '-label')); });
    $$('[data-' + l + '-alt]').forEach(function (el) { el.setAttribute('alt', el.getAttribute('data-' + l + '-alt')); });
    $$('[data-alt]').forEach(function (el) { el.setAttribute('alt', TXT[el.getAttribute('data-alt')][l] + label(lamp, l)); });
    var big = $('.slide.on img'); if (big) big.setAttribute('alt', TXT.cutout[l] + label(lamp, l));
    $$('#cat [data-sku], #picker [data-sku]').forEach(function (b) {
      var o = BY[b.getAttribute('data-sku')];
      b.setAttribute('aria-label', o.sku + ' ' + label(o, l) + (l === 'zh' ? '，' : ', ') + 'HK$' + o.price);
    });
    cmpBar.setAttribute('aria-valuetext', TXT.cmp[l](Math.round(state.cut)));
    D.title = TXT.title[l];
    var m = $('meta[name="description"]'); if (m) m.setAttribute('content', TXT.desc[l]);
  }
  function syncURL() {
    var q = new URLSearchParams(location.search);
    q.set('lang', state.lang); q.set('sku', state.sku);
    var h = /^#\//.test(location.hash) ? '' : location.hash;
    try { history.replaceState(null, '', location.pathname + '?' + q.toString() + h); } catch (e) {}
  }

  function keepPlace(fn) {
    var secs = $$('main > section, footer'), probe = W.innerHeight * 0.35, pick = null, frac = 0, i, r;
    for (i = 0; i < secs.length; i++) {
      r = secs[i].getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) { pick = secs[i]; frac = (probe - r.top) / r.height; break; }
    }
    fn();
    if (pick) {
      r = pick.getBoundingClientRect();
      R.style.scrollBehavior = 'auto';
      W.scrollTo(0, W.pageYOffset + r.top + frac * r.height - probe);
      R.style.scrollBehavior = '';
    }
  }
  function setLang(l, quiet) {
    l = l === 'zh' ? 'zh' : 'en';
    var apply = function () {
      state.lang = l;
      R.setAttribute('data-lang', l);
      R.lang = l === 'zh' ? 'zh-Hant-HK' : 'en';
    };
    if (quiet) apply(); else keepPlace(apply);
    store('localStorage', 'voro-lang', l);
    $$('[data-set-lang]').forEach(function (a) {
      if (a.getAttribute('data-set-lang') === l) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    syncLinks(); syncAttrs(); syncURL();
    if (!quiet) { measure(); drawThread(false); update(); }
  }

  /* ---------------- 五款：一幅大圖，畫面接替 ---------------- */
  var show = $('#show'), slides = [$('#slide-a'), $('#slide-b')], curSlide = 0, shown = '';
  function showLamp(l, dir) {
    if (shown === l.sku) return;
    var first = shown === '', out = slides[curSlide], inn = first ? out : slides[1 - curSlide], im = $('img', inn);
    shown = l.sku;
    im.setAttribute('width', l.cut[0]); im.setAttribute('height', l.cut[1]);
    im.style.setProperty('--drop', l.drop + '%');
    im.setAttribute('src', 'assets/cutouts/' + l.sku + '.webp');
    im.setAttribute('alt', TXT.cutout[state.lang] + label(l, state.lang));
    $('#count').textContent = ORDER.indexOf(l.sku) + 1;
    if (first) return;
    curSlide = 1 - curSlide;
    inn.classList.add('on'); out.classList.remove('on');
    $('img', out).setAttribute('alt', '');
    if (!STILL && inn.animate) {
      var dx = 60 * (dir || 1);
      inn.animate([{ opacity: 0, transform: 'translateX(' + dx + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 720, easing: 'cubic-bezier(.2,.7,.2,1)' });
      out.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(' + (-dx) + 'px)' }], { duration: 460, easing: 'cubic-bezier(.4,0,.7,.4)' });
    }
  }
  /* 一條金線：由選中那一行的底線流向大圖腳下的地線 */
  function drawThread(play) {
    var grid = $('#index-grid'), svg = $('#thread'), p = $('#thread-p'), row = $('#cat [aria-checked="true"]');
    if (!grid || !row) return;
    var g = grid.getBoundingClientRect(), r = row.getBoundingClientRect(), s = show.getBoundingClientRect();
    if (!g.width || !s.height) return;
    var ground = parseFloat(W.getComputedStyle(show).getPropertyValue('--ground')) / 100 || 0.12;
    var yR = r.bottom - g.top - 0.6, yG = s.bottom - g.top - s.height * ground,
      x0 = r.left - g.left, x1 = r.right - g.left, g0 = s.left - g.left, g1 = s.right - g.left, d;
    if (g0 > x1 + 16) {
      var a = g0 + s.width * 0.05, k = (a - x1) * 0.6;
      d = 'M' + f(x0) + ' ' + f(yR) + 'H' + f(x1) + 'C' + f(x1 + k) + ' ' + f(yR) + ' ' + f(a - k) + ' ' + f(yG) + ' ' + f(a) + ' ' + f(yG) + 'H' + f(g1);
    } else {
      d = 'M' + f(g1) + ' ' + f(yG) + 'H' + f(g0) + 'M' + f(x0) + ' ' + f(yR) + 'H' + f(x1);
    }
    svg.setAttribute('viewBox', '0 0 ' + f(g.width) + ' ' + f(g.height));
    p.setAttribute('d', d);
    p.style.strokeDasharray = 'none';
    if (play && !STILL && p.getTotalLength && p.animate) {
      var L = p.getTotalLength();
      p.style.strokeDasharray = L + ' ' + L;
      p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 1000, easing: 'cubic-bezier(.3,.6,.2,1)' }).onfinish = function () { p.style.strokeDasharray = 'none'; };
    }
  }
  function step(n) {
    var i = (ORDER.indexOf(state.sku) + n + ORDER.length) % ORDER.length;
    setSku(ORDER[i], n);
  }

  function renderSku(dir) {
    var l = BY[state.sku];
    var fill = {
      code: l.sku, price: 'HK$' + l.price, 'name-en': l.name.en, 'name-zh': l.name.zh,
      name: bi(l.name), kind: bi(l.kind), form: bi(l.form),
      namekind: bi({ en: label(l, 'en'), zh: label(l, 'zh') })
    };
    $$('[data-b]').forEach(function (el) {
      var k = el.getAttribute('data-b');
      if (k === 'code' || k === 'price' || k === 'name-en' || k === 'name-zh') el.textContent = fill[k]; else el.innerHTML = fill[k];
    });
    $$('[data-img]').forEach(function (im) {
      var k = im.getAttribute('data-img'), src = 'assets/' + (k === 'cutout' ? 'cutouts' : k) + '/' + l.sku + '.webp';
      if (im.getAttribute('src') !== src) {
        if (k === 'cutout') { im.setAttribute('width', l.cut[0]); im.setAttribute('height', l.cut[1]); }
        im.setAttribute('src', src);
      }
    });
    /* 實物原相三處 */
    $('#zones').innerHTML = l.zones.map(function (z, i) {
      return '<li><button type="button" data-zone="' + i + '" aria-pressed="false"><span class="n">' + (i + 1) + '</span><span><b>' + bi(z.n) + '</b><span class="d">' + bi(z.d) + '</span></span></button></li>';
    }).join('');
    var pan = $('#lens-pan');
    $$('.pin', pan).forEach(function (p) { p.parentNode.removeChild(p); });
    l.zones.forEach(function (z, i) {
      var b = D.createElement('button');
      b.type = 'button'; b.className = 'pin'; b.tabIndex = -1;
      b.setAttribute('aria-hidden', 'true'); b.setAttribute('data-zone', i);
      b.style.left = z.x + '%'; b.style.top = z.y + '%';
      b.innerHTML = '<span>' + (i + 1) + '</span>';
      pan.appendChild(b);
    });
    setZone(-1);
    $('#see').innerHTML = l.see.map(function (s) { return '<li>' + bi(s) + '</li>'; }).join('');
    drawLamp(l);
    $$('#cat [data-sku], #picker [data-sku]').forEach(function (b) {
      var on = b.getAttribute('data-sku') === l.sku;
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      if (b.parentNode.id === 'cat') b.tabIndex = on ? 0 : -1;
    });
    showLamp(l, dir);
    R.setAttribute('data-sku', l.sku);
  }
  function setSku(sku, dir) {
    if (!BY[sku]) return;
    var from = ORDER.indexOf(state.sku), changed = sku !== state.sku;
    state.sku = sku;
    store('sessionStorage', 'voro-sku', sku);
    if (changed) {
      renderSku(dir || (ORDER.indexOf(sku) > from ? 1 : -1));
      syncLinks(); syncAttrs(); measure(); drawThread(true);
    }
    syncURL();
  }

  /* ---------------- 實物原相：三處放大／對照棚拍 ---------------- */
  var lens = $('#lens'), cmpBar = $('#cmp-bar');
  function setZone(i) {
    var l = BY[state.sku], pan = $('#lens-pan'), z = l.zones[i];
    state.zone = z ? i : -1;
    if (z) {
      if (state.mode !== 'close') setMode('close');
      var s = z.s, tx = clamp(50 - z.x * s, 100 - 100 * s, 0), ty = clamp(50 - z.y * s, 100 - 100 * s, 0);
      pan.style.transform = 'translate(' + tx.toFixed(2) + '%,' + ty.toFixed(2) + '%) scale(' + s + ')';
      pan.style.setProperty('--inv', (1 / s).toFixed(3));
    } else {
      pan.style.transform = 'none';
      pan.style.setProperty('--inv', '1');
    }
    lens.classList.toggle('zoomed', !!z);
    $$('[data-zone]').forEach(function (b) {
      if (!b.classList.contains('pin')) b.setAttribute('aria-pressed', Number(b.getAttribute('data-zone')) === state.zone ? 'true' : 'false');
    });
  }
  function setMode(m) {
    state.mode = m === 'compare' ? 'compare' : 'close';
    if (state.mode === 'compare' && state.zone !== -1) setZone(-1);
    lens.setAttribute('data-mode', state.mode);
    $$('.tabs [role="tab"]').forEach(function (t) {
      var on = t.getAttribute('data-mode') === state.mode;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    $('#panel-close').hidden = state.mode !== 'close';
    $('#panel-compare').hidden = state.mode !== 'compare';
  }
  function setCut(v) {
    state.cut = clamp(v, 0, 100);
    lens.style.setProperty('--cut', state.cut.toFixed(1) + '%');
    cmpBar.setAttribute('aria-valuenow', Math.round(state.cut));
    cmpBar.setAttribute('aria-valuetext', TXT.cmp[state.lang](Math.round(state.cut)));
    $('.cmp-tag.a', lens).style.opacity = state.cut < 24 ? 0 : 1;
    $('.cmp-tag.b', lens).style.opacity = state.cut > 76 ? 0 : 1;
  }

  /* ---------------- 捲動 ---------------- */
  var first = $('#top'), bar = $('#bar'), dock = $('#dock'), picker = $('#picker'), dockPick = $('#dock-pick'),
    flow = $('#flow'), orderSec = $('#order'), heroCopy = $('#hero-copy'), plateHero = $('#plate-hero'),
    stops = [], chapters = [], ticking = false, lastNav = '';
  function measure() {
    var y = W.pageYOffset, vh = W.innerHeight, narrow = W.innerWidth < 900;
    stops = $$('[data-flow]').map(function (el) {
      var r = el.getBoundingClientRect(), v = el.getAttribute('data-flow').split(',').map(Number);
      return { y: r.top + y + Math.min(r.height, vh) / 2, x: narrow ? 50 : v[0], v: v[1], s: v[2], a: v[3] };
    });
    if (stops.length) stops.unshift({ y: stops[0].y - vh * 0.9, x: narrow ? 50 : 66, v: 56, s: 0.8, a: 0 });
    chapters = $$('[data-chapter]').map(function (el) {
      var r = el.getBoundingClientRect();
      return { k: el.getAttribute('data-chapter'), top: r.top + y, bottom: r.bottom + y };
    });
  }
  function update() {
    ticking = false;
    var y = W.pageYOffset, vh = W.innerHeight, r = first.getBoundingClientRect(), range = r.height - vh,
      p = STILL || range <= 0 ? 0 : clamp(-r.top / range, 0, 1);
    if (!STILL) {
      var headline = 1 - smooth((p - .12) / .14);
      first.style.setProperty('--z', smooth((p - .13) / .26).toFixed(4));
      first.style.setProperty('--c', headline.toFixed(3));
      heroCopy.style.visibility = headline < .02 ? 'hidden' : '';
      updateShots(p);
    }
    bar.classList.toggle('solid', y > 24);

    var on = y > r.top + y + r.height - vh * 0.75 && orderSec.getBoundingClientRect().top > vh * 0.62;
    if (on !== dock.classList.contains('on')) {
      dock.classList.toggle('on', on);
      if (!on) closePicker(false);
    }

    if (stops.length) {
      var mid = y + vh / 2, a = stops[0], b = stops[stops.length - 1], t = 0, i;
      if (mid <= a.y) b = a;
      else if (mid >= b.y) a = b;
      else for (i = 0; i < stops.length - 1; i++) if (mid >= stops[i].y && mid < stops[i + 1].y) { a = stops[i]; b = stops[i + 1]; t = smooth((mid - a.y) / (b.y - a.y)); break; }
      flow.style.setProperty('--fxp', lerp(a.x, b.x, t).toFixed(2) + 'vw');
      flow.style.setProperty('--fyp', lerp(a.v, b.v, t).toFixed(2) + 'vh');
      flow.style.setProperty('--fs', lerp(a.s, b.s, t).toFixed(3));
      flow.style.setProperty('--fa', lerp(a.a, b.a, t).toFixed(3));
    }

    var probe = y + vh * 0.45, cur = '', k;
    for (k = 0; k < chapters.length; k++) if (probe >= chapters[k].top && probe < chapters[k].bottom) cur = chapters[k].k;
    if (cur !== lastNav) {
      lastNav = cur;
      $$('[data-nav]').forEach(function (n) {
        if (n.getAttribute('data-nav') === cur) n.setAttribute('aria-current', 'true'); else n.removeAttribute('aria-current');
      });
    }
  }
  function onScroll() { if (!ticking) { ticking = true; W.requestAnimationFrame(update); } }

  /* ---------------- 所選款式 ---------------- */
  function openPicker() {
    picker.hidden = false;
    dockPick.setAttribute('aria-expanded', 'true');
    var cur = $('[aria-checked="true"]', picker);
    if (cur) cur.focus();
  }
  function closePicker(refocus) {
    if (picker.hidden) return;
    picker.hidden = true;
    dockPick.setAttribute('aria-expanded', 'false');
    if (refocus) dockPick.focus();
  }

  /* ---------------- 舊入口 ---------------- */
  var pendingJump = '';
  function jump(id) {
    var el = D.getElementById(id);
    if (!el) return;
    R.style.scrollBehavior = 'auto';
    W.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + W.pageYOffset - (id === 'top' ? 0 : 64)));
    R.style.scrollBehavior = '';
    pendingJump = id;
    try { history.replaceState(null, '', location.pathname + location.search + '#' + id); } catch (e) {}
    onScroll();
  }
  var OLD = { '#系列': 'five', '#相': 'proof', '#訂購': 'order', '#團體': 'group', '#到場': 'visit', '#品牌': 'foot', '#展廳': 'top', '#片': 'top', '#craft': 'proof' };
  function route(scroll, raw) {
    var h = raw === undefined ? location.hash || '' : raw;
    try { h = decodeURIComponent(h); } catch (e) {}
    var id = OLD[h] || '', m;
    if (h === '#/') id = 'top';
    else if (h === '#/lamps') id = 'five';
    else if (h === '#/brand') id = 'foot';
    else if (h === '#/visit') id = 'visit';
    else if ((m = /^#\/lamp\/([A-Za-z]\d)(\/actual)?/.exec(h))) {
      var sku = m[1].toUpperCase();
      if (BY[sku]) { setSku(sku); id = m[2] ? 'proof' : 'five'; } else id = 'five';
    }
    if (!id) return false;
    if (scroll) jump(id);
    return true;
  }

  /* ---------------- 封面渲染（有就用，載入失敗退回去背造型圖企台） ---------------- */
  var shotFrames = [
    {start: .27, hold: .42, end: .55, out: .63},
    {start: .54, hold: .64, end: .73, out: .81},
    {start: .73, hold: .83, end: .91, out: .995}
  ];
  var shotPlates = $$('.at-detail'), shotKeys = $$('[data-shot]');
  function updateShots(progress) {
    shotFrames.forEach(function (shot, i) {
      var enter = smooth((progress - shot.start) / (shot.hold - shot.start));
      var leave = smooth((progress - shot.end) / (shot.out - shot.end));
      var opacity = enter * (1 - leave);
      var el = shotPlates[i];
      el.style.opacity = opacity.toFixed(3);
      el.style.visibility = opacity < .001 ? 'hidden' : 'visible';
      el.style.setProperty('--travel', smooth((progress - shot.start) / (shot.out - shot.start)).toFixed(4));
      if (opacity > .55) shotKeys[i].setAttribute('aria-current', 'step');
      else shotKeys[i].removeAttribute('aria-current');
    });
  }
  shotKeys.forEach(function (key, i) {
    var detailImage = $('img', shotPlates[i]);
    function omitMissingShot() {
      shotPlates[i].hidden = true;
      key.hidden = true;
    }
    detailImage.addEventListener('error', omitMissingShot);
    if (detailImage.complete && detailImage.naturalWidth === 0) omitMissingShot();
    key.addEventListener('click', function () {
      var area = first.getBoundingClientRect();
      var distance = area.height - W.innerHeight;
      W.scrollTo({top: W.pageYOffset + area.top + distance * shotFrames[i].hold, behavior: 'instant'});
    });
  });
  function tryRender(mode) {
    if (mode !== 'render') return;
    var im = new Image();
    im.alt = ''; im.className = 'hero-render';
    im.setAttribute('data-en-alt', 'Computer render: Herald, the single angel, with an amber halo and a gold foot.');
    im.setAttribute('data-zh-alt', '電腦渲染：報喜・單天使配琥珀色光環和金色底座。');
    plateHero.classList.add('want-render');
    first.classList.add('render');
    im.onload = function () { plateHero.classList.add('has-render'); };
    im.onerror = function () {
      plateHero.classList.remove('want-render');
      first.classList.remove('render');
      first.classList.add('render-fallback');
      if (im.parentNode) im.parentNode.removeChild(im);
    };
    var picture = D.createElement('picture');
    var portrait = D.createElement('source');
    portrait.media = '(max-width: 760px)';
    portrait.srcset = 'assets/renders/hero-mobile.webp?v=4ba888319d';
    picture.appendChild(portrait);
    picture.appendChild(im);
    $('#hero-art').appendChild(picture);
    im.fetchPriority = 'high';
    im.src = 'assets/renders/hero-atelier.webp?v=4a54fe2934';
  }

  /* ---------------- 開始 ---------------- */
  function init() {
    var firstHash = location.hash || '';
    var sku = (qs.get('sku') || '').toUpperCase(), saved = store('sessionStorage', 'voro-sku');
    state.sku = BY[sku] ? sku : (BY[saved] ? saved : 'A1');

    tryRender(qs.get('hero') || R.getAttribute('data-hero'));
    if (STILL) {
      var details = $('#at-details');
      details.className = 'at-static';
      first.after(details);
    }
    setLang(state.lang, true);
    renderSku(1);
    setMode('close');
    setCut(state.cut);
    if (STILL) setExplode(0.7);
    syncAttrs();

    /* 語言 */
    $$('[data-set-lang]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        setLang(a.getAttribute('data-set-lang'));
      });
    });

    /* 五款：點選、方向鍵、前後掣、左右掃 */
    var cat = $('#cat');
    cat.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sku]');
      if (b) setSku(b.getAttribute('data-sku'));
    });
    cat.addEventListener('keydown', function (e) {
      var n;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = 1;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = -1;
      else if (e.key === 'Home') { e.preventDefault(); setSku(ORDER[0], -1); n = 0; }
      else if (e.key === 'End') { e.preventDefault(); setSku(ORDER[ORDER.length - 1], 1); n = 0; }
      else return;
      if (n) { e.preventDefault(); step(n); }
      var b = $('[data-sku="' + state.sku + '"]', cat);
      if (b) b.focus({ preventScroll: true });
    });
    $('#prev').addEventListener('click', function () { step(-1); });
    $('#next').addEventListener('click', function () { step(1); });
    var sw = null;
    show.addEventListener('pointerdown', function (e) { if (!e.button && !e.target.closest('button')) sw = { x: e.clientX, y: e.clientY }; });
    show.addEventListener('pointerup', function (e) {
      if (!sw) return;
      var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      sw = null;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
    });
    show.addEventListener('pointercancel', function () { sw = null; });

    /* 幾何分層 */
    var input = $('#explode'), touched = false;
    input.addEventListener('input', function () { touched = true; setExplode(Number(input.value) / 100); });
    if (!STILL && 'IntersectionObserver' in W) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (!en.isIntersecting || touched) return;
          io.disconnect();
          var t0 = 0, dur = 1500;
          (function tick(now) {
            if (touched) return;
            if (!t0) t0 = now;
            var t = clamp((now - t0) / dur, 0, 1);
            setExplode(smooth(t) * 0.7);
            if (t < 1) W.requestAnimationFrame(tick);
          })(W.performance.now());
        });
      }, { threshold: 0.5 });
      io.observe($('#draw'));
    }

    /* 實物原相：三處、兩種看法、左右對照 */
    D.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-zone]') : null;
      if (!b) return;
      var i = Number(b.getAttribute('data-zone'));
      setZone(i === state.zone ? -1 : i);
    });
    var tabs = $$('.tabs [role="tab"]');
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { setMode(t.getAttribute('data-mode')); });
      t.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        var o = tabs[(i + 1) % tabs.length];
        setMode(o.getAttribute('data-mode')); o.focus();
      });
    });
    var dragging = false;
    function fromEvent(e) { var r = lens.getBoundingClientRect(); setCut((e.clientX - r.left) / r.width * 100); }
    lens.addEventListener('pointerdown', function (e) {
      if (state.mode !== 'compare' || e.button) return;
      dragging = true;
      try { lens.setPointerCapture(e.pointerId); } catch (err) {}
      fromEvent(e);
    });
    lens.addEventListener('pointermove', function (e) { if (dragging) fromEvent(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { lens.addEventListener(t, function () { dragging = false; }); });
    cmpBar.addEventListener('keydown', function (e) {
      var v = state.cut;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') v -= 5;
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') v += 5;
      else if (e.key === 'PageDown') v -= 20;
      else if (e.key === 'PageUp') v += 20;
      else if (e.key === 'Home') v = 0;
      else if (e.key === 'End') v = 100;
      else return;
      e.preventDefault();
      setCut(v);
    });

    /* 所選款式 */
    dockPick.addEventListener('click', function () { if (picker.hidden) openPicker(); else closePicker(true); });
    picker.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sku]');
      if (!b) return;
      setSku(b.getAttribute('data-sku'));
      closePicker(true);
    });
    picker.addEventListener('keydown', function (e) {
      var items = $$('[data-sku]', picker), i = items.indexOf(D.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); items[(i + items.length - 1) % items.length].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); items[items.length - 1].focus(); }
    });
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePicker(true); });
    D.addEventListener('pointerdown', function (e) { if (!picker.hidden && !dock.contains(e.target)) closePicker(false); });

    /* 入場 */
    if ('IntersectionObserver' in W && !STILL) {
      var rise = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); rise.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      $$('.rise').forEach(function (el) { rise.observe(el); });
    } else $$('.rise').forEach(function (el) { el.classList.add('in'); });

    W.addEventListener('scroll', onScroll, { passive: true });
    W.addEventListener('resize', function () { measure(); drawThread(false); onScroll(); });
    W.addEventListener('load', function () { measure(); drawThread(false); if (pendingJump) jump(pendingJump); update(); });
    W.addEventListener('hashchange', function () { route(true); });
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(function () { measure(); drawThread(false); });

    measure();
    drawThread(false);
    route(true, firstHash);
    update();
  }

  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init); else init();
})();
