/* 한인웹 업체 광고 게시판 (ads.html) + 메인 배너 슬롯 렌더링 (index.html) */
(function () {
  'use strict';

  // 공개용(publishable) 키 — 브라우저에 두어도 되는 키이며, 권한은 RLS로 제한됩니다.
  var SUPABASE_URL = 'https://zaahvfqfwtcpfvmuiics.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_p6l26OduwxiW0iexCMReRQ_Hk3OviTl';
  var ADS = SUPABASE_URL + '/rest/v1/haninweb_business_ads';
  var REPORTS = SUPABASE_URL + '/rest/v1/haninweb_business_ad_reports';
  var SELECT_COLS = 'id,business_name,category,country,city,title,body,contact_website,contact_whatsapp,contact_kakao,contact_phone,image_url,created_at';

  var CATS = { stay: '🏨 숙소', rentcar: '🚗 렌트카·기사', interpret: '🗣 통역·번역', restaurant: '🍚 식당·식품', trade: '📦 무역·물류', legal: '💼 회계·법무·비자', other: '🔹 기타' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeHttps(u) { return /^https:\/\//i.test(u || '') ? u : ''; }
  function safeWeb(u) { return /^https?:\/\//i.test(u || '') ? u : ''; }

  function clientKey() {
    var k = null;
    try { k = localStorage.getItem('kbiz_ads_client'); } catch (e) {}
    if (!k || k.length < 8) {
      k = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2);
      try { localStorage.setItem('kbiz_ads_client', k); } catch (e) {}
    }
    return k.slice(0, 64);
  }

  function headers(extra) {
    var h = { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY, 'Content-Type': 'application/json' };
    if (extra) Object.keys(extra).forEach(function (k) { h[k] = extra[k]; });
    return h;
  }

  /* ---------- 메인 배너 슬롯 ---------- */
  function renderBanners() {
    var root = document.getElementById('banner-ads');
    var cfg = window.KBIZ_BANNER_SLOTS;
    if (!root || !cfg) return;
    var html = '';
    cfg.zones.forEach(function (z) {
      var slots = cfg.slots.filter(function (s) { return s.zone === z.id; });
      if (!slots.length) return;
      html += '<div class="banner-zone" data-zone="' + esc(z.id) + '"><div class="banner-zone-head"><h3 class="banner-zone-title">' + esc(z.title) + '</h3><span class="banner-zone-note">' + esc(z.note || '') + ' · 광고 영역</span></div>';
      if (z.id === 'category') {
        (cfg.categories || []).forEach(function (c) {
          var cs = slots.filter(function (s) { return s.category === c.id; });
          if (!cs.length) return;
          html += '<div class="banner-cat-group"><h4>' + esc(c.label) + '</h4><div class="banner-grid zone-category">' + cs.map(slotHtml).join('') + '</div></div>';
        });
        var rest = slots.filter(function (s) { return !(cfg.categories || []).some(function (c) { return c.id === s.category; }); });
        if (rest.length) html += '<div class="banner-grid zone-category">' + rest.map(slotHtml).join('') + '</div>';
      } else {
        html += '<div class="banner-grid zone-' + esc(z.id) + '">' + slots.map(slotHtml).join('') + '</div>';
      }
      html += '</div>';
    });
    root.innerHTML = html;

    function slotHtml(s) {
      var dims = s.zone === 'premium' ? ' width="1200" height="260"' : (s.zone === 'bottom' ? ' width="600" height="200"' : ' width="600" height="300"');
      var img = '<img src="' + esc(s.image) + '" alt="' + esc(s.alt || '') + '" loading="lazy" decoding="async"' + dims + ' />';
      var href = s.type === 'inquiry' ? (s.href || cfg.inquiryHref) : safeLink(s.href);
      var label = ' data-slot="' + esc(s.slot) + '"';
      if (!href) return '<div class="banner-slot banner-' + esc(s.type) + '"' + label + '>' + img + '</div>';
      var ext = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener sponsored"' : '';
      return '<a class="banner-slot banner-' + esc(s.type) + '" href="' + esc(href) + '"' + ext + label + '>' + img + '</a>';
    }
    function safeLink(h) {
      if (!h) return '';
      if (/^(https?:\/\/|mailto:|tel:)/i.test(h)) return h;
      if (/^[a-z0-9_\-./#?=&%]+$/i.test(h) && !/^\/\//.test(h)) return h;
      return '';
    }
  }

  /* ---------- 광고 목록 ---------- */
  var allAds = [];
  function countryLabel(code) {
    var sel = document.getElementById('adsFilterCountry');
    if (sel) {
      var o = sel.querySelector('option[value="' + String(code).replace(/"/g, '') + '"]');
      if (o) return o.textContent.trim();
    }
    return code;
  }

  function adCard(a) {
    var img = safeHttps(a.image_url);
    var contacts = [];
    var web = safeWeb(a.contact_website);
    if (web) contacts.push('<a href="' + esc(web) + '" target="_blank" rel="noopener nofollow ugc">🌐 ' + esc(web.replace(/^https?:\/\//i, '').slice(0, 60)) + '</a>');
    if (a.contact_whatsapp) {
      var digits = String(a.contact_whatsapp).replace(/[^0-9]/g, '');
      contacts.push(digits.length >= 7 ? '<a href="https://wa.me/' + digits + '" target="_blank" rel="noopener nofollow ugc">💬 WhatsApp ' + esc(a.contact_whatsapp) + '</a>' : '<span>💬 WhatsApp ' + esc(a.contact_whatsapp) + '</span>');
    }
    if (a.contact_kakao) contacts.push('<span>💛 카카오톡 ' + esc(a.contact_kakao) + '</span>');
    if (a.contact_phone) {
      var tel = String(a.contact_phone).replace(/[^0-9+]/g, '');
      contacts.push(tel ? '<a href="tel:' + esc(tel) + '">📞 ' + esc(a.contact_phone) + '</a>' : '<span>📞 ' + esc(a.contact_phone) + '</span>');
    }
    var date = '';
    try { date = new Date(a.created_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' }); } catch (e) {}
    var loc = countryLabel(a.country) + (a.city ? ' · ' + a.city : '');
    return '<article class="ad-card" data-ad-id="' + esc(a.id) + '">' +
      (img ? '<img class="ad-img" src="' + esc(img) + '" alt="' + esc(a.business_name) + ' 광고 이미지" loading="lazy" referrerpolicy="no-referrer" />' : '') +
      '<div class="ad-meta"><span class="ad-chip">' + esc(CATS[a.category] || a.category) + '</span><span class="ad-chip loc">' + esc(loc) + '</span></div>' +
      '<div class="ad-biz">' + esc(a.business_name) + '</div>' +
      '<h3>' + esc(a.title) + '</h3>' +
      '<p class="ad-body">' + esc(a.body) + '</p>' +
      (contacts.length ? '<div class="ad-contacts">' + contacts.join('') + '</div>' : '') +
      '<div class="ad-foot"><span>' + esc(date) + ' 등록 · 광고주 작성</span><button type="button" class="ad-report" data-report="' + esc(a.id) + '">🚩 신고</button></div>' +
      '</article>';
  }

  function renderList() {
    var list = document.getElementById('adsList');
    if (!list) return;
    var cat = (document.getElementById('adsFilterCat') || {}).value || 'all';
    var cty = (document.getElementById('adsFilterCountry') || {}).value || 'all';
    var rows = allAds.filter(function (a) { return (cat === 'all' || a.category === cat) && (cty === 'all' || a.country === cty); });
    var cnt = document.getElementById('adsCount');
    if (cnt) cnt.textContent = '(' + rows.length + '건)';
    if (!rows.length) {
      list.innerHTML = '<p class="ads-empty">' + (allAds.length ? '선택한 조건에 맞는 광고가 없습니다.' : '아직 공개된 업체 광고가 없습니다. 첫 광고를 등록해 보세요!') + ' <a href="#submit" style="font-weight:700;">업체 광고 등록하기 →</a></p>';
      return;
    }
    list.innerHTML = rows.map(adCard).join('');
  }

  function loadAds() {
    var list = document.getElementById('adsList');
    if (!list) return;
    fetch(ADS + '?select=' + SELECT_COLS + '&status=eq.approved&order=created_at.desc&limit=300', { headers: headers() })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (rows) { allAds = Array.isArray(rows) ? rows : []; renderList(); })
      .catch(function () { list.innerHTML = '<p class="ads-empty">광고 목록을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.</p>'; });
  }

  /* ---------- 신고 ---------- */
  function reportAd(id, btn) {
    var done = [];
    try { done = JSON.parse(localStorage.getItem('kbiz_ads_reported') || '[]'); } catch (e) {}
    if (done.indexOf(id) >= 0) { alert('이미 신고한 광고입니다.'); return; }
    var reason = prompt('신고 사유를 적어 주세요. (예: 허위 광고, 사기 의심, 부적절한 내용)', '');
    if (reason === null) return;
    reason = reason.trim().slice(0, 300);
    btn.disabled = true;
    fetch(REPORTS, { method: 'POST', headers: headers({ Prefer: 'return=minimal' }), body: JSON.stringify({ ad_id: id, reason: reason, client_key: clientKey() }) })
      .then(function (r) {
        if (r.ok) {
          done.push(id);
          try { localStorage.setItem('kbiz_ads_reported', JSON.stringify(done)); } catch (e) {}
          btn.textContent = '신고 접수됨';
          alert('신고가 접수되었습니다. 감사합니다.');
        } else {
          btn.disabled = false;
          return r.text().then(function (t) { alert(t.indexOf('already reported') >= 0 ? '이미 신고한 광고입니다.' : '신고를 접수하지 못했습니다. 잠시 후 다시 시도해 주세요.'); });
        }
      })
      .catch(function () { btn.disabled = false; alert('네트워크 오류로 신고하지 못했습니다.'); });
  }

  /* ---------- 등록 ---------- */
  function setupForm() {
    var f = document.getElementById('bizAdForm');
    if (!f) return;
    var msg = document.getElementById('adFormMsg');
    var btn = document.getElementById('adSubmitBtn');
    function say(text, ok) { msg.textContent = text; msg.className = 'ads-msg ' + (ok ? 'ok' : 'err'); }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = {};
      ['business_name', 'category', 'country', 'city', 'title', 'body', 'contact_website', 'contact_whatsapp', 'contact_kakao', 'contact_phone', 'image_url'].forEach(function (k) {
        d[k] = (f.elements[k] && f.elements[k].value || '').trim();
      });
      var hp = (f.elements.website_confirm && f.elements.website_confirm.value || '').trim();
      if (!d.business_name) return say('업체명을 입력해 주세요.', false);
      if (d.title.length < 2) return say('광고 제목을 2자 이상 입력해 주세요.', false);
      if (d.body.length < 10) return say('광고 내용을 10자 이상 입력해 주세요.', false);
      if (!(d.contact_website || d.contact_whatsapp || d.contact_kakao || d.contact_phone)) return say('연락처(홈페이지·WhatsApp·카카오톡 ID·전화번호) 중 최소 1개를 입력해 주세요.', false);
      if (d.contact_website && !/^https?:\/\//i.test(d.contact_website)) d.contact_website = 'https://' + d.contact_website;
      if (d.contact_website && !/^https?:\/\/[^\s]+\.[^\s]+/i.test(d.contact_website)) return say('홈페이지 주소 형식을 확인해 주세요.', false);
      if (d.image_url && !/^https:\/\//i.test(d.image_url)) return say('이미지 주소는 https:// 로 시작해야 합니다.', false);
      if (!document.getElementById('adAgree').checked) return say('연락처 공개 동의에 체크해 주세요.', false);
      if (hp) { // 허니팟: 봇으로 보고 접수하지 않음
        say('광고 등록 신청이 접수되었습니다. 운영진 확인 후 게시됩니다.', true);
        f.reset();
        return;
      }
      var last = 0;
      try { last = +(localStorage.getItem('kbiz_ads_last_submit') || 0); } catch (e) {}
      if (Date.now() - last < 60000) return say('잠시 후 다시 시도해 주세요. (1분에 1회 등록 가능)', false);

      var payload = { client_key: clientKey(), honeypot: '' };
      Object.keys(d).forEach(function (k) { payload[k] = d[k] === '' ? (k === 'city' ? '' : null) : d[k]; });
      btn.disabled = true;
      say('접수 중…', true);
      fetch(ADS, { method: 'POST', headers: headers({ Prefer: 'return=minimal' }), body: JSON.stringify(payload) })
        .then(function (r) {
          btn.disabled = false;
          if (r.ok) {
            try { localStorage.setItem('kbiz_ads_last_submit', String(Date.now())); } catch (e) {}
            f.reset();
            say('✅ 광고 등록 신청이 접수되었습니다. 운영진 확인(승인) 후 목록에 공개됩니다.', true);
          } else {
            return r.text().then(function (t) {
              if (t.indexOf('rate limited') >= 0) say('등록 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.', false);
              else say('등록하지 못했습니다. 입력 내용(글자 수, 연락처, 주소 형식)을 확인한 뒤 다시 시도해 주세요.', false);
            });
          }
        })
        .catch(function () { btn.disabled = false; say('네트워크 오류로 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.', false); });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderBanners();
    if (document.getElementById('adsList')) {
      loadAds();
      ['adsFilterCat', 'adsFilterCountry'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener('change', renderList);
      });
      document.getElementById('adsList').addEventListener('click', function (e) {
        var b = e.target.closest('[data-report]');
        if (b) reportAd(b.getAttribute('data-report'), b);
      });
      setupForm();
      if (location.hash === '#submit') setTimeout(function () { var s = document.getElementById('submit'); if (s) s.scrollIntoView(); }, 50);
    }
  });
})();
