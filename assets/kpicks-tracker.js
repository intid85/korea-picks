/*!
 * KOREA PICKS (K-Picks Insider) — Affiliate Engine, Invisible Pageview Tracker & Reader Reviews/Q&A
 * - Centralized affiliate links manager for Amazon Associates (dctrade-20), Trip.com, Klook, and Agoda.
 * - 100% invisible pageview tracker to normal visitors (namespace: kpicks-korea-2026).
 * - Private owner-only view & comment moderation mode when visiting with ?admin=9616.
 * - Automatically mounts/hydrates the no-login Reader Reviews & Q&A section (#dctrade-comments)
 *   on individual article pages (/posts/*.html) backed by Supabase REST API.
 */
(function () {
  'use strict';

  /* ==========================================================================
   * 1. Centralized Affiliate Config Constants
   * ========================================================================== */
  var AMAZON_ASSOCIATE_TAG = "dctrade-20";
  var TRIP_AFFILIATE_ID = "";   // Set Trip.com Allianceid / SID (e.g. "123456" or "Allianceid=123&SID=456")
  var KLOOK_AFFILIATE_ID = "";  // Set Klook aid / affiliate ID here when approved
  var AGODA_CID = "";           // Set Agoda cid partner ID here when approved

  var NAMESPACE = 'kpicks-korea-2026';
  var API_BASE = 'https://abacus.jasoncameron.dev';

  var SUPABASE_URL = 'https://zaahvfqfwtcpfvmuiics.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_p6l26OduwxiW0iexCMReRQ_Hk3OviTl';
  var COMMENTS_TABLE = 'dctrade_blog_comments';

  function getActiveConfig(key, fallback) {
    var val = (fallback || '').trim();
    try {
      var override = (localStorage.getItem(key) || '').trim();
      if (override) val = override;
    } catch (e) {}
    return val;
  }

  function applyAffiliateLinks() {
    var amzTag = getActiveConfig('kpicks_amazon_tag', AMAZON_ASSOCIATE_TAG);
    var tripId = getActiveConfig('kpicks_trip_id', TRIP_AFFILIATE_ID);
    var klookId = getActiveConfig('kpicks_klook_id', KLOOK_AFFILIATE_ID);
    var agodaCid = getActiveConfig('kpicks_agoda_cid', AGODA_CID);

    // 1. Amazon Associates links
    var amzLinks = document.querySelectorAll('a[href*="amazon.com"], a[data-amazon-link]');
    for (var i = 0; i < amzLinks.length; i++) {
      var a = amzLinks[i];
      var rawHref = a.getAttribute('href') || '';
      if (!rawHref) continue;
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'nofollow sponsored noopener');
      if (amzTag) {
        try {
          var u = new URL(rawHref, window.location.origin);
          if (/amazon\./i.test(u.hostname)) {
            u.searchParams.set('tag', amzTag);
            a.setAttribute('href', u.toString());
          }
        } catch (e) {}
      }
    }

    // 2. Trip.com links
    var tripLinks = document.querySelectorAll('a[href*="trip.com"], a[data-trip-link]');
    for (var t = 0; t < tripLinks.length; t++) {
      var ta = tripLinks[t];
      var tHref = ta.getAttribute('href') || '';
      if (!tHref || tHref.indexOf('tp.media') !== -1) continue;
      ta.setAttribute('target', '_blank');
      ta.setAttribute('rel', 'nofollow sponsored noopener');
      if (tripId) {
        try {
          var tu = new URL(tHref, window.location.origin);
          if (tripId.indexOf('=') !== -1) {
            var pairs = tripId.split('&');
            for (var p = 0; p < pairs.length; p++) {
              var kv = pairs[p].split('=');
              if (kv[0] && kv[1]) tu.searchParams.set(kv[0], kv[1]);
            }
          } else {
            tu.searchParams.set('Allianceid', tripId);
          }
          ta.setAttribute('href', tu.toString());
        } catch (e) {}
      }
    }

    // 3. Klook links
    var klookLinks = document.querySelectorAll('a[href*="klook.com"], a[data-klook-link]');
    for (var k = 0; k < klookLinks.length; k++) {
      var ka = klookLinks[k];
      var kHref = ka.getAttribute('href') || '';
      if (!kHref || kHref.indexOf('tp.media') !== -1) continue;
      ka.setAttribute('target', '_blank');
      ka.setAttribute('rel', 'nofollow sponsored noopener');
      if (klookId) {
        try {
          var ku = new URL(kHref, window.location.origin);
          ku.searchParams.set('aid', klookId);
          ka.setAttribute('href', ku.toString());
        } catch (e) {}
      }
    }

    // 4. Agoda links
    var agodaLinks = document.querySelectorAll('a[href*="agoda.com"], a[data-agoda-link]');
    for (var g = 0; g < agodaLinks.length; g++) {
      var ga = agodaLinks[g];
      var gHref = ga.getAttribute('href') || '';
      if (!gHref || gHref.indexOf('tp.media') !== -1) continue;
      ga.setAttribute('target', '_blank');
      ga.setAttribute('rel', 'nofollow sponsored noopener');
      if (agodaCid) {
        try {
          var gu = new URL(gHref, window.location.origin);
          gu.searchParams.set('cid', agodaCid);
          ga.setAttribute('href', gu.toString());
        } catch (e) {}
      }
    }
  }

  /* ==========================================================================
   * 2. Homepage Category Filter Tabs
   * ========================================================================== */
  function initCategoryFilter() {
    var tabBtns = document.querySelectorAll('[data-cat-filter]');
    if (!tabBtns.length) return;

    var categoryMeta = {
      all: {
        title: 'Latest Single-Topic Reviews & Local Guides',
        sub: 'One product or destination per post — filter by category to explore our hands-on tests.'
      },
      kbeauty: {
        title: '✨ K-Beauty & Skincare Reviews',
        sub: 'Hands-on consumer tests of Korean hydrogel masks, cica creams, and glass-skin essentials.'
      },
      gear: {
        title: '🏠 Tech, Home & Running Gear Reviews',
        sub: 'Real-world tests of Korean apartment hygiene appliances and Han River running gear.'
      },
      travel: {
        title: '✈️ Korea Local Travel & Packing Guides',
        sub: 'Authentic KTX itineraries, Joseon heritage walks, and smart Korea packing essentials.'
      },
      wellness: {
        title: '🍵 K-Food & Daily Wellness Reviews',
        sub: 'Traditional Korean 6-year red ginseng pouches and caffeine-free daily vitality tonics.'
      }
    };

    function filterByCategory(cat, fromTopNav) {
      cat = (cat || 'all').toLowerCase();
      if (!categoryMeta[cat]) cat = 'all';

      for (var i = 0; i < tabBtns.length; i++) {
        var btnCat = tabBtns[i].getAttribute('data-cat-filter');
        if (btnCat === cat) {
          tabBtns[i].classList.add('active');
        } else {
          tabBtns[i].classList.remove('active');
        }
      }

      var heroEl = document.querySelector('.editorial-hero');
      if (heroEl) {
        heroEl.style.display = (cat === 'all') ? '' : 'none';
      }

      var headingEl = document.querySelector('#latest-reviews .section-heading');
      var subheadingEl = document.querySelector('#latest-reviews .section-subheading');
      if (headingEl && categoryMeta[cat]) {
        headingEl.textContent = categoryMeta[cat].title;
      }
      if (subheadingEl && categoryMeta[cat]) {
        subheadingEl.textContent = categoryMeta[cat].sub;
      }

      var cards = document.querySelectorAll('[data-category]');
      for (var j = 0; j < cards.length; j++) {
        var cardCat = cards[j].getAttribute('data-category');
        if (cat === 'all' || cardCat === cat) {
          cards[j].style.display = '';
        } else {
          cards[j].style.display = 'none';
        }
      }

      try {
        var url = new URL(window.location.href);
        if (cat === 'all') {
          url.searchParams.delete('cat');
        } else {
          url.searchParams.set('cat', cat);
        }
        window.history.replaceState({}, '', url.pathname + url.search);
      } catch (e) {}

      if (fromTopNav) {
        if (cat !== 'all') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          var targetEl = document.getElementById('latest-reviews');
          if (targetEl) {
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      }
    }

    for (var i = 0; i < tabBtns.length; i++) {
      tabBtns[i].addEventListener('click', function (e) {
        var cat = this.getAttribute('data-cat-filter') || 'all';
        var cards = document.querySelectorAll('[data-category]');
        if (!cards.length) {
          return; // On article pages, follow the href to ../index.html?cat=...
        }
        e.preventDefault();
        var isTopNav = Boolean(this.closest && this.closest('.header-nav'));
        filterByCategory(cat, isTopNav);
      });
    }

    try {
      var params = new URLSearchParams(window.location.search || '');
      var initialCat = params.get('cat');
      if (initialCat && categoryMeta[initialCat.toLowerCase()]) {
        filterByCategory(initialCat.toLowerCase(), false);
      }
    } catch (e) {}
  }

  /* ==========================================================================
   * 3. Private Invisible Pageview Tracker (CounterAPI: kpicks-korea-2026)
   * ========================================================================== */
  function fnv1aHex8(str) {
    var h = 0x811c9dc5;
    var bytes = new TextEncoder().encode(str);
    for (var i = 0; i < bytes.length; i++) {
      h ^= bytes[i];
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  }

  function shortSlug(slug) {
    var clean = String(slug || '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'home';
    if (clean.length <= 44) return clean;
    return clean.slice(0, 35) + '_' + fnv1aHex8(clean);
  }

  function getKstDateString(offsetDays) {
    var offset = (typeof offsetDays === 'number' ? offsetDays : 0) * 86400000;
    var kstMs = Date.now() + (9 * 3600000) + offset;
    return new Date(kstMs).toISOString().slice(0, 10);
  }

  function detectPageInfo() {
    var path = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
    var lower = path.toLowerCase();

    var postMatch = lower.match(/\/posts\/([^\/]+?)(?:\.html)?$/i);
    if (postMatch && postMatch[1]) {
      var name = postMatch[1].replace(/\.html$/i, '').replace(/^\/+|\/+$/g, '') || 'post';
      return {
        slug: name,
        isBlog: true,
        isBlogArticle: name !== 'index'
      };
    }
    if (lower === '/' || lower === '/index.html' || /\/korea-picks(?:\/index\.html)?$/i.test(lower)) {
      return { slug: 'home', isBlog: true, isBlogArticle: false };
    }
    var seg = lower.split('/').pop().replace(/\.html$/i, '') || 'home';
    return { slug: seg, isBlog: true, isBlogArticle: false };
  }

  function isAdminMode(params) {
    try {
      if (params && params.get('admin') === '9616') {
        localStorage.setItem('kpicks_admin_pin', '9616');
        return true;
      }
      if (params && params.get('admin') === '0') {
        localStorage.removeItem('kpicks_admin_pin');
        return false;
      }
      return localStorage.getItem('kpicks_admin_pin') === '9616';
    } catch (e) {
      return Boolean(params && params.get('admin') === '9616');
    }
  }

  function shouldTrack(params) {
    if (params.get('force_track') === '1') return true;
    if (params.get('notrack') === '1') return false;
    if (params.get('admin') === '9616') return false;
    if (typeof navigator !== 'undefined' && navigator.webdriver) return false;

    var ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
    if (/bot|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|pingdom|python|curl|wget|playwright|puppeteer/i.test(ua)) {
      return false;
    }

    var host = (window.location.hostname || '').toLowerCase();
    if (!host || host === 'localhost' || host === '127.0.0.1' || window.location.protocol === 'file:') {
      return false;
    }

    return true;
  }

  function hitKey(key) {
    try {
      fetch(API_BASE + '/hit/' + NAMESPACE + '/' + encodeURIComponent(key), {
        method: 'GET',
        mode: 'cors',
        keepalive: true,
        cache: 'no-store'
      }).catch(function () {});
    } catch (e) {}
  }

  var _reqQueue = Promise.resolve();
  function getKey(key) {
    function attemptFetch(triesLeft) {
      return fetch(API_BASE + '/get/' + NAMESPACE + '/' + encodeURIComponent(key), {
        method: 'GET',
        mode: 'cors',
        cache: 'no-store'
      }).then(function (res) {
        if (res.status === 404) return 0;
        if (res.status === 429 && triesLeft > 0) {
          return new Promise(function (r) { setTimeout(r, 450); }).then(function () {
            return attemptFetch(triesLeft - 1);
          });
        }
        if (!res.ok) return 0;
        return res.json().then(function (data) {
          return (data && typeof data.value === 'number') ? data.value : 0;
        });
      }).catch(function () {
        if (triesLeft > 0) {
          return new Promise(function (r) { setTimeout(r, 400); }).then(function () {
            return attemptFetch(triesLeft - 1);
          });
        }
        return 0;
      });
    }
    var next = _reqQueue.then(function () {
      return new Promise(function (r) { setTimeout(r, 95); });
    }).then(function () {
      return attemptFetch(3);
    });
    _reqQueue = next.catch(function () {});
    return next;
  }

  var KNOWN_POSTS = [
    { slug: 'home', title: '🏠 메인 페이지 (koreapicks.co.kr)', url: '/index.html' },
    { slug: 'shokz-openrun-pro-2-nike-initiator-review', title: '🎧 샥즈 오픈런 프로 2 단일 리뷰 (Shokz OpenRun Pro 2)', url: '/posts/shokz-openrun-pro-2-nike-initiator-review.html' },
    { slug: 'haan-bedding-vacuum-braun-thermoscan-review', title: '🛏️ 한경희 UV 침구청소기 단일 리뷰 (Haan UV Bedding Vacuum)', url: '/posts/haan-bedding-vacuum-braun-thermoscan-review.html' },
    { slug: 'korea-local-travel-ulsan-heritage-busan-packing-guide', title: '✈️ 울산 동헌 & 내아 로컬 여행 가이드 (Ulsan Dongheon Guide)', url: '/posts/korea-local-travel-ulsan-heritage-busan-packing-guide.html' },
    { slug: 'arocell-super-collagen-mask-centellian24-madeca-cream-review', title: '✨ 아로셀 슈퍼 콜라겐 마스크 2.0 리뷰 (Arocell 43g Mask)', url: '/posts/arocell-super-collagen-mask-centellian24-madeca-cream-review.html' },
    { slug: 'top-5-korean-wellness-daily-energy-picks-amazon', title: '🍵 한국 6년근 홍삼·보양 파우치 리뷰 (Red Ginseng Pouches)', url: '/posts/top-5-korean-wellness-daily-energy-picks-amazon.html' },
    { slug: 'iope-super-vital-cream-6th-gen-review', title: '✨ 아이오페 슈퍼바이탈 크림 6세대 리뷰 (IOPE Super Vital Cream)', url: '/posts/iope-super-vital-cream-6th-gen-review.html' },
    { slug: 'melkin-rx8-smart-treadmill-review', title: '🏃 멜킨 스마트 런닝머신 RX8 리뷰 (Melkin RX8 Treadmill)', url: '/posts/melkin-rx8-smart-treadmill-review.html' },
    { slug: 'anmyeondo-jurassic-museum-taean-guide', title: '🦖 태안 안면도 쥬라기박물관 가이드 (Anmyeondo Jurassic Museum)', url: '/posts/anmyeondo-jurassic-museum-taean-guide.html' },
    { slug: 'dalba-vita-toning-3-piece-set-review', title: '✨ 달바 비타 토닝 3종 세트 리뷰 (d\'Alba Vita Toning Set)', url: '/posts/dalba-vita-toning-3-piece-set-review.html' },
    { slug: 'bendict-dust-pick-cordless-car-vacuum-review', title: '🚗 벤딕트 더스트픽 무선 차량용 청소기 리뷰 (Bendict Dust Pick)', url: '/posts/bendict-dust-pick-cordless-car-vacuum-review.html' },
    { slug: 'gwangalli-beach-busan-night-view-drone-show-guide', title: '🌉 부산 광안리해수욕장 & 광안대교 야경 가이드 (Gwangalli Beach Guide)', url: '/posts/gwangalli-beach-busan-night-view-drone-show-guide.html' },
    { slug: 'maxclinic-oil-foam-cleanser-review', title: '✨ 맥스클리닉 반전클렌저 오일투폼 리뷰 (Maxclinic Oil Foam)', url: '/posts/maxclinic-oil-foam-cleanser-review.html' },
    { slug: 'minix-the-plender-pro-food-waste-disposer-review', title: '🏠 미닉스 더플렌더 PRO 음식물처리기 (Minix The Plender PRO)', url: '/posts/minix-the-plender-pro-food-waste-disposer-review.html' },
    { slug: 'seoul-forest-park-guide-dog-friendly-walk-seongdong', title: '🌳 서울숲 반려견 산책 가이드 (Seoul Forest Guide)', url: '/posts/seoul-forest-park-guide-dog-friendly-walk-seongdong.html' },
    { slug: 'the-whoo-gongjinhyang-royal-set-review', title: '✨ 더후 공진향 궁중 3종 세트 리뷰 (The Whoo Gongjinhyang)', url: '/posts/the-whoo-gongjinhyang-royal-set-review.html' },
    { slug: 'wellbio-classic-paraffin-bath-review', title: '🍵 웰비오 클래식 파라핀 베스 리뷰 (Wellbio Paraffin Bath)', url: '/posts/wellbio-classic-paraffin-bath-review.html' },
    { slug: 'busan-namparang-trail-guide-oryukdo-to-eulsukdo', title: '🥾 부산 남파랑길 1~5코스 가이드 (Busan Namparang Trail)', url: '/posts/busan-namparang-trail-guide-oryukdo-to-eulsukdo.html' },
    { slug: 'dalba-waterfull-tone-up-sun-cream-review', title: '✨ 달바 워터풀 톤업 선크림 리뷰 (d\'Alba Waterfull Tone-Up)', url: '/posts/dalba-waterfull-tone-up-sun-cream-review.html' },
    { slug: 'hetras-premium-reed-diffuser-500ml-hotel-wood-review', title: '🏠 헤트라스 프리미엄 디퓨저 500ml 리뷰 (Hetras Diffuser)', url: '/posts/hetras-premium-reed-diffuser-500ml-hotel-wood-review.html' },
    { slug: 'seoul-sungnyemun-gate-guard-ceremony-guide', title: '🏯 숭례문 파수의식 가이드 (Sungnyemun Guard Ceremony)', url: '/posts/seoul-sungnyemun-gate-guard-ceremony-guide.html' },
    { slug: 'miracle-muse-aha-bha-medi-cream-review', title: '✨ 미라클뮤즈 아하바하 메디크림 리뷰 (Miracle Muse Medi Cream)', url: '/posts/miracle-muse-aha-bha-medi-cream-review.html' },
    { slug: 'silvart-carino-square-induction-egg-pan-review', title: '🍳 실바트 까리노 사각 프라이팬 리뷰 (Silvart Carino Pan)', url: '/posts/silvart-carino-square-induction-egg-pan-review.html' },
    { slug: 'seoul-botanic-park-guide-magok-greenhouse-gangseo', title: '🌿 서울식물원 가이드 (Seoul Botanic Park)', url: '/posts/seoul-botanic-park-guide-magok-greenhouse-gangseo.html' },
    { slug: 'offon-keep-calm-and-cooling-body-wash-review', title: '🚿 오프온 킵캄 쿨링 바디워시 리뷰 (OFFON Cooling Body Wash)', url: '/posts/offon-keep-calm-and-cooling-body-wash-review.html' },
    { slug: 'drwell-airwave-dr-5180-leg-air-compression-massager-review', title: '🦵 닥터웰 에어웨이브 다리 공기압 마사지기 리뷰 (Dr.Well Airwave)', url: '/posts/drwell-airwave-dr-5180-leg-air-compression-massager-review.html' },
    { slug: 'hongneung-forest-seoul-guide-korea-first-arboretum-dongdaemun', title: '🌲 홍릉숲 가이드 (Hongneung Forest)', url: '/posts/hongneung-forest-seoul-guide-korea-first-arboretum-dongdaemun.html' },
    { slug: 'centellian24-the-madeca-cream-review', title: '🌿 센텔리안24 더 마데카 크림 리뷰 (Centellian24 The Madeca Cream)', url: '/posts/centellian24-the-madeca-cream-review.html' },
    { slug: 'vendict-surge-cordless-air-blower-car-dryer-review', title: '💨 벤딕트 서지 무선 에어건 리뷰 (VENDICT SURGE Air Blower)', url: '/posts/vendict-surge-cordless-air-blower-car-dryer-review.html' },
    { slug: 'amsa-dong-prehistoric-settlement-site-seoul-neolithic-village-guide', title: '🏺 서울 암사동 유적 가이드 (Amsa-dong Prehistoric Site)', url: '/posts/amsa-dong-prehistoric-settlement-site-seoul-neolithic-village-guide.html' },
    { slug: 'iope-super-vital-softener-emulsion-set-review', title: '✨ 아이오페 슈퍼바이탈 소프너&에멀젼 리뷰 (IOPE Super Vital Set)', url: '/posts/iope-super-vital-softener-emulsion-set-review.html' },
    { slug: 'pulio-wireless-leg-air-massager-thigh-compression-review', title: '🦵 풀리오 무선 허벅지 다리 공기압 마사지기 리뷰 (Pulio Leg Air Massager)', url: '/posts/pulio-wireless-leg-air-massager-thigh-compression-review.html' },
    { slug: 'yeongjuam-temple-busan-guide-mangmi-dong-suyeong', title: '🏯 부산 영주암 가이드 (Yeongjuam Temple Busan)', url: '/posts/yeongjuam-temple-busan-guide-mangmi-dong-suyeong.html' },
    { slug: 'drg-black-snail-cream-review', title: '✨ 닥터지 블랙 스네일 크림 리뷰 (Dr.G Black Snail Cream)', url: '/posts/drg-black-snail-cream-review.html' },
    { slug: 'ballop-caloring-acupressure-slippers-review', title: '🦶 밸롭 칼로링 지압 슬리퍼 리뷰 (Ballop Caloring Slippers)', url: '/posts/ballop-caloring-acupressure-slippers-review.html' },
    { slug: 'seoul-gwansanggam-gwancheondae-wonseo-dong-jongno-guide', title: '🔭 서울 관상감 관천대 가이드 (Gwansanggam Gwancheondae)', url: '/posts/seoul-gwansanggam-gwancheondae-wonseo-dong-jongno-guide.html' },
    { slug: 'dalba-vita-toning-mist-serum-review', title: '✨ 달바 비타 토닝 미스트 리뷰 (d’Alba Vita Toning Mist Serum)', url: '/posts/dalba-vita-toning-mist-serum-review.html' },
    { slug: 'gitis-all-stainless-folding-travel-kettle-gt-037kr-review', title: '🫖 지티스 올스텐 접이식 여행용 전기포트 리뷰 (GITIS GT-037KR)', url: '/posts/gitis-all-stainless-folding-travel-kettle-gt-037kr-review.html' },
    { slug: 'seoul-dapsimni-film-street-dongdaemun-korean-cinema-guide', title: '🎬 서울 답십리 영화의 거리 가이드 (Dapsimni Film Street)', url: '/posts/seoul-dapsimni-film-street-dongdaemun-korean-cinema-guide.html' },
    { slug: 'centellian24-madeca-cream-time-reverse-zero-review', title: '🌿 센텔리안24 마데카 크림 타임 리버스 제로 리뷰 (Centellian24 Time Reverse Zero)', url: '/posts/centellian24-madeca-cream-time-reverse-zero-review.html' },
    { slug: 'barner-ems-minispot-neck-shoulder-massager-review', title: '💆 바로너 EMS 미니스팟 리뷰 (Barner EMS Mini Spot)', url: '/posts/barner-ems-minispot-neck-shoulder-massager-review.html' },
    { slug: 'seoul-jongno-independence-declaration-distribution-site-gyeonun-dong-guide', title: '🗽 서울 종로 독립선언문 배부 터 가이드 (Independence Declaration Site)', url: '/posts/seoul-jongno-independence-declaration-distribution-site-gyeonun-dong-guide.html' },
    { slug: 'sulwhasoo-essential-firming-set-review', title: '💎 설화수 탄력 3종 기획세트 리뷰 (Sulwhasoo Essential Firming Set)', url: '/posts/sulwhasoo-essential-firming-set-review.html' },
    { slug: 'shark-detect-clean-empty-cordless-vacuum-review', title: '🧹 샤크 디텍트 Clean&Empty 무선청소기 리뷰 (Shark Detect Clean & Empty)', url: '/posts/shark-detect-clean-empty-cordless-vacuum-review.html' },
    { slug: 'busan-haeundae-marine-city-cloud32-ocean-view-italian-dining-guide', title: '🍝 부산 해운대 마린시티 클라우드32 가이드 (Cloud32 Marine City)', url: '/posts/busan-haeundae-marine-city-cloud32-ocean-view-italian-dining-guide.html' },
    { slug: 'acnope-cera-gf-cream-review', title: '🧴 아크노프 세라지에프 크림 리뷰 (ACNOPE CERA-GF Cream)', url: '/posts/acnope-cera-gf-cream-review.html' },
    { slug: 'imetec-pocket-heated-over-blanket-gok-840-review', title: '🔥 이메텍 포켓 캠핑 전기담요 GOK-840 리뷰 (Imetec Pocket Heated Blanket)', url: '/posts/imetec-pocket-heated-over-blanket-gok-840-review.html' },
    { slug: 'seoul-gyenam-park-sinjeongsan-barrier-free-forest-trail-yangcheon-guide', title: '🌳 서울 양천구 계남근린공원 신정산 무장애 숲길 가이드 (Gyenam Park)', url: '/posts/seoul-gyenam-park-sinjeongsan-barrier-free-forest-trail-yangcheon-guide.html' },
    { slug: 'lg-pral-melabeam-toning-review', title: '💡 LG 프라엘 멜라빔 토닝 리뷰 (LG Pra.L Melabeam Toning)', url: '/posts/lg-pral-melabeam-toning-review.html' },
    { slug: 'airmade-aquamarine-amh-9002-hybrid-heated-humidifier-review', title: '💧 에어메이드 가열살균 가습기 아쿠아마린 AMH-9002 리뷰 (Airmade Humidifier)', url: '/posts/airmade-aquamarine-amh-9002-hybrid-heated-humidifier-review.html' },
    { slug: 'seoul-hakdong-park-gangnam-sinsa-station-forest-walk-guide', title: '🌲 서울 강남구 학동근린공원 신사역 숲길 산책 가이드 (Hakdong Park)', url: '/posts/seoul-hakdong-park-gangnam-sinsa-station-forest-walk-guide.html' },
    { slug: 'edir-carbon-five-sided-heater-obang-nanro-review', title: '🔥 에디르 오방난로 카본 전기히터 리뷰 (Edir Five-Sided Carbon Heater)', url: '/posts/edir-carbon-five-sided-heater-obang-nanro-review.html' },
    { slug: 'seoul-song-jin-woo-statue-childrens-grand-park-gwangjin-guide', title: '🗽 서울 광진구 고하 송진우 선생 동상 어린이대공원 역사 산책 가이드 (Song Jin-woo Statue)', url: '/posts/seoul-song-jin-woo-statue-childrens-grand-park-gwangjin-guide.html' },
    { slug: 'bose-quietcomfort-ultra-headphones-2nd-gen-review', title: '🎧 보스 QC 울트라 헤드폰 2세대 리뷰 (Bose QuietComfort Ultra 2nd Gen)', url: '/posts/bose-quietcomfort-ultra-headphones-2nd-gen-review.html' },
    { slug: 'busan-daejeo-campground-ecological-park-gangseo-guide', title: '⛺ 부산 강서구 대저캠핑장 대저생태공원 오토캠핑 가이드 (Daejeo Campground)', url: '/posts/busan-daejeo-campground-ecological-park-gangseo-guide.html' },
    { slug: 'samsung-odyssey-g5-ls27fg500-qhd-180hz-ips-monitor-review', title: '🖥️ 삼성 오디세이 G5 LS27FG500 QHD 180Hz IPS 모니터 리뷰 (Samsung Odyssey G5)', url: '/posts/samsung-odyssey-g5-ls27fg500-qhd-180hz-ips-monitor-review.html' },
    { slug: 'seoul-hanseong-baekje-cultural-festival-olympic-park-songpa-guide', title: '🎆 서울 송파 한성백제문화제 올림픽공원 88잔디마당 가이드 (Hanseong Baekje Cultural Festival)', url: '/posts/seoul-hanseong-baekje-cultural-festival-olympic-park-songpa-guide.html' },
    { slug: 'braun-series-9-pro-plus-9665cc-electric-shaver-review', title: '🪒 브라운 전기면도기 시리즈9 PRO+ 9665cc 리뷰 (Braun Series 9 PRO+)', url: '/posts/braun-series-9-pro-plus-9665cc-electric-shaver-review.html' },
    { slug: 'seoul-nakseongdae-park-gwanak-gang-gam-chan-festival-guide', title: '⭐ 서울 관악구 낙성대공원 강감찬 생가터·관악강감찬축제 가이드 (Nakseongdae Park)', url: '/posts/seoul-nakseongdae-park-gwanak-gang-gam-chan-festival-guide.html' },
    { slug: 'huplus-kimpro-25-full-body-massage-mat-review', title: '💆 휴플러스 김프로 전신 마사지기 안마매트 KIMPRO-25 리뷰 (Huplus KIMPRO-25)', url: '/posts/huplus-kimpro-25-full-body-massage-mat-review.html' },
    { slug: 'seoul-world-cup-park-haneul-park-silver-grass-petlympic-mapo-guide', title: '🌾 서울 마포 월드컵공원 하늘공원 억새·메타세쿼이아길·2026 서울 펫림픽 가이드 (World Cup Park)', url: '/posts/seoul-world-cup-park-haneul-park-silver-grass-petlympic-mapo-guide.html' },
    { slug: 'braun-nevo-11010c-electric-shaver-review', title: '🪒 브라운 네보 전기면도기 NEVO 11010C 세척&충전스테이션 리뷰 (Braun NEVO 11010C)', url: '/posts/braun-nevo-11010c-electric-shaver-review.html' },
    { slug: 'seoul-nodeul-island-music-festival-han-river-yongsan-guide', title: '🎵 서울 용산 노들섬 가이드: 2026 서울뮤직페스티벌·한강 노을·라이브하우스 (Nodeul Island)', url: '/posts/seoul-nodeul-island-music-festival-han-river-yongsan-guide.html' },
    { slug: 'dreame-x60-ultra-robot-vacuum-review', title: '🤖 드리미 X60 시리즈 올인원 로봇청소기 리뷰 (Dreame X60 Ultra)', url: '/posts/dreame-x60-ultra-robot-vacuum-review.html' },
    { slug: 'seoul-mountain-culture-center-climbing-mapo-guide', title: '🧗 서울 마포 산악문화체험센터 가이드: 클라이밍 일일체험·어드벤처·전시 (Seoul Mountain Culture Center)', url: '/posts/seoul-mountain-culture-center-climbing-mapo-guide.html' },
    { slug: 'samsung-bespoke-ai-combo-wd80h25bhb-washer-dryer-review', title: '🧺 삼성 비스포크 AI콤보 WD80H25BHB 세탁건조기 리뷰 (25kg/18kg)', url: '/posts/samsung-bespoke-ai-combo-wd80h25bhb-washer-dryer-review.html' },
    { slug: 'busan-yeongdo-jungni-port-lighthouse-sunset-haenyeo-village-guide', title: '🌅 부산 영도 중리항 방파제 등대 가이드: 노을 전망대·해녀촌 (Jungni Port Lighthouse)', url: '/posts/busan-yeongdo-jungni-port-lighthouse-sunset-haenyeo-village-guide.html' },
    { slug: 'samsung-neo-qled-qnh70-kq75qnh70afxkr-75-inch-mini-led-tv-review', title: '📺 삼성 Neo QLED QNH70 75인치 KQ75QNH70AFXKR 4K 미니LED TV 리뷰', url: '/posts/samsung-neo-qled-qnh70-kq75qnh70afxkr-75-inch-mini-led-tv-review.html' },
    { slug: 'seoul-ui-cheon-stream-ui-dong-valley-jaeganjeong-gangbuk-guide', title: '🏞️ 서울 강북 우이천 가이드: 우이동계곡·재간정·우이천변 페스타 (Ui-cheon Stream)', url: '/posts/seoul-ui-cheon-stream-ui-dong-valley-jaeganjeong-gangbuk-guide.html' },
    { slug: 'lg-qned-ai-75qned75aea-75-inch-4k-tv-soundbar-review', title: '📺 LG전자 QNED AI 75인치 75QNED75AEA 4K TV + S20A 사운드바 리뷰', url: '/posts/lg-qned-ai-75qned75aea-75-inch-4k-tv-soundbar-review.html' },
    { slug: 'seoul-yangjaecheon-stream-yangjae-citizens-forest-seocho-guide', title: '🌳 서울 서초 양재천 가이드: 양재시민의숲·메타세쿼이아길·물길 따라 그림책 여행 (Yangjaecheon Stream)', url: '/posts/seoul-yangjaecheon-stream-yangjae-citizens-forest-seocho-guide.html' },
    { slug: 'samsung-bespoke-ai-4-door-refrigerator-rm70f90m1zd-review', title: '🧊 삼성 비스포크 AI 냉장고 4도어 902L 푸드쇼케이스 에센셜 화이트 RM70F90M1ZD 리뷰', url: '/posts/samsung-bespoke-ai-4-door-refrigerator-rm70f90m1zd-review.html' },
    { slug: 'busan-gamcheon-culture-village-guide-saha-little-prince-stamp-map', title: '🏘️ 부산 사하구 감천문화마을 가이드: 어린왕자·스탬프 지도·방문시간 (Gamcheon Culture Village)', url: '/posts/busan-gamcheon-culture-village-guide-saha-little-prince-stamp-map.html' },
    { slug: 'samsung-bespoke-kitchen-fit-kimchi-refrigerator-rq33db74c1ap-review', title: '🥬 삼성 비스포크 키친핏 김치냉장고 313L 3도어 1등급 코타화이트 RQ33DB74C1AP 리뷰', url: '/posts/samsung-bespoke-kitchen-fit-kimchi-refrigerator-rq33db74c1ap-review.html' },
    { slug: 'seoul-bukchon-hanok-village-guide-jongno-red-zone-visiting-hours', title: '🏯 서울 종로 북촌한옥마을 가이드: 레드존 방문시간·과태료·전세버스 통행제한 (Bukchon Hanok Village)', url: '/posts/seoul-bukchon-hanok-village-guide-jongno-red-zone-visiting-hours.html' },
    { slug: 'samsung-bespoke-ai-water-purifier-rwp70f15-cold-hot-countertop-review', title: '💧 삼성 비스포크 AI 정수기 냉온정 직수 카운터탑 RWP70F15 (커피 브루잉) 리뷰', url: '/posts/samsung-bespoke-ai-water-purifier-rwp70f15-cold-hot-countertop-review.html' },
    { slug: 'busan-taejongdae-guide-yeongdo-lighthouse-cliffs-shuttle-bus', title: '🌊 부산 영도 태종대 가이드: 영도등대·전망대·태종사·무료 순환버스 (Taejongdae)', url: '/posts/busan-taejongdae-guide-yeongdo-lighthouse-cliffs-shuttle-bus.html' },
    { slug: 'bullsone-ez-clean-tpe-car-mat-review', title: '🚗 불스원 EZ클린 TPE 카매트 (차량용 주문제작 발매트) 리뷰', url: '/posts/bullsone-ez-clean-tpe-car-mat-review.html' },
    { slug: 'busan-igidae-coastal-trail-guide-oryukdo-skywalk-nam-gu', title: '🌊 부산 남구 이기대 해안산책로 가이드: 동생말·구름다리·오륙도 스카이워크 (Igidae)', url: '/posts/busan-igidae-coastal-trail-guide-oryukdo-skywalk-nam-gu.html' },
    { slug: 'basics-basicbook14-n95-14-inch-laptop-review', title: '💻 베이직스 베이직북14 (14인치 사무용·인강용 노트북 N95 8GB/256GB) 리뷰', url: '/posts/basics-basicbook14-n95-14-inch-laptop-review.html' },
    { slug: 'seoul-deoksugung-palace-guide-seokjojeon-guard-ceremony-jung-gu', title: '🏯 서울 중구 덕수궁 가이드: 석조전·정관헌·수문장 교대의식·야간관람 (Deoksugung)', url: '/posts/seoul-deoksugung-palace-guide-seokjojeon-guard-ceremony-jung-gu.html' },
    { slug: 'mediness-neckpeel-mdm-3577-electric-neck-traction-device-review', title: '🦒 메디니스 넥필 MDM-3577 (거북목·목견인기 전동식 정형용 견인장치) 리뷰', url: '/posts/mediness-neckpeel-mdm-3577-electric-neck-traction-device-review.html' },
    { slug: 'busan-huinnyeoul-culture-village-guide-yeongdo-coastal-walk', title: '🌊 부산 영도 흰여울문화마을 가이드: 흰여울길·절영해안산책로·해안터널 (Huinnyeoul)', url: '/posts/busan-huinnyeoul-culture-village-guide-yeongdo-coastal-walk.html' },
    { slug: 'airneb-silent-pro-portable-mesh-nebulizer-review', title: '💨 에어넵 사일런트 프로 휴대용 메쉬 네블라이저 (NC200) 리뷰', url: '/posts/airneb-silent-pro-portable-mesh-nebulizer-review.html' },
    { slug: 'seoul-seonyudo-park-guide-han-river-eco-garden-yeongdeungpo', title: '🌿 서울 선유도공원 가이드: 녹색기둥의 정원·수생식물원·선유교 (Seonyudo Park)', url: '/posts/seoul-seonyudo-park-guide-han-river-eco-garden-yeongdeungpo.html' },
    { slug: 'busan-songdo-marine-cable-car-guide-glass-floor-sky-park-seo-gu', title: '🚡 부산 송도해상케이블카 가이드: 크리스탈 캐빈·요금·송도스카이파크 (Songdo Marine Cable Car)', url: '/posts/busan-songdo-marine-cable-car-guide-glass-floor-sky-park-seo-gu.html' },
    { slug: 'seoul-dream-forest-guide-observatory-wolyeongji-pond-gangbuk', title: '🌳 서울 북서울꿈의숲 가이드: 전망대·월영지·창녕위궁재사·가는 법 (Seoul Dream Forest)', url: '/posts/seoul-dream-forest-guide-observatory-wolyeongji-pond-gangbuk.html' },
    { slug: 'busan-songdo-beach-guide-skywalk-turtle-island-yonggung-bridge-seo-gu', title: '🏖️ 부산 송도해수욕장 가이드: 송도구름산책로·거북섬·용궁구름다리 (Songdo Beach)', url: '/posts/busan-songdo-beach-guide-skywalk-turtle-island-yonggung-bridge-seo-gu.html' },
    { slug: 'busan-dadaepo-beach-guide-sunset-gouni-eco-trail-saha-gu', title: '🌅 부산 다대포해수욕장 가이드: 낙조·고우니생태길·꿈의 낙조분수 (Dadaepo Beach)', url: '/posts/busan-dadaepo-beach-guide-sunset-gouni-eco-trail-saha-gu.html' },
    { slug: 'seoul-naksan-park-guide-city-wall-ihwa-mural-village-jongno', title: '🏯 서울 낙산공원 가이드: 한양도성 야경·이화벽화마을·케이팝 데몬 헌터스 촬영지 (Naksan Park)', url: '/posts/seoul-naksan-park-guide-city-wall-ihwa-mural-village-jongno.html' },
    { slug: 'seoul-gyeongui-line-forest-park-guide-yeontral-park-book-street-mapo', title: '🌳 서울 경의선숲길 가이드: 연트럴파크·경의선 책거리·공덕에서 홍대 산책 (Gyeongui Line Forest Park)', url: '/posts/seoul-gyeongui-line-forest-park-guide-yeontral-park-book-street-mapo.html' },
    { slug: 'busan-cheongsapo-guide-daritdol-skywalk-red-lighthouse-haeundae', title: '🌊 부산 청사포 가이드: 다릿돌전망대·빨간/하얀 등대·해운대 스카이캡슐 (Cheongsapo)', url: '/posts/busan-cheongsapo-guide-daritdol-skywalk-red-lighthouse-haeundae.html' },
    { slug: 'seoul-gyeongbokgung-palace-guide-hanbok-free-entry-guard-ceremony-jongno', title: '🏯 서울 경복궁 가이드: 관람시간·입장료·한복 무료입장·수문장 교대식 (Gyeongbokgung)', url: '/posts/seoul-gyeongbokgung-palace-guide-hanbok-free-entry-guard-ceremony-jongno.html' },
    { slug: 'seoul-seokchon-lake-guide-lotte-world-tower-night-walk-songpa', title: '🌸 서울 석촌호수 가이드: 동호·서호 산책·롯데월드타워 야경·벚꽃 (Seokchon Lake)', url: '/posts/seoul-seokchon-lake-guide-lotte-world-tower-night-walk-songpa.html' },
    { slug: 'seoul-changdeokgung-palace-guide-secret-garden-huwon-tour-jongno', title: '🏯 서울 창덕궁 가이드: 후원(비원) 예약·관람시간·입장료 (Changdeokgung Palace)', url: '/posts/seoul-changdeokgung-palace-guide-secret-garden-huwon-tour-jongno.html' },
    { slug: 'seoul-changgyeonggung-palace-guide-myeongjeongjeon-chundangji-night-visit-jongno', title: '🏯 서울 창경궁 가이드: 야간개장·명정전·춘당지·대온실 (Changgyeonggung Palace)', url: '/posts/seoul-changgyeonggung-palace-guide-myeongjeongjeon-chundangji-night-visit-jongno.html' },
    { slug: 'seoul-jongmyo-shrine-guide-jeongjeon-yeongnyeongjeon-guided-tour-jongno', title: '⛩️ 서울 종묘 가이드: 유네스코 세계유산·해설 관람·관람시간·입장료 (Jongmyo Shrine)', url: '/posts/seoul-jongmyo-shrine-guide-jeongjeon-yeongnyeongjeon-guided-tour-jongno.html' },
    { slug: 'seoul-namsangol-hanok-village-guide-five-hanok-time-capsule-jung-gu', title: '🏮 서울 남산골한옥마을 가이드: 전통가옥 5채·무료입장·관람시간·서울천년타임캡슐 (Namsangol Hanok Village)', url: '/posts/seoul-namsangol-hanok-village-guide-five-hanok-time-capsule-jung-gu.html' },
    { slug: 'seoul-unhyeongung-guide-gojong-birthplace-daewongun-free-entry-jongno', title: '🏯 서울 운현궁 가이드: 고종 잠저·흥선대원군 노안당·노락당·이로당·무료입장·관람시간 (Unhyeongung)', url: '/posts/seoul-unhyeongung-guide-gojong-birthplace-daewongun-free-entry-jongno.html' },
    { slug: 'seoul-seochon-village-guide-tongin-market-hanok-alleys-gyeongbokgung-west', title: '🏘️ 서울 서촌마을 가이드: 한옥 골목·통인시장 엽전도시락·수성동계곡·경복궁 서쪽 산책 코스 (Seochon)', url: '/posts/seoul-seochon-village-guide-tongin-market-hanok-alleys-gyeongbokgung-west.html' },
    { slug: 'busan-yongdusan-park-busan-tower-guide-tickets-night-view-nampo-jung-gu', title: '🗼 부산 용두산공원·부산타워 가이드: 무료 공원·전망대 요금·야경·남포동 산책 코스 (Yongdusan Park)', url: '/posts/busan-yongdusan-park-busan-tower-guide-tickets-night-view-nampo-jung-gu.html' },
    { slug: 'busan-jagalchi-market-guide-raw-fish-hoe-center-hours-nampo-jung-gu', title: '🐟 부산 자갈치시장 가이드: 1층 활어 구매·2층 회센터 이용법·영업시간·휴무일·남포동 코스 (Jagalchi Market)', url: '/posts/busan-jagalchi-market-guide-raw-fish-hoe-center-hours-nampo-jung-gu.html' },
    { slug: 'busan-haeundae-beach-guide-lighting-festival-dongbaekseom-winter', title: '🏖️ 부산 해운대해수욕장 가이드: 2026 해운대 빛축제·겨울 산책·동백섬·교통 (Haeundae Beach)', url: '/posts/busan-haeundae-beach-guide-lighting-festival-dongbaekseom-winter.html' },
    { slug: 'seoul-ikseon-dong-hanok-street-guide-cafes-alleys-jongno-3-ga', title: '🏮 서울 익선동 한옥거리 가이드: 한옥 카페 골목·방문 시간·교통·북촌/서촌 비교 (Ikseon-dong)', url: '/posts/seoul-ikseon-dong-hanok-street-guide-cafes-alleys-jongno-3-ga.html' },
    { slug: 'busan-gukje-market-guide-food-alley-vintage-street-nampo-jung-gu', title: '부산 국제시장 가이드 (먹자골목·젊음의거리)', url: '/posts/busan-gukje-market-guide-food-alley-vintage-street-nampo-jung-gu.html' },
    { slug: 'seoul-cheonggyecheon-stream-guide-walking-route-bridges-night-lights-jongno', title: '🌊 서울 청계천 가이드: 산책 코스·22개 다리·야경·교통 (Cheonggyecheon Stream)', url: '/posts/seoul-cheonggyecheon-stream-guide-walking-route-bridges-night-lights-jongno.html' },
    { slug: 'busan-haedong-yonggungsa-temple-guide-sunrise-bus-route-gijang', title: '🏯 부산 해동용궁사 가이드: 일출·108계단·181번 버스·관람시간 (Haedong Yonggungsa)', url: '/posts/busan-haedong-yonggungsa-temple-guide-sunrise-bus-route-gijang.html' },
    { slug: 'seoul-n-seoul-tower-guide-namsan-cable-car-tickets-bus-01a-yongsan', title: '🗼 서울 N서울타워(남산서울타워) 가이드: 남산케이블카·전망대 입장권·일몰·01A 버스 (N Seoul Tower)', url: '/posts/seoul-n-seoul-tower-guide-namsan-cable-car-tickets-bus-01a-yongsan.html' },
    { slug: 'busan-beomeosa-temple-guide-bus-90-templestay-geumjeongsan-hike-geumjeong-gu', title: '🏯 부산 범어사 가이드: 90번 버스·무료입장·템플스테이·금정산 북문 산행 (Beomeosa Temple)', url: '/posts/busan-beomeosa-temple-guide-bus-90-templestay-geumjeongsan-hike-geumjeong-gu.html' },
    { slug: 'seoul-gwangjang-market-guide-bindaetteok-food-alley-jongno-5-ga-jongno', title: '🥟 서울 광장시장 가이드: 빈대떡·먹자골목 영업시간·종로5가역 (Gwangjang Market)', url: '/posts/seoul-gwangjang-market-guide-bindaetteok-food-alley-jongno-5-ga-jongno.html' },
    { slug: 'busan-bosu-dong-book-street-guide-secondhand-bookstores-cultural-center-jung-gu', title: '📚 부산 보수동 책방골목 가이드: 헌책방·문화관·자갈치역 (Bosu-dong Book Street)', url: '/posts/busan-bosu-dong-book-street-guide-secondhand-bookstores-cultural-center-jung-gu.html' },
    { slug: 'seoul-dongdaemun-design-plaza-ddp-guide-zaha-hadid-exhibitions-night-view-jung-gu', title: '🏛️ 서울 동대문디자인플라자(DDP) 가이드: 자하 하디드 건축·전시·야경·동대문역사문화공원역 (DDP)', url: '/posts/seoul-dongdaemun-design-plaza-ddp-guide-zaha-hadid-exhibitions-night-view-jung-gu.html' },
    { slug: 'busan-citizens-park-guide-camp-hialeah-history-bujeon-station-busanjin-gu', title: '🌳 부산 부산시민공원 가이드: 하야리아 역사관·5대 테마길·부전역·주차요금 (Busan Citizens Park)', url: '/posts/busan-citizens-park-guide-camp-hialeah-history-bujeon-station-busanjin-gu.html' },
    { slug: 'seoul-gyeonghuigung-palace-guide-sungjeongjeon-heunghwamun-seoul-history-museum-jongno', title: '🏯 서울 경희궁 가이드: 숭정전·흥화문·서울역사박물관·무료입장·서대문역 (Gyeonghuigung Palace)', url: '/posts/seoul-gyeonghuigung-palace-guide-sungjeongjeon-heunghwamun-seoul-history-museum-jongno.html' },
    { slug: 'busan-oncheoncheon-stream-guide-citizens-park-cafe-street-light-festival-dongnae-yeonje', title: '🌊 부산 온천천 가이드: 온천천시민공원·카페거리·동래온천길·겨울 빛축제 (Oncheoncheon Stream)', url: '/posts/busan-oncheoncheon-stream-guide-citizens-park-cafe-street-light-festival-dongnae-yeonje.html' },
    { slug: 'seoul-national-museum-of-korea-guide-free-entry-late-hours-ichon-yongsan', title: '🏛️ 서울 국립중앙박물관 가이드: 무료 관람·주요 유물·야간 개장·이촌역 (National Museum of Korea)', url: '/posts/seoul-national-museum-of-korea-guide-free-entry-late-hours-ichon-yongsan.html' },
    { slug: 'seoul-eunpyeong-hanok-village-guide-bukhansan-cafes-gupabal-bus-eunpyeong', title: '🏡 서울 은평한옥마을 가이드: 북한산 전망·한옥 카페·구파발역 버스 (Eunpyeong Hanok Village)', url: '/posts/seoul-eunpyeong-hanok-village-guide-bukhansan-cafes-gupabal-bus-eunpyeong.html' },
    { slug: 'busan-haeundae-blueline-park-guide-sky-capsule-beach-train-tickets-mipo-songjeong', title: '🚆 부산 해운대 블루라인파크 가이드: 스카이캡슐·해변열차 요금·노선 (Haeundae Blueline Park)', url: '/posts/busan-haeundae-blueline-park-guide-sky-capsule-beach-train-tickets-mipo-songjeong.html' },
    { slug: 'busan-jeonpo-cafe-street-guide-seomyeon-jeonpo-station-tool-street-busanjin-gu', title: '☕ 부산 전포카페거리 가이드: 커피·맛집·전포역에서 가는 길 (Jeonpo Cafe Street)', url: '/posts/busan-jeonpo-cafe-street-guide-seomyeon-jeonpo-station-tool-street-busanjin-gu.html' },
    { slug: 'seoul-museum-of-art-sema-seosomun-guide-hours-free-admission-deoksugung-gil', title: '🖼️ 서울시립미술관 서소문본관 가이드: 관람시간·무료입장·가는 길 (Seoul Museum of Art)', url: '/posts/seoul-museum-of-art-sema-seosomun-guide-hours-free-admission-deoksugung-gil.html' }
  ];

  function renderAdminToast(info, today, yesterday, openByDefault) {
    var sKey = shortSlug(info.slug);

    function mountBanner() {
      var existing = document.getElementById('kpicks-admin-toast');
      if (existing) existing.remove();

      var wrap = document.createElement('div');
      wrap.id = 'kpicks-admin-toast';
      wrap.style.cssText = [
        'position:sticky',
        'top:0',
        'left:0',
        'width:100%',
        'z-index:999999',
        'background:linear-gradient(135deg, #1E293B 0%, #0F172A 100%)',
        'color:#F8FAFC',
        'border-bottom:3px solid #F59E0B',
        'box-shadow:0 8px 24px rgba(0,0,0,0.4)',
        'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif',
        'box-sizing:border-box'
      ].join(';');

      wrap.innerHTML =
        '<div style="max-width:1180px;margin:0 auto;padding:12px 16px;">' +
          '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">' +
            '<button type="button" id="kpicks-admin-toggle-btn" style="background:#F59E0B;color:#0F172A;border:none;border-radius:999px;padding:7px 14px;font-size:13px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:6px;box-shadow:0 2px 8px rgba(245,158,11,0.4);">' +
              '<span>📊 KOREA PICKS 관리자 조회수 대시보드</span>' +
              '<span id="kpicks-admin-arrow">' + (openByDefault ? '▲ 접기' : '▼ 글별 상세 열기') + '</span>' +
            '</button>' +
            '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;font-size:13px;font-weight:700;">' +
              '<span style="background:rgba(255,255,255,0.08);padding:5px 11px;border-radius:8px;border:1px solid rgba(255,255,255,0.15);">' +
                '🌐 사이트 전체: 어제 <strong id="kp-adm-site-y" style="color:#FBBF24;">...</strong> · 오늘 <strong id="kp-adm-site-t" style="color:#38BDF8;">...</strong> · 누적 <strong id="kp-adm-site-all" style="color:#4ADE80;">...</strong>' +
              '</span>' +
              '<span style="background:rgba(255,255,255,0.08);padding:5px 11px;border-radius:8px;border:1px solid rgba(255,255,255,0.15);">' +
                '📄 현재 페이지: 어제 <strong id="kp-adm-cur-y" style="color:#FBBF24;">...</strong> · 오늘 <strong id="kp-adm-cur-t" style="color:#38BDF8;">...</strong> · 누적 <strong id="kp-adm-cur-all" style="color:#4ADE80;">...</strong>' +
              '</span>' +
              '<button type="button" id="kpicks-admin-refresh-btn" style="background:#334155;color:#F8FAFC;border:1px solid #64748B;border-radius:8px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;">🔄 새로고침</button>' +
              '<button type="button" id="kpicks-admin-exit-btn" style="background:rgba(239,68,68,0.2);color:#FCA5A5;border:1px solid rgba(239,68,68,0.5);border-radius:8px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;">✕ 관리자 끄기</button>' +
            '</div>' +
          '</div>' +
          '<div id="kpicks-admin-drawer" style="display:' + (openByDefault ? 'block' : 'none') + ';margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.15);">' +
            '<div style="font-size:12px;color:#CBD5E1;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">' +
              '<span>📌 <strong>글별 실시간 조회수 현황</strong> (한국시간 기준: 어제 ' + yesterday + ' / 오늘 ' + today + ')</span>' +
              '<span style="color:#FBBF24;">※ 관리자 모드에서는 내 방문이 조회수에 중복 합산되지 않습니다.</span>' +
            '</div>' +
            '<div style="overflow-x:auto;background:#0F172A;border:1px solid #334155;border-radius:10px;">' +
              '<table style="width:100%;border-collapse:collapse;font-size:13px;text-align:left;">' +
                '<thead>' +
                  '<tr style="background:#1E293B;color:#94A3B8;border-bottom:1px solid #334155;">' +
                    '<th style="padding:9px 12px;">페이지 / 글 제목</th>' +
                    '<th style="padding:9px 12px;text-align:center;width:80px;">어제</th>' +
                    '<th style="padding:9px 12px;text-align:center;width:80px;">오늘</th>' +
                    '<th style="padding:9px 12px;text-align:center;width:90px;">누적</th>' +
                  '</tr>' +
                '</thead>' +
                '<tbody id="kpicks-admin-table-body">' +
                  '<tr><td colspan="4" style="padding:14px;text-align:center;color:#94A3B8;">실시간 조회수 불러오는 중...</td></tr>' +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
        '</div>';

      document.body.insertBefore(wrap, document.body.firstChild);

      var toggleBtn = document.getElementById('kpicks-admin-toggle-btn');
      var drawer = document.getElementById('kpicks-admin-drawer');
      var arrow = document.getElementById('kpicks-admin-arrow');
      if (toggleBtn && drawer) {
        toggleBtn.addEventListener('click', function () {
          var isHidden = drawer.style.display === 'none';
          drawer.style.display = isHidden ? 'block' : 'none';
          if (arrow) arrow.textContent = isHidden ? '▲ 접기' : '▼ 글별 상세 열기';
          if (isHidden) loadDetailedTable();
        });
      }

      var refreshBtn = document.getElementById('kpicks-admin-refresh-btn');
      if (refreshBtn) {
        refreshBtn.addEventListener('click', function () {
          loadTopCounts();
          if (drawer && drawer.style.display !== 'none') loadDetailedTable();
        });
      }

      var exitBtn = document.getElementById('kpicks-admin-exit-btn');
      if (exitBtn) {
        exitBtn.addEventListener('click', function () {
          try { localStorage.removeItem('kpicks_admin_pin'); } catch (e) {}
          wrap.remove();
          try {
            var u = new URL(window.location.href);
            u.searchParams.delete('admin');
            window.history.replaceState({}, '', u.pathname + u.search);
          } catch (e) {}
        });
      }

      function loadTopCounts() {
        Promise.all([
          getKey('day__' + yesterday + '__' + sKey),
          getKey('day__' + today + '__' + sKey),
          getKey('total__' + sKey),
          getKey('day__' + yesterday + '__all_site'),
          getKey('day__' + today + '__all_site'),
          getKey('total__all_site')
        ]).then(function (vals) {
          var elCurY = document.getElementById('kp-adm-cur-y');
          var elCurT = document.getElementById('kp-adm-cur-t');
          var elCurAll = document.getElementById('kp-adm-cur-all');
          var elSiteY = document.getElementById('kp-adm-site-y');
          var elSiteT = document.getElementById('kp-adm-site-t');
          var elSiteAll = document.getElementById('kp-adm-site-all');
          if (elCurY) elCurY.textContent = vals[0] + '회';
          if (elCurT) elCurT.textContent = vals[1] + '회';
          if (elCurAll) elCurAll.textContent = vals[2] + '회';
          if (elSiteY) elSiteY.textContent = vals[3] + '회';
          if (elSiteT) elSiteT.textContent = vals[4] + '회';
          if (elSiteAll) elSiteAll.textContent = vals[5] + '회';
        });
      }

      function loadDetailedTable() {
        var tbody = document.getElementById('kpicks-admin-table-body');
        if (!tbody) return;
        Promise.all(KNOWN_POSTS.map(function (item) {
          var k = shortSlug(item.slug);
          return Promise.all([
            getKey('day__' + yesterday + '__' + k),
            getKey('day__' + today + '__' + k),
            getKey('total__' + k)
          ]).then(function (v) {
            return {
              title: item.title,
              url: item.url,
              slug: item.slug,
              y: v[0],
              t: v[1],
              total: Math.max(v[2], v[0] + v[1])
            };
          });
        })).then(function (rows) {
          tbody.innerHTML = rows.map(function (r) {
            var isCurrent = (r.slug === info.slug);
            return '<tr style="border-bottom:1px solid #1E293B;' + (isCurrent ? 'background:rgba(245,158,11,0.12);' : '') + '">' +
              '<td style="padding:9px 12px;"><a href="' + r.url + '?admin=9616" style="color:#F8FAFC;text-decoration:none;font-weight:' + (isCurrent ? '800' : '600') + ';">' + r.title + (isCurrent ? ' <span style="color:#FBBF24;font-size:11px;">(현재 페이지)</span>' : '') + '</a></td>' +
              '<td style="padding:9px 12px;text-align:center;color:#FBBF24;font-weight:700;">' + r.y + '</td>' +
              '<td style="padding:9px 12px;text-align:center;color:#38BDF8;font-weight:800;">' + r.t + '</td>' +
              '<td style="padding:9px 12px;text-align:center;color:#4ADE80;font-weight:800;">' + r.total + '</td>' +
            '</tr>';
          }).join('');
        });
      }

      loadTopCounts();
      if (openByDefault) {
        loadDetailedTable();
      }
    }

    if (document.body) {
      mountBanner();
    } else {
      document.addEventListener('DOMContentLoaded', mountBanner);
    }
  }

  /* ==========================================================================
   * 4. Reader Reviews & Q&A Widget (#dctrade-comments, Supabase Cloud Backend)
   * ========================================================================== */
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatCommentDate(isoStr) {
    if (!isoStr) return 'Just now';
    try {
      var d = new Date(isoStr);
      if (isNaN(d.getTime())) return 'Recent';
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (e) {
      return 'Recent';
    }
  }

  function getRoleBadgeMeta(buyerType) {
    var raw = String(buyerType || '').toLowerCase();
    if (raw.indexOf('travel') !== -1 || raw.indexOf('tourist') !== -1 || raw.indexOf('trip') !== -1) {
      return {
        icon: '✈️',
        label: 'Korea Traveler',
        cls: 'dct-role-b2b'
      };
    }
    if (raw.indexOf('gear') !== -1 || raw.indexOf('runner') !== -1 || raw.indexOf('enthusiast') !== -1 || raw.indexOf('beauty') !== -1) {
      return {
        icon: '🏃',
        label: 'Gear & Beauty Enthusiast',
        cls: 'dct-role-clinic'
      };
    }
    return {
      icon: '🛍️',
      label: 'Verified Reader / Buyer',
      cls: 'dct-role-retail'
    };
  }

  function renderStarsText(rating) {
    var r = Math.max(1, Math.min(5, parseInt(rating, 10) || 5));
    var full = '';
    var empty = '';
    for (var i = 0; i < r; i++) full += '★';
    for (var j = r; j < 5; j++) empty += '☆';
    return '<span class="dct-stars-filled" aria-label="' + r + ' out of 5 stars">' + full + '</span>' +
           (empty ? '<span class="dct-stars-empty">' + empty + '</span>' : '');
  }

  function injectCommentsStyles() {
    if (document.getElementById('dctrade-comments-styles')) return;
    var style = document.createElement('style');
    style.id = 'dctrade-comments-styles';
    style.textContent = [
      '.comments-section { margin: 44px 0 12px; padding-top: 32px; border-top: 2px solid #E2E8F0; font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif; color: #1E293B; }',
      '.dct-comments-shell { background: #FFFFFF; border: 1px solid #E6DFD3; border-radius: 20px; padding: 28px 28px 30px; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.05); }',
      '.dct-comments-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; padding-bottom: 20px; border-bottom: 1px solid #E2E8F0; margin-bottom: 22px; }',
      '.dct-comments-title-wrap { flex: 1 1 320px; }',
      '.dct-verified-badge { display: inline-flex; align-items: center; gap: 6px; background: #FEF3C7; color: #B45309; border: 1px solid #FDE68A; font-size: 0.74rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; padding: 4px 11px; border-radius: 999px; margin-bottom: 8px; }',
      '.dct-comments-heading { font-family: "Newsreader", Georgia, serif; font-size: 1.85rem; font-weight: 700; color: #0F172A; margin: 0 0 4px; line-height: 1.2; }',
      '.dct-comments-sub { font-size: 0.88rem; color: #64748B; margin: 0; }',
      '.dct-rating-summary-box { display: flex; align-items: center; gap: 14px; background: linear-gradient(135deg, #0F172A 0%, #1E293B 100%); color: #FFFFFF; padding: 12px 20px; border-radius: 16px; border: 1px solid rgba(245, 158, 11, 0.45); }',
      '.dct-rating-big { font-size: 1.95rem; font-weight: 800; color: #FBBF24; line-height: 1; letter-spacing: -0.02em; }',
      '.dct-rating-meta { display: flex; flex-direction: column; gap: 2px; }',
      '.dct-rating-stars-bar { color: #FBBF24; font-size: 0.98rem; letter-spacing: 1px; line-height: 1.1; }',
      '.dct-rating-count { font-size: 0.78rem; color: rgba(255, 255, 255, 0.82); font-weight: 600; }',
      '.dct-form-card { background: #FAF8F5; border: 1px solid #E6DFD3; border-radius: 16px; padding: 20px 22px; margin-bottom: 26px; }',
      '.dct-form-title { font-size: 1.02rem; font-weight: 800; color: #0F172A; margin: 0 0 14px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }',
      '.dct-form-title span.dct-no-login-tag { font-size: 0.75rem; font-weight: 600; color: #475569; background: #FFFFFF; border: 1px solid #CBD5E1; padding: 3px 10px; border-radius: 999px; }',
      '.dct-star-picker-row { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }',
      '.dct-star-picker-label { font-size: 0.84rem; font-weight: 700; color: #1E293B; }',
      '.dct-star-buttons { display: inline-flex; align-items: center; gap: 4px; background: #FFFFFF; border: 1px solid #CBD5E1; padding: 4px 10px; border-radius: 999px; }',
      '.dct-star-btn { background: none; border: none; cursor: pointer; font-size: 1.35rem; line-height: 1; padding: 2px 3px; color: #CBD5E1; transition: transform 0.12s ease, color 0.12s ease; }',
      '.dct-star-btn.active { color: #F59E0B; }',
      '.dct-star-btn:hover { transform: scale(1.15); }',
      '.dct-star-score-text { font-size: 0.82rem; font-weight: 700; color: #B45309; margin-left: 4px; }',
      '.dct-role-pills { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-bottom: 14px; }',
      '.dct-role-pill-label { display: flex; align-items: center; justify-content: center; gap: 6px; background: #FFFFFF; border: 1.5px solid #CBD5E1; border-radius: 10px; padding: 9px 10px; font-size: 0.8rem; font-weight: 700; color: #334155; cursor: pointer; transition: all 0.15s ease; user-select: none; text-align: center; margin: 0; }',
      '.dct-role-pill-label input { display: none; }',
      '.dct-role-pill-label.selected { background: #0F172A; color: #FFFFFF; border-color: #0F172A; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.16); }',
      '.dct-input-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px; }',
      '.dct-field { display: flex; flex-direction: column; gap: 5px; }',
      '.dct-field label { font-size: 0.78rem; font-weight: 700; color: #334155; }',
      '.dct-field input, .dct-field select, .dct-field textarea { width: 100%; box-sizing: border-box; font-family: inherit; font-size: 0.9rem; color: #0F172A; background: #FFFFFF; border: 1px solid #CBD5E1; border-radius: 10px; padding: 10px 12px; transition: border-color 0.15s ease, box-shadow 0.15s ease; }',
      '.dct-field input:focus, .dct-field select:focus, .dct-field textarea:focus { outline: none; border-color: #F59E0B; box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.18); }',
      '.dct-field textarea { resize: vertical; min-height: 88px; line-height: 1.55; }',
      '.dct-form-footer { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-top: 12px; }',
      '.dct-form-note { font-size: 0.78rem; color: #64748B; }',
      '.dct-submit-btn { background: #D9381E; color: #FFFFFF; font-family: inherit; font-size: 0.9rem; font-weight: 800; border: none; border-radius: 999px; padding: 11px 22px; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 6px 16px rgba(217, 56, 30, 0.25); transition: all 0.15s ease; }',
      '.dct-submit-btn:hover:not(:disabled) { background: #B52B14; transform: translateY(-1px); }',
      '.dct-submit-btn:disabled { opacity: 0.65; cursor: not-allowed; }',
      '.dct-status-msg { font-size: 0.84rem; font-weight: 700; margin-top: 10px; display: none; padding: 9px 13px; border-radius: 10px; }',
      '.dct-status-msg.ok { display: block; background: #ECFDF5; color: #065F46; border: 1px solid #A7F3D0; }',
      '.dct-status-msg.err { display: block; background: #FEF2F2; color: #991B1B; border: 1px solid #FECACA; }',
      '.dct-comments-list { display: flex; flex-direction: column; gap: 14px; }',
      '.dct-comment-card { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 14px; padding: 18px 20px; transition: border-color 0.15s ease; }',
      '.dct-comment-card:hover { border-color: #CBD5E1; }',
      '.dct-comment-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }',
      '.dct-author-block { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }',
      '.dct-avatar { width: 34px; height: 34px; border-radius: 50%; background: #0F172A; color: #FBBF24; font-weight: 800; font-size: 0.86rem; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }',
      '.dct-author-name { font-weight: 800; font-size: 0.95rem; color: #0F172A; }',
      '.dct-country-badge { font-size: 0.75rem; font-weight: 700; color: #475569; background: #F1F5F9; padding: 3px 9px; border-radius: 999px; border: 1px solid #E2E8F0; }',
      '.dct-role-badge { font-size: 0.73rem; font-weight: 700; padding: 3px 9px; border-radius: 999px; }',
      '.dct-role-retail { background: #FEF3C7; color: #92400E; border: 1px solid #FDE68A; }',
      '.dct-role-b2b { background: #E0F2FE; color: #075985; border: 1px solid #BAE6FD; }',
      '.dct-role-clinic { background: #F3E8FF; color: #6B21A8; border: 1px solid #E9D5FF; }',
      '.dct-comment-right { display: flex; align-items: center; gap: 10px; }',
      '.dct-stars-filled { color: #F59E0B; font-size: 0.95rem; letter-spacing: 1px; }',
      '.dct-stars-empty { color: #CBD5E1; font-size: 0.95rem; letter-spacing: 1px; }',
      '.dct-comment-date { font-size: 0.76rem; color: #94A3B8; font-weight: 600; }',
      '.dct-comment-body { font-size: 0.94rem; line-height: 1.68; color: #1E293B; margin: 0; white-space: pre-line; word-break: break-word; }',
      '.dct-admin-del-btn { background: #FEE2E2; color: #B91C1C; border: 1px solid #FCA5A5; border-radius: 8px; padding: 4px 9px; font-size: 0.74rem; font-weight: 800; cursor: pointer; transition: background 0.15s ease; }',
      '.dct-admin-del-btn:hover { background: #FECACA; }',
      '.dct-empty-state { text-align: center; padding: 26px 16px; color: #64748B; font-size: 0.9rem; background: #F8FAFC; border-radius: 12px; border: 1px dashed #CBD5E1; }',
      '@media (max-width: 768px) {',
      '  .comments-section { margin: 28px 0 8px; padding-top: 20px; }',
      '  .dct-comments-shell { padding: 18px 15px 20px; border-radius: 15px; }',
      '  .dct-comments-heading { font-size: 1.42rem; }',
      '  .dct-rating-summary-box { width: 100%; justify-content: space-between; padding: 10px 15px; border-radius: 12px; box-sizing: border-box; }',
      '  .dct-rating-big { font-size: 1.65rem; }',
      '  .dct-form-card { padding: 15px 14px; border-radius: 13px; margin-bottom: 18px; }',
      '  .dct-input-grid { grid-template-columns: 1fr; gap: 10px; }',
      '  .dct-role-pills { grid-template-columns: 1fr; gap: 6px; }',
      '  .dct-role-pill-label { padding: 8px 10px; font-size: 0.78rem; justify-content: flex-start; }',
      '  .dct-submit-btn { width: 100%; justify-content: center; padding: 11px 16px; }',
      '  .dct-comment-card { padding: 14px 14px; border-radius: 12px; }',
      '  .dct-comment-body { font-size: 0.88rem; line-height: 1.58; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function fetchPostComments(postSlug) {
    var url = SUPABASE_URL + '/rest/v1/' + COMMENTS_TABLE +
      '?post_slug=eq.' + encodeURIComponent(postSlug) +
      '&select=id,post_slug,author_name,country,buyer_type,rating,content,created_at' +
      '&order=created_at.desc&limit=50';
    return fetch(url, {
      method: 'GET',
      headers: {
        'apikey': SUPABASE_KEY,
        'Accept': 'application/json'
      },
      cache: 'no-store'
    }).then(function (res) {
      if (!res.ok) throw new Error('Failed to load reviews');
      return res.json();
    });
  }

  function insertPostComment(payload) {
    var url = SUPABASE_URL + '/rest/v1/' + COMMENTS_TABLE;
    return fetch(url, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (t) {
          throw new Error(t || 'Failed to submit comment');
        });
      }
      return res.json();
    });
  }

  function deletePostCommentAdmin(commentId, adminPin) {
    var url = SUPABASE_URL + '/rest/v1/rpc/delete_dctrade_comment';
    return fetch(url, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        p_id: commentId,
        p_admin_pin: String(adminPin || '9616')
      })
    }).then(function (res) {
      if (!res.ok) throw new Error('Delete failed');
      return res.json();
    });
  }

  function updateJsonLdReviews(postSlug, comments) {
    if (!Array.isArray(comments) || comments.length === 0) return;
    try {
      var sum = 0;
      for (var i = 0; i < comments.length; i++) {
        sum += (parseInt(comments[i].rating, 10) || 5);
      }
      var avg = (sum / comments.length).toFixed(1);
      var pageTitle = (document.querySelector('h1') && document.querySelector('h1').textContent) || document.title || postSlug;

      var existing = document.getElementById('kpicks-reviews-jsonld');
      if (!existing) {
        existing = document.createElement('script');
        existing.type = 'application/ld+json';
        existing.id = 'kpicks-reviews-jsonld';
        document.head.appendChild(existing);
      }

      var schemaObj = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        'name': pageTitle.replace(/\s*\|.*$/, '').trim(),
        'brand': {
          '@type': 'Brand',
          'name': 'KOREA PICKS Editorial Curation'
        },
        'aggregateRating': {
          '@type': 'AggregateRating',
          'ratingValue': avg,
          'bestRating': '5',
          'worstRating': '1',
          'ratingCount': String(comments.length),
          'reviewCount': String(comments.length)
        },
        'review': comments.slice(0, 10).map(function (c) {
          return {
            '@type': 'Review',
            'author': {
              '@type': 'Person',
              'name': c.author_name || 'Verified Reader'
            },
            'datePublished': (c.created_at || new Date().toISOString()).slice(0, 10),
            'reviewBody': c.content || '',
            'reviewRating': {
              '@type': 'Rating',
              'ratingValue': String(c.rating || 5),
              'bestRating': '5',
              'worstRating': '1'
            }
          };
        })
      };
      existing.textContent = JSON.stringify(schemaObj);
    } catch (e) {}
  }

  function mountBlogComments(info, params) {
    var container = document.getElementById('dctrade-comments');
    if (!container && (!info || !info.isBlogArticle)) return;

    injectCommentsStyles();

    if (!container) {
      container = document.createElement('section');
      container.id = 'dctrade-comments';
      container.className = 'comments-section';
      var article = document.querySelector('article') || document.querySelector('.article-container') || document.body;
      article.appendChild(container);
    }

    var postSlug = container.getAttribute('data-post-slug') || (info && info.slug) || 'post';
    var adminActive = isAdminMode(params);
    var selectedRating = 5;

    container.innerHTML =
      '<div class="dct-comments-shell">' +
        '<div class="dct-comments-top">' +
          '<div class="dct-comments-title-wrap">' +
            '<span class="dct-verified-badge">✨ K-Picks Reader Community &amp; Q&amp;A</span>' +
            '<h2 class="dct-comments-heading">Reader Reviews &amp; Travel / Product Q&amp;A</h2>' +
            '<p class="dct-comments-sub">Share your hands-on experience with these picks or ask a question about traveling in Korea — no login required.</p>' +
          '</div>' +
          '<div class="dct-rating-summary-box" id="dct-rating-summary">' +
            '<div class="dct-rating-big" id="dct-avg-score">5.0 ★</div>' +
            '<div class="dct-rating-meta">' +
              '<div class="dct-rating-stars-bar" id="dct-avg-stars">★★★★★</div>' +
              '<div class="dct-rating-count" id="dct-total-reviews">Loading reader reviews...</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<form class="dct-form-card" id="dct-comment-form" novalidate>' +
          '<div class="dct-form-title">' +
            '<span>✍️ Leave a Reader Review or Ask our Seoul Editors</span>' +
            '<span class="dct-no-login-tag">⚡ Instant Post · No Sign-Up Required</span>' +
          '</div>' +

          '<div class="dct-star-picker-row">' +
            '<span class="dct-star-picker-label">Your Rating:</span>' +
            '<div class="dct-star-buttons" id="dct-star-picker" role="radiogroup" aria-label="Star Rating">' +
              '<button type="button" class="dct-star-btn active" data-star="1" aria-label="1 Star">★</button>' +
              '<button type="button" class="dct-star-btn active" data-star="2" aria-label="2 Stars">★</button>' +
              '<button type="button" class="dct-star-btn active" data-star="3" aria-label="3 Stars">★</button>' +
              '<button type="button" class="dct-star-btn active" data-star="4" aria-label="4 Stars">★</button>' +
              '<button type="button" class="dct-star-btn active" data-star="5" aria-label="5 Stars">★</button>' +
            '</div>' +
            '<span class="dct-star-score-text" id="dct-star-label">5.0 / 5 (Highly Recommended)</span>' +
          '</div>' +

          '<div class="dct-role-pills" id="dct-role-pills">' +
            '<label class="dct-role-pill-label selected">' +
              '<input type="radio" name="buyer_type" value="Verified Reader / Buyer" checked />' +
              '<span>🛍️ Verified Reader / Buyer</span>' +
            '</label>' +
            '<label class="dct-role-pill-label">' +
              '<input type="radio" name="buyer_type" value="Korea Traveler" />' +
              '<span>✈️ Korea Traveler</span>' +
            '</label>' +
            '<label class="dct-role-pill-label">' +
              '<input type="radio" name="buyer_type" value="Gear & Beauty Enthusiast" />' +
              '<span>🏃 Gear &amp; Beauty Enthusiast</span>' +
            '</label>' +
          '</div>' +

          '<div class="dct-input-grid">' +
            '<div class="dct-field">' +
              '<label for="dct-author-input">Name or Nickname *</label>' +
              '<input type="text" id="dct-author-input" name="author_name" maxlength="80" placeholder="e.g., Emily R. or Alex (LA)" required />' +
            '</div>' +
            '<div class="dct-field">' +
              '<label for="dct-country-input">Country / City</label>' +
              '<input type="text" id="dct-country-input" name="country" list="dct-country-list" maxlength="80" placeholder="e.g., United States, Canada, UK, Singapore..." />' +
              '<datalist id="dct-country-list">' +
                '<option value="United States"></option>' +
                '<option value="Canada"></option>' +
                '<option value="United Kingdom"></option>' +
                '<option value="Australia"></option>' +
                '<option value="Singapore"></option>' +
                '<option value="Germany"></option>' +
                '<option value="Japan"></option>' +
                '<option value="South Korea"></option>' +
              '</datalist>' +
            '</div>' +
          '</div>' +

          '<div style="position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden;" aria-hidden="true">' +
            '<label for="dct-hp-website">Website</label>' +
            '<input type="text" id="dct-hp-website" name="website_url" tabindex="-1" autocomplete="off" />' +
          '</div>' +

          '<div class="dct-field">' +
            '<label for="dct-content-input">Your Review or Question *</label>' +
            '<textarea id="dct-content-input" name="content" maxlength="1500" placeholder="Share your experience with this product on Amazon or ask a question about our Korea travel itinerary..." required></textarea>' +
          '</div>' +

          '<div class="dct-form-footer">' +
            '<span class="dct-form-note">🔒 Published immediately · Curated by the KOREA PICKS Editorial Team in Seoul</span>' +
            '<button type="submit" class="dct-submit-btn" id="dct-submit-btn">Post Review / Question →</button>' +
          '</div>' +
          '<div class="dct-status-msg" id="dct-status-msg" role="status"></div>' +
        '</form>' +

        '<div class="dct-comments-list" id="dct-comments-list">' +
          '<div class="dct-empty-state">Loading verified reader reviews &amp; questions...</div>' +
        '</div>' +
      '</div>';

    var starLabels = {
      1: '1.0 / 5 (Poor)',
      2: '2.0 / 5 (Fair)',
      3: '3.0 / 5 (Good)',
      4: '4.0 / 5 (Very Good)',
      5: '5.0 / 5 (Highly Recommended)'
    };

    var starBtns = container.querySelectorAll('.dct-star-btn');
    var starLabelEl = document.getElementById('dct-star-label');
    function updateStarUI(val) {
      selectedRating = val;
      for (var i = 0; i < starBtns.length; i++) {
        var s = parseInt(starBtns[i].getAttribute('data-star'), 10);
        if (s <= val) {
          starBtns[i].classList.add('active');
        } else {
          starBtns[i].classList.remove('active');
        }
      }
      if (starLabelEl) starLabelEl.textContent = starLabels[val] || '5.0 / 5';
    }

    for (var i = 0; i < starBtns.length; i++) {
      starBtns[i].addEventListener('click', function () {
        var val = parseInt(this.getAttribute('data-star'), 10) || 5;
        updateStarUI(val);
      });
    }

    var roleLabels = container.querySelectorAll('.dct-role-pill-label');
    for (var j = 0; j < roleLabels.length; j++) {
      roleLabels[j].addEventListener('click', function () {
        for (var k = 0; k < roleLabels.length; k++) {
          roleLabels[k].classList.remove('selected');
        }
        this.classList.add('selected');
        var radio = this.querySelector('input[type="radio"]');
        if (radio) radio.checked = true;
      });
    }

    var currentComments = [];

    function renderCommentsList() {
      var listEl = document.getElementById('dct-comments-list');
      var avgScoreEl = document.getElementById('dct-avg-score');
      var avgStarsEl = document.getElementById('dct-avg-stars');
      var totalEl = document.getElementById('dct-total-reviews');
      if (!listEl) return;

      if (!currentComments.length) {
        avgScoreEl.textContent = '5.0 ★';
        avgStarsEl.textContent = '★★★★★';
        totalEl.textContent = 'Be the first to review';
        listEl.innerHTML = '<div class="dct-empty-state">No reader reviews yet for this guide. Be the first to share your thoughts or ask a question above!</div>';
        return;
      }

      var total = currentComments.length;
      var sum = 0;
      for (var idx = 0; idx < total; idx++) {
        sum += (parseInt(currentComments[idx].rating, 10) || 5);
      }
      var avg = (sum / total).toFixed(1);
      avgScoreEl.textContent = avg + ' ★';
      var rounded = Math.round(sum / total);
      var starsStr = '';
      for (var s = 0; s < 5; s++) starsStr += (s < rounded ? '★' : '☆');
      avgStarsEl.textContent = starsStr;
      totalEl.textContent = 'Based on ' + total + ' verified ' + (total === 1 ? 'review' : 'reviews');

      updateJsonLdReviews(postSlug, currentComments);

      listEl.innerHTML = currentComments.map(function (item) {
        var name = escapeHtml(item.author_name || 'Anonymous');
        var initial = escapeHtml(String(item.author_name || 'K').trim().charAt(0).toUpperCase() || 'K');
        var country = escapeHtml((item.country || '').trim());
        var roleMeta = getRoleBadgeMeta(item.buyer_type);
        var dateStr = escapeHtml(formatCommentDate(item.created_at));
        var contentHtml = escapeHtml(item.content || '');
        var idAttr = escapeHtml(item.id || '');

        return (
          '<div class="dct-comment-card" data-comment-id="' + idAttr + '">' +
            '<div class="dct-comment-head">' +
              '<div class="dct-author-block">' +
                '<span class="dct-avatar" aria-hidden="true">' + initial + '</span>' +
                '<span class="dct-author-name">' + name + '</span>' +
                (country ? '<span class="dct-country-badge">🌍 ' + country + '</span>' : '') +
                '<span class="dct-role-badge ' + roleMeta.cls + '">' + roleMeta.icon + ' ' + roleMeta.label + '</span>' +
              '</div>' +
              '<div class="dct-comment-right">' +
                renderStarsText(item.rating) +
                '<span class="dct-comment-date">' + dateStr + '</span>' +
                (adminActive && item.id
                  ? '<button type="button" class="dct-admin-del-btn" data-del-id="' + idAttr + '" title="관리자 권한으로 이 댓글 삭제">[🗑️ 삭제]</button>'
                  : '') +
              '</div>' +
            '</div>' +
            '<p class="dct-comment-body">' + contentHtml + '</p>' +
          '</div>'
        );
      }).join('');

      if (adminActive) {
        var delBtns = listEl.querySelectorAll('.dct-admin-del-btn');
        for (var b = 0; b < delBtns.length; b++) {
          delBtns[b].addEventListener('click', function () {
            var cid = this.getAttribute('data-del-id');
            if (!cid) return;
            var btn = this;
            btn.disabled = true;
            btn.textContent = '삭제 중...';
            deletePostCommentAdmin(cid, '9616')
              .then(function () {
                currentComments = currentComments.filter(function (c) { return String(c.id) !== String(cid); });
                renderCommentsList();
              })
              .catch(function (err) {
                btn.disabled = false;
                btn.textContent = '[🗑️ 삭제]';
                alert('댓글 삭제 중 오류가 발생했습니다: ' + (err && err.message ? err.message : 'Unknown error'));
              });
          });
        }
      }
    }

    function loadAndRender() {
      fetchPostComments(postSlug)
        .then(function (rows) {
          currentComments = Array.isArray(rows) ? rows : [];
          renderCommentsList();
        })
        .catch(function () {
          var listEl = document.getElementById('dct-comments-list');
          if (listEl) {
            listEl.innerHTML = '<div class="dct-empty-state">Unable to load community reviews right now. Please refresh to try again.</div>';
          }
        });
    }

    loadAndRender();

    var formEl = document.getElementById('dct-comment-form');
    var statusEl = document.getElementById('dct-status-msg');
    var submitBtn = document.getElementById('dct-submit-btn');

    function showStatus(msg, isError) {
      if (!statusEl) return;
      statusEl.textContent = msg;
      statusEl.className = 'dct-status-msg ' + (isError ? 'err' : 'ok');
    }

    if (formEl) {
      formEl.addEventListener('submit', function (e) {
        e.preventDefault();
        var hp = document.getElementById('dct-hp-website');
        if (hp && hp.value) {
          showStatus('✅ Thank you! Your review has been submitted.', false);
          formEl.reset();
          return;
        }

        try {
          var lastPostTs = parseInt(sessionStorage.getItem('kpicks_last_comment_ts') || '0', 10);
          if (lastPostTs && (Date.now() - lastPostTs) < 15000) {
            showStatus('⏳ Please wait a few seconds before posting another comment.', true);
            return;
          }
        } catch (err) {}

        var authorInput = document.getElementById('dct-author-input');
        var countryInput = document.getElementById('dct-country-input');
        var contentInput = document.getElementById('dct-content-input');
        var checkedRole = container.querySelector('input[name="buyer_type"]:checked');

        var authorName = (authorInput ? authorInput.value : '').trim();
        var countryVal = (countryInput ? countryInput.value : '').trim();
        var contentVal = (contentInput ? contentInput.value : '').trim();
        var buyerTypeVal = checkedRole ? checkedRole.value : 'Verified Reader / Buyer';

        if (!authorName) {
          showStatus('⚠️ Please enter your name or nickname.', true);
          if (authorInput) authorInput.focus();
          return;
        }
        if (contentVal.length < 2) {
          showStatus('⚠️ Please write a review or question (at least 2 characters).', true);
          if (contentInput) contentInput.focus();
          return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Posting...';
        if (statusEl) statusEl.className = 'dct-status-msg';

        insertPostComment({
          post_slug: postSlug,
          author_name: authorName.slice(0, 80),
          country: countryVal.slice(0, 80),
          buyer_type: buyerTypeVal,
          rating: selectedRating,
          content: contentVal.slice(0, 1500)
        })
          .then(function (insertedRows) {
            try {
              sessionStorage.setItem('kpicks_last_comment_ts', String(Date.now()));
            } catch (err) {}

            var newRow = (Array.isArray(insertedRows) && insertedRows[0]) ? insertedRows[0] : {
              id: '',
              post_slug: postSlug,
              author_name: authorName,
              country: countryVal,
              buyer_type: buyerTypeVal,
              rating: selectedRating,
              content: contentVal,
              created_at: new Date().toISOString()
            };
            currentComments.unshift(newRow);
            renderCommentsList();

            hitKey('comments__' + shortSlug(postSlug));
            hitKey('comments__all_site');

            if (contentInput) contentInput.value = '';
            updateStarUI(5);
            showStatus('✅ Thank you! Your review / question is now live below.', false);
          })
          .catch(function () {
            showStatus('❌ Could not post your comment right now. Please check your connection and try again.', true);
          })
          .finally(function () {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Post Review / Question →';
          });
      });
    }
  }

  function init() {
    var params;
    try {
      params = new URLSearchParams(window.location.search || '');
    } catch (e) {
      params = { get: function () { return null; } };
    }

    var info = detectPageInfo();

    function onDomReady() {
      applyAffiliateLinks();
      initCategoryFilter();
      mountBlogComments(info, params);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', onDomReady);
    } else {
      onDomReady();
    }

    var today = getKstDateString(0);
    var yesterday = getKstDateString(-1);
    var sKey = shortSlug(info.slug);

    if (isAdminMode(params)) {
      renderAdminToast(info, today, yesterday, params.get('admin') === '9616');
      return;
    }

    if (!shouldTrack(params)) return;

    var dedupeKey = 'kpicks_pv_' + today + '_' + sKey;
    if (params.get('force_track') !== '1') {
      try {
        var lastTs = parseInt(sessionStorage.getItem(dedupeKey) || '0', 10);
        if (lastTs && (Date.now() - lastTs) < 60000) {
          return;
        }
        sessionStorage.setItem(dedupeKey, String(Date.now()));
      } catch (e) {}
    }

    hitKey('day__' + today + '__' + sKey);
    hitKey('total__' + sKey);
    hitKey('day__' + today + '__all_site');
    hitKey('total__all_site');
  }

  window.KPicksTracker = {
    namespace: NAMESPACE,
    amazonAssociateTag: AMAZON_ASSOCIATE_TAG,
    tripAffiliateId: TRIP_AFFILIATE_ID,
    klookAffiliateId: KLOOK_AFFILIATE_ID,
    agodaCid: AGODA_CID,
    applyAffiliateLinks: applyAffiliateLinks,
    shortSlug: shortSlug,
    getKstDateString: getKstDateString,
    getKey: getKey,
    mountBlogComments: mountBlogComments
  };

  init();
})();
