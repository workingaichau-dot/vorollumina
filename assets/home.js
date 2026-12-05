/* Vorollumina 流光 — home page: language, the nine lamps, and ordering.
 *
 * Ordering talks to the order desk that is already live (the same one market.html uses):
 *   POST {apiBase}/api/order-requests
 *   { lang, kind: 'individual', channel: 'market', contactName, phone, email, pickupPreference, notes,
 *     products: [{ sku, quantity }], idempotencyKey: <uuid v4> }
 * The desk prices the order itself (it applies the market price to channel "market" until the end of 6 December) and
 * answers { confirmationRef, total, message }. How the lamps are collected, how the customer means to pay (cash, PayMe
 * or FPS, taken at the stall) and any engraving are written into `notes`, in Chinese, one per line, for the owner's
 * back office. Nothing is paid online.
 *
 * Product facts live in PRODUCTS and OFFER only: the list and market prices printed on the stall's price cards.
 */
(function () {
  'use strict';

  /* Market pre-order price per lamp, 5–6 December (the figures on the printed stall card). */
  var OFFER = { prices: { A1: 148, A2: 228, C1: 128, C2: 138, S1: 118, N1: 128, N2: 148, N3: 168, N4: 178 }, until: '2026-12-06T23:59:59+08:00' };
  var offerLive = Date.now() <= Date.parse(OFFER.until) || /[?&]offer=1/.test(location.search);

  /* features: the three functions are confirmed for the first five lamps only; nothing is claimed for the newer four. */
  var PRODUCTS = [
    { sku: 'A1', zh: '報喜', en: 'Herald', lineZh: '一圈琥珀色光環，懸在象牙白雙翼之上。', lineEn: 'An amber halo above a pair of ivory wings.', price: 168, features: true },
    { sku: 'A2', zh: '同行', en: 'Companions', lineZh: '一高一矮，兩圈光環，並肩而立。', lineEn: 'Two halos, one quiet place to stand.', price: 268, features: true },
    { sku: 'C1', zh: '靜坐', en: 'Stillness', lineZh: '尖耳、圓爪，尾巴沿着背脊彎起。', lineEn: 'A pointed ear, a curled tail, a little pool of light.', price: 148, features: true },
    { sku: 'C2', zh: '回眸', en: 'Glance', lineZh: '坐下，回頭望一眼。', lineEn: 'A glance over one shoulder.', price: 158, features: true },
    { sku: 'S1', zh: '初雪', en: 'First Snow', lineZh: '一頂紅禮帽，三節暖光。', lineEn: 'A red top hat above three softly lit forms.', price: 138, features: true },
    { sku: 'N1', zh: '常青', en: 'Evergreen', lineZh: '滿身小窗的聖誕樹。', lineEn: 'A Christmas tree full of small windows.', price: 148, features: false },
    { sku: 'N2', zh: '主愛', en: 'His Love', lineZh: '心裏立着十字架。', lineEn: 'A cross standing within a heart.', price: 168, features: false },
    { sku: 'N3', zh: '印記', en: 'Ichthys', lineZh: '魚形記號，初期教會的信徒用它來相認。', lineEn: 'The sign of the fish, by which the first believers knew one another.', price: 188, features: false },
    { sku: 'N4', zh: '光階', en: 'Steps of Light', lineZh: '階梯盡處有光。', lineEn: 'Light at the top of the stairs.', price: 198, features: false }
  ];
  var DESK_SKUS = ['A1', 'A2', 'C1', 'C2', 'S1', 'N1', 'N2', 'N3', 'N4'];           // what the order desk's catalogue accepts
  var bySku = {}; PRODUCTS.forEach(function (p) { bySku[p.sku] = p; p.orderable = p.price !== null && DESK_SKUS.indexOf(p.sku) >= 0; });
  var ORDERABLE = PRODUCTS.filter(function (p) { return p.orderable; });

  var T = {
    zh: {
      skip: '跳到訂購', brandLine: 'Vorollumina 流光，香港 3D 打印信仰燈藝品牌', showNote: '請到旁邊的平板訂購', followTitle: '追蹤流光', showOfferTitle: '康山浸信會預訂優惠價', showOfferLine: '<span class="nb">每盞減 $20，</span><span class="nb">同行（雙天使）減 $40。</span><br><span class="nb">12 月 5 日至 6 日預訂適用。</span>', showHouseTitle: '<span class="nb">讓福音的光，</span><span class="nb">照在日常裏。</span>', navCollection: '九盞燈', navHouse: '品牌', navMarket: '市集', orderNow: '立即訂購', seeNine: '細看九盞燈',
      heroTitle: '<span class="nb">讓福音的光，</span><span class="nb">照在日常裏。</span>', heroLede: '<span class="nb">Vorollumina 流光，</span><span class="nb">香港 3D 打印信仰燈藝品牌</span>', heroWhen: '<span class="nb">12 月 5–6 日 · 康山浸信會</span><span class="nb">「尋香・拾味」聖誕市集</span>',
      collectionTitle: '流光的九盞燈', collectionNote: '每盞已包禮盒、掛牌及祝福卡。',
      features: '<span class="nb">可以轉色</span> · <span class="nb">可以轉燭光</span> · <span class="nb">Type-C 叉電</span>', soon: '即將推出', add: '加入訂單', offerTag: '預訂優惠價', view: '角度',
      houseTitle: '<span class="nb">我們做燈，</span><span class="nb">是想福音的光，</span><span class="nb">照在每天的生活裏。</span>', houseText1: '也為思念留一盞燈：紀念所愛的人，讓那份光留在家裏。',
      verse: '<span class="nb">你的話是我腳前的燈，</span><span class="nb">是我路上的光。</span>', verseRef: '詩篇 119:105',
      craftTitle: '3D 打印的鏤空燈', craftText1: '流光的燈，是用 3D 打印逐層做出來的。燈身不是密封的，而是留着一個個像紋樣的孔；開燈的時候，光就從這些孔裏透出來。', craftText2: '不開燈的時候，它是一件可以放在案頭的小雕塑。',
      bandLine: '一盞是陪伴，幾盞是一面有光的牆。',
      giftTitle: '<span class="nb">一盞燈，</span><span class="nb">送給一個人</span>', giftText: '我們希望一盞燈不只是照明，也可以是一份心意。配上祝福卡，寫上名字，可以送給一個人；也可以為所愛的人，留一盞燈。', giftBox: '禮盒', giftTag: '掛牌', giftCard: '祝福卡', giftAlt: '粉紅色六角禮盒，盒內是亮着的報喜天使燈，提手繫着夜藍掛牌',
      marketTitle: '<span class="nb">「尋香・拾味」</span><span class="nb">聖誕市集</span>', marketWhenLabel: '日期', marketWhen: '12 月 5 日（星期六）12:00–20:00<br>12 月 6 日（星期日）13:00–20:00', marketWhereLabel: '地點', marketWhere: '康山浸信會<br>北角和富道 104 號僑裕大廈 1 樓', marketWayLabel: '前往', marketWay: '港鐵北角站 A1 出口，步行約 5 分鐘', mapAlt: '由北角站 A1 出口步行到康山浸信會的地圖',
      offerName: '康山浸信會預訂優惠價', offerMore: '每盞減 $20，同行（雙天使）減 $40。全部款式均為預訂，製作完成後以順豐寄送或港鐵站交收。', offerWhen: '12 月 5 日至 6 日預訂適用',
      orderTitle: '訂購', orderIntro: '選好款式，留下姓名、電話和收貨方式，即可取得預留編號。全部款式均為預訂，製作完成後以順豐寄送或港鐵站交收。付款可選現金、PayMe 或轉數快，網上不收款。',
      how: '收貨方式', sf: '順豐寄送', mtr: '港鐵站交收', howNote: '全部款式均為預訂，不設市集即場取貨。', sfNote: '香港本地順豐買滿兩件包郵；只買一件的運費另行確認。', mtrNote: '交收的港鐵站和時間由我們確認後通知。', address: '送貨地址', addressPh: '順豐站、智能櫃或住址', station: '交收港鐵站', stationPh: '例如：北角站', when: '希望收貨日期', whenPh: '例如：12 月 12 日後', reach: '聯絡方式', reachCall: '致電', reachEmail: '電郵', needHow: '請選擇收貨方式。', needAddress: '請填寫送貨地址。', needStation: '請填寫想交收的港鐵站。', needEmail: '選了用電郵聯絡，請填寫電郵。', pay: '付款方式', payCash: '現金', payFps: '轉數快', payNote: '付款由我們核實後記錄；這一頁不會收款。', needPay: '請選擇付款方式。', name: '聯絡人姓名', namePh: '例如：陳小姐', phone: '電話',
      optional: '刻字、電郵或備註（選填）', eng: '刻字', engPh: '想刻的字，例如名字或日期', engNote: '可刻的位置和字數，我們確認後回覆。', email: '電郵', notes: '備註', notesPh: '送給誰或其他需要我們知道的事',
      unit: '件', clear: '清空', submit: '送出訂購要求', sending: '傳送中', orderFine: '送出後未付款，也不是交貨承諾；付款和送貨或交收安排由我們確認。價格以伺服器回覆為準。',
      rowsNote: '常青、主愛、印記、光階即將推出，請向攤位查詢。', less: '減一件', more: '加一件',
      needProducts: '請先選擇至少一款。', needName: '請填寫聯絡人姓名。', needPhone: '請填寫有效電話號碼（最少 8 位數字）。', badEmail: '電郵格式不正確；可以留空。', networkError: '暫時未能傳送，請稍後再試，或直接向攤位職員落單。',
      receiptTitle: '訂購要求已收到', reference: '預留編號', receiptStatus: '待人手確認 · 未收款', product: '款式', quantity: '數量', amount: '金額', serverTotal: '原價合計', payable: '預訂優惠價應收', total: '應收', receiptMsg: '請記下這個編號。付款和送貨或交收安排由我們確認；這一頁不是付款或交貨憑證。', next: '下一位客人',
      siteMarket: '市集快訂', siteGroup: '團體訂購', siteCampaign: '宣傳作品', barGo: '前往訂購', footLine: '信仰燈藝 · Lamps of Faith', imageNote: '本頁產品圖片為造型及燈效示意圖，並非實物照片；實物以攤位陳列為準。', langSwitch: 'EN', langLabel: 'Switch to English'
    },
    en: {
      skip: 'Skip to ordering', brandLine: 'Vorollumina — 3D-printed lamps of faith from Hong Kong', showNote: 'Order on the tablet beside this screen', followTitle: 'Follow us', showOfferTitle: 'Market pre-order price', showOfferLine: 'HK$20 off each lamp, HK$40 off Companions. For pre-orders on 5 and 6 December.', showHouseTitle: 'Lamps of faith, for everyday life.', navCollection: 'Nine lamps', navHouse: 'The house', navMarket: 'Market', orderNow: 'Order now', seeNine: 'See the nine lamps',
      heroTitle: 'Lamps of faith, for everyday life.', heroLede: '<span class="nb">Vorollumina —</span> <span class="nb">3D-printed lamps of faith</span> <span class="nb">from Hong Kong</span>', heroWhen: '5–6 December · Christmas market at 康山浸信會, North Point',
      collectionTitle: 'The nine lamps', collectionNote: 'Each lamp comes with a gift box, a tag and a blessing card.',
      features: '<span class="nb">Colour-changing</span> · <span class="nb">Candle mode</span> · <span class="nb">USB-C charging</span>', soon: 'Coming soon', add: 'Add to order', offerTag: 'Pre-order price', view: 'View',
      houseTitle: 'We make lamps so that the light of the Gospel may shine in everyday life.', houseText1: 'And so that those we love are remembered in light, at home.',
      verse: 'Your word is a lamp to my feet and a light to my path.', verseRef: 'Psalm 119:105',
      craftTitle: '3D-printed openwork lamps', craftText1: 'Each lamp is 3D-printed, built layer by layer. The body is left open in a pattern, so the light comes through it.', craftText2: 'Switched off, each one is a small sculpture for a desk or shelf.',
      bandLine: 'One is company. A few make a wall of light.',
      giftTitle: 'A lamp for one person', giftText: 'A lamp can be more than lighting; it can carry a wish. With the blessing card and a name written on it, give it to someone, or keep one lit for someone you love.', giftBox: 'Gift box', giftTag: 'Tag', giftCard: 'Blessing card', giftAlt: 'A pink hexagonal gift box holding the lit Herald lamp, with a night-blue tag on its handle',
      marketTitle: 'Christmas market', marketWhenLabel: 'When', marketWhen: 'Saturday 5 December, 12:00–20:00<br>Sunday 6 December, 13:00–20:00', marketWhereLabel: 'Where', marketWhere: '康山浸信會<br>1/F, Gain Yu Building, 104 Wharf Road, North Point', marketWayLabel: 'Getting there', marketWay: 'MTR North Point, Exit A1, about 5 minutes on foot', mapAlt: 'Walking map from North Point station Exit A1 to the venue',
      offerName: 'Market pre-order price', offerMore: 'HK$20 off each lamp, HK$40 off Companions. Every lamp is made to order and reaches you by SF Express or an MTR meet-up.', offerWhen: 'For pre-orders on 5 and 6 December',
      orderTitle: 'Order', orderIntro: 'Choose your lamps and leave a name, a phone number and how to receive them, and you get a reservation reference. Every lamp is made to order and reaches you by SF Express or an MTR meet-up. Pay by cash, PayMe or FPS; nothing is charged online.',
      how: 'Delivery', sf: 'SF Express', mtr: 'MTR meet-up', howNote: 'Every lamp is made to order; nothing is handed over at the market.', sfNote: 'Free SF Express delivery in Hong Kong for two or more lamps; we confirm the fee for a single lamp.', mtrNote: 'We confirm the MTR station and time with you.', address: 'Delivery address', addressPh: 'SF point, locker or home address', station: 'MTR station', stationPh: 'e.g. North Point', when: 'Preferred date', whenPh: 'e.g. after 12 December', reach: 'Reach me by', reachCall: 'Phone call', reachEmail: 'Email', needHow: 'Please choose how to receive your order.', needAddress: 'Please enter the delivery address.', needStation: 'Please enter the MTR station for the meet-up.', needEmail: 'You chose email; please enter your email address.', pay: 'Payment', payCash: 'Cash', payFps: 'FPS', payNote: 'We record payment once we have checked it; this page takes no payment.', needPay: 'Please choose how you will pay.', name: 'Contact name', namePh: 'For example, Mei Chan', phone: 'Phone',
      optional: 'Engraving, email or notes (optional)', eng: 'Engraving', engPh: 'Words to engrave, such as a name or date', engNote: 'We reply with where and how much can be engraved. Engraved lamps are made to order.', email: 'Email', notes: 'Notes', notesPh: 'Who it is for, or anything we should know',
      unit: 'items', clear: 'Clear', submit: 'Send order request', sending: 'Sending', orderFine: 'Sending a request is not a payment or a delivery commitment; we confirm payment and delivery or the meet-up. Prices are confirmed by the server.',
      rowsNote: 'Evergreen, His Love, Ichthys and Steps of Light are coming soon; please ask at the stall.', less: 'One fewer', more: 'One more',
      needProducts: 'Choose at least one lamp first.', needName: 'Please enter a contact name.', needPhone: 'Please enter a valid phone number (at least 8 digits).', badEmail: 'That email address does not look right; you can leave it empty.', networkError: 'Could not send this request. Please try again, or order with us at the stall.',
      receiptTitle: 'Order request received', reference: 'Reservation reference', receiptStatus: 'Awaiting confirmation · No payment taken', product: 'Lamp', quantity: 'Qty', amount: 'Amount', serverTotal: 'Total at list price', payable: 'Payable at pre-order price', total: 'Payable', receiptMsg: 'Please keep this reference. We confirm payment and delivery or the meet-up; this page is not proof of payment or delivery.', next: 'Next customer',
      siteMarket: 'Market quick order', siteGroup: 'Group orders', siteCampaign: 'Campaign', barGo: 'Go to order', footLine: 'Lamps of Faith · 信仰燈藝', imageNote: 'Product pictures on this page are illustrations of form and light, not photographs; the lamps at the stall are the reference.', langSwitch: '中文', langLabel: '轉為中文'
    }
  };
  /* Written into the order's notes for the stall, always in Chinese, in the words market.html uses. */
  var NOTE = { how: '安排：', sf: '順豐寄送', mtr: '港鐵站交收', pay: '付款方式：', cash: '現金', payme: 'PayMe', fps: '轉數快', eng: '刻字：',
    address: '送貨地址：', station: '交收港鐵站：', when: '希望收貨日期：', reach: '聯絡方式：', whatsapp: 'WhatsApp', call: '致電', email: '電郵' };
  var HOWS = { sf: 'shipping', mtr: 'confirm-later' };   // what the desk stores; the exact choice goes in the notes

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return 'HK$' + Number(n || 0).toLocaleString('en-HK'); };

  /* language */
  var lang = (function () {
    var q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'zh') return q;
    if (q === 'ja' || q === 'ko') return 'en';
    try { var s = localStorage.getItem('voro-lang'); if (s === 'en' || s === 'zh') return s; if (s === 'ja' || s === 'ko') return 'en'; } catch (e) { /* private mode */ }
    return 'zh';
  })();
  function t(k) { return T[lang][k] !== undefined ? T[lang][k] : T.zh[k]; }
  function nameOf(p) { return lang === 'en' ? p.en : p.zh; }

  /* cart: this visit only, so a shared stall iPad starts clean for the next customer */
  var KEY = 'vorollumina.homeCart.v1', cart = {};
  try { cart = clean(JSON.parse(sessionStorage.getItem(KEY) || '{}')); } catch (e) { cart = {}; }
  function clean(src) { var out = {}; ORDERABLE.forEach(function (p) { var q = parseInt(src && src[p.sku], 10); if (q > 0) out[p.sku] = Math.min(99, q); }); return out; }
  function setQty(sku, q) { if (!bySku[sku] || !bySku[sku].orderable) return; q = Math.max(0, Math.min(99, q | 0)); if (q) cart[sku] = q; else delete cart[sku]; try { sessionStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { /* memory only */ } paint(); }
  function offerPrice(p) { var o = OFFER.prices[p.sku]; return offerLive && o > 0 && o < p.price ? o : p.price; }
  function lines() { return ORDERABLE.filter(function (p) { return cart[p.sku] > 0; }).map(function (p) { var q = cart[p.sku]; return { sku: p.sku, name: nameOf(p), zh: p.zh, quantity: q, price: p.price, pay: offerPrice(p), listTotal: p.price * q, payTotal: offerPrice(p) * q }; }); }
  function totals() { var l = lines(); return { count: l.reduce(function (s, x) { return s + x.quantity; }, 0), list: l.reduce(function (s, x) { return s + x.listTotal; }, 0), pay: l.reduce(function (s, x) { return s + x.payTotal; }, 0) }; }

  function priceHtml(p) {
    var o = offerPrice(p);
    return o < p.price ? '<s>' + money(p.price) + '</s><b>' + money(o) + '</b>' : '<span>' + money(p.price) + '</span>';
  }
  function stepperHtml(p) {
    var q = cart[p.sku] || 0, n = esc(nameOf(p));
    return '<div class="stepper' + (q ? ' is-on' : '') + '"><button type="button" data-step="-1" data-sku="' + p.sku + '" aria-label="' + n + ' · ' + esc(t('less')) + '"' + (q ? '' : ' disabled') + '>−</button><output aria-live="polite">' + q + '</output><button type="button" data-step="1" data-sku="' + p.sku + '" aria-label="' + n + ' · ' + esc(t('more')) + '">+</button></div>';
  }

  /* the nine lamps: once on the rail (one to a screen, as on the live site) and once together in the grid */
  var rail = $('[data-rail]'), names = $('[data-names]'), grid = $('[data-products]'), rows = $('[data-order-rows]');
  var show = /[?&]show=1/.test(location.search);
  function nameHtml(p) { return '<span lang="zh-Hant">' + esc(lang === 'en' ? p.en : p.zh) + '</span>' + (lang === 'en' ? '' : '<span class="en" lang="en">' + esc(p.en) + '</span>'); }
  function buildLamps() {
    rail.innerHTML = PRODUCTS.map(function (p, i) {
      return '<article class="slide" data-sku="' + p.sku + '"><div class="art"><img src="assets/cutouts/' + p.sku + '.webp" alt="' + esc(p.zh + ' ' + p.en) + '" draggable="false"' + (i ? ' loading="lazy"' : '') + '></div>' +
        '<div class="caption"><h2 class="name" data-name></h2><p class="line" data-line></p><div data-sale="' + p.sku + '"></div><p class="show-note" data-i18n="showNote"></p></div></article>';
    }).join('') + (show ? '<article class="slide words"><div class="caption"><h2 class="name" data-i18n="showOfferTitle"></h2><p class="line" data-i18n="showOfferLine"></p><p class="show-note" data-i18n="showNote"></p></div></article>' +
      '<article class="slide words"><div class="caption"><h2 class="name" data-i18n="showHouseTitle"></h2><p class="line" data-i18n="brandLine"></p></div></article>' : '');
    names.innerHTML = PRODUCTS.map(function (p, i) { return '<button type="button" data-go="' + i + '" aria-current="' + (i === 0) + '"></button>'; }).join('');
    grid.innerHTML = PRODUCTS.map(function (p, i) {
      return '<article class="item" data-item="' + p.sku + '"><button type="button" class="stand" data-go="' + i + '" aria-label="' + esc(p.zh + ' ' + p.en) + '"><img src="assets/img/lamp-' + p.sku + '.webp" alt="" loading="lazy" decoding="async"></button>' +
        '<h3 class="name" data-name></h3><p class="line" data-line></p><div data-sale="' + p.sku + '"></div></article>';
    }).join('');
  }
  function paintCards() {
    PRODUCTS.forEach(function (p, i) {
      $$('[data-sku="' + p.sku + '"].slide, [data-item="' + p.sku + '"]').forEach(function (box) {
        $('[data-name]', box).innerHTML = nameHtml(p);
        $('[data-line]', box).textContent = lang === 'en' ? p.lineEn : p.lineZh;
      });
      names.children[i].textContent = nameOf(p);
      var q = cart[p.sku] || 0;
      var html = '<p class="price">' + priceHtml(p) + (offerPrice(p) < p.price ? '<span class="tag">' + esc(t('offerTag')) + '</span>' : '') + '</p>' + (p.features ? '<p class="feat">' + t('features') + '</p>' : '') +
        '<div class="buy">' + (q ? stepperHtml(p) : '<button type="button" class="pill" data-step="1" data-sku="' + p.sku + '">' + esc(t('add')) + '</button>') + '</div>';
      var stamp = lang + '|' + q + '|' + offerLive;
      $$('[data-sale="' + p.sku + '"]').forEach(function (sale) { if (sale.dataset.stamp !== stamp) { sale.innerHTML = html; sale.dataset.stamp = stamp; } });
    });
  }

  /* the rail: snap to one lamp, follow with the names; keys and a sideways wheel move one lamp at a time */
  var railAt = 0;
  function railMark(i) { railAt = i; $$('button', names).forEach(function (b, k) { b.setAttribute('aria-current', String(k === i)); }); }
  function railGo(i, instant) {
    var n = rail.children.length; i = Math.max(0, Math.min(n - 1, i)); var el = rail.children[i];
    rail.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - rail.clientWidth / 2, behavior: instant || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    railMark(i);
  }
  function wireRail() {
    if ('IntersectionObserver' in window) {
      var seen = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && e.intersectionRatio >= .6) railMark(Array.prototype.indexOf.call(rail.children, e.target)); }); }, { root: rail, threshold: .6 });
      $$('.slide', rail).forEach(function (sl) { seen.observe(sl); });
    }
    var last = 0, locked = false, dx = 0;
    rail.addEventListener('wheel', function (e) {
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); var now = performance.now(); if (now - last > 195) { locked = false; dx = 0; } last = now;
      if (!locked) { dx += e.deltaX * (e.deltaMode === 1 ? 16 : 1); if (Math.abs(dx) >= 26) { locked = true; railGo(railAt + (dx > 0 ? 1 : -1)); } }
    }, { passive: false });
    rail.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); railGo(railAt + (e.key === 'ArrowRight' ? 1 : -1)); } });
    var width = rail.clientWidth;
    if ('ResizeObserver' in window) new ResizeObserver(function () { if (rail.clientWidth !== width) { width = rail.clientWidth; railGo(railAt, true); } }).observe(rail);
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-go]'); if (!b) return;
      railGo(Number(b.dataset.go)); if (b.closest('.grid')) $('.hero').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    railGo(0, true);
  }

  /* showcase (?show=1): a screen left running at the stall. It walks the rail by itself and starts again at the end.
     ?hold=<seconds> changes how long each lamp stays (default 8). Esc returns to the ordinary page. */
  /* The rail turns by itself and starts again after the last lamp: the page is also the stall's display.
     On the ordinary page a touch, a key or the wheel holds it still for a while, and it waits while the first screen is out of view. */
  var stillUntil = 0;
  function autoTurn(hold, rest) {
    var heroSeen = true;
    if (rest) {
      var touched = function () { stillUntil = Date.now() + rest; };
      ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (ev) { rail.addEventListener(ev, touched, { passive: true }); });
      document.addEventListener('click', function (e) { if (e.target.closest('[data-go], [data-step], [data-add]')) touched(); });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { heroSeen = e[0].isIntersecting; }, { threshold: .5 }).observe($('.hero'));
    }
    setInterval(function () {
      if (document.hidden || !heroSeen || Date.now() < stillUntil) return;
      if (railAt < rail.children.length - 1) { railGo(railAt + 1); return; }
      rail.classList.add('is-turning');                               // fade out, go back to the first lamp, fade in
      setTimeout(function () { railGo(0, true); rail.classList.remove('is-turning'); }, 750);
    }, hold);
  }
  function runShow() {
    document.body.classList.add('show');
    var params = new URLSearchParams(location.search);
    var hold = Math.max(3, Math.min(60, parseFloat(params.get('hold')) || 8)) * 1000;
    autoTurn(hold, 0);
    var keep = function () { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').catch(function () { /* the system may refuse; the screen then follows its own settings */ }); };
    keep(); document.addEventListener('visibilitychange', keep);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') location.assign(location.pathname + (lang === 'en' ? '?lang=en' : '')); });
  }
  function paintRows() {
    rows.innerHTML = ORDERABLE.map(function (p) {
      var q = cart[p.sku] || 0;
      return '<div class="row' + (q ? ' is-on' : '') + '"><button type="button" class="thumb" data-step="1" data-sku="' + p.sku + '" aria-label="' + esc(nameOf(p)) + ' · ' + esc(t('more')) + '"><img src="assets/img/cut-' + p.sku + '.webp" alt="" loading="lazy"></button>' +
        '<div><h3><span lang="zh-Hant">' + esc(p.zh) + '</span><span class="en" lang="en">' + esc(p.en) + '</span></h3><p class="price">' + priceHtml(p) + '</p></div>' + stepperHtml(p) + '</div>';
    }).join('') + (ORDERABLE.length < PRODUCTS.length ? '<p class="rows-note">' + esc(t('rowsNote')) + '</p>' : '');
  }
  function paintSums() {
    var s = totals();
    $('[data-sum-count]').textContent = s.count; $('[data-bar-count]').textContent = s.count;
    var list = $('[data-sum-list]'); list.hidden = s.pay >= s.list; list.textContent = money(s.list);
    $('[data-sum-total]').textContent = money(s.pay); $('.sum-total').classList.toggle('has-offer', s.pay < s.list);
    $('[data-bar-total]').textContent = money(s.pay);
    showBar();
  }
  function paint() { paintCards(); paintRows(); paintSums(); }

  /* the header takes a solid ground once the opening has scrolled away */
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { $('.top').classList.toggle('is-solid', !e[0].isIntersecting); }, { rootMargin: '-70px 0px 0px 0px' }).observe($('.hero'));

  /* the bar at the bottom: there once something is chosen, until the order form is on screen */
  var bar = $('[data-bar]'), orderSeen = false;
  function showBar() { bar.hidden = !(totals().count > 0 && !orderSeen); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { orderSeen = e[0].isIntersecting; showBar(); }, { rootMargin: '-25% 0px -25% 0px' }).observe($('#order-form'));

  /* some of this file's own strings carry line-break markup; nothing typed by a visitor is ever passed through here */
  function localize() {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant-HK' : 'en';
    $$('[data-i18n]').forEach(function (n) { var v = t(n.dataset.i18n); if (v.indexOf('<') >= 0) n.innerHTML = v; else n.textContent = v; });
    $$('[data-i18n-placeholder]').forEach(function (n) { n.setAttribute('placeholder', t(n.dataset.i18nPlaceholder)); });
    $$('[data-i18n-alt]').forEach(function (n) { n.setAttribute('alt', t(n.dataset.i18nAlt)); });
    $$('[data-i18n-aria]').forEach(function (n) { n.setAttribute('aria-label', t(n.dataset.i18nAria)); });
    var b = $('[data-lang-switch]'); b.textContent = t('langSwitch'); b.setAttribute('aria-label', t('langLabel'));
    $('[data-offer]').hidden = !offerLive;
    syncHow();
    $$('[data-page]').forEach(function (a) { a.href = a.dataset.page + (a.dataset.page.indexOf('?') < 0 ? '?' : '&') + 'lang=' + lang; });
    paint();
    if (lastReceipt) receipt(lastReceipt);
  }
  $('[data-lang-switch]').addEventListener('click', function () { lang = lang === 'zh' ? 'en' : 'zh'; try { localStorage.setItem('voro-lang', lang); } catch (e) { /* private mode */ } localize(); });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-step]');
    if (b) { e.preventDefault(); setQty(b.dataset.sku, (cart[b.dataset.sku] || 0) + Number(b.dataset.step)); return; }
    if (e.target.closest('[data-clear]')) { cart = {}; try { sessionStorage.removeItem(KEY); } catch (err) { /* nothing stored */ } paint(); }
  });

  /* order */
  var form = $('#order-form'), fb = $('[data-feedback]'), sending = false, pendingKey = null, pendingPrint = '', lastReceipt = null;
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(b); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  function say(msg, field) {
    fb.textContent = msg || ''; fb.hidden = !msg;
    $$('[aria-invalid]', form).forEach(function (n) { n.removeAttribute('aria-invalid'); });
    if (field) { field.setAttribute('aria-invalid', 'true'); field.focus(); }
  }
  function howNow() { var v = (form.querySelector('input[name="fulfil"]:checked') || {}).value; return HOWS[v] ? v : ''; }
  function syncHow() {
    var how = howNow();
    $('[data-how-note]').textContent = t(how === 'sf' ? 'sfNote' : how === 'mtr' ? 'mtrNote' : 'howNote');
    $('[data-place-label]').textContent = t(how === 'mtr' ? 'station' : 'address');
    form.elements.place.setAttribute('placeholder', t(how === 'mtr' ? 'stationPh' : 'addressPh'));
  }
  form.addEventListener('input', syncHow); form.addEventListener('change', syncHow);
  form.addEventListener('change', function () { if (!sending && !fb.hidden) say(''); });   // an answered prompt should not stay on screen

  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (sending) return;
    var l = lines(), f = form.elements;
    var name = f.contactName.value.trim(), phone = f.phone.value.trim(), email = f.email.value.trim().toLowerCase(), eng = f.engraving.value.trim(), free = f.notesFree.value.trim();
    var how = howNow(), place = f.place.value.trim(), when = f.when.value.trim(), reach = (form.querySelector('input[name="reach"]:checked') || {}).value;
    if (!NOTE[reach] || ['whatsapp', 'call', 'email'].indexOf(reach) < 0) reach = 'whatsapp';
    var payBox = form.querySelector('input[name="pay"]:checked'), pay = payBox ? payBox.value : '';
    if (!l.length) { say(t('needProducts')); return; }
    if (!name) { say(t('needName'), f.contactName); return; }
    if (!/^[+()\d\s-]{8,24}$/.test(phone)) { say(t('needPhone'), f.phone); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { $('.more', form).open = true; say(t('badEmail'), f.email); return; }
    if (!how) { say(t('needHow'), form.querySelector('input[name="fulfil"]')); return; }
    if (!place) { say(t(how === 'sf' ? 'needAddress' : 'needStation'), f.place); return; }
    if (['cash', 'payme', 'fps'].indexOf(pay) < 0) { say(t('needPay'), form.querySelector('input[name="pay"]')); return; }
    if (reach === 'email' && !email) { $('.more', form).open = true; say(t('needEmail'), f.email); return; }
    var s = totals(), note = [];
    note.push(NOTE.how + NOTE[how]);
    note.push(NOTE.pay + NOTE[pay]);
    note.push((how === 'sf' ? NOTE.address : NOTE.station) + place);
    if (when) note.push(NOTE.when + when);
    note.push(NOTE.reach + NOTE[reach]);
    if (eng) note.push(NOTE.eng + eng);
    if (free) note.push(free);
    var payload = { lang: lang, kind: 'individual', contactName: name, email: email, phone: phone, pickupPreference: HOWS[how], deliveryDestination: place, notes: note.join('\n').slice(0, 600),
      products: l.map(function (x) { return { sku: x.sku, quantity: x.quantity }; }), channel: 'market' };
    var print = JSON.stringify(payload);
    if (print !== pendingPrint || !pendingKey) { pendingPrint = print; pendingKey = uuid(); }    // a retry of the same order reuses its key
    payload.idempotencyKey = pendingKey;
    var button = form.querySelector('[type="submit"]'); sending = true; button.disabled = true; button.textContent = t('sending'); say('');
    var base = String(document.body.dataset.apiBase || '').replace(/\/$/, '');
    fetch(base + '/api/order-requests', { method: 'POST', headers: { 'content-type': 'application/json', 'accept-language': lang === 'zh' ? 'zh-HK' : 'en-HK' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || t('networkError')); return j; }); })
      .then(function (result) {
        lastReceipt = { result: result, lines: l, pay: s.pay, list: s.list, how: how, tender: pay, eng: eng, place: place, when: when, reach: reach };
        cart = {}; try { sessionStorage.removeItem(KEY); } catch (err) { /* nothing stored */ }
        pendingKey = null; pendingPrint = ''; form.reset(); syncHow(); paint(); receipt(lastReceipt);
        $('[data-receipt]').scrollIntoView({ behavior: 'smooth', block: 'start' });
      })
      .catch(function (err) { say(err && err.message && !/Failed to fetch|NetworkError|Load failed/i.test(err.message) ? err.message : t('networkError')); })
      .then(function () { sending = false; button.disabled = false; button.textContent = t('submit'); });
  });

  function payName(k) { return k === 'cash' ? t('payCash') : k === 'fps' ? t('payFps') : 'PayMe'; }
  function receipt(r) {
    /* The desk's own total is what the customer pays; the list total is shown beside it only when it is higher. */
    var node = $('[data-receipt]'), total = Number(r.result && r.result.total), due = isFinite(total) && total > 0 ? total : r.pay;
    var colon = lang === 'zh' ? '：' : ': ', gap = lang === 'zh' ? '　' : ' · ';
    node.innerHTML = '<div class="receipt-card"><img class="logo" src="assets/brand/logo-h-night.svg" alt="Vorollumina 流光" width="220" height="36"><h3>' + esc(t('receiptTitle')) + '</h3>' +
      '<p class="receipt-ref"><span>' + esc(t('reference')) + '</span><strong>' + esc((r.result && r.result.confirmationRef) || '-') + '</strong></p><p class="receipt-status">' + esc(t('receiptStatus')) + '</p>' +
      '<table><thead><tr><th>' + esc(t('product')) + '</th><th>' + esc(t('quantity')) + '</th><th>' + esc(t('amount')) + '</th></tr></thead><tbody>' +
      r.lines.map(function (x) { return '<tr><td>' + esc(lang === 'en' ? bySku[x.sku].en : x.zh) + '</td><td>' + x.quantity + '</td><td>' + money(x.listTotal) + '</td></tr>'; }).join('') + '</tbody></table>' +
      (due < r.list ? '<p class="receipt-line"><span>' + esc(t('serverTotal')) + '</span><strong>' + money(r.list) + '</strong></p>' : '') +
      '<p class="receipt-line pay"><span>' + esc(due < r.list ? t('payable') : t('total')) + '</span><strong>' + money(due) + '</strong></p>' +
      '<p class="receipt-asked">' + esc(t('pay')) + colon + esc(payName(r.tender)) + gap + esc(t('how')) + colon + esc(t(r.how === 'mtr' ? 'mtr' : 'sf')) + (r.eng ? gap + esc(t('eng')) + colon + esc(r.eng) : '') + '</p>' +
      '<p class="receipt-asked">' + [esc(t(r.how === 'mtr' ? 'station' : 'address')) + colon + esc(r.place), r.when ? esc(t('when')) + colon + esc(r.when) : '',
        esc(t('reach')) + colon + esc(r.reach === 'whatsapp' ? 'WhatsApp' : t(r.reach === 'call' ? 'reachCall' : 'reachEmail'))].filter(Boolean).join(gap) + '</p>' +
      '<p class="receipt-msg">' + esc(t('receiptMsg')) + '</p>' +
      '<p class="receipt-actions"><button type="button" class="pill" data-next>' + esc(t('next')) + '</button></p></div>';
    node.hidden = false;
    $('[data-next]', node).addEventListener('click', function () {
      lastReceipt = null; node.hidden = true; node.innerHTML = ''; form.reset(); syncHow(); say('');
      $('#order').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  buildLamps(); localize(); syncHow(); wireRail();
  var asked = PRODUCTS.map(function (p) { return p.sku; }).indexOf(String(new URLSearchParams(location.search).get('sku') || '').toUpperCase());
  if (asked > 0 && !show) { railGo(asked, true); stillUntil = Date.now() + 30000; }   // someone asked for this lamp: let them read it first
  if (show) runShow();
  else if (!/[?&]auto=0/.test(location.search)) autoTurn(Math.max(3, Math.min(60, parseFloat(new URLSearchParams(location.search).get('hold')) || 6)) * 1000, 20000);
})();
