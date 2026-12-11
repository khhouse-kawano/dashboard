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
        note.textContent = '※' + ym(s.from) + '～' + ym(s.to);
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
    var url = WP + '/wp-json/wp/v2/gallery?per_page=' + count + '&offset=' + voice.items.length + '&_fields=id,link,title,content';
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
            link: row.link,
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
    var link = $('[data-modal-link]', modal);
    link.href = /^https:\/\/kh-house\.jp\//.test(it.link || '') ? it.link : 'https://kh-house.jp/gallery/';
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
  // 画面の下の「来場予約する」（ファーストビューを過ぎたら出し、フォームが見えたら隠す）
  // ---------------------------------------------------------------
  var setupFloat = function () {
    var btn = $('[data-float]');
    var fv = $('.al-fv');
    var form = $('#reserve');
    if (!btn || !fv || !form || !('IntersectionObserver' in window)) return;
    var pastFv = false;
    var atForm = false;
    var apply = function () { btn.classList.toggle('is-show', pastFv && !atForm); };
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
  loadStats();
  setupVoice();
  setupModal();
  setupFloat();
  setupForm();
})();
