/* 게시판(board.html) 국가별 배너 광고 5칸
 * ------------------------------------------------------------------
 * 실제 광고를 넣을 때는 아래 KBIZ_BOARD_ADS 에서 해당 국가 코드의 배열 중
 * 원하는 칸(0~4번째)을 다음 형태로 바꾸면 됩니다.
 *
 *   { image: 'assets/banners/파일명.png', href: 'https://광고주-사이트', alt: '광고 설명' }
 *
 * - image: 4:1 비율 이미지(권장 800x200px). 메인 배너와 같은 비율입니다.
 * - href: 광고를 눌렀을 때 이동할 주소. 비워 두면 partners.html 로 이동합니다.
 * - alt: 이미지 설명(선택).
 * - null 이면 "○○ 광고 문의" 자리표시가 보이고 partners.html 로 연결됩니다.
 * - 국가 코드는 왼쪽 "국가별 게시판 선택" 버튼의 data-board-country 값과 같습니다.
 *   all = 전 세계 통합 보기(공용 광고 5칸).
 * 예) 인도네시아 1번 칸에 광고:
 *   ID: [{ image: 'assets/banners/id-partner1.png', href: 'https://example.com', alt: '인도네시아 렌트카' }, null, null, null, null],
 * ------------------------------------------------------------------ */
(function () {
  'use strict';

  var KBIZ_BOARD_ADS = {
    all: [null, null, null, null, null], // 전 세계 통합 보기
    ID: [null, null, null, null, null], // 인도네시아
    VN: [null, null, null, null, null], // 베트남
    PH: [null, null, null, null, null], // 필리핀
    TH: [null, null, null, null, null], // 태국
    MY: [null, null, null, null, null], // 말레이시아
    SG: [null, null, null, null, null], // 싱가포르
    KH: [null, null, null, null, null], // 캄보디아
    JP: [null, null, null, null, null], // 일본
    CN: [null, null, null, null, null], // 중국
    TW: [null, null, null, null, null], // 대만
    HK: [null, null, null, null, null], // 홍콩
    US: [null, null, null, null, null], // 미국
    CA: [null, null, null, null, null], // 캐나다
    MX: [null, null, null, null, null], // 멕시코
    BR: [null, null, null, null, null], // 브라질
    DE: [null, null, null, null, null], // 독일
    PL: [null, null, null, null, null], // 폴란드
    HU: [null, null, null, null, null], // 헝가리
    CZ: [null, null, null, null, null], // 체코
    GB: [null, null, null, null, null], // 영국
    FR: [null, null, null, null, null], // 프랑스
    AT: [null, null, null, null, null], // 오스트리아 · 스위스
    ES: [null, null, null, null, null], // 스페인 · 네덜란드 · 이탈리아
    IN: [null, null, null, null, null], // 인도
    SA: [null, null, null, null, null], // 사우디아라비아
    AE: [null, null, null, null, null], // UAE
    UZ: [null, null, null, null, null], // 우즈베키스탄
    KZ: [null, null, null, null, null], // 카자흐스탄
    AU: [null, null, null, null, null], // 호주
    NZ: [null, null, null, null, null]  // 뉴질랜드
  };
  window.KBIZ_BOARD_ADS = KBIZ_BOARD_ADS;

  var SLOTS = 5;
  var DEFAULT_HREF = 'partners.html';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function countryLabel(code) {
    if (!code || code === 'all') return '';
    var btn = document.querySelector('[data-board-country="' + code + '"] span');
    var t = btn ? btn.textContent : code;
    // 앞의 국기 이모지 제거
    return t.replace(/^[\s\u{1F1E6}-\u{1F1FF}\uFE0F]+/u, '').trim();
  }

  function currentCountry() {
    var active = document.querySelector('[data-board-country].active');
    if (active) return active.dataset.boardCountry || 'all';
    try {
      var c = (new URLSearchParams(location.search).get('country') || '').toUpperCase();
      if (c && document.querySelector('[data-board-country="' + c + '"]')) return c;
    } catch (e) {}
    return 'all';
  }

  function render(code) {
    var grid = document.getElementById('boardCountryAdsGrid');
    var wrap = document.getElementById('boardCountryAds');
    if (!grid || !wrap) return;
    code = code || 'all';
    var list = KBIZ_BOARD_ADS[code] || [];
    var name = countryLabel(code);
    var title = name ? name + ' 광고 문의' : '광고 문의';
    var html = '';
    for (var i = 0; i < SLOTS; i++) {
      var ad = list[i];
      if (ad && ad.image) {
        html += '<a class="banner-slot" data-board-ad-slot="' + (i + 1) + '" href="' + esc(ad.href || DEFAULT_HREF) + '"' +
          (/^https?:/i.test(ad.href || '') ? ' target="_blank" rel="noopener sponsored"' : '') + '>' +
          '<img src="' + esc(ad.image) + '" alt="' + esc(ad.alt || (name ? name + ' 광고' : '광고')) + '" width="800" height="200" loading="lazy" decoding="async" /></a>';
      } else {
        html += '<a class="banner-slot banner-inquiry board-ad-placeholder" data-board-ad-slot="' + (i + 1) + '" href="' + DEFAULT_HREF + '">' +
          '<span class="board-ad-title">' + esc(title) + '</span>' +
          '<span class="board-ad-sub">이 자리에 업체 광고를 올려보세요</span></a>';
      }
    }
    grid.innerHTML = html;
    wrap.setAttribute('data-country', code);
    wrap.setAttribute('aria-label', (name ? name + ' ' : '') + '업체 배너 광고');
  }

  function init() {
    if (!document.getElementById('boardCountryAdsGrid')) return;
    render(currentCountry());
    document.querySelectorAll('[data-board-country]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        render(btn.dataset.boardCountry || 'all');
      });
    });
  }

  // kbiz-app.js가 DOMContentLoaded 때 ?country= 값으로 국가 버튼을 활성화하므로 그 뒤에 그립니다.
  if (document.readyState === 'complete') init();
  else document.addEventListener('DOMContentLoaded', init);
})();
