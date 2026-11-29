/* Vorollumina 流光 · Campaign library
   由 assets/campaign/library.json 讀入各組檔案，逐組排成一章。
   圖和片掛成一行（按 meta 內的像素尺寸預留比例），其他檔案整行列出；每件都有查看和下載。
   語言 ?lang=zh|en|ja|ko，另有 bi（中英對照）。本頁不顯示任何下載或發貨狀態。 */
(function () {
  'use strict';
  var D = document, R = D.documentElement;
  var LANGS = ['zh', 'en', 'ja', 'ko'];
  var HTML_LANG = { zh: 'zh-Hant', en: 'en', ja: 'ja', ko: 'ko' };
  var W = {
    title: ['宣傳素材庫', 'Campaign library', 'キャンペーン\u200B素材集', '캠페인 자료집'],
    summary: [
      '為流光準備的宣傳物料都存放在這裡。每一件都可以在本頁查看，或直接下載原檔。',
      'Everything prepared for Vorollumina is filed here. View each piece on this page, or download the file itself.',
      'Vorollumina のために用意した素材をここにまとめました。各素材はこのページで確認でき、ファイルをそのままダウンロードできます。',
      'Vorollumina를 위해 준비한 자료를 이곳에 모았습니다. 각 자료는 이 페이지에서 확인하거나 파일을 바로 내려받을 수 있습니다.'
    ],
    browse: ['瀏覽檔案', 'Browse the files', 'ファイルを見る', '파일 보기'],
    back: ['返回展廳：包裝', 'Back to the gallery: packaging', 'ギャラリーのパッケージ紹介へ戻る', '갤러리의 패키지 소개로 돌아가기'],
    art: [
      '紙品陳列構想：棉繩吊牌、祝福卡、摺卡與牛皮紙托。',
      'Styling study of the paper suite: cord hangtag, blessing card, folded note and kraft cradle.',
      'ペーパーアイテムのスタイリング案：コード付きタグ、メッセージカード、二つ折りカード、クラフト紙の台座。',
      '종이 소품 연출 시안: 끈 달린 태그, 축복 카드, 접이식 카드, 크라프트 받침.'
    ],
    skip: ['跳到檔案', 'Skip to the files', 'ファイル一覧へ移動', '파일 목록으로 건너뛰기'],
    contents: ['目錄', 'Contents', '目次', '목차'],
    view: ['查看', 'View', '表示', '보기'],
    download: ['下載', 'Download', 'ダウンロード', '다운로드'],
    read: ['在此閱讀', 'Read here', 'ここで読む', '여기서 읽기'],
    captions: ['字幕檔', 'Caption files', '字幕ファイル', '자막 파일'],
    loading: ['正在讀取檔案目錄…', 'Loading the file list…', 'ファイル一覧を読み込んでいます…', '파일 목록을 불러오는 중…'],
    error: ['檔案目錄暫時未能載入，請重新整理。', 'The file list could not be loaded. Please refresh.', 'ファイル一覧を読み込めませんでした。再読み込みしてください。', '파일 목록을 불러오지 못했습니다. 새로고침해 주세요.'],
    empty: ['目錄暫時沒有檔案。', 'No files are listed yet.', 'まだファイルがありません。', '아직 등록된 파일이 없습니다.'],
    unread: ['這個檔案未能在此顯示，請用「查看」或「下載」。', 'This file could not be shown here. Use View or Download.', 'ここでは表示できません。「表示」または「ダウンロード」をご利用ください。', '여기에서는 표시할 수 없습니다. 보기 또는 다운로드를 이용해 주세요.'],
    newtab: ['（另開分頁）', ' (opens in a new tab)', '（新しいタブで開きます）', ' (새 탭에서 열림)']
  };
  var COUNT = {
    zh: function (n) { return n + ' 個檔案'; },
    en: function (n) { return n + (n === 1 ? ' file' : ' files'); },
    ja: function (n) { return n + ' 点'; },
    ko: function (n) { return n + '개 파일'; }
  };

  function $(id) { return D.getElementById(id); }
  function el(tag, cls, text) { var e = D.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* ---------- 語言 ---------- */
  var params = new URLSearchParams(location.search), lang = params.get('lang') || store('voro-campaign-lang');
  if (LANGS.indexOf(lang) < 0 && lang !== 'bi') {
    var nav = (navigator.language || '').toLowerCase();
    lang = /^zh/.test(nav) ? 'zh' : /^ja/.test(nav) ? 'ja' : /^ko/.test(nav) ? 'ko' : 'en';
  }
  function base() { return lang === 'bi' ? 'zh' : lang; }
  function word(key, l) { return W[key][LANGS.indexOf(l || base())]; }
  function pick(obj, l) { return obj ? (obj[l || base()] || obj.en || obj.zh || '') : ''; }
  /* 把一段字放進元素；對照模式下，英文另起一行排在中文下面 */
  function put(node, zhText, enText, inline) {
    node.textContent = zhText;
    if (lang === 'bi' && enText && enText !== zhText) {
      var s = el('span', inline ? 'pair inline-pair' : 'pair', enText);
      s.lang = 'en';
      node.appendChild(s);
    }
    return node;
  }
  function putWord(node, key, inline) { return put(node, word(key), lang === 'bi' ? word(key, 'en') : '', inline); }
  function putTitle(node, obj, inline) { return put(node, pick(obj), lang === 'bi' ? pick(obj, 'en') : '', inline); }
  function plain(key) { return lang === 'bi' ? word(key) + ' ' + word(key, 'en') : word(key); }

  /* ---------- 檔案 ---------- */
  function safe(href) { return typeof href === 'string' && href && !/^\s*([a-z][a-z0-9+.-]*:|\/\/)/i.test(href); }
  function ext(href) { var m = /\.([a-z0-9]{1,5})(?:[?#].*)?$/i.exec(href || ''); return m ? m[1].toUpperCase() : ''; }
  function ratio(item) {
    var m = /(\d{3,5})\s*[×x]\s*(\d{3,5})/i.exec(item.meta || '');
    return m ? Number(m[1]) / Number(m[2]) : 0;
  }
  function actions(item, canView) {
    var box = el('p', 'acts'), name = pick(item.title);
    if (canView) {
      var v = el('a', 'vw', plain('view'));
      v.href = item.href; v.target = '_blank'; v.rel = 'noopener';
      v.setAttribute('aria-label', word('view') + ' · ' + name + word('newtab'));
      box.appendChild(v);
    }
    var d = el('a', 'dl', plain('download') + ' ↓');
    d.href = item.href; d.setAttribute('download', '');
    d.setAttribute('aria-label', word('download') + ' · ' + name);
    box.appendChild(d);
    return box;
  }

  function figure(item, solo) {
    var fig = el('figure'), ar = ratio(item), cap = el('figcaption'), name = pick(item.title);
    if (item.kind === 'video') {
      if (!ar) ar = 9 / 16;
      var frame = el('div', 'frame is-video'), v = el('video');
      v.controls = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'none';
      if (safe(item.poster)) v.poster = item.poster;
      v.setAttribute('aria-label', name);
      v.src = item.href;
      (item.tracks || []).forEach(function (t) {
        if (!safe(t.src)) return;
        var tr = el('track');
        tr.kind = 'subtitles'; tr.srclang = HTML_LANG[t.lang] || t.lang; tr.label = t.label || t.lang; tr.src = t.src;
        if (t.lang === base()) tr.default = true;
        v.appendChild(tr);
      });
      frame.appendChild(v); fig.appendChild(frame);
    } else {
      var a = el('a', 'frame'), img = el('img');
      a.href = item.href; a.target = '_blank'; a.rel = 'noopener';
      a.setAttribute('aria-label', word('view') + ' · ' + name + word('newtab'));
      img.loading = solo ? 'eager' : 'lazy'; img.decoding = 'async'; img.alt = name; img.src = item.href;
      if (!ar) img.addEventListener('load', function () {
        if (!img.naturalHeight) return;
        var r = img.naturalWidth / img.naturalHeight;
        fig.style.setProperty('--ar', r.toFixed(4));
        fig.classList.toggle('is-wide-item', r >= 1.4);
      });
      a.appendChild(img); fig.appendChild(a);
    }
    fig.style.setProperty('--ar', (ar || 1).toFixed(4));
    if (ar >= 1.4) fig.classList.add('is-wide-item');
    cap.appendChild(putTitle(el('p', 'cap-t'), item.title));
    if (item.meta) cap.appendChild(el('p', 'meta', item.meta));
    cap.appendChild(actions(item, item.kind !== 'video'));
    if (item.kind === 'video' && item.tracks && item.tracks.length) {
      var note = el('p', 'cap-note', plain('captions'));
      item.tracks.forEach(function (t) {
        if (!safe(t.src)) return;
        var l = el('a', '', t.label || t.lang);
        l.href = t.src; l.setAttribute('download', ''); l.lang = HTML_LANG[t.lang] || t.lang;
        note.appendChild(l);
      });
      cap.appendChild(note);
    }
    fig.appendChild(cap);
    return fig;
  }

  function fileRow(item) {
    var row = el('li', 'file'), kind = ext(item.href), isTxt = kind === 'TXT';
    row.appendChild(el('span', 'ext', kind || (item.kind || '').toUpperCase()));
    row.appendChild(putTitle(el('p', 'file-t'), item.title));
    if (item.meta) row.appendChild(el('p', 'meta', item.meta));
    row.appendChild(actions(item, item.kind !== 'archive'));
    if (isTxt) {
      var det = el('details', 'read'), sum = el('summary', '', plain('read')), pre = el('pre'), loaded = false;
      pre.tabIndex = 0;
      det.appendChild(sum); det.appendChild(pre);
      det.addEventListener('toggle', function () {
        if (!det.open || loaded) return;
        loaded = true;
        fetch(item.href).then(function (r) { if (!r.ok) throw 0; return r.text(); })
          .then(function (t) { pre.textContent = t.replace(/^﻿/, '').slice(0, 40000); })
          .catch(function () { pre.textContent = plain('unread'); loaded = false; });
      });
      row.appendChild(det);
    }
    return row;
  }

  function chapter(group, n) {
    var items = (group.items || []).filter(function (i) { return i && safe(i.href); });
    if (!items.length) return null;
    var sec = el('section', 'chapter'), head = el('div', 'chapter-head'), body = el('div', 'chapter-body');
    sec.id = group.id;
    var h = putTitle(el('h2'), group.title);
    h.id = 'h-' + group.id; sec.setAttribute('aria-labelledby', h.id);
    head.appendChild(el('span', 'no', (n < 10 ? '0' : '') + n));
    head.appendChild(h);
    head.appendChild(el('p', 'count', lang === 'bi' ? COUNT.zh(items.length) + ' · ' + COUNT.en(items.length) : COUNT[base()](items.length)));
    /* 開首已經大幅展示過的那張圖，在章內只列成一行檔案，不再重複掛一次 */
    var lead = $('art').getAttribute('src');
    var seen = items.filter(function (i) { return (i.kind === 'image' && i.href !== lead) || i.kind === 'video'; });
    var files = items.filter(function (i) { return seen.indexOf(i) < 0; });
    if (seen.length) {
      var hang = el('div', 'hang'), film = seen.some(function (i) { return i.kind === 'video'; });
      var allWide = seen.every(function (i) { return ratio(i) >= 1.4; });
      if (seen.length === 1) hang.classList.add('is-solo');
      else if (film) hang.classList.add('is-film');
      else if (allWide) hang.classList.add('is-wide');
      var first = ratio(seen[0]);
      if (seen.some(function (i) { return Math.abs(ratio(i) - first) > 0.02; })) hang.classList.add('is-mixed');
      seen.forEach(function (i) { hang.appendChild(figure(i, seen.length === 1)); });
      body.appendChild(hang);
    }
    if (files.length) {
      var list = el('ul', 'files');
      files.forEach(function (i) { list.appendChild(fileRow(i)); });
      body.appendChild(list);
    }
    sec.appendChild(head); sec.appendChild(body);
    return sec;
  }

  /* ---------- 頁面 ---------- */
  var groups = null, failed = false, spy = null;
  function chrome() {
    R.lang = HTML_LANG[base()];
    R.setAttribute('data-lang', lang);
    D.title = (lang === 'bi' ? word('title') + ' ' + word('title', 'en') : word('title')).replace('\u200B', '') + ' · Vorollumina 流光';
    putWord($('title'), 'title');
    putWord($('summary'), 'summary');
    putWord($('art-cap'), 'art');
    $('art').alt = word('art');
    $('skip').textContent = plain('skip');
    $('browse').textContent = plain('browse') + ' ↓';
    var home = 'index.html?lang=' + base() + '#packaging';
    ['brand', 'back', 'back-top'].forEach(function (id) { $(id).href = home; });
    $('back').textContent = plain('back');
    $('back-top').textContent = plain('back');
    $('index').setAttribute('aria-label', plain('contents'));
    Array.prototype.forEach.call(D.querySelectorAll('#lang a'), function (a) {
      var on = a.getAttribute('data-lang') === lang;
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      var u = new URL(location.href);
      u.searchParams.set('lang', a.getAttribute('data-lang'));
      a.href = u.pathname.split('/').pop() + u.search + u.hash;
    });
  }
  function library() {
    var host = $('library'), index = $('index');
    if (spy) { spy.disconnect(); spy = null; }
    if (!groups) {
      index.hidden = true;
      host.replaceChildren(putWord(el('p', 'state'), failed ? 'error' : 'loading'));
      return;
    }
    var frag = D.createDocumentFragment(), list = el('ol'), n = 0;
    groups.forEach(function (g) {
      var sec = g && g.id ? chapter(g, n + 1) : null;
      if (!sec) return;
      n += 1;
      frag.appendChild(sec);
      var li = el('li'), a = putTitle(el('a'), g.title);
      a.href = '#' + g.id;
      li.appendChild(a); list.appendChild(li);
    });
    if (!n) { index.hidden = true; host.replaceChildren(putWord(el('p', 'state'), 'empty')); return; }
    host.replaceChildren(frag);
    index.replaceChildren(list);
    index.hidden = false;
    if ('IntersectionObserver' in window) {
      spy = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var a = index.querySelector('a[href="#' + e.target.id + '"]');
          if (!a) return;
          if (e.isIntersecting) {
            Array.prototype.forEach.call(index.querySelectorAll('a[aria-current]'), function (x) { x.removeAttribute('aria-current'); });
            a.setAttribute('aria-current', 'true');
          }
        });
      }, { rootMargin: '-30% 0px -60% 0px' });
      Array.prototype.forEach.call(host.querySelectorAll('.chapter'), function (s) { spy.observe(s); });
    }
  }
  function setLang(next) {
    lang = next;
    store('voro-campaign-lang', lang);
    if (lang === 'zh' || lang === 'en') store('voro-lang', lang);
    var u = new URL(location.href);
    u.searchParams.set('lang', lang);
    try { history.replaceState(null, '', u); } catch (e) {}
    chrome(); library();
  }

  $('lang').addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[data-lang]') : null;
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    setLang(a.getAttribute('data-lang'));
  });

  chrome(); library();
  fetch('assets/campaign/library.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      groups = Array.isArray(data && data.groups) ? data.groups : [];
      library();
      var id = decodeURIComponent(location.hash.slice(1));
      var target = id && D.getElementById(id);
      if (target && target.classList.contains('chapter')) { R.style.scrollBehavior = 'auto'; target.scrollIntoView(); R.style.scrollBehavior = ''; }
    })
    .catch(function () { failed = true; library(); });
})();
