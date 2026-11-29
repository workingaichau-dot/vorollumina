(function () {
    'use strict';

    /*
     * Shared shop contract
     *
     * localStorage key: vorollumina.cart.v1 (basket/product flow)
     * market sessionStorage key: vorollumina.marketCart.v1 (one kiosk/customer session)
     * value: a JSON object whose keys are A1, A2, C1, C2, S1 and whose values
     * are integer quantities from 1 to 99.  Zero quantities are removed.
     *
     * Order-page add links may use ?add=A1&qty=2&lang=en.  For compatibility
     * with the existing gallery handoff, ?sku=A1&qty=2&lang=en is accepted on
     * basket/market only.  The add query is consumed once with replaceState,
     * so a refresh cannot add it twice.  Product pages never consume ?sku.
     */
    const STORAGE_KEY = 'vorollumina.cart.v1';
    const MARKET_STORAGE_KEY = 'vorollumina.marketCart.v1';
    const CART_EVENT = 'vorollumina:cartchange';
    const MAX_QUANTITY = 99;
    const LANGUAGES = ['zh', 'en', 'bi', 'ja', 'ko'];

    const catalog = Object.freeze({
        A1: {
            sku: 'A1', price: 168,
            names: { zh: '報喜・單天使', en: 'Herald · Single Angel', ja: '知らせ・ひとつの天使', ko: '기쁜 소식 · 싱글 엔젤' },
            image: 'assets/cutouts/A1.webp',
        },
        A2: {
            sku: 'A2', price: 268,
            names: { zh: '同行・雙天使', en: 'Companions · Twin Angels', ja: 'ふたり・ふたりの天使', ko: '동행자들 · 두 천사' },
            image: 'assets/cutouts/A2.webp',
        },
        C1: {
            sku: 'C1', price: 148,
            names: { zh: '靜坐・菱格貓', en: 'Stillness · Lattice Cat', ja: '静けさ・菱格子の猫', ko: '고요 · 격자 고양이' },
            image: 'assets/cutouts/C1.webp',
        },
        C2: {
            sku: 'C2', price: 158,
            names: { zh: '回眸・側身貓', en: 'Glance · Turning Cat', ja: '振り返り・振り返る猫', ko: '눈길 · 돌아보는 고양이' },
            image: 'assets/cutouts/C2.webp',
        },
        S1: {
            sku: 'S1', price: 138,
            names: { zh: '初雪・雪人', en: 'First Snow · Snowman', ja: '初雪・雪だるま', ko: '첫눈 · 눈사람' },
            image: 'assets/cutouts/S1.webp',
        },
    });

    let currentLang = 'zh';
    let cart = readCart();
    let receiptState = null;
    let submitting = false;
    let pendingIdempotencyKey = null;
    let pendingFingerprint = '';

    function normalizeLang(value) {
        return LANGUAGES.includes(value) ? value : 'zh';
    }

    function clampQuantity(value) {
        const quantity = Number.parseInt(value, 10);
        if (!Number.isFinite(quantity) || quantity < 1) return 0;
        return Math.min(MAX_QUANTITY, quantity);
    }

    function sanitize(value) {
        const result = {};
        const source = value && typeof value === 'object' ? value : {};
        Object.keys(catalog).forEach((sku) => {
            const quantity = clampQuantity(source[sku]);
            if (quantity > 0) result[sku] = quantity;
        });
        return result;
    }

    function isMarketPage() {
        return document.body?.dataset.shopPage === 'market';
    }

    function activeStorageKey() {
        return isMarketPage() ? MARKET_STORAGE_KEY : STORAGE_KEY;
    }

    function activeStorage() {
        try { return isMarketPage() ? window.sessionStorage : window.localStorage; } catch { return window.localStorage; }
    }

    function readCart() {
        try {
            const parsed = JSON.parse(activeStorage().getItem(activeStorageKey()) || '{}');
            return sanitize(parsed && parsed.items ? parsed.items : parsed);
        } catch {
            return {};
        }
    }

    function broadcast() {
        window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: getCart() }));
    }

    function saveCart(next) {
        cart = sanitize(next);
        try { activeStorage().setItem(activeStorageKey(), JSON.stringify(cart)); } catch { /* memory fallback keeps this page usable */ }
        broadcast();
    }

    function add(sku, quantity) {
        const code = String(sku || '').toUpperCase();
        if (!catalog[code]) return false;
        const next = getCart();
        next[code] = Math.min(MAX_QUANTITY, (next[code] || 0) + Math.max(1, Number.parseInt(quantity, 10) || 1));
        saveCart(next);
        return true;
    }

    function setQuantity(sku, quantity) {
        const code = String(sku || '').toUpperCase();
        if (!catalog[code]) return false;
        const next = getCart();
        const safe = clampQuantity(quantity);
        if (safe) next[code] = safe;
        else delete next[code];
        saveCart(next);
        return true;
    }

    function remove(sku) {
        const next = getCart();
        delete next[String(sku || '').toUpperCase()];
        saveCart(next);
    }

    function clear() {
        saveCart({});
    }

    function getCart() {
        return { ...cart };
    }

    function getLines() {
        return Object.keys(catalog).filter((sku) => cart[sku] > 0).map((sku) => {
            const product = catalog[sku];
            const quantity = cart[sku];
            return { ...product, name: localizedName(product.names), quantity, lineTotal: product.price * quantity };
        });
    }

    function count() {
        return getLines().reduce((sum, line) => sum + line.quantity, 0);
    }

    function total() {
        return getLines().reduce((sum, line) => sum + line.lineTotal, 0);
    }

    function copy(key) {
        if (currentLang === 'bi') {
            const zh = copyDataPlaceholder.zh[key] || key;
            const en = copyDataPlaceholder.en[key] || key;
            return zh === en ? zh : zh + ' · ' + en;
        }
        return copyDataPlaceholder[currentLang]?.[key] || copyDataPlaceholder.zh[key] || key;
    }

    function setCopy(node, key) {
        if (currentLang === 'bi' && node.tagName !== 'OPTION') {
            const zh = copyDataPlaceholder.zh[key] || key;
            const en = copyDataPlaceholder.en[key] || key;
            if (zh !== en) {
                node.innerHTML = '<span class="bi-primary" lang="zh-Hant">' + escapeHtml(zh) + '</span><span class="bi-secondary" lang="en">' + escapeHtml(en) + '</span>';
                return;
            }
        }
        node.textContent = copy(key);
    }

    /* "報喜・單天使" is a name and a kind; the row sets them on two lines. */
    function nameHtml(names) {
        const split = (value) => String(value || '').split(/\s*[・·]\s*/);
        if (currentLang === 'bi') {
            const zh = split(names.zh);
            const en = split(names.en);
            return '<span class="nm">' + escapeHtml(zh[0]) + ' <em lang="en">' + escapeHtml(en[0]) + '</em></span><span class="kd">' + escapeHtml(zh[1] || '') + ' · ' + escapeHtml(en[1] || '') + '</span>';
        }
        const parts = split(names[currentLang] || names.zh);
        return '<span class="nm">' + escapeHtml(parts[0]) + '</span><span class="kd">' + escapeHtml(parts[1] || '') + '</span>';
    }

    function localizedName(names) {
        if (currentLang === 'bi') return names.zh + ' · ' + names.en;
        return names[currentLang] || names.zh;
    }

    function newIdempotencyKey() {
        if (window.crypto?.randomUUID) return window.crypto.randomUUID();
        return 'voro-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
    }

    function escapeHtml(value) {
        return String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
    }

    function money(value) {
        return 'HK$' + Number(value || 0).toLocaleString('en-HK');
    }

    function currentPage() {
        return document.body.dataset.shopPage || '';
    }

    function queryLanguage() {
        let stored = '';
        try { stored = window.localStorage.getItem('voro-lang') || ''; } catch { /* private mode */ }
        return normalizeLang(new URLSearchParams(window.location.search).get('lang') || stored || document.documentElement.lang?.slice(0, 2));
    }

    function applyQueryAdd() {
        const params = new URLSearchParams(window.location.search);
        const sku = String(params.get('add') || params.get('sku') || '').toUpperCase();
        if (!catalog[sku]) return;
        const quantity = Math.max(1, Math.min(MAX_QUANTITY, Number.parseInt(params.get('qty') || '1', 10) || 1));
        add(sku, quantity);
        params.delete('add');
        params.delete('qty');
        params.delete('sku');
        const query = params.toString();
        window.history.replaceState({}, '', window.location.pathname + (query ? '?' + query : '') + window.location.hash);
    }

    function localize(root) {
        root.querySelectorAll('[data-i18n]').forEach((node) => { setCopy(node, node.dataset.i18n); });
        root.querySelectorAll('[data-i18n-placeholder]').forEach((node) => { node.setAttribute('placeholder', currentLang === 'bi' ? (copyDataPlaceholder.zh[node.dataset.i18nPlaceholder] || '') : copy(node.dataset.i18nPlaceholder)); });
        root.querySelectorAll('[data-i18n-aria]').forEach((node) => { node.setAttribute('aria-label', copy(node.dataset.i18nAria)); });
        const select = root.querySelector('[data-language]');
        if (select) {
            select.value = currentLang;
            select.setAttribute('aria-label', copy('language'));
        }
        document.documentElement.lang = currentLang === 'zh' || currentLang === 'bi' ? 'zh-Hant-HK' : currentLang;
    }

    function updateHeader(root) {
        root.querySelectorAll('[data-cart-count]').forEach((node) => { node.textContent = String(count()); });
        root.querySelectorAll('[data-cart-total]').forEach((node) => { node.textContent = money(total()); });
        root.querySelectorAll('[data-lang-link]').forEach((link) => {
            const url = new URL(link.getAttribute('href') || '#', window.location.href);
            url.searchParams.set('lang', currentLang);
            link.setAttribute('href', url.pathname + '?' + url.searchParams.toString() + url.hash);
        });
    }

    function stepper(sku, quantity, context) {
        const label = localizedName(catalog[sku].names);
        const prefix = context === 'market' ? 'market-' : 'cart-';
        return '<div class="shop-stepper" data-stepper="' + prefix + sku + '"><button type="button" data-step-sku="' + sku + '" data-step="-1" aria-label="' + escapeHtml(copy('quantity') + ' ' + label + ' -1') + '">−</button><input data-shop-quantity="' + sku + '" type="number" min="0" max="99" value="' + quantity + '" aria-label="' + escapeHtml(label + ' ' + copy('quantity')) + '"><button type="button" data-step-sku="' + sku + '" data-step="1" aria-label="' + escapeHtml(copy('quantity') + ' ' + label + ' +1') + '">+</button></div>';
    }

    function renderBasket(root) {
        const linesRoot = root.querySelector('[data-cart-lines]');
        const empty = root.querySelector('[data-cart-empty]');
        const checkout = root.querySelector('[data-checkout-panel]');
        const lines = getLines();
        if (linesRoot) {
            const stamp = currentLang + '|' + lines.map((line) => line.sku).join(',');
            if (linesRoot.dataset.rendered !== stamp) {
                linesRoot.innerHTML = lines.map((line) => '<article class="cart-row" data-cart-line="' + line.sku + '"><div class="product-thumb"><img src="' + line.image + '" alt="" width="82" height="96"></div><div class="cart-info"><h3>' + nameHtml(line.names) + '</h3><p class="unit-price">' + money(line.price) + '</p><button type="button" class="text-button" data-cart-remove="' + line.sku + '">' + escapeHtml(copy('remove')) + '</button></div>' + stepper(line.sku, line.quantity, 'cart') + '<strong class="line-total"></strong></article>').join('');
                linesRoot.dataset.rendered = stamp;
            }
            lines.forEach((line) => {
                const row = linesRoot.querySelector('[data-cart-line="' + line.sku + '"]');
                if (!row) return;
                const input = row.querySelector('[data-shop-quantity]');
                if (input && Number(input.value) !== line.quantity) input.value = line.quantity;
                row.querySelector('.line-total').textContent = money(line.lineTotal);
            });
        }
        if (empty) empty.hidden = lines.length > 0;
        if (checkout) checkout.hidden = lines.length === 0;
        root.querySelectorAll('[data-cart-items]').forEach((node) => { node.textContent = String(count()); });
        root.querySelectorAll('[data-cart-subtotal]').forEach((node) => { node.textContent = money(total()); });
    }

    function renderMarket(root) {
        const list = root.querySelector('[data-market-list]');
        if (!list) return;
        if (list.dataset.rendered !== currentLang) {
            list.innerHTML = Object.values(catalog).map((product) => {
                const name = localizedName(product.names);
                return '<article class="market-row" data-market-row="' + product.sku + '"><button type="button" class="pick" data-step-sku="' + product.sku + '" data-step="1" aria-label="' + escapeHtml(name + ' +1') + '"><img src="' + product.image + '" alt="" width="82" height="96" draggable="false"></button><div class="market-info"><h3>' + nameHtml(product.names) + '</h3><p class="unit-price">' + money(product.price) + '</p></div>' + stepper(product.sku, 0, 'market') + '<strong class="line-total"></strong></article>';
            }).join('');
            list.dataset.rendered = currentLang;
        }
        Object.values(catalog).forEach((product) => {
            const row = list.querySelector('[data-market-row="' + product.sku + '"]');
            if (!row) return;
            const quantity = cart[product.sku] || 0;
            row.classList.toggle('is-selected', quantity > 0);
            const input = row.querySelector('[data-shop-quantity]');
            if (input && Number(input.value) !== quantity) input.value = quantity;
            const minus = row.querySelector('.shop-stepper [data-step="-1"]');
            if (minus) minus.disabled = quantity === 0;
            row.querySelector('.line-total').textContent = quantity ? money(product.price * quantity) : '';
        });
        root.querySelectorAll('[data-market-items]').forEach((node) => { node.textContent = String(count()); });
        root.querySelectorAll('[data-market-total]').forEach((node) => { node.textContent = money(total()); });
    }

    function feedback(root, message, kind) {
        const node = root.querySelector('[data-feedback]');
        if (!node) return;
        node.className = 'shop-feedback ' + (kind || '');
        node.textContent = message;
        node.hidden = !message;
    }

    function receipt(root, result, lines) {
        const node = root.querySelector('[data-receipt]');
        if (!node) return;
        const serverTotal = Number(result?.total);
        const shownTotal = Number.isFinite(serverTotal) ? serverTotal : lines.reduce((sum, line) => sum + line.lineTotal, 0);
        const ref = result?.confirmationRef || '-';
        node.innerHTML = '<div class="receipt-brand"><img class="receipt-logo" src="assets/brand/logo-h-ivory.svg" alt="Vorollumina 流光"></div><div class="receipt-content"><div class="receipt-heading"><div><p class="eyebrow">' + escapeHtml(copy('receiptTitle')) + '</p><h2>' + escapeHtml(copy('receiptNote')) + '</h2></div><div class="receipt-ref"><span>' + escapeHtml(copy('reference')) + '</span><strong>' + escapeHtml(ref) + '</strong></div></div><p class="receipt-status">' + escapeHtml(copy('receiptStatus')) + '</p><table><thead><tr><th>' + escapeHtml(copy('product')) + '</th><th>' + escapeHtml(copy('quantity')) + '</th><th>' + escapeHtml(copy('amount')) + '</th></tr></thead><tbody>' + lines.map((line) => '<tr><td><strong>' + escapeHtml(line.name) + '</strong><small>' + line.sku + ' · ' + money(line.price) + '</small></td><td>' + line.quantity + '</td><td>' + money(line.lineTotal) + '</td></tr>').join('') + '</tbody></table><div class="receipt-total"><span>' + escapeHtml(copy('serverTotal')) + '</span><strong>' + money(shownTotal) + '</strong></div><p class="receipt-message"><strong>' + escapeHtml(copy('noPayment')) + '</strong>' + escapeHtml(result?.message || copy('receiptMessage')) + '</p><div class="receipt-actions"><button type="button" class="secondary-button" data-print-receipt>' + escapeHtml(copy('print')) + '</button><button type="button" class="secondary-button" data-next-customer>' + escapeHtml(copy('nextCustomer')) + '</button></div></div>';
        node.hidden = false;
        node.querySelector('[data-print-receipt]')?.addEventListener('click', () => window.print());
        if (!isMarketPage()) node.querySelector('[data-next-customer]')?.remove();
        node.querySelector('[data-next-customer]')?.addEventListener('click', () => {
            receiptState = null;
            pendingIdempotencyKey = null;
            pendingFingerprint = '';
            root.querySelector('[data-shop-checkout]')?.reset();
            root.querySelector('.counter-options')?.removeAttribute('open');
            clear();
            node.hidden = true;
            renderAll(root);
            const firstProduct = root.querySelector('[data-market-row] [data-shop-quantity]') || root.querySelector('[data-cart-empty] a');
            firstProduct?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            firstProduct?.focus({ preventScroll: true });
        });
    }

    async function submit(root, form) {
        if (submitting) return;
        const lines = getLines();
        if (!lines.length) { feedback(root, copy('noProducts'), 'is-error'); return; }
        const data = new FormData(form);
        const contactName = String(data.get('contactName') || '').trim();
        const email = String(data.get('email') || '').trim();
        const phone = String(data.get('phone') || '').trim();
        const pickupPreference = String(data.get('pickupPreference') || 'confirm-later');
        const marketOrder = currentPage() === 'market';
        if (!contactName || !phone || (!marketOrder && !email)) { feedback(root, copy('required'), 'is-error'); return; }
        submitting = true;
        const button = form.querySelector('[type="submit"]');
        if (button) { button.disabled = true; setCopy(button, 'sending'); }
        const apiBase = String(document.body.dataset.apiBase || window.VoroShopConfig?.apiBase || '').replace(/\/$/, '');
        const payload = {
            lang: currentLang,
            kind: 'individual',
            contactName,
            email,
            phone,
            pickupPreference,
            notes: String(data.get('notes') || '').trim(),
            products: lines.map((line) => ({ sku: line.sku, quantity: line.quantity })),
            ...(marketOrder ? { channel: 'market' } : {}),
        };
        const fingerprint = JSON.stringify(payload);
        if (fingerprint !== pendingFingerprint || !pendingIdempotencyKey) {
            pendingFingerprint = fingerprint;
            pendingIdempotencyKey = newIdempotencyKey();
        }
        try {
            const response = await fetch(apiBase + '/api/order-requests', {
                method: 'POST',
                headers: { 'content-type': 'application/json', 'accept-language': currentLang === 'zh' ? 'zh-HK' : currentLang === 'bi' ? 'zh-HK,en-HK' : currentLang + '-' + currentLang.toUpperCase() },
                body: JSON.stringify({ ...payload, idempotencyKey: pendingIdempotencyKey }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(result.error || copy('networkError'));
            receiptState = { result, lines };
            clear();
            pendingIdempotencyKey = null;
            pendingFingerprint = '';
            form.reset();
            if (marketOrder) requestAnimationFrame(() => form.querySelector('[name="contactName"]')?.focus({ preventScroll: true }));
            renderAll(root);
            receipt(root, result, lines);
            feedback(root, '', '');
            root.querySelector('[data-receipt]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } catch (error) {
            feedback(root, error?.message || copy('networkError'), 'is-error');
        } finally {
            submitting = false;
            if (button) { button.disabled = false; setCopy(button, 'submit'); }
        }
    }

    function setLanguage(next) {
        currentLang = normalizeLang(next);
        const url = new URL(window.location.href);
        url.searchParams.set('lang', currentLang);
        window.history.replaceState({}, '', url);
        const root = document;
        localize(root);
        updateHeader(root);
        renderAll(root);
        if (receiptState) receipt(root, receiptState.result, receiptState.lines);
    }

    function renderAll(root) {
        localize(root);
        updateHeader(root);
        if (currentPage() === 'basket') renderBasket(root);
        if (currentPage() === 'market') renderMarket(root);
    }

    function bind(root) {
        root.addEventListener('click', (event) => {
            const target = event.target.closest('button, a');
            if (!target) return;
            const addSku = target.dataset.cartAdd;
            if (addSku) {
                event.preventDefault();
                add(addSku, target.dataset.cartQty || 1);
                feedback(root, copy('saved'), 'is-success');
                renderAll(root);
                return;
            }
            const stepSku = target.dataset.stepSku;
            if (stepSku) {
                event.preventDefault();
                setQuantity(stepSku, (cart[stepSku] || 0) + Number(target.dataset.step || 0));
                renderAll(root);
                return;
            }
            const removeSku = target.dataset.cartRemove;
            if (removeSku) {
                event.preventDefault();
                remove(removeSku);
                renderAll(root);
                return;
            }
            if (target.matches('[data-cart-clear]')) {
                event.preventDefault();
                clear();
                receiptState = null;
                const receiptNode = root.querySelector('[data-receipt]');
                if (receiptNode) receiptNode.hidden = true;
                renderAll(root);
            }
        });
        root.addEventListener('change', (event) => {
            const target = event.target;
            if (target.matches('[data-shop-quantity]')) {
                setQuantity(target.dataset.shopQuantity, target.value);
                renderAll(root);
                return;
            }
            if (target.matches('[data-language]')) { setLanguage(target.value); return; }
        });
        root.addEventListener('submit', (event) => {
            const form = event.target;
            if (!form.matches('[data-shop-checkout]')) return;
            event.preventDefault();
            submit(root, form);
        });
        window.addEventListener(CART_EVENT, () => renderAll(root));
        window.addEventListener('storage', (event) => {
            if (event.key !== activeStorageKey()) return;
            cart = readCart();
            renderAll(root);
        });
    }

    function boot() {
        // The public collection/product pages also load this file for VoroCart
        // add/count calls.  Only the dedicated order pages may consume query
        // additions or attach checkout listeners.
        if (!['basket', 'market'].includes(currentPage())) return;
        currentLang = queryLanguage();
        applyQueryAdd();
        const root = document;
        bind(root);
        renderAll(root);
    }

    const copyDataPlaceholder = {
        zh: {
            optionalDetails: '電郵、送貨或備註（選填）', counterIntro: '市集自取只需填姓名同電話。',
            marketTitle: '「尋香・拾味」聖誕市集', marketIntro: '逐款揀選，再一次送出取貨或運送要求。數量可在此頁快速調整。', marketEvent: '5/12 12:00 至 20:00 · 6/12 13:00 至 20:00 · 康山浸信會，香港北角和富道 104 號', nextCustomer: '下一位客人',
            language: '語言', collection: '系列', marketNav: '市集', market: '市集快訂', basket: '購物車', basketTitle: '把幾款流光放在一起', basketIntro: '一次整理多款，再送出一張訂購要求。未付款，真人會逐項確認。', browse: '繼續揀款', clear: '清空', product: '款式', quantity: '數量', amount: '金額', remove: '移除', unit: '件', subtotal: '參考合計', serverTotal: '伺服器確認合計', emptyTitle: '購物車仍然是空的', emptyText: '先到系列揀一款，再回來送出要求。', emptyAction: '開啟市集頁', contactTitle: '留下聯絡方法', contactIntro: '只用於處理這次要求。存貨、取貨及運送會另行確認。', name: '聯絡人姓名', namePlaceholder: '例如：陳小姐', email: '電郵', emailPlaceholder: 'you@example.com', phone: '電話', phonePlaceholder: '+852 6123 4567', pickup: '安排偏好', confirmLater: '稍後一起確認', pickupOnly: '市集自取', shipping: '運送', notes: '備註', notesPlaceholder: '取貨日期、送給誰或其他需要我們知道的事', submit: '送出訂購要求', sending: '傳送中', required: '請完成必填欄位。', noProducts: '請先選擇至少一款產品。', networkError: '暫時未能傳送，請稍後再試。', reference: '預留編號', receiptTitle: '訂購要求已收到', receiptNote: '這是一張私人禮物式確認單。', receiptStatus: '待人手確認・未收款', receiptMessage: '我們會再確認存貨、取貨及運送安排。這不是付款或交貨承諾。', print: '列印確認單', saved: '已加入購物車', priceNote: '價格以伺服器回覆為準，現時只作參考。', marketBack: '回到市集', basketBack: '查看購物車', selected: '已選', allProducts: '五款流光', noPayment: '未付款',
        },
        en: {
            optionalDetails: 'Email, delivery or notes (optional)', counterIntro: 'For market pickup, enter your name and phone number.',
            marketTitle: 'Christmas market order desk', marketIntro: 'Choose pieces one by one, then send one pickup or shipping request. Adjust quantities here.', marketEvent: '5 Dec · 12:00 to 20:00; 6 Dec · 13:00 to 20:00 · 康山浸信會, 104 Wharf Road, North Point', nextCustomer: 'Next customer',
            language: 'Language', collection: 'Collection', marketNav: 'Market', market: 'Market order', basket: 'Bag', basketTitle: 'Bring a few lights together', basketIntro: 'Arrange several pieces in one request. No payment is taken. A person confirms each detail.', browse: 'Keep browsing', clear: 'Clear', product: 'Piece', quantity: 'Quantity', amount: 'Amount', remove: 'Remove', unit: 'items', subtotal: 'Reference total', serverTotal: 'Server confirmed total', emptyTitle: 'Your bag is empty', emptyText: 'Choose a piece from the collection, then come back to send your request.', emptyAction: 'Open market page', contactTitle: 'Leave a contact', contactIntro: 'Used only for this request. Stock, pickup and shipping are confirmed separately.', name: 'Contact name', namePlaceholder: 'For example, Mei Chan', email: 'Email', emailPlaceholder: 'you@example.com', phone: 'Phone', phonePlaceholder: '+852 6123 4567', pickup: 'Arrangement', confirmLater: 'Confirm together later', pickupOnly: 'Pickup at market', shipping: 'Shipping', notes: 'Notes', notesPlaceholder: 'Pickup date, gift recipient or anything we should know', submit: 'Send order request', sending: 'Sending', required: 'Please complete the required fields.', noProducts: 'Choose at least one piece first.', networkError: 'Could not send this request. Please try again.', reference: 'Reservation reference', receiptTitle: 'Order request received', receiptNote: 'A private gift style confirmation note.', receiptStatus: 'Human confirmation pending. No payment taken.', receiptMessage: 'We will confirm stock, pickup and shipping separately. This is not a payment or delivery commitment.', print: 'Print confirmation', saved: 'Added to bag', priceNote: 'Prices are confirmed by the server and are reference figures until then.', marketBack: 'Back to market', basketBack: 'View bag', selected: 'Selected', allProducts: 'Five lights', noPayment: 'No payment',
        },
        ja: {
            optionalDetails: 'メール・配送・備考（任意）', counterIntro: '会場受け取りはお名前と電話番号でお申し込みいただけます。',
            marketTitle: 'クリスマスマーケット注文', marketIntro: '作品を一つずつ選び、受け取りまたは配送の依頼をまとめて送信します。', marketEvent: '12月5日 12:00から20:00; 12月6日 13:00から20:00 · 康山浸信會、香港北角 Wharf Road 104', nextCustomer: '次のお客様',
            language: '言語', collection: 'コレクション', marketNav: 'マーケット', market: 'マーケット注文', basket: 'バッグ', basketTitle: 'いくつかの光をまとめる', basketIntro: '複数の作品を一つの依頼にまとめます。支払いは発生せず、担当者が内容を確認します。', browse: '作品を選び続ける', clear: 'クリア', product: '作品', quantity: '数量', amount: '金額', remove: '削除', unit: '点', subtotal: '参考合計', serverTotal: 'サーバー確認合計', emptyTitle: 'バッグは空です', emptyText: 'コレクションから作品を選んで、こちらで依頼を送信してください。', emptyAction: 'マーケットを開く', contactTitle: '連絡先を残す', contactIntro: '今回の依頼にのみ使用します。在庫、受け取り、配送は別途確認します。', name: 'お名前', namePlaceholder: '例：陳さん', email: 'メール', emailPlaceholder: 'you@example.com', phone: '電話番号', phonePlaceholder: '+852 6123 4567', pickup: '受け取り方法', confirmLater: '後でまとめて確認', pickupOnly: 'マーケットで受け取り', shipping: '配送', notes: '備考', notesPlaceholder: '受け取り日、贈る相手など', submit: '注文依頼を送信', sending: '送信中', required: '必須項目を入力してください。', noProducts: '作品を一つ以上選んでください。', networkError: '送信できませんでした。もう一度お試しください。', reference: '予約番号', receiptTitle: '注文依頼を受け付けました', receiptNote: '個人的な贈り物のような確認メモです。', receiptStatus: '担当者の確認待ち。支払いは未完了です。', receiptMessage: '在庫、受け取り、配送を別途確認します。支払いや配送の確約ではありません。', print: '確認書を印刷', saved: 'バッグに追加しました', priceNote: '価格はサーバー確認前の参考表示です。', marketBack: 'マーケットへ戻る', basketBack: 'バッグを見る', selected: '選択中', allProducts: '五つの光', noPayment: '支払いなし',
        },
        ko: {
            optionalDetails: '이메일·배송·메모 (선택)', counterIntro: '현장 수령은 이름과 전화번호만 입력해 주세요.',
            marketTitle: '크리스마스 마켓 주문', marketIntro: '작품을 하나씩 고른 뒤 수령 또는 배송 요청을 한 번에 보냅니다.', marketEvent: '12월 5일 12:00부터 20:00; 12월 6일 13:00부터 20:00 · 康山浸信會, 홍콩 노스포인트 Wharf Road 104', nextCustomer: '다음 고객',
            language: '언어', collection: '컬렉션', marketNav: '마켓', market: '마켓 주문', basket: '장바구니', basketTitle: '여러 빛을 함께 담기', basketIntro: '여러 작품을 한 번에 요청합니다. 결제는 없으며 담당자가 내용을 확인합니다.', browse: '계속 고르기', clear: '비우기', product: '작품', quantity: '수량', amount: '금액', remove: '삭제', unit: '개', subtotal: '참고 합계', serverTotal: '서버 확인 합계', emptyTitle: '장바구니가 비어 있습니다', emptyText: '컬렉션에서 작품을 고른 뒤 여기에서 요청을 보내 주세요.', emptyAction: '마켓 열기', contactTitle: '연락처 남기기', contactIntro: '이번 요청 처리에만 사용합니다. 재고, 수령 및 배송은 별도로 확인합니다.', name: '연락처 이름', namePlaceholder: '예: 첸 씨', email: '이메일', emailPlaceholder: 'you@example.com', phone: '전화번호', phonePlaceholder: '+852 6123 4567', pickup: '수령 방법', confirmLater: '나중에 함께 확인', pickupOnly: '마켓에서 수령', shipping: '배송', notes: '메모', notesPlaceholder: '수령일, 선물 받을 분 또는 전달할 내용', submit: '주문 요청 보내기', sending: '전송 중', required: '필수 항목을 입력해 주세요.', noProducts: '작품을 하나 이상 선택해 주세요.', networkError: '전송하지 못했습니다. 다시 시도해 주세요.', reference: '예약 번호', receiptTitle: '주문 요청이 접수되었습니다', receiptNote: '개인적인 선물처럼 정리한 확인 메모입니다.', receiptStatus: '담당자 확인 대기 중. 결제하지 않았습니다.', receiptMessage: '재고, 수령 및 배송을 별도로 확인합니다. 결제 또는 배송 확약이 아닙니다.', print: '확인서 인쇄', saved: '장바구니에 담았습니다', priceNote: '가격은 서버 확인 전 참고 금액입니다.', marketBack: '마켓으로 돌아가기', basketBack: '장바구니 보기', selected: '선택됨', allProducts: '다섯 가지 빛', noPayment: '결제 없음',
        },
    };

    /* The dictionary above is copied once into a public read-only-ish hook so
       the page functions can use the same language contract if embedded later. */
    window.VoroShopCopy = copyDataPlaceholder;

    window.VoroCart = Object.freeze({
        get key() { return activeStorageKey(); },
        localKey: STORAGE_KEY,
        marketKey: MARKET_STORAGE_KEY,
        catalog,
        add,
        setQuantity,
        remove,
        clear,
        getCart,
        getLines,
        count,
        total,
        money,
        subscribe(callback) {
            const handler = () => callback(getLines());
            window.addEventListener(CART_EVENT, handler);
            return () => window.removeEventListener(CART_EVENT, handler);
        },
    });

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
})();
