/*
 * v2.2.377 エリア別LP（kh-house.jp/area/<エリア>/）。素の JS（ES2017）・外部ライブラリなし。
 *
 * エリアで変わるのは2つだけ：
 *   1. ファーストビューの実績（契約数）… Dashboard（② api.khg-marketing.info）の area_lp_stats から読む
 *   2. 来場予約で選べる店舗 … 下の AREAS の shops
 * ほかは全エリア共通。
 *
 * オーナー様の声：kh-house.jp の WordPress の REST API（/wp-json/wp/v2/gallery。施工実例・お客様インタビューの全記事）から
 *   はじめは4件だけ読み、「もっと見る」で高さの決まった枠の中をスクロールして続きを8件ずつ読む。サムネは見えそうになってから読む。
 *   記事はモーダルに出す（決まったタグだけを写して出す。WordPress の HTML をそのまま差し込まない）。
 *
 * ⚠️ 宛先（通知先・サンクスメール）は Dashboard のキャンペーン設定で管理する。このファイルに書かない。
 */
(function () {
  'use strict';

  var AREAS = {
    kagoshima: { pref: '鹿児島県', shops: ['鹿児島店', '姶良店', '霧島店', '薩摩川内店', '鹿屋店', '出水阿久根店', '加世田店'] },
    miyazaki: { pref: '宮崎県', shops: ['都城店', '宮崎店', '延岡店'] },
    kumamoto: { pref: '熊本県', shops: ['八代店', '熊本店'] },
    oita: { pref: '大分県', shops: ['大分店'] }
  };

  var isLocal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var query = new URLSearchParams(location.search);
  // ⚠️ 送り先を差し替えられるのはローカルの確認のときだけ（本番の URL に ?api= を付けても効かない）
  var API = isLocal && query.get('api') ? query.get('api') : 'https://api.khg-marketing.info/api/gateway';
  // kh-house.jp に置いたときは同じドメインの REST API を読む
  var WP = /(^|\.)kh-house\.jp$/.test(location.hostname) ? '' : 'https://kh-house.jp';

  /** エリア：ビルドで body に入れた値 → URL の /area/<エリア>/ → ?area=（確認用） */
  var areaKey = (function () {
    var fromBody = (document.body.getAttribute('data-area') || '').toLowerCase();
    if (AREAS[fromBody]) return fromBody;
    var m = location.pathname.match(/\/area\/([a-z]+)\/?/);
    if (m && AREAS[m[1]]) return m[1];
    var q = (query.get('area') || '').toLowerCase();
    return AREAS[q] ? q : '';
  })();
  var area = AREAS[areaKey] || null;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };

  // ---------------------------------------------------------------
  // 1. ファーストビューの実績
  // ---------------------------------------------------------------
  var ym = function (s) { var p = s.split('-'); return p[0] + '年' + Number(p[1]) + '月'; };
  var lengthText = function (e) {
    if (!e) return '';
    if (e.years === 0) return e.months + 'ヶ月';
    return e.years + '年' + (e.months > 0 ? e.months + 'ヶ月' : '');
  };
  var countUp = function (el, to) {
    var start = null;
    var dur = 1200;
    var step = function (t) {
      if (start === null) start = t;
      var r = Math.min(1, (t - start) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - r, 3))).toLocaleString('ja-JP');
      if (r < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  };

  var loadStats = function () {
    var box = $('[data-stat]');
    if (!box || !area) return;
    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request: 'area_lp_stats', area: areaKey })
    })
      .then(function (res) { return res.json(); })
      .then(function (s) {
        // ⚠️ 数字が取れなかったら実績の行だけ出さない（ページは止めない）
        if (!s || s.status !== 'ok' || typeof s.count !== 'number' || s.count <= 0) return;
        var text = $('[data-stat-text]');
        var note = $('[data-stat-note]');
        var num = document.createElement('b');
        num.textContent = '0';
        text.textContent = '';
        if (s.mode === 'since') {
          text.appendChild(document.createTextNode(s.pref + 'に出店して' + lengthText(s.elapsed) + 'で'));
          text.appendChild(num);
          text.appendChild(document.createTextNode('棟契約'));
        } else {
          text.appendChild(document.createTextNode(s.pref + '内契約数'));
          text.appendChild(num);
          text.appendChild(document.createTextNode('棟'));
        }
        note.textContent = '※' + ym(s.from) + '～' + ym(s.to) + ' 国分ハウジンググループ注文住宅契約実績';
        box.hidden = false;
        countUp(num, s.count);
      })
      .catch(function (e) { console.error(e); });
  };

  // ---------------------------------------------------------------
  // 2. 来場予約の店舗をエリアで絞る
  // ---------------------------------------------------------------
  var limitShops = function () {
    var select = $('#khg-form select[name="shop"]');
    if (!select || !area) return;
    Array.prototype.slice.call(select.options).forEach(function (o) {
      if (o.value !== '' && area.shops.indexOf(o.value) < 0) o.remove();
    });
    if (area.shops.length === 1) select.value = area.shops[0];
  };

  // ---------------------------------------------------------------
  // 3. オーナー様の声
  // ---------------------------------------------------------------
  var FIRST = 4;
  var PAGE = 8;
  var voice = { list: null, status: null, sentinel: null, more: null, box: null, items: [], total: null, loading: false, open: false };

  var parseHtml = function (html) { return new DOMParser().parseFromString(html || '', 'text/html'); };
  var textOf = function (html) { return (parseHtml(html).body.textContent || '').trim(); };
  var isOwnImage = function (src) { return /^https:\/\/kh-house\.jp\/wp-content\//.test(src) || /^\/wp-content\//.test(src); };
  var absolute = function (src) { return src.charAt(0) === '/' ? 'https://kh-house.jp' + src : src; };

  /** 記事のいちばん初めの写真を、一覧に出す大きさ（WordPress が作る 768px 幅など）にする */
  var thumbOf = function (doc) {
    var img = doc.querySelector('img');
    if (!img) return null;
    var src = absolute(img.getAttribute('src') || '');
    if (!isOwnImage(src)) return null;
    var small = '';
    var set = img.getAttribute('srcset') || '';
    if (set) {
      var best = null;
      set.split(',').forEach(function (part) {
        var bits = part.trim().split(/\s+/);
        var w = parseInt(bits[1], 10);
        if (bits[0] && w >= 400 && (!best || w < best.w)) best = { url: bits[0], w: w };
      });
      if (best) small = absolute(best.url);
    }
    var w = parseInt(img.getAttribute('width'), 10);
    var h = parseInt(img.getAttribute('height'), 10);
    if (!small && w > 768 && h > 0) {
      small = src.replace(/-scaled(\.[a-z]+)$/i, '$1').replace(/(\.[a-z]+)$/i, '-768x' + Math.round((768 * h) / w) + '$1');
    }
    return { small: small || src, full: src };
  };

  var placeOf = function (doc) {
    var d = doc.querySelector('.article_ttl .data');
    return d ? (d.textContent || '').trim() : '';
  };

  var imgObserver = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var img = en.target;
      imgObserver.unobserve(img);
      img.src = img.getAttribute('data-src');
    });
  }, { rootMargin: '200px' }) : null;

  var renderItems = function (items) {
    items.forEach(function (it) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'al-voice__item';
      var fig = document.createElement('span');
      fig.className = 'al-voice__img';
      if (it.thumb) {
        var img = document.createElement('img');
        img.alt = '';
        img.setAttribute('data-src', it.thumb.small);
        img.addEventListener('error', function () {
          // ⚠️ 小さい写真が無い記事は元の写真に戻す（1回だけ）
          if (img.src !== it.thumb.full) img.src = it.thumb.full;
        });
        img.addEventListener('load', function () { img.classList.add('is-loaded'); });
        fig.appendChild(img);
        if (imgObserver) imgObserver.observe(img); else img.src = it.thumb.small;
      }
      var cap = document.createElement('span');
      cap.className = 'al-voice__cap';
      if (it.place) {
        var pl = document.createElement('span');
        pl.className = 'al-voice__place';
        pl.textContent = it.place;
        cap.appendChild(pl);
      }
      var tt = document.createElement('span');
      tt.className = 'al-voice__title';
      tt.textContent = it.title;
      cap.appendChild(tt);
      btn.appendChild(fig);
      btn.appendChild(cap);
      btn.addEventListener('click', function () { openModal(it); });
      li.appendChild(btn);
      voice.list.appendChild(li);
    });
  };

  var done = function () { return voice.total !== null && voice.items.length >= voice.total; };

  var loadVoice = function (count) {
    if (voice.loading || done()) return Promise.resolve();
    voice.loading = true;
    voice.status.hidden = false;
    voice.status.textContent = '読み込んでいます…';
    var url = WP + '/wp-json/wp/v2/gallery?per_page=' + count + '&offset=' + voice.items.length + '&_fields=id,title,content';
    return fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        var total = parseInt(res.headers.get('X-WP-Total') || '', 10);
        return res.json().then(function (rows) { return { rows: rows, total: total }; });
      })
      .then(function (r) {
        var items = (r.rows || []).map(function (row) {
          var doc = parseHtml(row.content && row.content.rendered);
          return {
            id: row.id,
            title: textOf(row.title && row.title.rendered),
            place: placeOf(doc),
            thumb: thumbOf(doc),
            doc: doc
          };
        });
        voice.items = voice.items.concat(items);
        voice.total = isNaN(r.total) ? voice.items.length + (items.length < count ? 0 : 1) : r.total;
        if (items.length === 0) voice.total = voice.items.length;
        renderItems(items);
        voice.status.hidden = true;
        voice.more.hidden = voice.open || done();
      })
      .catch(function (e) {
        console.error(e);
        voice.status.hidden = false;
        voice.status.textContent = '記事を読み込めませんでした。時間をおいて開き直してください。';
      })
      .then(function () { voice.loading = false; });
  };

  var setupVoice = function () {
    voice.box = $('[data-voice]');
    if (!voice.box) return;
    voice.list = $('[data-voice-list]');
    voice.status = $('[data-voice-status]');
    voice.sentinel = $('[data-voice-sentinel]');
    voice.more = $('[data-voice-more]');

    // ⚠️ 声の欄に近づいてから読む（ファーストビューの表示を遅くしない）
    var started = false;
    var start = function () { if (!started) { started = true; loadVoice(FIRST); } };
    if ('IntersectionObserver' in window) {
      var near = new IntersectionObserver(function (entries) {
        if (entries.some(function (en) { return en.isIntersecting; })) { near.disconnect(); start(); }
      }, { rootMargin: '600px' });
      near.observe(voice.box);
    } else {
      start();
    }

    // 枠の中で下の端が近づいたら続きを読む。
    // ⚠️ IntersectionObserver は「見えた／隠れた」が変わったときしか知らせない（読み足しても下の端が見えたままだと次が来ない）ため、
    //   スクロールのたびと読み終えたたびに、下の端までの距離を測る
    var nearEnd = function () {
      return voice.sentinel.offsetTop - voice.box.scrollTop - voice.box.clientHeight < 240;
    };
    var fill = function () {
      if (!voice.open || voice.loading || done() || !nearEnd()) return;
      loadVoice(PAGE).then(fill);
    };
    var ticking = false;
    voice.box.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () { ticking = false; fill(); });
    }, { passive: true });

    voice.more.addEventListener('click', function () {
      voice.open = true;
      voice.more.hidden = true;
      voice.box.classList.add('is-open');
      loadVoice(PAGE).then(fill);
    });
  };

  // ---------------------------------------------------------------
  // 記事のモーダル（決まったタグ・属性だけを写す）
  // ---------------------------------------------------------------
  var ALLOWED = ['DIV', 'P', 'DL', 'DT', 'DD', 'UL', 'OL', 'LI', 'STRONG', 'B', 'EM', 'BR', 'SPAN', 'IMG', 'H2', 'H3', 'H4', 'FIGURE', 'FIGCAPTION'];
  var CLASSES = ['main_img', 'qa_box', 'detail_list', 'img', 'main_caption'];

  var copySafe = function (from, to) {
    Array.prototype.slice.call(from.childNodes).forEach(function (n) {
      if (n.nodeType === 3) { to.appendChild(document.createTextNode(n.nodeValue)); return; }
      if (n.nodeType !== 1) return;
      if (n.classList && n.classList.contains('article_ttl')) return;
      if (ALLOWED.indexOf(n.tagName) < 0) { copySafe(n, to); return; }
      if (n.tagName === 'IMG') {
        var src = absolute(n.getAttribute('src') || '');
        if (!isOwnImage(src)) return;
        var img = document.createElement('img');
        img.src = src;
        img.alt = n.getAttribute('alt') || '';
        img.loading = 'lazy';
        to.appendChild(img);
        return;
      }
      var el = document.createElement(n.tagName.toLowerCase());
      CLASSES.forEach(function (c) { if (n.classList.contains(c)) el.classList.add(c); });
      copySafe(n, el);
      to.appendChild(el);
    });
  };

  var modal = null;
  var openModal = function (it) {
    modal = modal || $('[data-modal]');
    $('[data-modal-title]', modal).textContent = it.title;
    $('[data-modal-place]', modal).textContent = it.place;
    var body = $('[data-modal-body]', modal);
    body.textContent = '';
    var root = it.doc.querySelector('.article_contents') || it.doc.body;
    copySafe(root, body);
    if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
    modal.querySelector('.al-modal__inner').scrollTop = 0;
    document.documentElement.classList.add('is-modal');
  };
  var closeModal = function () {
    if (!modal) return;
    if (typeof modal.close === 'function') modal.close(); else modal.removeAttribute('open');
  };

  var setupModal = function () {
    var m = $('[data-modal]');
    if (!m) return;
    m.addEventListener('close', function () { document.documentElement.classList.remove('is-modal'); });
    // 枠の外（背景）を押したら閉じる
    m.addEventListener('click', function (e) { if (e.target === m) closeModal(); });
    $('[data-modal-close]', m).addEventListener('click', closeModal);
    $('[data-modal-consult]', m).addEventListener('click', function () {
      closeModal();
      var target = $('#reserve');
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      var shop = $('#khg-form select[name="shop"]');
      if (shop) window.setTimeout(function () { shop.focus({ preventScroll: true }); }, 600);
    });
  };

  // ---------------------------------------------------------------
  // 豊富なラインナップの「詳しく見る」（ページを移らず、カードの下に中身を開く）
  //   同じボタンをもう一度押すと閉じる。別のボタンなら中身を入れ替える
  // ---------------------------------------------------------------
  var setupDetail = function () {
    var box = $('[data-detail-box]');
    if (!box) return;
    var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-detail]'));
    var openKey = null;
    var close = function () {
      box.hidden = true;
      openKey = null;
      buttons.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); b.classList.remove('is-open'); });
    };
    var open = function (key) {
      Array.prototype.forEach.call(box.querySelectorAll('[data-detail-panel]'), function (p) {
        p.hidden = p.getAttribute('data-detail-panel') !== key;
      });
      buttons.forEach(function (b) {
        var on = b.getAttribute('data-detail') === key;
        b.setAttribute('aria-expanded', on ? 'true' : 'false');
        b.classList.toggle('is-open', on);
      });
      box.hidden = false;
      openKey = key;
      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-detail');
        if (openKey === key) close(); else open(key);
      });
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-detail-close]'), function (b) {
      b.addEventListener('click', function () {
        var key = openKey;
        close();
        var from = key && $('[data-detail="' + key + '"]');
        if (from) from.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  };

  // ---------------------------------------------------------------
  // 来場予約の注意書き・特典進呈条件（Dashboard のキャンペーン設定の文に差し替える）
  //   ⚠️ 読めないときは HTML に書いた文のまま（ビルドした時点の設定の写し）
  //   ⚠️ この問い合わせは Dashboard のフォームの「表示」の記録にもなる（form_show）
  // ---------------------------------------------------------------
  var CAMPAIGN_ID = '20260000_khkyotsu_area_targeting';
  var setText = function (sel, text) {
    var el = $(sel);
    if (el && typeof text === 'string' && text.trim() !== '') el.textContent = text;
  };
  var parseSetting = function (raw) {
    try { return JSON.parse(raw); } catch (e) { return null; }
  };
  var loadFormSetting = function () {
    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request: 'campaign_form', roll: 'public', brand: 'kh', campaign_id: CAMPAIGN_ID, url: location.href, source: document.referrer })
    })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (!data || data.status !== 'success' || !data.data) return;
        var notice = parseSetting(data.data.notice);
        var attention = parseSetting(data.data.attention);
        if (notice && notice.bool) setText('[data-form-notice]', notice.text);
        if (attention && attention.bool) setText('[data-form-attention]', attention.text);
        if (attention && attention.bool_red) setText('[data-perk-text]', attention.text_red);
      })
      .catch(function (e) { console.warn('フォームの設定を読めませんでした', e); });
  };

  var setupPerk = function () {
    var dialog = $('[data-perk-modal]');
    if (!dialog) return;
    var close = function () { if (dialog.open) dialog.close(); document.documentElement.classList.remove('is-modal'); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-perk-open]'), function (b) {
      b.addEventListener('click', function () {
        if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
        document.documentElement.classList.add('is-modal');
      });
    });
    $('[data-perk-close]', dialog).addEventListener('click', close);
    dialog.addEventListener('click', function (e) { if (e.target === dialog) close(); });
    dialog.addEventListener('close', function () { document.documentElement.classList.remove('is-modal'); });
    $('[data-perk-reserve]', dialog).addEventListener('click', function () {
      close();
      var reserve = document.getElementById('reserve');
      if (reserve) reserve.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  // ---------------------------------------------------------------
  // 店舗・モデルハウス（地図と一覧）
  //   ⚠️ kh-house.jp の「店舗・モデルハウス」のページ（/modelhouse/?area=m_県）を読んで、地図の印（model_list）と一覧を作る
  //     ホームページで店舗・モデルハウスを足すと、ここにも自動で出る
  //   ⚠️ 地図は Google マップ（キーがあるとき）か Leaflet ＋ 地理院タイル。ページを読み終えてから読む（ファーストビューを遅くしない）
  //   ⚠️ 読めないときは「すべての店舗・モデルハウスを見る」のリンクだけ残す
  // ---------------------------------------------------------------
  var LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist/';
  var PIN_BASE = 'https://kh-house.jp/wp-content/themes/kokubu';
  /** ホームページの地図の情報で緯度・経度が入っていない所（住所 → [緯度, 経度]）。v2.2.380 利用者の指示 */
  var PIN_FIX = {
    '姶良市脇元491-1': [31.70766348294179, 130.61425539599]
  };
  var shopsCache = {};
  var loadScript = function (src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  };
  var loadLeaflet = function () {
    if (window.L) return Promise.resolve(window.L);
    var css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = LEAFLET + 'leaflet.css';
    document.head.appendChild(css);
    return loadScript(LEAFLET + 'leaflet.js').then(function () { return window.L; });
  };
  // ⚠️ v2.2.378 利用者の指示で、Dashboard と同じ Google マップのキーを使う。キーはビルドのときに body の data-gmaps-key に入る
  //   （lp/area/build.mjs が環境変数 LP_GOOGLE_MAPS_KEY から入れる。リポジトリには書かない）。キーが無いときは Leaflet ＋ 地理院タイル
  var GMAPS_KEY = document.body.getAttribute('data-gmaps-key') || '';
  var loadGoogle = function () {
    if (window.google && window.google.maps) return Promise.resolve(window.google.maps);
    return new Promise(function (resolve, reject) {
      window.__alGmapsReady = function () { resolve(window.google.maps); };
      loadScript('https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(GMAPS_KEY) + '&callback=__alGmapsReady').catch(reject);
    });
  };
  var loadMapLib = function () { return GMAPS_KEY ? loadGoogle() : loadLeaflet(); };

  /** ページの JSON.parse('...') の中身（JS の文字列）を読む */
  var readModelList = function (html) {
    var m = /var model_list = JSON\.parse\('((?:[^'\\]|\\.)*)'\)/.exec(html);
    if (!m) return {};
    try {
      var json = JSON.parse('"' + m[1].replace(/\\'/g, "'").replace(/"/g, '\\"') + '"');
      return JSON.parse(json) || {};
    } catch (e) { console.warn('地図の印を読めませんでした', e); return {}; }
  };
  var elText = function (el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
  var readCards = function (html) {
    var doc = parseHtml(html);
    return Array.prototype.map.call(doc.querySelectorAll('.secModel li.box'), function (li) {
      var a = li.querySelector('a.imgBoxList') || li.querySelector('a');
      var img = li.querySelector('.imgBox img');
      var src = img ? (img.getAttribute('data-src') || img.getAttribute('src') || '') : '';
      return {
        name: elText(li.querySelector('.boxTit')),
        label: elText(li.querySelector('.boxLavel')),
        catchText: elText(li.querySelector('.boxTxtDetails')),
        address: elText(li.querySelector('.boxSubTxtDetails')),
        link: a ? absolute(a.getAttribute('href') || '') : '',
        img: isOwnImage(absolute(src)) && !/noimg|tp\.gif/.test(src) ? absolute(src) : ''
      };
    }).filter(function (c) { return c.name; });
  };
  var isPrivate = function (name) { return /^\s*(非公開|限定公開)\s*[:：]/.test(String(name || '')); };
  var fetchShops = function (key) {
    if (shopsCache[key]) return shopsCache[key];
    // ⚠️ credentials: 'omit' … WordPress にログインしている人が開くと、非公開の記事（題名が「非公開: 」で始まる）もページに出るため、
    //   ログインしていない状態で読む。念のため題名・地図の名前が「非公開」で始まるものも外す（v2.2.379）
    shopsCache[key] = fetch(WP + '/modelhouse/?area=m_' + key, { credentials: 'omit' })
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.text(); })
      .then(function (html) {
        var pins = (readModelList(html)['m_' + key] || []).map(function (p) {
          var content = (p.content || []).filter(function (c) { return !isPrivate(c.name); });
          return content.length ? Object.assign({}, p, { content: content }) : null;
        }).filter(Boolean);
        return { pins: pins, cards: readCards(html).filter(function (c) { return !isPrivate(c.name); }) };
      });
    shopsCache[key].catch(function () { delete shopsCache[key]; });
    return shopsCache[key];
  };
  var setupShops = function () {
    var sec = $('[data-shops]');
    if (!sec) return;
    var tabs = Array.prototype.slice.call(sec.querySelectorAll('[data-shops-area]'));
    var list = $('[data-shops-list]', sec);
    var count = $('[data-shops-count]', sec);
    var status = $('[data-shops-status]', sec);
    var mapEl = $('[data-shops-map]', sec);
    var moreBtn = $('[data-shops-more]', sec);
    moreBtn.addEventListener('click', function () {
      Array.prototype.forEach.call(list.children, function (li) { li.hidden = false; });
      moreBtn.hidden = true;
    });
    var map = null;
    var layer = null;
    var current = AREAS[areaKey] ? areaKey : 'kagoshima';
    var safeLink = function (u) { return /^https:\/\/kh-house\.jp\//.test(u) ? u : 'https://kh-house.jp/modelhouse/'; };

    /** 地図の印（緯度・経度・印の絵・吹き出しの中身）にする */
    var toMarkers = function (pins) {
      return pins.map(function (p) {
        var fix = PIN_FIX[String(p.address || '').trim()];
        var lat = fix ? fix[0] : Number(p.lat), lng = fix ? fix[1] : Number(p.lng);
        // ⚠️ 緯度・経度が空（null）だと Number(null) = 0 になり、アフリカの沖に印が立つ。日本の外は出さない
        if (p.lat === null || p.lng === null) { if (!fix) return null; }
        if (!isFinite(lat) || !isFinite(lng) || lat < 24 || lat > 46 || lng < 122 || lng > 154) return null;
        var icon = /^\/img\/common\/imgPinMap0[1-4]\.png$/.test(p.icon || '') ? PIN_BASE + p.icon : PIN_BASE + '/img/common/imgPinMap03.png';
        var box = document.createElement('div');
        box.className = 'al-shops__pop';
        (p.content || []).forEach(function (c) {
          var a = document.createElement('a');
          a.href = safeLink(String(c.url || ''));
          a.target = '_blank'; a.rel = 'noopener';
          a.textContent = String(c.name || '');
          box.appendChild(a);
        });
        var ad = document.createElement('p');
        ad.textContent = String(p.address || '');
        box.appendChild(ad);
        return { lat: lat, lng: lng, icon: icon, box: box };
      }).filter(Boolean);
    };
    var gMarkers = [];
    var gInfo = null;
    var drawGoogle = function (g, markers) {
      if (!map) {
        map = new g.Map(mapEl, { zoom: 10, center: { lat: 31.6, lng: 130.55 }, mapTypeControl: false, streetViewControl: false, gestureHandling: 'cooperative' });
        gInfo = new g.InfoWindow();
      }
      gMarkers.forEach(function (m) { m.setMap(null); });
      var bounds = new g.LatLngBounds();
      gMarkers = markers.map(function (m) {
        var mk = new g.Marker({ position: { lat: m.lat, lng: m.lng }, map: map, icon: { url: m.icon, scaledSize: new g.Size(26, 36) } });
        mk.addListener('click', function () { gInfo.setContent(m.box); gInfo.open({ map: map, anchor: mk }); });
        bounds.extend(mk.getPosition());
        return mk;
      });
      if (markers.length > 1) map.fitBounds(bounds, 40);
      else if (markers.length === 1) { map.setCenter({ lat: markers[0].lat, lng: markers[0].lng }); map.setZoom(13); }
    };
    var drawLeaflet = function (L, markers) {
      if (!map) {
        map = L.map(mapEl, { scrollWheelZoom: false });
        L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png', {
          maxZoom: 18,
          attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a>'
        }).addTo(map);
      }
      if (layer) layer.remove();
      layer = L.layerGroup().addTo(map);
      markers.forEach(function (m) {
        L.marker([m.lat, m.lng], { icon: L.icon({ iconUrl: m.icon, iconSize: [26, 36], iconAnchor: [13, 36], popupAnchor: [0, -32] }) })
          .bindPopup(m.box).addTo(layer);
      });
      var bounds = markers.map(function (m) { return [m.lat, m.lng]; });
      if (bounds.length > 1) map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
      else if (bounds.length === 1) map.setView(bounds[0], 13);
    };
    var drawMap = function (lib, pins) {
      var markers = toMarkers(pins);
      if (GMAPS_KEY) drawGoogle(lib, markers); else drawLeaflet(lib, markers);
    };

    var SHOPS_FIRST = 6;
    var renderList = function (cards) {
      list.textContent = '';
      count.textContent = cards.length + '件の店舗・モデルハウス';
      moreBtn.hidden = cards.length <= SHOPS_FIRST;
      moreBtn.textContent = 'すべて表示する（' + cards.length + '件）';
      cards.forEach(function (c, i) {
        var li = document.createElement('li');
        li.className = 'al-shop';
        var fig = document.createElement('a');
        fig.className = 'al-shop__img';
        fig.href = safeLink(c.link); fig.target = '_blank'; fig.rel = 'noopener';
        if (c.img) {
          var im = document.createElement('img');
          im.alt = c.name; im.loading = 'lazy'; im.src = c.img;
          fig.appendChild(im);
        }
        var label = document.createElement('span');
        label.className = 'al-shop__label' + (c.label.indexOf('店舗') >= 0 ? ' is-shop' : '');
        label.textContent = c.label;
        fig.appendChild(label);
        var body = document.createElement('div');
        body.className = 'al-shop__body';
        var h = document.createElement('h3');
        h.textContent = c.name;
        body.appendChild(h);
        if (c.catchText) { var cp = document.createElement('p'); cp.className = 'al-shop__catch'; cp.textContent = c.catchText; body.appendChild(cp); }
        var ad = document.createElement('p');
        ad.className = 'al-shop__addr'; ad.textContent = c.address;
        body.appendChild(ad);
        var btns = document.createElement('div');
        btns.className = 'al-shop__btns';
        var more = document.createElement('a');
        more.className = 'al-shop__btn'; more.href = safeLink(c.link); more.target = '_blank'; more.rel = 'noopener';
        more.textContent = '詳しく見る';
        var rsv = document.createElement('a');
        rsv.className = 'al-shop__btn al-shop__btn--cta'; rsv.href = '#reserve';
        rsv.textContent = '来場予約する';
        // ⚠️ 店舗なら、フォームの来場希望場所にその店舗を選んでおく（このページで選べる店舗のときだけ）
        rsv.addEventListener('click', function () {
          var select = $('#khg-form select[name="shop"]');
          if (!select) return;
          Array.prototype.forEach.call(select.options, function (o) {
            if (o.value && c.name.indexOf(o.value) >= 0) select.value = o.value;
          });
        });
        btns.appendChild(more); btns.appendChild(rsv);
        body.appendChild(btns);
        li.appendChild(fig); li.appendChild(body);
        // ⚠️ はじめは6件だけ（件数の多いエリアで、来場予約のフォームが遠くならないように）
        if (i >= SHOPS_FIRST) li.hidden = true;
        list.appendChild(li);
      });
    };

    var show = function (key) {
      current = key;
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-shops-area') === key;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      status.hidden = false;
      status.textContent = '読み込み中…';
      Promise.all([fetchShops(key), loadMapLib()])
        .then(function (r) {
          if (current !== key) return;
          status.hidden = true;
          renderList(r[0].cards);
          drawMap(r[1], r[0].pins);
        })
        .catch(function (e) {
          console.error(e);
          if (current !== key) return;
          status.textContent = '店舗・モデルハウスを読み込めませんでした。下のリンクからご覧ください。';
        });
    };
    tabs.forEach(function (t) { t.addEventListener('click', function () { show(t.getAttribute('data-shops-area')); }); });
    tabs.forEach(function (t) { t.classList.toggle('is-active', t.getAttribute('data-shops-area') === current); });
    // ⚠️ ページを読み終えたらすぐ読む（欄が近づいてからだと、来場予約へスクロールしている途中で一覧が伸び、フォームの位置がずれる）
    if (document.readyState === 'complete') show(current); else window.addEventListener('load', function () { show(current); });
  };

  // ---------------------------------------------------------------
  // ファーストビューの写真（数秒ごとにフェードで切り替える）
  //   ⚠️ 1枚目だけをはじめに読み、2枚目からはページを読み終えてから読む（ファーストビューを遅くしない）
  //   ⚠️ 読み終えていない写真は飛ばす。タブが隠れているあいだと「動きを減らす」設定では切り替えない
  // ---------------------------------------------------------------
  var SLIDE_MS = 5500;
  var setupSlides = function () {
    var box = $('[data-slides]');
    if (!box) return;
    var slides = Array.prototype.slice.call(box.querySelectorAll('.al-slide'));
    if (slides.length < 2) return;
    var dots = $('[data-slide-dots]', box);
    var current = 0;
    var timer = null;
    var ready = function (s) { var img = s.querySelector('img'); return img.complete && img.naturalWidth > 0; };
    var show = function (i) {
      if (i === current) return;
      slides[current].classList.remove('is-active');
      slides[i].classList.add('is-active');
      if (dots) {
        dots.children[current].classList.remove('is-active');
        dots.children[i].classList.add('is-active');
      }
      current = i;
    };
    var next = function () {
      for (var step = 1; step < slides.length; step++) {
        var i = (current + step) % slides.length;
        if (ready(slides[i])) { show(i); return; }
      }
    };
    var start = function () {
      if (timer !== null || document.hidden) return;
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      timer = window.setInterval(next, SLIDE_MS);
    };
    var stop = function () { if (timer !== null) { window.clearInterval(timer); timer = null; } };
    if (dots) {
      slides.forEach(function (_slide, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', (i + 1) + '枚目の写真');
        if (i === 0) b.classList.add('is-active');
        b.addEventListener('click', function () { if (ready(slides[i])) { show(i); stop(); start(); } });
        dots.appendChild(b);
      });
    }
    var loadRest = function () {
      slides.forEach(function (s) {
        var img = s.querySelector('img[data-src]');
        if (img) { img.src = img.getAttribute('data-src'); img.removeAttribute('data-src'); }
      });
      start();
    };
    if (document.readyState === 'complete') loadRest(); else window.addEventListener('load', loadRest);
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  };

  // ---------------------------------------------------------------
  // 画面の下の「来場予約する」（ファーストビューを過ぎたら出し、フォームが見えたら隠す）
  // ---------------------------------------------------------------
  var setupFloat = function () {
    var btn = $('[data-float]');
    var fv = $('.al-fv');
    var form = $('#reserve');
    if (!btn || !fv || !form || !('IntersectionObserver' in window)) return;
    var pastFv = false;
    var atForm = false;
    var closed = false;
    var apply = function () { btn.classList.toggle('is-show', pastFv && !atForm && !closed); };
    var close = $('[data-float-close]', btn);
    if (close) close.addEventListener('click', function () { closed = true; apply(); });
    new IntersectionObserver(function (en) { pastFv = !en[0].isIntersecting; apply(); }).observe(fv);
    new IntersectionObserver(function (en) { atForm = en[0].isIntersecting; apply(); }).observe(form);
  };

  // ---------------------------------------------------------------
  // 来場予約の送信（キャンペーンフォームの受付へ。いただいたフォームの処理のまま）
  // ---------------------------------------------------------------
  var setupForm = function () {
    var form = document.getElementById('khg-form');
    var button = document.getElementById('khg-submit');
    var error = document.getElementById('khg-error');
    if (!form) return;
    // ⚠️ 当社を知ったきっかけ（複数選択）を聞いているか
    var hasAwareness = true;

    var date = form.querySelector('input[name="date"]');
    if (date) {
      var d = new Date();
      date.min = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    // ⚠️ localStorage が使えないブラウザ（プライベートモードなど）でも送信は止めない
    var storedLandingParams = function () {
      try { return localStorage.getItem('landing_params') || ''; } catch (e) { return ''; }
    };

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      // ⚠️ 二重送信を防ぐ。押した直後に無効にする
      if (button.disabled) return;
      button.disabled = true;
      error.hidden = true;

      // ⚠️ 当社を知ったきっかけ：選んだものを配列で送る。必須なら1つ以上（チェックボックスに required は付けられないため、ここで確かめる）
      var awareness = [];
      if (hasAwareness) {
        var boxes = form.querySelectorAll('input[name="awareness_media"]:checked');
        for (var i = 0; i < boxes.length; i++) awareness.push(boxes[i].value);
        var areaBox = document.getElementById('khg-awareness');
        if (areaBox && areaBox.getAttribute('data-required') === '1' && awareness.length === 0) {
          error.textContent = '当社を知ったきっかけを1つ以上お選びください。';
          error.hidden = false;
          button.disabled = false;
          return;
        }
      }

      var body = {
        request: 'campaign_form',
        roll: 'entry',
        brand: 'kh',
        campaign_id: '20260000_khkyotsu_area_targeting',
        campaign: '20260000【KH共通】エリアターゲティングLP',
        // ⚠️ どのページから送られたかを残す。反響の出どころが追える（エリアも URL で分かる）
        url: location.href,
        source: query.get('utm_source') || '',
        // ⚠️ 送信したページの ? 以降と、tracker.js が覚えている流入の情報（顧客ID khg_vid を含む）
        url_params: location.search.replace(/^\?/, ''),
        landing_params: storedLandingParams()
      };

      new FormData(form).forEach(function (value, key) { if (key !== 'awareness_media') body[key] = value; });
      // ⚠️ この名前が届くと、受付は認知媒体を保存し、反響媒体を最後に来た元（ラストクリック）にする
      if (hasAwareness) body.awareness_media = awareness;

      fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (data && data.status === 'success') {
            location.href = 'https://kh-house.jp/event_ok/';
            return;
          }
          throw new Error(data && data.message ? data.message : '登録に失敗しました');
        })
        .catch(function (e) {
          // ⚠️ 黙って失敗しない。反響1件は営業の機会そのもの
          console.error(e);
          error.textContent = '送信できませんでした。時間をおいて再度お試しください。';
          error.hidden = false;
          button.disabled = false;
        });
    });
  };

  limitShops();
  setupSlides();
  setupDetail();
  loadStats();
  loadFormSetting();
  setupPerk();
  setupShops();
  setupVoice();
  setupModal();
  setupFloat();
  setupForm();
})();
