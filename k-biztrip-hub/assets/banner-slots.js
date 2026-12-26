/* 메인 페이지 배너 광고 20칸 설정
 * 슬롯을 바꾸려면 아래 slots 항목의 image / href / alt 만 수정하면 됩니다.
 * type: "sample" = 샘플(예시) 광고, "inquiry" = 광고 문의 배너, "ad" = 실제 광고
 * zone: "premium"(상단 프리미엄, 1200x260) / "category"(업종별 중단, 600x300) / "bottom"(하단, 600x200)
 */
window.KBIZ_BANNER_SLOTS = {
  inquiryHref: "ads.html#submit",
  zones: [
    { id: "premium", title: "⭐ 상단 프리미엄 배너", note: "메인 상단 노출" },
    { id: "category", title: "🗂 업종별 배너", note: "숙소 · 렌트카 · 통역 · 식당 · 무역" },
    { id: "bottom", title: "📌 하단 배너", note: "메인 하단 노출" }
  ],
  categories: [
    { id: "stay", label: "🏨 숙소" },
    { id: "rentcar", label: "🚗 렌트카·기사" },
    { id: "interpret", label: "🗣 통역" },
    { id: "restaurant", label: "🍚 식당" },
    { id: "trade", label: "📦 무역·물류" }
  ],
  slots: [
    { slot: 1,  zone: "premium", type: "sample",  image: "assets/banners/sample-premium-stay.png",    alt: "샘플 광고: 한빛 비즈니스 스테이 (예시 광고)", href: "" },
    { slot: 2,  zone: "premium", type: "sample",  image: "assets/banners/sample-premium-rentcar.png", alt: "샘플 광고: 블루라인 공항 픽업 (예시 광고)", href: "" },
    { slot: 3,  zone: "premium", type: "inquiry", image: "assets/banners/inquiry-premium.png",        alt: "광고 문의 - 상단 프리미엄 배너 자리" },
    { slot: 4,  zone: "premium", type: "inquiry", image: "assets/banners/inquiry-premium.png",        alt: "광고 문의 - 상단 프리미엄 배너 자리" },

    { slot: 5,  zone: "category", category: "stay",       type: "sample",  image: "assets/banners/sample-cat-stay.png",       alt: "샘플 광고: 다온 게스트하우스 (예시 광고)", href: "" },
    { slot: 6,  zone: "category", category: "stay",       type: "inquiry", image: "assets/banners/inquiry-category.png",      alt: "광고 문의 - 숙소 배너 자리" },
    { slot: 7,  zone: "category", category: "rentcar",    type: "inquiry", image: "assets/banners/inquiry-category.png",      alt: "광고 문의 - 렌트카 배너 자리" },
    { slot: 8,  zone: "category", category: "rentcar",    type: "inquiry", image: "assets/banners/inquiry-category.png",      alt: "광고 문의 - 렌트카 배너 자리" },
    { slot: 9,  zone: "category", category: "interpret",  type: "sample",  image: "assets/banners/sample-cat-interpret.png",  alt: "샘플 광고: 새길 비즈니스 통역 (예시 광고)", href: "" },
    { slot: 10, zone: "category", category: "interpret",  type: "inquiry", image: "assets/banners/inquiry-category.png",      alt: "광고 문의 - 통역 배너 자리" },
    { slot: 11, zone: "category", category: "restaurant", type: "sample",  image: "assets/banners/sample-cat-restaurant.png", alt: "샘플 광고: 초록식탁 한식당 (예시 광고)", href: "" },
    { slot: 12, zone: "category", category: "restaurant", type: "inquiry", image: "assets/banners/inquiry-category.png",      alt: "광고 문의 - 식당 배너 자리" },
    { slot: 13, zone: "category", category: "trade",      type: "inquiry", image: "assets/banners/inquiry-category.png",      alt: "광고 문의 - 무역·물류 배너 자리" },
    { slot: 14, zone: "category", category: "trade",      type: "inquiry", image: "assets/banners/inquiry-category.png",      alt: "광고 문의 - 무역·물류 배너 자리" },

    { slot: 15, zone: "bottom", type: "inquiry", image: "assets/banners/inquiry-bottom.png", alt: "광고 문의 - 하단 배너 자리" },
    { slot: 16, zone: "bottom", type: "inquiry", image: "assets/banners/inquiry-bottom.png", alt: "광고 문의 - 하단 배너 자리" },
    { slot: 17, zone: "bottom", type: "inquiry", image: "assets/banners/inquiry-bottom.png", alt: "광고 문의 - 하단 배너 자리" },
    { slot: 18, zone: "bottom", type: "inquiry", image: "assets/banners/inquiry-bottom.png", alt: "광고 문의 - 하단 배너 자리" },
    { slot: 19, zone: "bottom", type: "inquiry", image: "assets/banners/inquiry-bottom.png", alt: "광고 문의 - 하단 배너 자리" },
    { slot: 20, zone: "bottom", type: "inquiry", image: "assets/banners/inquiry-bottom.png", alt: "광고 문의 - 하단 배너 자리" }
  ]
};
