(function () {
    'use strict';

    /*
     * Shared shop contract
     *
     * localStorage key: vorollumina.cart.v1 (basket/product flow)
     * market sessionStorage key: vorollumina.marketCart.v1 (one kiosk/customer session)
     * value: a JSON object whose keys are the nine SKUs (A1, A2, C1, C2, S1, N1–N4) and whose values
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
            sku: 'A1', price: 168, market: 148,
            names: { zh: '報喜・單天使', en: 'Herald · Single Angel', ja: '知らせ・ひとつの天使', ko: '기쁜 소식 · 싱글 엔젤' },
            image: 'assets/cutouts/A1.webp',
        },
        A2: {
            sku: 'A2', price: 268, market: 228,
            names: { zh: '同行・雙天使', en: 'Companions · Twin Angels', ja: 'ふたり・ふたりの天使', ko: '동행자들 · 두 천사' },
            image: 'assets/cutouts/A2.webp',
        },
        C1: {
            sku: 'C1', price: 148, market: 128,
            names: { zh: '靜坐・菱格貓', en: 'Stillness · Lattice Cat', ja: '静けさ・菱格子の猫', ko: '고요 · 격자 고양이' },
            image: 'assets/cutouts/C1.webp',
        },
        C2: {
            sku: 'C2', price: 158, market: 138,
            names: { zh: '回眸・側身貓', en: 'Glance · Turning Cat', ja: '振り返り・振り返る猫', ko: '눈길 · 돌아보는 고양이' },
            image: 'assets/cutouts/C2.webp',
        },
        S1: {
            sku: 'S1', price: 138, market: 118,
            names: { zh: '初雪・雪人', en: 'First Snow · Snowman', ja: '初雪・雪だるま', ko: '첫눈 · 눈사람' },
            image: 'assets/cutouts/S1.webp',
        },
        N1: {
            sku: 'N1', price: 148, market: 128,
            names: { zh: '常青・聖誕樹', en: 'Evergreen · Christmas Tree', ja: '常緑・クリスマスツリー', ko: '상록 · 크리스마스 트리' },
            image: 'assets/cutouts/N1.webp',
        },
        N2: {
            sku: 'N2', price: 168, market: 148,
            names: { zh: '主愛・心形十字架', en: 'His Love · Heart and Cross', ja: '主の愛・ハートと十字架', ko: '주님의 사랑 · 하트와 십자가' },
            image: 'assets/cutouts/N2.webp',
        },
        N3: {
            sku: 'N3', price: 188, market: 168,
            names: { zh: '印記・魚形記號', en: 'Ichthys · Sign of the Fish', ja: 'しるし・魚のしるし', ko: '표징 · 물고기 표시' },
            image: 'assets/cutouts/N3.webp',
        },
        N4: {
            sku: 'N4', price: 198, market: 178,
            names: { zh: '光階・方盒燈', en: 'Steps of Light · Cube Lamp', ja: '光の階段・キューブランプ', ko: '빛의 계단 · 큐브 램프' },
            image: 'assets/cutouts/N4.webp',
        },
    });

    /* Market prices (owner, 2026-12-05): the list and market prices are the ones printed on the stall's price cards and
       offer sign. The market price applies on the market page only, until the end of 6 December (Hong Kong time); the
       order service applies the same rule to requests sent with channel "market". */
    const MARKET_OFFER_UNTIL = Date.parse('2026-12-06T23:59:59+08:00');

    function marketOfferLive() {
        return document.body?.dataset.shopPage === 'market' && Date.now() <= MARKET_OFFER_UNTIL;
    }

    function unitPrice(product) {
        return marketOfferLive() && product.market > 0 && product.market < product.price ? product.market : product.price;
    }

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
            const price = unitPrice(product);
            return { ...product, listPrice: product.price, price, name: localizedName(product.names), quantity, lineTotal: price * quantity };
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
        return normalizeLang(new URLSearchParams(window.location.search).get('lang') || document.documentElement.lang?.slice(0, 2));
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
        root.querySelectorAll('[data-i18n]').forEach((node) => { node.textContent = copy(node.dataset.i18n); });
        root.querySelectorAll('[data-i18n-placeholder]').forEach((node) => { node.setAttribute('placeholder', copy(node.dataset.i18nPlaceholder)); });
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
            linesRoot.innerHTML = lines.map((line) => '<article class="cart-row" data-cart-line="' + line.sku + '"><div class="product-thumb"><img src="' + line.image + '" alt="' + escapeHtml(line.name) + '" width="82" height="96"></div><div class="cart-info"><div class="product-meta"><span>' + line.sku + '</span><span>' + money(line.price) + '</span></div><h3>' + escapeHtml(line.name) + '</h3><button type="button" class="text-button" data-cart-remove="' + line.sku + '">' + escapeHtml(copy('remove')) + '</button></div>' + stepper(line.sku, line.quantity, 'cart') + '<strong class="line-total">' + money(line.lineTotal) + '</strong></article>').join('');
        }
        if (empty) empty.hidden = lines.length > 0;
        if (checkout) checkout.hidden = lines.length === 0;
        root.querySelectorAll('[data-cart-items]').forEach((node) => { node.textContent = String(count()); });
        root.querySelectorAll('[data-cart-subtotal]').forEach((node) => { node.textContent = money(total()); });
    }

    function renderMarket(root) {
        const list = root.querySelector('[data-market-list]');
        if (!list) return;
        list.innerHTML = Object.values(catalog).map((product) => {
            const quantity = cart[product.sku] || 0;
            const name = localizedName(product.names);
            const price = unitPrice(product);
            return '<article class="market-row ' + (quantity ? 'is-selected' : '') + '" data-market-row="' + product.sku + '"><div class="product-thumb"><img src="' + product.image + '" alt="' + escapeHtml(name) + '" width="82" height="96"></div><div class="market-info"><div class="product-meta"><span>' + product.sku + '</span><span>' + (price < product.price ? '<s>' + money(product.price) + '</s> <b class="offer-price">' + money(price) + '</b>' : money(price)) + '</span></div><h3>' + escapeHtml(name) + '</h3></div>' + stepper(product.sku, quantity, 'market') + '<strong class="line-total">' + money(price * quantity) + '</strong></article>';
        }).join('');
        root.querySelectorAll('[data-offer-note]').forEach((node) => { node.hidden = !marketOfferLive(); });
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
        // The server stores only pickup / shipping / confirm-later, so the exact choice travels in the notes for the owner.
        const arrangeChoice = form.querySelector('[name="pickupPreference"]')?.selectedOptions?.[0]?.dataset.arrange || '';
        const arrangeTag = arrangeChoice ? '【' + arrangeChoice + '】' : '';
        if (!contactName || !phone || (!marketOrder && !email)) { feedback(root, copy('required'), 'is-error'); return; }
        let notes = arrangeTag + String(data.get('notes') || '').trim();
        if (form.id === 'basket-checkout') {
            const destination = String(data.get('destination') || '').trim();
            const tender = { cash: '現金', payme: 'PayMe', fps: '轉數快' }[data.get('payment')];
            const reach = { whatsapp: 'WhatsApp', call: '致電', email: '電郵' }[data.get('reach')];
            if (!form.reportValidity()) return;
            if (!arrangeTag || !destination || !tender || !reach) {
                feedback(root, copy('required'), 'is-error');
                if (!destination) form.elements.destination.focus();
                return;
            }
            notes = [
                arrangeTag + destination, '付款方式：' + tender, '聯絡方式：' + reach,
                data.get('preferredDate') && '希望收貨日期：' + data.get('preferredDate'),
                String(data.get('notes') || '').trim(),
            ].filter(Boolean).join('\n');
        }
        submitting = true;
        const button = form.querySelector('[type="submit"]');
        if (button) { button.disabled = true; button.textContent = copy('sending'); }
        const apiBase = String(document.body.dataset.apiBase || window.VoroShopConfig?.apiBase || '').replace(/\/$/, '');
        const payload = {
            lang: currentLang,
            kind: 'individual',
            contactName,
            email,
            phone,
            pickupPreference,
            ...(form.id === 'basket-checkout' ? { deliveryDestination: String(data.get('destination') || '').trim() } : {}),
            notes,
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
            if (button) { button.disabled = false; button.textContent = copy('submit'); }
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
            chooseDelivery: "請選擇收貨方式",
            destination: "順豐地址或交收港鐵站",
            preferredDate: "希望收貨日期（選填）",
            reach: "聯絡方式",
            callUs: "致電",
            tender: "付款方式",
            chooseTender: "請選擇付款方式",
            cashTender: "現金",
            fpsTender: "轉數快",

            optionalDetails: '電郵、送貨或備註（選填）', counterIntro: '市集自取只需填姓名同電話。如需順豐寄送或港鐵站交收，請在下方「安排偏好」選擇。香港本地順豐買滿兩件包郵；只買一件的運費，以及交收地點、時間，會另行確認。',
            marketTitle: '「尋香・拾味」聖誕市集', marketIntro: '逐款揀選，再一次送出取貨或運送要求。數量可在此頁快速調整。', marketEvent: '5/12 12:00 至 20:00 · 6/12 13:00 至 20:00 · 康山浸信會，香港北角和富道 104 號', nextCustomer: '下一位客人',
            language: '語言', market: '市集快訂', basket: '購物籃', basketTitle: '把幾款流光放在一起', basketIntro: '一次整理多款，再送出一張訂購要求。未付款，真人會逐項確認。', browse: '繼續揀款', clear: '清空', product: '款式', quantity: '數量', amount: '金額', remove: '移除', unit: '件', subtotal: '參考合計', serverTotal: '伺服器確認合計', emptyTitle: '購物籃仍然是空的', emptyText: '先到市集頁揀一款，或從展廳的訂購連結加入。', emptyAction: '開啟市集頁', contactTitle: '留下聯絡方法', contactIntro: '只用於處理這次要求。全部款式均為預訂，可選順豐寄送或港鐵站交收。香港本地順豐買滿兩件包郵；只買一件的運費，以及交收地點、時間，會另行確認。', name: '聯絡人姓名', namePlaceholder: '例如：陳小姐', email: '電郵', emailPlaceholder: 'you@example.com', phone: '電話', phonePlaceholder: '+852 6123 4567', pickup: '安排偏好', confirmLater: '稍後一起確認', pickupOnly: '市集自取', shipping: '順豐寄送（買滿兩件包郵）', mtrMeet: '港鐵站交收', notes: '備註', notesPlaceholder: '取貨日期、送給誰或其他需要我們知道的事', submit: '送出訂購要求', sending: '傳送中', required: '請完成必填欄位。', noProducts: '請先選擇至少一款產品。', networkError: '暫時未能傳送，請稍後再試。', reference: '預留編號', receiptTitle: '訂購要求已收到', receiptNote: '這是一張私人禮物式確認單。', receiptStatus: '待人手確認・未收款', receiptMessage: '我們會再確認存貨、取貨及運送安排。這不是付款或交貨承諾。', print: '列印確認單', saved: '已加入購物籃', priceNote: '價格以伺服器回覆為準，現時只作參考。', marketBack: '回到市集', basketBack: '查看購物籃', selected: '已選', allProducts: '九款流光', offerNote: '市集兩日限定優惠價：12 月 5 至 6 日預訂適用，每盞已包禮盒、掛牌及祝福卡。', noPayment: '未付款',
        },
        en: {
            chooseDelivery: "Choose delivery",
            destination: "SF delivery address or MTR station",
            preferredDate: "Preferred date (optional)",
            reach: "Contact method",
            callUs: "Phone call",
            tender: "Payment method",
            chooseTender: "Choose payment method",
            cashTender: "Cash",
            fpsTender: "FPS",

            optionalDetails: 'Email, delivery or notes (optional)', counterIntro: 'For market pickup, enter your name and phone number. For SF Express delivery or a meet-up at an MTR station, choose it under Arrangement below. SF Express delivery within Hong Kong is free when you order two or more pieces; the fee for a single piece, and the meeting place and time, are confirmed separately.',
            marketTitle: 'Christmas market order desk', marketIntro: 'Choose pieces one by one, then send one pickup or shipping request. Adjust quantities here.', marketEvent: '5 Dec · 12:00 to 20:00; 6 Dec · 13:00 to 20:00 · 康山浸信會, 104 Wharf Road, North Point', nextCustomer: 'Next customer',
            language: 'Language', market: 'Market order', basket: 'Basket', basketTitle: 'Bring a few lights together', basketIntro: 'Arrange several pieces in one request. No payment is taken. A person confirms each detail.', browse: 'Keep browsing', clear: 'Clear', product: 'Piece', quantity: 'Quantity', amount: 'Amount', remove: 'Remove', unit: 'items', subtotal: 'Reference total', serverTotal: 'Server confirmed total', emptyTitle: 'Your basket is empty', emptyText: 'Choose a piece from the market page, or use an order link from the gallery.', emptyAction: 'Open market page', contactTitle: 'Leave a contact', contactIntro: 'Used only for this request. Every lamp is made to order; choose SF Express delivery or a meet-up at an MTR station. SF Express delivery within Hong Kong is free when you order two or more pieces; the fee for a single piece, and the meeting place and time, are confirmed separately.', name: 'Contact name', namePlaceholder: 'For example, Mei Chan', email: 'Email', emailPlaceholder: 'you@example.com', phone: 'Phone', phonePlaceholder: '+852 6123 4567', pickup: 'Arrangement', confirmLater: 'Confirm together later', pickupOnly: 'Pickup at market', shipping: 'SF Express delivery (free for 2 or more pieces)', mtrMeet: 'Meet at an MTR station', notes: 'Notes', notesPlaceholder: 'Pickup date, gift recipient or anything we should know', submit: 'Send order request', sending: 'Sending', required: 'Please complete the required fields.', noProducts: 'Choose at least one piece first.', networkError: 'Could not send this request. Please try again.', reference: 'Reservation reference', receiptTitle: 'Order request received', receiptNote: 'A private gift style confirmation note.', receiptStatus: 'Human confirmation pending. No payment taken.', receiptMessage: 'We will confirm stock, pickup and shipping separately. This is not a payment or delivery commitment.', print: 'Print confirmation', saved: 'Added to basket', priceNote: 'Prices are confirmed by the server and are reference figures until then.', marketBack: 'Back to market', basketBack: 'View basket', selected: 'Selected', allProducts: 'Nine lights', offerNote: 'Market price for these two days only: orders placed on 5–6 December. Gift box, tag and blessing card included with every lamp.', noPayment: 'No payment',
        },
        ja: {
            chooseDelivery: "受取方法を選択",
            destination: "配送先住所または待ち合わせのMTR駅",
            preferredDate: "希望日（任意）",
            reach: "連絡方法",
            callUs: "電話",
            tender: "支払方法",
            chooseTender: "支払方法を選択",
            cashTender: "現金",
            fpsTender: "FPS",

            optionalDetails: 'メール・配送・備考（任意）', counterIntro: '会場受け取りはお名前と電話番号でお申し込みいただけます。SF Express（順豐）配送またはMTR駅での受け渡しをご希望の場合は、下の「受け取り方法」でお選びください。香港内のSF Express配送は2点以上のご注文で送料無料です。1点のみの送料、受け渡し場所と時間は別途確認します。',
            marketTitle: 'クリスマスマーケット注文', marketIntro: '作品を一つずつ選び、受け取りまたは配送の依頼をまとめて送信します。', marketEvent: '12月5日 12:00から20:00; 12月6日 13:00から20:00 · 康山浸信會、香港北角 Wharf Road 104', nextCustomer: '次のお客様',
            language: '言語', market: 'マーケット注文', basket: 'バスケット', basketTitle: 'いくつかの光をまとめる', basketIntro: '複数の作品を一つの依頼にまとめます。支払いは発生せず、担当者が内容を確認します。', browse: '作品を選び続ける', clear: 'クリア', product: '作品', quantity: '数量', amount: '金額', remove: '削除', unit: '点', subtotal: '参考合計', serverTotal: 'サーバー確認合計', emptyTitle: 'バスケットは空です', emptyText: 'マーケットから作品を選ぶか、ギャラリーの注文リンクから追加してください。', emptyAction: 'マーケットを開く', contactTitle: '連絡先を残す', contactIntro: '今回の依頼にのみ使用します。すべて受注制作です。SF Express（順豐）配送またはMTR駅での受け渡しから選べます。香港内のSF Express配送は2点以上のご注文で送料無料です。1点のみの送料、受け渡し場所と時間は別途確認します。', name: 'お名前', namePlaceholder: '例：陳さん', email: 'メール', emailPlaceholder: 'you@example.com', phone: '電話番号', phonePlaceholder: '+852 6123 4567', pickup: '受け取り方法', confirmLater: '後でまとめて確認', pickupOnly: 'マーケットで受け取り', shipping: 'SF Express（順豐）配送（2点以上で送料無料）', mtrMeet: 'MTR駅で受け渡し', notes: '備考', notesPlaceholder: '受け取り日、贈る相手など', submit: '注文依頼を送信', sending: '送信中', required: '必須項目を入力してください。', noProducts: '作品を一つ以上選んでください。', networkError: '送信できませんでした。もう一度お試しください。', reference: '予約番号', receiptTitle: '注文依頼を受け付けました', receiptNote: '個人的な贈り物のような確認メモです。', receiptStatus: '担当者の確認待ち。支払いは未完了です。', receiptMessage: '在庫、受け取り、配送を別途確認します。支払いや配送の確約ではありません。', print: '確認書を印刷', saved: 'バスケットに追加しました', priceNote: '価格はサーバー確認前の参考表示です。', marketBack: 'マーケットへ戻る', basketBack: 'バスケットを見る', selected: '選択中', allProducts: '九つの光', offerNote: 'マーケット2日間限定価格：12月5日・6日のご予約に適用。ギフトボックス、タグ、祝福カード付き。', noPayment: '支払いなし',
        },
        ko: {
            chooseDelivery: "수령 방법 선택",
            destination: "배송 주소 또는 MTR 역",
            preferredDate: "희망 날짜 (선택)",
            reach: "연락 방법",
            callUs: "전화",
            tender: "결제 수단",
            chooseTender: "결제 수단 선택",
            cashTender: "현금",
            fpsTender: "FPS",

            optionalDetails: '이메일·배송·메모 (선택)', counterIntro: '현장 수령은 이름과 전화번호만 입력해 주세요. SF Express(順豐) 배송이나 MTR역 전달을 원하시면 아래 「수령 방법」에서 선택해 주세요. 홍콩 내 SF Express 배송은 2점 이상 주문 시 무료입니다. 1점만 주문할 때의 배송비, 전달 장소와 시간은 별도로 확인합니다.',
            marketTitle: '크리스마스 마켓 주문', marketIntro: '작품을 하나씩 고른 뒤 수령 또는 배송 요청을 한 번에 보냅니다.', marketEvent: '12월 5일 12:00부터 20:00; 12월 6일 13:00부터 20:00 · 康山浸信會, 홍콩 노스포인트 Wharf Road 104', nextCustomer: '다음 고객',
            language: '언어', market: '마켓 주문', basket: '바구니', basketTitle: '여러 빛을 함께 담기', basketIntro: '여러 작품을 한 번에 요청합니다. 결제는 없으며 담당자가 내용을 확인합니다.', browse: '계속 고르기', clear: '비우기', product: '작품', quantity: '수량', amount: '금액', remove: '삭제', unit: '개', subtotal: '참고 합계', serverTotal: '서버 확인 합계', emptyTitle: '바구니가 비어 있습니다', emptyText: '마켓에서 작품을 고르거나 갤러리 주문 링크로 추가해 주세요.', emptyAction: '마켓 열기', contactTitle: '연락처 남기기', contactIntro: '이번 요청 처리에만 사용합니다. 모든 제품은 주문 제작입니다. SF Express(順豐) 배송 또는 MTR역 전달 중에서 선택할 수 있습니다. 홍콩 내 SF Express 배송은 2점 이상 주문 시 무료입니다. 1점만 주문할 때의 배송비, 전달 장소와 시간은 별도로 확인합니다.', name: '연락처 이름', namePlaceholder: '예: 첸 씨', email: '이메일', emailPlaceholder: 'you@example.com', phone: '전화번호', phonePlaceholder: '+852 6123 4567', pickup: '수령 방법', confirmLater: '나중에 함께 확인', pickupOnly: '마켓에서 수령', shipping: 'SF Express(順豐) 배송 (2점 이상 무료)', mtrMeet: 'MTR역에서 전달', notes: '메모', notesPlaceholder: '수령일, 선물 받을 분 또는 전달할 내용', submit: '주문 요청 보내기', sending: '전송 중', required: '필수 항목을 입력해 주세요.', noProducts: '작품을 하나 이상 선택해 주세요.', networkError: '전송하지 못했습니다. 다시 시도해 주세요.', reference: '예약 번호', receiptTitle: '주문 요청이 접수되었습니다', receiptNote: '개인적인 선물처럼 정리한 확인 메모입니다.', receiptStatus: '담당자 확인 대기 중. 결제하지 않았습니다.', receiptMessage: '재고, 수령 및 배송을 별도로 확인합니다. 결제 또는 배송 확약이 아닙니다.', print: '확인서 인쇄', saved: '바구니에 추가했습니다', priceNote: '가격은 서버 확인 전 참고 금액입니다.', marketBack: '마켓으로 돌아가기', basketBack: '바구니 보기', selected: '선택됨', allProducts: '아홉 가지 빛', offerNote: '마켓 이틀 한정 가격: 12월 5–6일 예약에 적용. 선물 상자, 태그, 축복 카드 포함.', noPayment: '결제 없음',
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
