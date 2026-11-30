/**
 * 사이트 콘텐츠 스키마 (M9 CMS). 어드민 "사이트 관리"가 이 정의로 편집 폼을 만들고,
 * 공개 페이지는 같은 정의의 기본값 위에 DB(site_content)의 수정값을 덮어써서 렌더한다.
 *
 * 텍스트 줄바꿈 규칙: 값 안의 "\n" 은 줄바꿈. breaks="soft" 필드는 데스크톱에서만 줄바꿈(모바일은 이어짐),
 * breaks="hard" 필드는 항상 줄바꿈. (프로토타입의 <br class="lb"> / <br> 구분)
 */
import { SETTINGS_DOCS } from "@/lib/settings/schema";
import { SEO_DOCS } from "@/lib/seo/schema";
import { LEGAL_UPDATED } from "@/lib/legal/content";

export type FieldType = "text" | "textarea" | "image" | "link" | "number" | "boolean" | "color" | "select";
export type Field = {
  key: string;
  label: string;
  type: FieldType;
  hint?: string;
  breaks?: "soft" | "hard";
  options?: { value: string; label: string }[];
};
export type ListDef = { key: string; label: string; itemLabel: string; fields: Field[]; min?: number; max?: number };
export type DocDef = {
  id: string;
  page: "global" | "home" | "social" | "matching" | "apply" | "survey" | "news" | "partner" | "pricing" | "benefits" | "legal" | "settings" | "seo";
  label: string;
  description?: string;
  /** 「사이트에서 보기」가 이동할 섹션 앵커 (예: "#faq") */
  anchor?: string;
  /** 더 이상 화면에 쓰이지 않는 문서 — 어드민 목록에서 숨긴다 (저장된 값은 보존) */
  hidden?: boolean;
  fields: Field[];
  lists?: ListDef[];
  defaults: Record<string, unknown>;
};

const t = (key: string, label: string, breaks?: "soft" | "hard", hint?: string): Field => ({ key, label, type: "text", breaks, hint });
const ta = (key: string, label: string, breaks?: "soft" | "hard", hint?: string): Field => ({ key, label, type: "textarea", breaks, hint });
const img = (key: string, label: string, hint?: string): Field => ({ key, label, type: "image", hint });
const link = (key: string, label: string): Field => ({ key, label, type: "link", hint: "/로 시작하는 내부 주소 또는 https:// 주소" });
const bool = (key: string, label: string): Field => ({ key, label, type: "boolean" });
const color = (key: string, label: string, hint?: string): Field => ({ key, label, type: "color", hint });

export const DOCS: DocDef[] = [
  /* ---------- 전역 ---------- */
  {
    id: "global.brand",
    page: "global",
    label: "브랜드 · 연락처 · 푸터 정보",
    description: "GNB·푸터·메타 정보에 쓰이는 공통 값. 푸터에 보이는 헤드라인, 「서비스 문의」 열의 전화·이메일·인스타그램·주소, 맨 아래 저작권 표기와 사업자 정보(상호·대표자·사업자등록번호·주소), 「제휴문의」 아래 카카오톡 상담 버튼의 링크·문구를 모두 여기서 고칩니다. 푸터 메뉴 이름·열 제목은 「메뉴 이름」 섹션에서.",
    fields: [
      t("siteName", "사이트 이름"),
      t("metaDescription", "검색 결과 설명(메타)"),
      img("logoEmblem", "로고 엠블럼", "투명 PNG 권장"),
      img("logoText", "로고 텍스트(가로형)", "투명 PNG 권장"),
      t("ctaLabel", "GNB 버튼 문구"),
      link("ctaHref", "GNB 버튼 링크"),
      t("footerHeadline", "푸터 헤드라인 (로고 아래 두 줄)", "soft"),
      t("address", "주소 (푸터 「서비스 문의」 열)", "soft", "줄바꿈은 그대로 표시됩니다. 사업장 주소를 따로 적지 않으면 약관·푸터 하단 사업자 정보에도 이 주소가 쓰입니다"),
      t("phone", "전화 (푸터 · 약관 문의처)"),
      t("email", "이메일 (푸터 · 약관 문의처)"),
      t("instagramHandle", "인스타그램 계정 (@ 제외, 푸터에 @계정으로 표시)"),
      link("instagramUrl", "인스타그램 링크 (푸터 「인스타그램」 버튼 · @계정)"),
      link("kakaoUrl", "카카오톡 상담 링크 (푸터 「제휴문의」 아래 노란 버튼)"),
      t("kakaoLabel", "카카오톡 상담 버튼 문구", undefined, "링크를 비우면 버튼이 사라집니다"),
      t("partnerPhone", "제휴 담당 전화", undefined, "제휴문의 페이지(/partner)에 보입니다"),
      t("partnerEmail", "제휴 담당 이메일"),
      t("copyright", "저작권 표기 (푸터 맨 아래)"),
      t("bizName", "정식 상호", undefined, "사업자등록증의 상호. 비우면 푸터·약관의 사업자 정보가 표시되지 않습니다"),
      t("bizRep", "대표자"),
      t("bizNumber", "사업자등록번호", undefined, "예: 000-00-00000"),
      t("bizMailOrder", "통신판매업 신고번호", undefined, "신고 전이면 비워 두세요 (표시되지 않음)"),
      t("bizAddress", "사업장 주소 (푸터 하단 사업자 정보 · 약관 상단)", undefined, "비우면 위 '주소' 값을 한 줄로 씁니다"),
    ],
    defaults: {
      siteName: "RAUM SOCIAL CLUB",
      metaDescription: "아무나 오지 않는 곳, 그래서 편안한 곳. 가입 심사를 거친 멤버들이 라움의 공간에서 취향을 나누는 프라이빗 소셜 클럽.",
      logoEmblem: "/images/logo-emblem.png",
      logoText: "/images/logo-text-nav.png",
      ctaLabel: "RSC 상담 신청",
      ctaHref: "/fit-check",
      footerHeadline: "아무나 오지 않는 곳,\n그래서 편안한 곳.",
      address: "서울특별시 강남구 언주로 564, 4층 라움소셜클럽\n(역삼동, 라움아트센터)",
      phone: "02-6925-4786",
      email: "theraumai@gmail.com",
      instagramHandle: "raum_socialclub",
      instagramUrl: "https://www.instagram.com/raum_socialclub/",
      kakaoUrl: "https://pf.kakao.com/_xezfXj",
      kakaoLabel: "카카오톡 상담",
      partnerPhone: "010-9272-7783",
      partnerEmail: "se.na@theraum.co.kr",
      copyright: "© 2026 RAUM SOCIAL CLUB",
      bizName: "주식회사 트라움에스앤씨", bizRep: "김진민", bizNumber: "220-88-09054", bizMailOrder: "", bizAddress: "서울특별시 강남구 언주로 564 (역삼동)",
    },
  },
  {
    id: "global.theme2",
    page: "global",
    label: "색상 테마",
    description: "공개 사이트 전체의 색. 저장하면 바로 반영됩니다(브라우저 캐시가 남아 있으면 강력 새로고침). 사진·로고는 바뀌지 않고, 어드민 화면은 항상 기본 파랑을 유지합니다. 기본값: 흰 배경 · 검정 글자 · 파란 포인트(#0066ff).",
    fields: [
      color("cream", "페이지 배경"),
      color("ink", "본문 글자 (제목 · 본문)"),
      color("brown", "포인트 색 (파란 버튼 · 링크 · 배지 · 작은 영문 제목 · 체크 아이콘)"),
      color("brownHover", "포인트 진하게 (버튼에 마우스를 올렸을 때)"),
      color("gold", "검은 상자 안 포인트 (하단 상담 띠 · 다크 카드의 링크 색)"),
      color("goldHover", "검은 상자 안 포인트 호버"),
      color("sand", "교차 섹션 배경 (연회색 띠 · 푸터)"),
      color("sandDeep", "표 헤더 배경"),
    ],
    defaults: { cream: "#ffffff", ink: "#171719", brown: "#0066ff", brownHover: "#005eeb", gold: "#3385ff", goldHover: "#66a3ff", sand: "#f7f7f8", sandDeep: "#f4f4f5" },
  },
  {
    id: "global.nav",
    page: "global",
    label: "메뉴 이름 (상단 메뉴 · 푸터)",
    description: "상단 메뉴(GNB)와 푸터에 보이는 메뉴 이름입니다. 2026-11-23 부터 상단 메뉴는 브랜드소개(/#about) · 멤버십(/social) · 프로그램(/news) · 자주묻는질문(/social#faq) 네 개입니다(사용자 요청). 푸터 3열 「문의하기」는 카카오톡 상담(노란 버튼) + 제휴문의 →(테두리 버튼, 연락처는 제휴문의 페이지에서) 두 버튼과 각 버튼 위 한 줄 설명입니다. 링크 주소는 바뀌지 않고 이름만 바뀝니다. 「프로그램 예약(/programs)」「멤버십 안내(/pricing)」「내 예약」「로그인」은 리드 모드에서는 보이지 않습니다.",
    fields: [
      t("navSocial", "메뉴: 소셜클럽 페이지(/social) 이름", undefined, "2026-11-23 부터 기본 「멤버십」"), t("navMatching", "메뉴: 1:1 매칭"), t("navAbout", "메뉴: 브랜드소개"), t("navPrograms", "메뉴: 프로그램 예약(/programs, 리드 모드에서 숨김)"), t("navMembership", "메뉴: 멤버십 안내(/pricing, 리드 모드에서 숨김)"), t("navNews", "메뉴: 소식 페이지(/news) 이름", undefined, "2026-11-23 부터 기본 「프로그램」"), t("navFaq", "메뉴: 자주묻는질문(/social#faq)"),
      t("navMy", "메뉴: 내 예약"), t("navLogin", "메뉴: 로그인"), t("navLogout", "메뉴: 로그아웃"),
      t("footerMenuTitle", "푸터 1열 제목"), t("footerFaq", "푸터: 자주 묻는 질문"), t("footerApply", "푸터: 상담 신청"), t("footerContactTitle", "푸터 2열 제목 (서비스 문의)"), t("footerInquiryTitle", "푸터 3열 제목 (문의하기)"), t("footerKakaoNote", "푸터 3열: 카카오톡 상담 버튼 위 설명"), t("footerPartnerNote", "푸터 3열: 제휴문의 버튼 위 설명"), t("footerPartnerTitle", "푸터 3열 제휴문의 버튼 문구", undefined, "제휴문의 페이지(/partner)로 가는 테두리 버튼. 화살표는 자동으로 붙습니다"),
      t("legalTerms", "푸터: 이용약관"), t("legalPrivacy", "푸터: 개인정보처리방침"), t("legalRefund", "푸터: 환불규정"),
    ],
    defaults: {
      navSocial: "멤버십", navMatching: "1:1 매칭", navAbout: "브랜드소개", navPrograms: "프로그램", navMembership: "멤버십", navNews: "프로그램", navFaq: "자주묻는질문",
      navMy: "내 예약", navLogin: "로그인", navLogout: "로그아웃",
      footerMenuTitle: "메뉴", footerFaq: "자주 묻는 질문", footerApply: "상담 신청", footerContactTitle: "서비스 문의", footerInquiryTitle: "문의하기", footerKakaoNote: "멤버십 · 프로그램 문의", footerPartnerNote: "협업 · 제휴 제안", footerPartnerTitle: "제휴문의",
      legalTerms: "이용약관", legalPrivacy: "개인정보처리방침", legalRefund: "환불규정",
    },
  },

  /* ---------- 홈 ---------- */
  {
    id: "home.hero",
    page: "home",
    hidden: true, // 2026-11 두 갈래 홈(home.gate)으로 교체되어 화면에 쓰이지 않음
    label: "(사용 안 함) 옛 히어로",
    fields: [img("image", "배경 사진", "가로 1920px 이상 권장"), t("overline", "작은 제목"), ta("title", "큰 제목", "hard"), ta("body", "설명", "soft"), t("cta1Label", "버튼 1 문구"), link("cta1Href", "버튼 1 링크"), t("cta2Label", "버튼 2 문구"), link("cta2Href", "버튼 2 링크")],
    defaults: {
      image: "/images/hero.jpg",
      overline: "A CURATED LIFESTYLE COMMUNITY FOR SINGLES",
      title: "라움이 검증한 멤버가 모이는\n싱글 라이프스타일 커뮤니티",
      body: "아름다운 공간에서, 서로의 특별함을 발견하는 곳.\n문화와 취향을 함께하며 자연스럽게 서로를 발견합니다.",
      cta1Label: "RSC 상담 신청",
      cta1Href: "/fit-check",
      cta2Label: "프로그램 보기",
      cta2Href: "#social",
    },
  },
  {
    id: "home.about",
    page: "home",
    anchor: "#about",
    label: "01 소개 (NEW DEFINITION)",
    fields: [bool("visible", "표시"), t("label", "섹션 라벨"), t("title", "제목"), ta("p1", "본문 1", "hard"), ta("p2", "본문 2", "soft"), ta("quote", "인용문", "soft"), img("image", "사진")],
    defaults: {
      visible: true,
      label: "01  /  ABOUT RAUM SOCIAL CLUB",
      title: "라움소셜클럽이란",
      p1: "RAUM SOCIAL CLUB은 가입 심사를 거친 멤버들이\n라움의 공간에서 취향을 나누는 프라이빗 소셜 클럽입니다.\n전시를 보고, 와인을 나누고, 음악을 들은 뒤\n자연스럽게 이어지는 대화의 시간을 함께합니다.",
      p2: "처음 만나는 사람 앞에서 긴장하는 이유는 대개 상대를 모르기 때문입니다.\n이곳에서는 모두가 같은 기준을 통과했기에, 의심 대신 대화로 시작할 수 있습니다.\n그 안에서 어떤 관계가 시작될지는 멤버 여러분이 정합니다.",
      quote: "아름다운 공간에서,\n서로의 특별함을 발견하는 곳.",
      image: "https://vfjpouuwvwgiqpwttyup.supabase.co/storage/v1/object/public/site/2026-11-09/788dccd2-fa1c-4e1d-a4f8-d40607e3b4c6.png",
    },
  },
  {
    id: "home.why",
    page: "social",
    anchor: "#why",
    label: "02 관계의 순서 (ONE CLUB, MANY RELATIONSHIPS)",
    fields: [bool("visible", "표시"), t("label", "섹션 라벨"), ta("title", "제목", "hard"), ta("lead", "설명", "soft"), ta("closing", "마무리 문장", "soft")],
    lists: [{ key: "items", label: "단계 카드 (4장이면 한 줄에 4칸)", itemLabel: "카드", fields: [t("label", "라벨"), ta("text", "내용 (첫 줄이 제목처럼 보입니다)", "soft")], min: 1, max: 6 }],
    defaults: {
      visible: true,
      label: "02  /  ONE CLUB, MANY RELATIONSHIPS",
      title: "관계는 ‘순서’로\n만들어집니다",
      lead: "연애와 네트워킹 중 하나를 고르게 하지 않습니다. 관계의 종류가 아니라, 관계가 시작되는 순서를 설계합니다.",
      items: [
        { label: "STEP 1 · EXPERIENCE", text: "취향으로 모입니다.\n전시 · 와인 · 공연 · 웰니스 — 처음 만나는 이유가 ‘상대’가 아니라 ‘행사’라서 부담이 없습니다." },
        { label: "STEP 2 · PEOPLE", text: "검증된 사람과 대화합니다.\n모든 행사 뒤 네트워킹 시간. 같은 기준을 통과한 사람끼리라 처음부터 의심할 필요가 없습니다." },
        { label: "STEP 3 · REPEAT", text: "여러 번 다시 만납니다.\n연 77회 행사. 한 번 보고 판단하는 ‘면접’이 아니라, 자연스럽게 알아가는 시간이 쌓입니다." },
        { label: "STEP 4 · RELATIONSHIP", text: "관계는 멤버가 정합니다.\n친구 · 비즈니스 · 인연 — 무엇이 될지는 열어 둡니다." },
      ],
      closing: "좋은 사람을 소개하는 것이 아니라,\n좋은 사람이 모이는 자리를 만드는 것.",
    },
  },
  {
    id: "home.promise",
    page: "home",
    anchor: "#promise",
    label: "02 다른 이유 세 가지 (WHY RAUM SOCIAL CLUB)",
    fields: [bool("visible", "표시"), t("label", "섹션 라벨"), ta("title", "제목", "hard")],
    lists: [{ key: "items", label: "가치 카드", itemLabel: "카드", fields: [t("label", "라벨"), t("title", "제목"), ta("body", "설명", "soft")], min: 1, max: 6 }],
    defaults: {
      visible: true,
      label: "03  /  WHY RAUM SOCIAL CLUB",
      title: "RAUM SOCIAL CLUB이\n다른 세 가지 이유",
      items: [
        { label: "01 PEOPLE", title: "참여 전 최소 검증이 있습니다", body: "모든 멤버는 대면 인터뷰와 서류 확인을 거쳐 가입합니다.\n옆자리에 앉은 사람이 누구인지 걱정하지 않고, 대화 자체에 집중할 수 있습니다." },
        { label: "02 TIME", title: "모든 행사 뒤에 네트워킹 시간이 있습니다", body: "공연이 끝나도, 전시를 다 봐도 바로 흩어지지 않습니다.\n같은 경험을 한 멤버들과 자연스럽게 이야기를 이어갈 수 있습니다." },
        { label: "03 SPACE", title: "라움의 아름다운 공간에서 열립니다", body: "가든, 볼룸, 라운지, 테라스.\n카페가 아닌, 머무는 것만으로도 특별한 장소에서 시간이 시작됩니다." },
      ],
    },
  },
  {
    id: "home.social",
    page: "social",
    anchor: "#social",
    label: "03 프로그램 카테고리 6개 (카드)",
    fields: [bool("visible", "표시"), t("label", "섹션 라벨"), ta("title", "제목", "hard"), ta("lead", "설명", "soft"), t("swipeHint", "모바일 스와이프 안내", undefined, "모바일에서 카드 위에 보이는 작은 안내 문구")],
    lists: [{ key: "items", label: "프로그램 카드", itemLabel: "카드", fields: [img("image", "사진"), t("cat", "카테고리"), t("title", "이름"), ta("desc", "설명", "soft"), t("filter", "사진 보정(CSS filter)", undefined, "예: brightness(0.97) saturate(0.94)")], min: 1, max: 12 }],
    defaults: {
      visible: true,
      label: "04  /  6 PROGRAM CATEGORIES",
      swipeHint: "옆으로 밀어서 보기 →",
      title: "취향으로 모이는\n6개의 카테고리",
      lead: "각 카테고리는 연 2회 열립니다. 그날의 주제를 함께 경험한 뒤,\n같은 여운을 가진 멤버들과 네트워킹 시간이 이어집니다.",
      items: [
        { image: "/images/art-walk.jpg", cat: "RAUM ART WALK", title: "전시와 큐레이터 토크", desc: "작품 앞에서 시작하는 대화. 큐레이터와 함께 전시를 걷고,\n컬렉팅 이야기를 나눌 수 있습니다.", filter: "brightness(0.97) saturate(0.94)" },
        { image: "/images/sunday-reset.jpg", cat: "SOCIAL WELLNESS", title: "요가 · 바레 · 명상", desc: "가든에서 몸과 마음을 정돈한 뒤,\n커뮤니티 테이블에서 이야기를 이어갈 수 있습니다.", filter: "brightness(1.12) saturate(0.94)" },
        { image: "/images/taste-table.jpg", cat: "TASTE TABLE", title: "와인 · 미식 디너", desc: "24석 한정의 셰프 테이블. 한 테이블에서 같은 음식과 와인을 나누며\n가까워질 수 있습니다.", filter: "brightness(0.97) saturate(0.94)" },
        { image: "/images/talk-insight.jpg", cat: "TALK & INSIGHT", title: "질문 살롱 · 연사 토크", desc: "4~6명이 하나의 질문을 깊이 나누는 살롱과,\n영감을 주는 연사의 토크를 만날 수 있습니다.", filter: "brightness(0.97) saturate(0.94)" },
        { image: "https://vfjpouuwvwgiqpwttyup.supabase.co/storage/v1/object/public/site/2026-11-09/d6743cbe-5e44-4af4-ae3c-a9116b7d2901.png", cat: "MUSIC & PERFORMANCE", title: "공연 → 애프터 소셜", desc: "클래식과 재즈 공연을 감상한 뒤,\n같은 여운을 가진 멤버들과 애프터 소셜을 즐길 수 있습니다.", filter: "brightness(1.1) saturate(0.94)" },
        { image: "https://vfjpouuwvwgiqpwttyup.supabase.co/storage/v1/object/public/site/2026-11-09/8aa11e6b-a1b0-47ac-813e-6ce0d4f3d06a.png", cat: "BRUNCH SOCIAL TIME", title: "가벼운 운동 → 브런치", desc: "가든 요가나 가벼운 움직임 뒤에 브런치를 함께하며\n주말 오전을 보낼 수 있습니다.", filter: "brightness(1.15) saturate(0.94)" },
      ],
    },
  },
  {
    id: "home.solo",
    page: "matching",
    anchor: "#members",
    label: "04 회원 전용 행사 (SOCIAL NIGHT · GRAND BALL · RAUM SOLO)",
    fields: [bool("visible", "표시"), t("label", "섹션 라벨"), ta("title", "제목", "hard"), ta("lead", "설명", "soft")],
    lists: [{ key: "cards", label: "카드", itemLabel: "카드", fields: [img("image", "사진"), t("label", "라벨"), t("title", "이름"), ta("body", "설명", "soft"), t("filter", "사진 보정(CSS filter)")], min: 1, max: 4 }],
    defaults: {
      visible: true,
      label: "MEMBERS ONLY",
      title: "1:1 매칭 회원만의\n특별한 시간",
      lead: "1:1 매칭 회원은 참여권 차감 없이 분기 테마 나이트와 연말 그랜드 볼에 참여합니다. 1:1 매칭 가입 회원은 프리미엄 미팅 파티 RAUM SOLO 1회 참여권이 포함됩니다.",
      cards: [
        { image: "/images/social-night.jpg", label: "1:1 매칭 회원 · 분기 테마 나이트 + 연말 GRAND BALL", title: "RAUM SOCIAL NIGHT", body: "분기별로 열리는 테마 나이트. 공연, 다이닝, 와인, 음악 안에서 자연스럽게 사람을 만납니다.\n연말에는 RSC GRAND SOCIAL BALL 로 한 해를 함께한 회원 전원이 모입니다. 참여권 차감이 없는 1:1 매칭 회원 전용 행사입니다.", filter: "brightness(1.1) saturate(0.94)" },
        { image: "/images/raum-solo.jpg", label: "1:1 매칭 회원 · 연 6회", title: "RAUM SOLO", body: "한 사람과의 소개팅이 아닌 여러 사람과 한번에 만나볼 수 있는 프리미엄 미팅 파티입니다.\n1·3·6·8·10·12월 연 6회로 진행되며, 1:1 매칭 가입 회원은 미팅 파티 1회 참여권이 포함됩니다.", filter: "grayscale(1) brightness(1.05) contrast(1.05)" },
      ],
    },
  },
  {
    id: "home.spaces",
    page: "social",
    anchor: "#spaces",
    label: "04 한 번의 행사 흐름 (HOW A RAUM EVENING WORKS)",
    description: "행사 흐름 4장 카드(웰컴 → 취향 프로그램 → 네트워킹 시간 → 다음 행사). 네 장 모두 정사각형 사진 + 번호·제목·설명 구조(글 크기·배치 동일). 사진 초점은 '가로% 세로%'.",
    fields: [bool("visible", "표시"), t("label", "섹션 라벨"), t("title", "제목"), ta("lead", "설명", "hard"), t("swipeHint", "모바일 스와이프 안내"), t("ctaLabel", "버튼 문구", undefined, "비우면 버튼을 표시하지 않음"), link("ctaHref", "버튼 링크")],
    lists: [{ key: "items", label: "카드", itemLabel: "카드", fields: [img("image", "사진 (정사각형 1:1 권장)"), t("n", "번호"), t("title", "제목"), ta("desc", "설명", "soft"), t("alt", "사진 설명(대체 텍스트)", undefined, "화면 낭독기·검색엔진용. 사진이 보여주는 장면을 한 문장으로"), t("position", "사진 초점", undefined, "예: 50% 60% — 모바일에서 잘리는 부분을 조정"), t("note", "보조 정보(선택)", undefined, "예: 장소명. 사진과 장소의 관계가 확실할 때만")], min: 1, max: 6 }],
    defaults: {
      visible: true,
      label: "06  /  HOW A RAUM EVENING WORKS",
      swipeHint: "옆으로 밀어서 보기 →",
      title: "한 번의 행사는 이렇게 흘러갑니다",
      lead: "처음 만나는 이유가 ‘상대’가 아니라 ‘행사’라서 부담이 없고,\n행사가 끝난 뒤의 시간이 관계를 만듭니다.",
      ctaLabel: "프로그램 살펴보기",
      ctaHref: "/social#social",
      items: [
        { image: "/images/moment-04-evening.jpg", n: "ARRIVAL", title: "웰컴", desc: "라움의 공간에 도착해 웰컴 드링크와 함께 가볍게 인사를 나눕니다.", alt: "전구 조명이 걸린 저녁 정원에서 잔을 들고 이야기 나누는 사람들", position: "50% 55%", note: "" },
        { image: "https://vfjpouuwvwgiqpwttyup.supabase.co/storage/v1/object/public/site/2026-11-09/cf215f8b-e545-4903-89f9-1ab77bcb032a.png", n: "PART 1 · PROGRAM", title: "취향 프로그램", desc: "전시 · 와인 · 공연 · 웰니스 · 토크 · 브런치 — 그날의 주제를 함께 경험합니다.", alt: "벽돌 아치 홀에서 관객이 둘러앉아 피아노 연주를 감상하는 모습", position: "50% 60%", note: "" },
        { image: "https://vfjpouuwvwgiqpwttyup.supabase.co/storage/v1/object/public/site/2026-11-09/aa7616cc-60c6-46b9-a072-c6ac766be53a.png", n: "PART 2 · SOCIAL TIME", title: "네트워킹 시간", desc: "같은 경험을 나눈 멤버들과 테이블을 옮겨 가며 대화를 이어갑니다. 호스트가 자연스러운 연결을 돕습니다.", alt: "꽃이 놓인 저녁 식탁에서 와인잔을 든 손과 대화하는 사람들", position: "50% 50%", note: "" },
        { image: "/images/moment-03-garden.jpg", n: "NEXT", title: "다음 행사에서 다시", desc: "연 77회의 행사 속에서 같은 멤버를 다시 만나며 관계가 자연스럽게 깊어집니다.", alt: "정원 잔디 위 매트에 앉아 팔을 뻗어 스트레칭하는 사람들의 뒷모습", position: "50% 65%", note: "" },
      ],
    },
  },
  {
    id: "home.membership",
    page: "home",
    hidden: true, // 2026-11 두 갈래 홈에서 제외됨 (멤버십 구성은 social.membership · matching.plans)
    label: "(사용 안 함) 옛 멤버십 섹션",
    fields: [bool("visible", "표시"), t("label", "섹션 라벨"), img("image", "사진"), ta("title", "제목", "hard"), ta("body", "설명", "soft"), t("link1Label", "카드 링크 1 문구"), link("link1Href", "카드 링크 1"), t("link2Label", "카드 링크 2 문구"), link("link2Href", "카드 링크 2"), t("cta1Label", "버튼 1 문구"), link("cta1Href", "버튼 1 링크"), t("cta2Label", "버튼 2 문구"), link("cta2Href", "버튼 2 링크")],
    lists: [{ key: "values", label: "가치 5칸", itemLabel: "칸", fields: [t("label", "라벨"), ta("text", "내용", "hard")], min: 1, max: 8 }],
    defaults: {
      visible: true,
      label: "07  /  MEMBERSHIP",
      image: "/images/membership.jpg",
      title: "검증된 멤버들이 모이는\n싱글 라이프스타일 커뮤니티",
      body: "문화와 취향을 함께하며 자연스럽게 서로를 발견하는 곳.\n회원이 구매하는 것은 매칭 횟수가 아니라,\n1년 동안 이어지는 경험과 관계의 가능성입니다.",
      link1Label: "멤버십 가격 안내", link1Href: "/pricing", link2Label: "혜택 확인", link2Href: "/benefits",
      cta1Label: "RSC 상담 신청하기", cta1Href: "/fit-check", cta2Label: "인스타그램", cta2Href: "https://www.instagram.com/raum_socialclub/",
      values: [
        { label: "SPACE", text: "아름다운 라움의 프라이빗 공간." },
        { label: "PEOPLE", text: "선별되고, 활동을 통해 다시 확인되는 회원." },
        { label: "EXPERIENCE", text: "1년 동안 이어지는 문화와\n취향의 경험." },
        { label: "COMMUNITY", text: "같은 공간에서 반복적으로 마주치는 소속감." },
        { label: "OPPORTUNITY", text: "자연스럽게 새로운 관계가 시작될 가능성." },
      ],
    },
  },

  {
    id: "home.faq", // id 는 이전 이름 그대로(저장값 유지). 2026-11-12 부터 메인에서는 빼고 소셜클럽 페이지에만 나온다
    page: "social",
    anchor: "#faq",
    label: "FAQ 자주 묻는 질문",
    description: "소셜클럽 페이지 맨 아래 FAQ 입니다(메인 페이지에는 2026-11-12 부터 나오지 않습니다). 1:1 매칭 페이지의 FAQ 는 「1:1 매칭」 탭에 따로 있습니다. 금액(원)이 들어간 질문·답변은 화면에서 자동으로 빠집니다. 검색엔진·AI 검색이 '가입 조건·회비·환불' 같은 질문에 답할 때 인용하는 섹션입니다. 질문은 방문자가 실제로 검색할 문장으로 쓰는 것이 좋습니다.",
    fields: [bool("visible", "표시"), t("label", "섹션 라벨"), ta("title", "제목", "hard"), ta("lead", "설명", "soft")],
    lists: [{ key: "items", label: "질문", itemLabel: "질문", fields: [t("q", "질문"), ta("a", "답변", "hard")], min: 1, max: 20 }],
    defaults: {
      visible: true,
      label: "08  /  FAQ",
      title: "자주 묻는 질문",
      lead: "가입 기준부터 행사, 오시는 길까지.\n더 궁금한 점은 상담 신청으로 남겨 주세요.",
      items: [
        { q: "라움소셜클럽은 어떤 곳인가요? 누군가를 소개해 주나요?", a: "가입 심사를 거친 싱글 멤버들이 라움의 공간에서 취향 행사로 자연스럽게 만나는 프라이빗 소셜 클럽입니다. 특정 상대를 골라 소개해 드리지는 않습니다. 대신 모든 행사 뒤에 멤버끼리 대화하는 네트워킹 시간이 있고, 같은 심사를 통과한 멤버들을 매달 다른 행사에서 여러 번 만날 수 있습니다. 한 번의 소개보다 알아갈 시간이 훨씬 많습니다." },
        { q: "연애 목적인가요, 네트워킹인가요?", a: "둘 다 가능합니다. 어떤 관계가 될지는 정하지 않고, 좋은 사람이 모이는 자리만 정합니다. 친구가 되기도, 비즈니스 파트너가 되기도, 인연이 되기도 합니다. 관계는 멤버 여러분이 정합니다." },
        { q: "가입 기준이 어떻게 되나요?", a: "법률상 배우자가 없는 분으로, 전문직 · 공공·교육 · 대기업·언론·금융 · 사업가 · 학력 · 소득·자산 등 가입 기준 중 한 가지 이상에 해당하고 서류로 확인할 수 있어야 합니다. 상담 신청 → 상담 콜 → 라움 대면 인터뷰와 서류 확인(신분증 · 혼인관계증명서 · 재직 또는 자격 증빙) → 승인 순서로 진행됩니다. 세부 기준은 멤버십 페이지의 「가입 기준」에서 볼 수 있습니다." },
        { q: "가입비는 얼마인가요?", a: "멤버십은 라움 클래식과 라움 프리베 두 가지로 운영됩니다. 가입비는 상담에서 안내해 드리며, 회원 자격은 1년이고 자동 갱신은 없습니다. 가입비는 가입 심사 승인 후에 납부합니다." },
        { q: "행사는 얼마나 자주 열리나요?", a: "연 77회입니다. 6개 카테고리 행사가 매달 1회, 소셜모닝이 매주 금요일 아침 8시, 소셜나잇 8회, 라움솔로 6기, 네트워킹 파티 4회(봄 · 여름 · 가을 파티와 12월 GRAND SOCIAL BALL)로 구성됩니다. 일정과 세부 프로그램은 운영 상황에 따라 조정될 수 있습니다." },
        { q: "행사 참가비는 따로 있나요?", a: "멤버십 행사는 행사별 참가비에 회원가가 적용됩니다. 소셜모닝은 사전 신청 후 무료로 참여할 수 있습니다. 멤버십별 회원가와 무료 행사는 상담에서 자세히 안내해 드립니다." },
        { q: "혼자 가도 괜찮을까요?", a: "대부분 혼자 오십니다. 도착하면 호스트가 웰컴 드링크와 함께 맞이하고, 프로그램이 끝난 뒤 네트워킹 시간에는 호스트가 테이블 이동과 대화를 자연스럽게 돕습니다." },
        { q: "남녀 비율은 어떻게 되나요?", a: "행사마다 균형 있게 초대하고 있습니다." },
        { q: "위치는 어디이고 주차는 가능한가요?", a: "서울특별시 강남구 언주로 564(역삼동), 라움의 가든 · 볼룸 · 라운지 · 테라스에서 열립니다. 멤버는 라움 방문 시 평일 주차를 무료로 이용할 수 있습니다." },
        { q: "상담은 어떻게 신청하나요?", a: "사이트 상단의 'RSC 상담 신청' 버튼을 눌러 이름과 연락처를 남겨 주세요. 담당자가 연락드려 멤버십과 이번 달 행사를 안내하고 인터뷰 일정을 함께 정합니다. 인스타그램 @raum_socialclub 프로필의 링크나 DM으로도 신청하실 수 있습니다." },
      ],
    },
  },

  /* ---------- 홈 게이트 (소셜클럽 / 1:1 매칭 두 갈래) — 문구는 RSC 사업전략(2026.11.03) 기준 ---------- */
  {
    id: "home.gate",
    page: "home",
    anchor: "#gate-hero",
    label: "00 대문 (메인 큰 사진 위 문구 · 소셜클럽/1:1 매칭 탭)",
    description: "메인 맨 위 큰 사진 위에 보이는 문구입니다. 왼쪽 위 탭을 누르면 사진·문구·버튼이 바뀌고, 흰 버튼은 각 페이지(/social, /matching)로, 파란 버튼은 상담 신청으로 이어집니다. 큰 제목의 줄바꿈은 그대로 적용됩니다.",
    fields: [
      t("tabSocial", "왼쪽 위 탭 1 이름"), t("tabSocialSub", "탭 1 한 줄 설명", undefined, "소셜클럽·1:1 매칭 페이지 상단 전환 바에서 이름 아래에 표시"), t("tabMatching", "왼쪽 위 탭 2 이름"), t("tabMatchingSub", "탭 2 한 줄 설명"),
      { key: "defaultTrack", label: "처음 보여줄 탭", type: "select", options: [{ value: "social", label: "소셜클럽" }, { value: "matching", label: "1:1 매칭" }] },
      img("socialImage", "[소셜클럽 탭] 배경 사진", "가로 1920px 이상 권장"), t("socialOverline", "[소셜클럽 탭] 사진 위 작은 영문 (예: RAUM SOCIAL CLUB)"), ta("socialTitle", "[소셜클럽 탭] 큰 제목", "hard"), ta("socialBody", "[소셜클럽 탭] 제목 아래 설명", "soft"), t("socialCta", "[소셜클럽 탭] 흰 버튼 문구"),
      img("matchingImage", "[1:1 매칭 탭] 배경 사진", "가로 1920px 이상 권장"), t("matchingOverline", "[1:1 매칭 탭] 사진 위 작은 영문 (예: RAUM 1:1 MATCHING)"), ta("matchingTitle", "[1:1 매칭 탭] 큰 제목", "hard"), ta("matchingBody", "[1:1 매칭 탭] 제목 아래 설명", "soft"), t("matchingCta", "[1:1 매칭 탭] 흰 버튼 문구"),
      t("applyCta", "파란 「상담 신청」 버튼 문구 (두 탭 공통)"),
    ],
    defaults: {
      tabSocial: "소셜클럽", tabSocialSub: "취향으로 모이고, 대화로 이어지는", tabMatching: "1:1 매칭", tabMatchingSub: "한 사람을 깊이 알고 만나는", defaultTrack: "social",
      socialImage: "/images/hero.jpg", socialOverline: "RAUM SOCIAL CLUB", socialTitle: "아무나 오지 않는 곳,\n그래서 편안한 곳.", socialBody: "가입 심사를 거친 멤버들이 라움의 공간에서 취향을 나누는 프라이빗 소셜 클럽.\n전시와 와인, 음악과 대화 뒤에 자연스럽게 이어지는 시간을 함께합니다.", socialCta: "멤버십 자세히 보기",
      matchingImage: "/images/after-hours.jpg", matchingOverline: "RAUM 1:1 MATCHING", matchingTitle: "당신과 어울리는 만남,\n라움이 준비합니다.", matchingBody: "검증된 멤버를 위한 프라이빗 1:1 소개.\n전담 컨시어지가 직접 소개하고, 만남은 라움에서 이루어집니다.", matchingCta: "1:1 매칭 자세히 보기",
      applyCta: "상담 신청",
    },
  },
  {
    id: "home.tracks",
    page: "home",
    anchor: "#tracks",
    label: "00-1 두 가지 방식 비교 카드",
    fields: [t("label", "작은 제목"), ta("title", "제목", "hard"), ta("lead", "설명", "soft"), t("detailCta", "「자세히 보기」 버튼 문구"), t("applyCta", "「상담 신청」 버튼 문구"), t("socialEyebrow", "소셜클럽 카드 작은 제목"), t("socialTitle", "소셜클럽 카드 제목"), ta("socialDesc", "소셜클럽 카드 설명", "soft"), ta("socialPoints", "소셜클럽 특징 (줄마다 '항목: 내용')"), t("matchingEyebrow", "1:1 매칭 카드 작은 제목"), t("matchingTitle", "1:1 매칭 카드 제목"), ta("matchingDesc", "1:1 매칭 카드 설명", "soft"), ta("matchingPoints", "1:1 매칭 특징 (줄마다 '항목: 내용')"), ta("note", "하단 안내", "soft"), bool("visible", "표시")],
    defaults: {
      label: "TWO WAYS TO MEET",
      detailCta: "자세히 보기", applyCta: "상담 신청",
      socialEyebrow: "01 · SOCIAL CLUB", matchingEyebrow: "02 · 1:1 MATCHING",
      title: "나에게 맞는 방식을\n먼저 골라 보세요",
      lead: "같은 공간, 같은 가입 심사를 거친 사람들. 만나는 방식만 다릅니다. 둘 다 상담은 무료이며, 상담에서 함께 정해도 됩니다.",
      socialTitle: "소셜클럽",
      socialDesc: "취향과 사람을 넓게, 자연스럽게 만나고 싶은 분",
      socialPoints: "대상: 새로운 취향과 사람을 넓게 만나고 싶은 싱글\n방식: 월 1회 RSC TASTE SOCIAL (아트·와인·웰니스·러닝·토크·다이닝)\n구성: 1년 회원 자격 + 행사 6회 참여권 + 지인 초대권 2매\n관계: 결혼중개가 아닌 커뮤니티. 원하면 연회비만 더해 1:1 매칭으로 전환",
      matchingTitle: "1:1 매칭",
      matchingDesc: "한 사람을 진지하게, 깊이 알고 만나고 싶은 분",
      matchingPoints: "대상: 진지한 교제·결혼을 염두에 둔 싱글\n방식: 상담·인터뷰 후 전담 컨시어지가 직접 소개, 만남은 라움에서\n구성: 소셜클럽 포함 + 전담 1:1 소개 + 프리미엄 미팅 파티 RAUM SOLO 1회 (RAUM CLASSIC · SIGNATURE · PRIVÉ)\n관계: 실제로 만난 경우에만 차감, 거절 무제한, 성혼사례금 없음",
      note: "두 멤버십 모두 가입 심사(신분증·혼인관계증명서·재직 증빙)를 거칩니다. 소셜클럽으로 시작해 1:1 매칭(RAUM CLASSIC · SIGNATURE · PRIVÉ)으로 전환할 수 있으며, 1:1 매칭 가입비는 1:1 매칭 페이지에서 확인하실 수 있습니다.",
      visible: true,
    },
  },

  {
    id: "home.cta",
    page: "home",
    label: "04 하단 상담 띠 (검은 박스)",
    description: "메인 맨 아래 검은 띠. 버튼 두 개는 각각 소셜클럽·1:1 매칭 상담 신청으로 갑니다.",
    fields: [t("title", "제목"), ta("body", "설명", "soft"), t("socialLabel", "소셜클럽 버튼 문구"), t("matchingLabel", "1:1 매칭 버튼 문구")],
    defaults: { title: "상담으로 시작해 보세요", body: "이름과 연락처만 남기면 담당자가 연락드려 멤버십과 이번 달 행사를 안내합니다. 가입이 아닌 상담 신청이며, 비용은 없습니다.", socialLabel: "멤버십 상담 신청", matchingLabel: "1:1 매칭 상담 신청" },
  },

  /* ---------- 소셜클럽 ---------- */
  {
    id: "social.hero",
    page: "social",
    label: "00 상단 소개",
    fields: [img("image", "사진"), t("overline", "작은 제목"), ta("title", "큰 제목", "hard"), ta("body", "설명", "soft"), t("cta1Label", "버튼 1 문구"), link("cta1Href", "버튼 1 링크"), t("cta2Label", "버튼 2 문구"), link("cta2Href", "버튼 2 링크")],
    defaults: {
      image: "/images/moment-04-evening.jpg",
      overline: "MEMBERSHIP · RAUM SOCIAL CLUB",
      title: "같은 기준을 통과한 사람들과,\n라움에서 보내는 1년.",
      body: "RAUM SOCIAL CLUB 멤버십은 1년 동안 연 77회의 멤버십 행사에 초대받는 자격입니다.\n6개의 취향 카테고리와 매주 금요일 소셜모닝, 소셜나잇과 네트워킹 파티까지.\n모든 행사 뒤에는 멤버끼리 대화하는 네트워킹 시간이 이어집니다.",
      cta1Label: "멤버십 상담 신청", cta1Href: "/fit-check?track=social",
      cta2Label: "프로그램 보기", cta2Href: "#social",
    },
  },
  {
    id: "social.membership",
    page: "social",
    anchor: "#membership",
    label: "01 소셜클럽 멤버십 구성",
    description: "가입하면 열리는 것(브랜드북 15 · 사업전략 2026.11.27). 가입비는 비공개 — 상담에서 안내하므로 문구에 금액을 넣지 않습니다. 두 가지 멤버십(라움 클래식 · 라움 프리베)의 비교는 아래 「01-1 두 가지 멤버십」에서.",
    fields: [t("label", "작은 제목"), ta("title", "제목", "hard"), ta("lead", "설명", "soft"), ta("note", "하단 안내", "soft"), bool("visible", "표시")],
    lists: [{ key: "items", label: "구성 항목", itemLabel: "항목", fields: [t("label", "라벨"), t("title", "제목"), ta("body", "설명", "soft")], min: 1, max: 6 }],
    defaults: {
      label: "MEMBERSHIP · 1 YEAR", title: "멤버십,\n1년 동안 열리는 것", lead: "가입 심사 승인 후 가입비를 납부하면 1년의 회원 자격이 시작됩니다. 연 77회의 멤버십 행사에 초대받고, 모든 행사를 회원가로 이용할 수 있습니다.",
      visible: true,
      items: [
        { label: "01 EVENTS", title: "연 77회 멤버십 행사 초대", body: "6개 카테고리 행사 월 1회, 매주 금요일 소셜모닝, 소셜나잇 8회, 라움솔로 6기, 네트워킹 파티 4회. 모든 행사에 초대받고 회원가로 참여할 수 있습니다. 소셜모닝은 무료입니다." },
        { label: "02 SOCIAL TIME", title: "모든 행사 뒤 네트워킹 시간", body: "프로그램이 끝나면 호스트가 이끄는 네트워킹 시간이 이어집니다. 같은 경험을 나눈 멤버들과 테이블을 옮겨 가며 대화할 수 있습니다." },
        { label: "03 INVITATION", title: "지인 초대권", body: "소중한 지인과 함께 참여할 수 있는 초대권이 매년 제공됩니다. 동반 지인도 멤버와 동일한 회원가가 적용되며, 같은 기준의 가입 심사를 거쳐 멤버가 될 수 있습니다." },
        { label: "04 BENEFITS", title: "라움의 공간과 제휴 혜택", body: "라움 방문 시 평일 무료 주차, 개인 · 기업 행사로 라움의 공간을 대관할 때 멤버가 적용. 프리미엄 호텔 · 미식 · 문화예술 · 비즈니스 네트워킹까지 멤버에게 열리는 라움의 제휴 혜택을 이용할 수 있습니다." },
      ],
      note: "가입 자격은 법률상 배우자가 없는 분입니다. 회원 자격은 1년이며 자동 갱신은 없습니다. 가입비는 상담에서 안내해 드리며, 가입 후 14일 이내 전액 환불, 이후에는 계약서의 월별 환불표를 따릅니다.",
    },
  },

  /* ---------- 1:1 매칭 ---------- */
  {
    id: "social.verify",
    page: "social",
    anchor: "#verify",
    label: "05 가입 심사 (아무나, 들어올 수 없습니다)",
    description: "소셜클럽 페이지의 가입 심사 섹션. 1:1 매칭 페이지의 같은 섹션은 「1:1 매칭」 탭 → 01 가입 심사에서 따로 수정합니다. 아래 「멤버 기준표」(2026-11-20)는 확인 항목 카드 아래에 항목별 「기준보기」 버튼으로 펼쳐 보이는 표입니다. 카드는 아이콘 · 제목 · 설명으로 이루어지며 최대 6개입니다.",
    fields: [
      t("label", "작은 제목"), ta("title", "제목", "hard"), ta("lead", "설명", "soft"), bool("visible", "표시"),
      bool("criteriaVisible", "멤버 기준표 표시"), t("criteriaTitle", "기준표 제목"), ta("criteriaLead", "기준표 설명", "soft"), t("criteriaButton", "기준표 버튼 문구 (예: 기준보기)"), ta("criteriaNote", "기준표 아래 안내", "soft"),
    ],
    lists: [{ key: "items", label: "확인 항목", itemLabel: "항목", fields: [{ key: "icon", label: "아이콘", type: "select", options: [{ value: "shield", label: "방패(신원)" }, { value: "briefcase", label: "서류가방(직업)" }, { value: "chat", label: "말풍선(인터뷰)" }, { value: "people", label: "사람들(커뮤니티)" }] }, t("title", "제목"), ta("body", "설명", "soft")], min: 1, max: 6 }, { key: "criteria", label: "멤버 기준표 (2026-11-20)", itemLabel: "기준", fields: [t("title", "항목 이름 (예: 전문직)"), ta("standard", "기준", "soft"), ta("docs", "제출 서류", "soft")], min: 0, max: 12 }],
    defaults: {
      label: "VERIFIED MEMBERS", title: "아무나,\n들어올 수 없습니다", lead: "모든 멤버는 참여 전에 대면 인터뷰와 서류 확인을 거칩니다. 일반 모임보다 까다롭고, 번거로운 절차보다는 간단합니다. 옆자리에 앉은 사람이 누구인지 걱정하지 않고 대화에 집중할 수 있는 이유입니다.", visible: true,
      criteriaVisible: true,
      criteriaTitle: "가입 기준",
      criteriaLead: "법률상 배우자가 없는 분으로, 아래 기준 중 한 가지 이상에 해당하고 서류로 확인할 수 있는 분을 모십니다. 「기준보기」를 누르면 세부 기준과 제출 서류를 볼 수 있습니다.",
      criteriaButton: "기준보기",
      criteriaNote: "제출 서류는 심사 목적으로만 확인하며, 최근 3개월 이내 발급분만 인정됩니다. 심사 결과에 따라 가입이 제한될 수 있으며, 서류 제출 방법은 상담 시 담당자가 안내해 드립니다.",
      criteria: [
        { title: "전문직", standard: "8대 전문직 현직: 의사 · 치과의사 · 한의사 · 변호사(판사·검사 포함) · 공인회계사 · 변리사 · 세무사 · 감정평가사", docs: "자격증 또는 면허증 사본 (이름·자격번호 확인)" },
        { title: "공공 · 교육", standard: "7급 이상 공무원 · 공기업 정규직 · 정교사 1급 이상 · 대학 전임교원", docs: "재직증명서 (회사명·직급 기재, 3개월 이내 발급) · 교사는 재직증명서 + 교원자격증" },
        { title: "대기업 · 언론 · 금융", standard: "연매출 3조 원 이상 기업 본사 정규직 · Fortune Global 500 기업 정규직 · 종합일간지·방송사 기자·PD·아나운서 · 은행 본점·한국은행 대리 이상", docs: "재직증명서 (회사명·직급 기재, 3개월 이내 발급)" },
        { title: "사업가", standard: "법인 대표 연매출 12억 원 이상 · 개인사업자 소득금액 1억 원 이상", docs: "사업자등록증 + 부가가치세과세표준증명원·재무제표 또는 종합소득세 신고서·소득금액증명원" },
        { title: "학력", standard: "서울대 · 연세대 · 고려대 · 서강대 · 성균관대 · 한양대 · KAIST · POSTECH 졸업, 의·치·한의대·약대·로스쿨 졸업, 해외 QS 세계 30위 이내 대학 졸업", docs: "졸업증명서 또는 재학증명서" },
        { title: "셀럽", standard: "연예인 · 프로 운동선수 · 인스타그램 5만 또는 유튜브 10만 이상", docs: "본인 계정 캡처, 언론 기사 또는 공식 프로필 링크" },
        { title: "고소득", standard: "세전 연소득 1억 원 이상", docs: "원천징수영수증 (입금내역 캡처 불가)" },
        { title: "부동산", standard: "본인 명의 부동산 10억 원 이상(실거래가 기준)", docs: "등기부등본 + 실거래가 캡처 (실거래가 인증 불가 시 등업 불가)" },
        { title: "금융자산", standard: "본인 명의 금융자산 8억 원 이상", docs: "은행 잔고증명서, 주식 보유 내역서 등 (캡처 불가, 서류로만 인정)" },
      ],
      items: [
        { icon: "shield", title: "신분 · 혼인 관계 확인", body: "신분증과 혼인관계증명서로 본인 명의와 법률상 배우자가 없음을 확인합니다." },
        { icon: "briefcase", title: "직업 · 자격 확인", body: "재직증명서, 사업자등록증, 자격증 등 가입 기준에 맞는 서류를 확인합니다." },
        { icon: "chat", title: "라움 대면 인터뷰", body: "라움에서 약 1시간. 생활 방식과 취향, 클럽에서 기대하는 시간을 듣고 멤버십을 안내합니다." },
        { icon: "people", title: "행사에서의 매너", body: "서류 확인에서 끝나지 않습니다. 행사에 참여하는 태도와 서로를 대하는 매너까지, 편안한 클럽을 함께 지킵니다." },
      ],
    },
  },
  {
    id: "social.tiers",
    page: "social",
    anchor: "#tiers",
    label: "01-1 두 가지 멤버십 (라움 클래식 · 라움 프리베)",
    description: "사업전략(2026.11.27) 멤버십 2종. 가입비는 비공개(상담 안내)라 카드에 금액을 넣지 않습니다. 혜택 수치(회원가 할인 폭 등)는 사업전략의 초안 값이므로 확정되면 여기서 고칩니다. 「강조」를 켠 카드는 검은 카드로 보입니다.",
    fields: [t("label", "작은 제목"), ta("title", "제목", "hard"), ta("lead", "설명", "soft"), ta("note", "하단 안내", "soft"), bool("visible", "표시")],
    lists: [{ key: "items", label: "멤버십 카드", itemLabel: "멤버십", fields: [t("label", "작은 영문 (예: CLASSIC — 「RAUM CLASSIC」처럼 쓰면 옛 1:1 매칭 플랜명으로 인식되어 숨겨지니 피하세요)"), t("name", "이름 (예: 라움 클래식)"), ta("desc", "한 줄 설명", "soft"), ta("features", "포함 혜택 (줄마다 하나)"), t("badge", "배지 문구 (비우면 없음)"), bool("dark", "강조(검은 카드)")], min: 1, max: 3 }],
    defaults: {
      label: "TWO MEMBERSHIPS", title: "두 가지 멤버십", lead: "두 멤버십 모두 회원 자격 1년과 연 77회 행사 초대는 같습니다. 행사 회원가와 초대권, 네트워킹 파티 참여 방식이 다릅니다. 가입비는 상담에서 안내해 드립니다.",
      visible: true,
      items: [
        { label: "CLASSIC", name: "라움 클래식", desc: "라움의 1년을 시작하는 기본 멤버십.", features: "모든 멤버십 행사 초대 · 행사 회원가 20~30% 할인\n지인 초대권 연 2매\n라움 공간 대관료 20% 할인\n평일 무료 주차\n라움 제휴 기본 특전", badge: "", dark: false },
        { label: "PRIVÉ", name: "라움 프리베", desc: "클래식의 모든 혜택에, 라움을 더 깊이 누리는 멤버십.", features: "클래식 혜택 전부 + 행사 회원가 40~50% 할인\n네트워킹 파티 · GRAND SOCIAL BALL 무료\n프리베 디너 연 2회\n지인 초대권 연 6매\n라움 공간 대관료 50% 할인\n전담 매니저", badge: "", dark: true },
      ],
      note: "두 멤버십은 함께 모집하며, 가입 심사 기준과 절차는 같습니다. 혜택의 세부 조건은 상담 시 안내해 드립니다.",
    },
  },
  {
    id: "social.formats",
    page: "social",
    anchor: "#formats",
    label: "04-1 정기 포맷 4가지 (소셜모닝 · 소셜나잇 · 라움솔로 · 네트워킹 파티)",
    description: "6개 카테고리 행사 외에 정기적으로 열리는 네 가지 포맷. 숫자는 2027 멤버십 캘린더(사업전략 2026.11.27) 기준. 「강조」를 켠 카드는 검은 카드로 보입니다. 맨 아래 「연 77회」 요약 줄은 제목·내용을 비우면 숨겨집니다.",
    fields: [t("label", "작은 제목"), ta("title", "제목", "hard"), ta("lead", "설명", "soft"), t("summaryTitle", "요약 줄 왼쪽 (예: 연 77회)"), t("summaryBody", "요약 줄 오른쪽 (예: 카테고리 12 · …)"), bool("visible", "표시")],
    lists: [{ key: "items", label: "포맷 카드", itemLabel: "포맷", fields: [t("label", "작은 영문 (예: RAUM SOCIAL MORNING)"), t("count", "큰 숫자 (예: 47)"), t("unit", "숫자 뒤 단위 (예: 회)"), t("title", "제목 (예: 매주 금요일 08:00)"), ta("body", "설명", "soft"), t("tag", "작은 배지 (예: 무료)"), bool("dark", "강조(검은 카드)")], min: 1, max: 6 }],
    defaults: {
      label: "4 SIGNATURE FORMATS", title: "6개 카테고리 + 4개의 정기 포맷\n= 연 77회", lead: "카테고리 행사가 매달 한 번, 소셜나잇 또는 네트워킹 파티가 매달, 소셜모닝은 매주 열립니다. 일정과 세부 프로그램은 운영 상황에 따라 조정될 수 있습니다.",
      summaryTitle: "연 77회", summaryBody: "카테고리 12 · 네트워킹 파티 4 · 라움솔로 6 · 소셜나잇 8 · 소셜모닝 47",
      visible: true,
      items: [
        { label: "RAUM SOCIAL MORNING", count: "47", unit: "회", title: "매주 금요일 08:00", body: "출근 전 한 시간, 커피와 함께하는 아침 모임. 멤버와 초대받은 분이 사전 신청 후 무료로 참여할 수 있습니다.", tag: "무료", dark: false },
        { label: "RAUM SOCIAL NIGHT", count: "8", unit: "회", title: "라운지 나잇", body: "퇴근 후 라움 라운지에서 열리는 편안한 저녁 소셜. 멤버들과 가볍게 한 잔을 나눌 수 있습니다.", tag: "회원가", dark: false },
        { label: "RAUM SOLO", count: "6", unit: "기", title: "소규모 프리미엄 파티", body: "싱글 멤버를 위한 소규모 프리미엄 파티. 한자리에서 여러 멤버와 깊이 있게 대화할 수 있습니다.", tag: "회원가", dark: false },
        { label: "NETWORKING PARTY", count: "4", unit: "회", title: "분기 파티 · 그랜드볼", body: "봄 · 여름 · 가을 네트워킹 파티와 12월 GRAND SOCIAL BALL. 모든 멤버가 한자리에 모이는 밤입니다.", tag: "회원가", dark: true },
      ],
    },
  },
  {
    id: "social.admission",
    page: "social",
    anchor: "#admission",
    label: "05-1 가입 절차 (STEP 1~5)",
    description: "가입 심사 섹션 아래의 절차 카드. 브랜드북 16 「가입 기준과 절차」 기준. 마지막 카드는 검은 카드로 강조됩니다.",
    fields: [t("label", "작은 제목"), ta("title", "제목", "hard"), ta("lead", "설명", "soft"), ta("note", "하단 안내", "soft"), bool("visible", "표시")],
    lists: [{ key: "steps", label: "단계", itemLabel: "단계", fields: [t("title", "제목 (예: 상담 신청)"), ta("body", "설명", "soft")], min: 2, max: 6 }],
    defaults: {
      label: "ADMISSION", title: "가입 절차", lead: "상담 신청부터 첫 행사 초대까지, 다섯 단계로 진행됩니다. 가입비는 심사 승인 후에 납부합니다.",
      visible: true,
      steps: [
        { title: "상담 신청", body: "웹사이트에서 이름 · 연락처 · 직업 · 학력 · 거주지를 남깁니다." },
        { title: "상담 콜", body: "담당자가 연락드려 멤버십과 행사를 안내하고 인터뷰 일정을 조율합니다." },
        { title: "라움 대면 인터뷰 · 심사", body: "라움에서 약 1시간. 신분증 · 혼인관계증명서 · 재직 또는 자격 증빙을 확인합니다." },
        { title: "승인 · 가입비 납부", body: "심사 승인 후 가입비를 납부하면 1년의 회원 자격이 시작됩니다." },
        { title: "웰컴 · 첫 행사 초대", body: "가장 가까운 소셜모닝 또는 정기 행사로 첫 초대를 받습니다." },
      ],
      note: "제출 서류는 심사 목적으로만 확인하며, 심사 결과에 따라 가입이 제한될 수 있습니다.",
    },
  },
  {
    id: "social.cta",
    page: "social",
    label: "06 하단 상담 띠 (검은 박스)",
    fields: [t("title", "제목"), ta("body", "설명", "soft"), t("ctaLabel", "버튼 문구")],
    defaults: { title: "상담으로 시작해 보세요", body: "이름과 연락처만 남기면 담당자가 연락드려 멤버십과 이번 달 행사를 안내합니다. 가입이 아닌 상담 신청이며, 비용은 없습니다.", ctaLabel: "멤버십 상담 신청" },
  },

  /* ---------- 1:1 매칭 ---------- */
  {
    id: "matching.preview",
    page: "matching",
    label: "00-P 사전등록 화면 (1:1 매칭 사전등록 모드일 때 /matching 전체)",
    description:
      "일반 설정 → 사이트 상태 → 「1:1 매칭 사전등록 모드」가 켜져 있으면(2026-11-20 정책, 기본 켬) /matching 은 아래 01~06 섹션 대신 이 화면 하나만 보입니다: 간단 소개 + 「사전등록하기」 버튼(→ /match-check 3분 프로필 설문, 어드민에 「1:1 매칭 사전등록하기」 경로로 기록). 홈 대문·비교 카드·하단 띠의 1:1 매칭 버튼도 같은 문구·링크를 씁니다. 모드를 끄면 예전 1:1 매칭 페이지가 그대로 돌아옵니다.",
    fields: [img("image", "배경 사진", "가로 1920px 이상 권장"), t("badge", "작은 배지 (예: 사전등록 접수 중)"), t("overline", "작은 영문 제목"), ta("title", "큰 제목", "hard"), ta("body", "설명", "soft"), t("ctaLabel", "사전등록 버튼 문구"), ta("footnote", "버튼 아래 작은 안내", "soft"), t("pointsTitle", "소개 항목 제목"), ta("points", "소개 항목 (줄마다 「항목: 내용」)"), t("cardDesc", "홈 비교 카드 한 줄 설명"), t("seoTitle", "검색 제목"), ta("seoDescription", "검색 결과 설명")],
    defaults: {
      image: "/images/after-hours.jpg",
      badge: "사전등록 접수 중",
      overline: "RAUM 1:1 MATCHING",
      title: "한 사람을 깊이 알고 만나는,\n라움의 1:1 매칭을 준비하고 있습니다.",
      body: "라움이 검증한 회원 중 한 분을 전담 매니저가 직접 소개하는 프라이빗 1:1 매칭.\n정식 오픈 전 사전등록을 받고 있습니다. 프로필을 남겨 주시면 오픈 소식과 어울리는 만남의 방향을 가장 먼저 안내드립니다.",
      ctaLabel: "사전등록하기",
      footnote: "사전등록은 가입이 아니며 비용이 없습니다. 3분 프로필 설문 뒤 담당 매니저가 연락드립니다.",
      pointsTitle: "라움의 1:1 매칭은",
      points: "검증된 회원: 신분증·혼인관계증명서·직업 확인을 거친 싱글 회원만 소개합니다\n직접 소개: 프로필 열람이 아닌, 전담 매니저가 어울리는 한 분을 직접 소개합니다\n라움에서의 만남: 서울 강남 라움아트센터의 라운지·다이닝 공간에서 만납니다",
      cardDesc: "정식 오픈 전 사전등록을 받고 있습니다. 프로필을 남기면 오픈 소식을 가장 먼저 안내드립니다.",
      seoTitle: "1:1 매칭 사전등록",
      seoDescription: "라움소셜클럽 1:1 매칭 정식 오픈 전 사전등록. 검증된 회원 중 한 분을 전담 매니저가 직접 소개하는 프라이빗 1:1 매칭, 프로필을 남기면 오픈 소식과 어울리는 만남의 방향을 먼저 안내드립니다.",
    },
  },
  {
    id: "matching.hero",
    page: "matching",
    label: "00 상단 소개",
    fields: [img("image", "사진"), t("overline", "작은 제목"), ta("title", "큰 제목", "hard"), ta("body", "설명", "soft"), t("cta1Label", "버튼 1 문구"), link("cta1Href", "버튼 1 링크"), t("cta2Label", "버튼 2 문구"), link("cta2Href", "버튼 2 링크")],
    defaults: {
      image: "/images/after-hours.jpg",
      overline: "A PRIVATE 1:1 INTRODUCTION BY RAUM",
      title: "서두르지 않고,\n한 사람을 제대로 만납니다.",
      body: "라움이 검증한 회원 중 한 분을 전담 컨시어지가 직접 소개합니다.\n만남은 라움의 라운지·다이닝·공연 공간에서 이루어지며, 실제로 만난 경우에만 1회로 셉니다.",
      cta1Label: "1:1 매칭 상담 신청", cta1Href: "/fit-check?track=matching",
      cta2Label: "진행 방식 보기", cta2Href: "#how",
    },
  },
  {
    id: "matching.verify",
    page: "matching",
    anchor: "#verify",
    label: "01 가입 심사 (아무나, 들어올 수 없습니다)",
    description: "1:1 매칭 페이지의 가입 심사 섹션. 소셜클럽 페이지의 같은 섹션은 「소셜클럽」 탭 → 05 가입 심사에서 따로 수정합니다.",
    fields: [t("label", "작은 제목"), ta("title", "제목", "hard"), ta("lead", "설명", "soft"), bool("visible", "표시")],
    lists: [{ key: "items", label: "확인 항목", itemLabel: "항목", fields: [{ key: "icon", label: "아이콘", type: "select", options: [{ value: "shield", label: "방패(신원)" }, { value: "briefcase", label: "서류가방(직업)" }, { value: "chat", label: "말풍선(인터뷰)" }, { value: "people", label: "사람들(커뮤니티)" }] }, t("title", "제목"), ta("body", "설명", "soft")], min: 1, max: 6 }],
    defaults: {
      label: "VERIFIED MEMBERS", title: "아무나,\n들어올 수 없습니다", lead: "가입 전 모든 회원의 신원·혼인 관계·직업·진정성을 확인합니다. 기준을 통과한 검증된 분들끼리만, 철저히 프라이빗하게 소개합니다.", visible: true,
      items: [
        { icon: "shield", title: "본인 · 혼인 관계 확인", body: "신분증과 혼인관계증명서로 실명·본인 명의, 법률상 배우자가 없음을 확인합니다." },
        { icon: "briefcase", title: "직업 확인", body: "재직 증명서, 사업자 등록 등 직업·사업 서류를 확인합니다." },
        { icon: "chat", title: "프로필 · 취향 인터뷰", body: "라움에서의 대면 인터뷰로 생활 방식, 취향, 바라는 관계를 듣고 커뮤니티 매너 서약을 받습니다." },
        { icon: "people", title: "활동으로 2차 검증", body: "서류로 끝나지 않습니다. 라움의 공간과 프로그램에 실제로 참여해 온 회원 중에서만 소개합니다." },
      ],
    },
  },
  {
    id: "matching.how",
    page: "matching",
    anchor: "#how",
    label: "02 진행 방식",
    fields: [t("label", "작은 제목"), ta("title", "제목", "hard"), ta("lead", "설명", "soft"), bool("visible", "표시")],
    lists: [{ key: "steps", label: "단계", itemLabel: "단계", fields: [t("title", "제목"), ta("body", "설명", "soft")], min: 2, max: 6 }],
    defaults: {
      label: "HOW IT WORKS", title: "상담에서 만남까지,\n네 단계로 진행됩니다", lead: "모든 단계는 전담 Relationship Concierge 가 함께합니다. 가입 승인 30일 안에 첫 제안, 3개월 안에 첫 만남을 주선합니다.", visible: true,
      steps: [
        { title: "상담 · 가입 심사", body: "라움에서 1시간 안팎의 대면 인터뷰. 가치관, 생활 방식, 바라는 관계와 필수 희망 조건을 깊이 듣고 가입 심사를 거칩니다." },
        { title: "제안", body: "검증된 회원 중 컨시어지가 직접 한 분을 이유와 함께 제안합니다. 프로필 열람과 거절은 횟수에 들어가지 않고, 거절은 제한이 없습니다." },
        { title: "라움에서의 만남", body: "라움의 라운지·다이닝·공연 공간에서 만납니다. 일정 조율은 컨시어지가 맡고, 실제로 만난 경우에만 1회로 셉니다. 두 번째 만남에는 Second Date Benefit 이 있습니다." },
        { title: "피드백 · 다음", body: "만남 후 양쪽의 이야기를 듣고 다음 제안에 반영합니다. 교제가 시작되면 멤버십을 최대 90일 홀딩할 수 있고, 이어지지 않아도 커뮤니티와 다음 제안으로 돌아옵니다." },
      ],
    },
  },
  {
    id: "matching.plans",
    page: "matching",
    anchor: "#plans",
    label: "03 멤버십 가입비 (RAUM CLASSIC · SIGNATURE · PRIVÉ)",
    description: "결혼중개업은 가입비를 홈페이지에 공개해야 하므로(2026-11-12 사용자 결정) 등급 이름 · 한글 이름 · 가입비(VAT 포함)와 상담 버튼만 보여줍니다. 포함 구성은 상담에서 안내합니다.",
    fields: [t("label", "작은 제목"), ta("title", "제목", "hard"), ta("lead", "설명", "soft"), t("swipeHint", "모바일 스와이프 안내"), t("priceLabel", "금액 위 작은 글자", undefined, "예: 가입비"), t("vatLabel", "금액 옆 안내", undefined, "예: VAT 포함"), t("ctaLabel", "카드 버튼 문구"), ta("note", "하단 안내 (비우면 숨김)", "soft"), bool("visible", "표시")],
    lists: [{ key: "items", label: "등급", itemLabel: "등급", fields: [t("name", "이름 (영문)"), t("sub", "이름 (한글)"), t("price", "가입비", undefined, "예: 4,400,000원"), t("badge", "배지", undefined, "예: ★ (대표 상품 표시)"), bool("dark", "강조(다크 카드)")], min: 1, max: 4 }],
    defaults: {
      label: "MEMBERSHIP", swipeHint: "옆으로 밀어서 비교하기 →", priceLabel: "가입비", vatLabel: "VAT 포함", ctaLabel: "상담 신청하기",
      title: "1:1 매칭 멤버십\n가입비 안내", lead: "세 가지 등급의 가입비를 안내해 드립니다. 등급별 구성과 진행 방식은 상담에서 자세히 설명드립니다.", note: "", visible: true,
      items: [
        { name: "RAUM CLASSIC", sub: "라움 클래식", price: "4,400,000원", badge: "", dark: false },
        { name: "RAUM SIGNATURE", sub: "라움 시그니처", price: "8,800,000원", badge: "★", dark: true },
        { name: "RAUM PRIVÉ", sub: "라움 프리베", price: "22,000,000원", badge: "", dark: false },
      ],
    },
  },
  {
    id: "matching.diff",
    page: "matching",
    anchor: "#why",
    label: "05 다른 점 (WHY RSC)",
    fields: [t("label", "작은 제목"), ta("title", "제목", "hard"), bool("visible", "표시")],
    lists: [{ key: "items", label: "카드", itemLabel: "카드", fields: [t("label", "라벨"), t("title", "제목"), ta("body", "설명", "soft")], min: 1, max: 6 }],
    defaults: {
      label: "WHY RSC", title: "결혼정보회사와도,\n데이팅 앱과도 다릅니다", visible: true,
      items: [
        { label: "01 VERIFIED PEOPLE", title: "서류와 활동으로 두 번 검증된 사람", body: "가입 심사(신분·혼인 관계·재직)를 거친 뒤, 라움의 커뮤니티에 실제로 참여해 온 회원 중에서만 소개합니다." },
        { label: "02 BEAUTIFUL SPACE", title: "만남 자체가 라움에서", body: "동네 카페가 아니라 라움아트센터의 라운지·다이닝·공연 공간에서 만납니다. 두 번째 만남에는 Second Date Benefit 이 따릅니다." },
        { label: "03 FAIR CONTRACT", title: "분쟁 없는 계약", body: "프로필만 받아도 횟수가 줄어드는 구조가 아닙니다. 실제로 만난 경우에만 차감, 거절 무제한, 성혼사례금 없음, 공정위 기준 환불." },
        { label: "04 NEVER ALONE", title: "관계가 안 돼도 끝나지 않습니다", body: "만남이 이어지지 않아도 커뮤니티와 다음 제안으로 돌아옵니다. 매칭의 실패가 회원 경험의 실패가 되지 않습니다." },
      ],
    },
  },
  {
    id: "matching.who",
    page: "matching",
    anchor: "#who",
    label: "06 이런 분께",
    fields: [t("label", "작은 제목"), ta("title", "제목", "hard"), ta("points", "항목 (줄마다 하나)"), t("ctaLabel", "버튼 문구"), img("image", "사진"), bool("visible", "표시")],
    defaults: {
      label: "WHO IT'S FOR", title: "이런 분께 맞습니다", ctaLabel: "1:1 매칭 상담 신청", visible: true,
      image: "/images/about.jpg",
      points: "결혼이나 진지한 교제를 염두에 두고 있는 싱글\n결혼정보회사에서 '만남 몇 회'를 사 봤지만 관계로 이어지지 않았던 분\n앱의 불특정 다수보다 검증된 커뮤니티 안의 만남을 원하는 분\n바쁜 일상 속에서 소개와 일정 조율을 맡기고, 좋은 공간에서 만나고 싶은 분",
    },
  },
  {
    id: "matching.faq",
    page: "matching",
    anchor: "#faq",
    label: "07 자주 묻는 질문",
    fields: [t("label", "작은 제목"), ta("title", "제목", "hard"), ta("lead", "설명", "soft"), bool("visible", "표시")],
    lists: [{ key: "items", label: "질문", itemLabel: "질문", fields: [t("q", "질문"), ta("a", "답변", "hard")], min: 1, max: 20 }],
    defaults: {
      label: "FAQ", title: "1:1 매칭, 자주 묻는 질문", lead: "더 궁금한 점은 상담에서 편하게 물어보세요.", visible: true,
      items: [
        { q: "소셜클럽과 1:1 매칭은 어떻게 다른가요?", a: "소셜클럽은 특정 상대를 소개하지 않는 커뮤니티 멤버십(회원 자격 · 행사 6회 · 초대권 2매)입니다. 1:1 매칭은 여기에 전담 컨시어지의 1:1 소개와 SOCIAL NIGHT · GRAND SOCIAL BALL, 프리미엄 미팅 파티 RAUM SOLO 1회 참여권이 더해진 결혼중개 멤버십입니다. 등급은 RAUM CLASSIC · RAUM SIGNATURE · RAUM PRIVÉ 세 가지이고 가입비는 멤버십 안내에 공개되어 있습니다. 소셜클럽으로 시작한 뒤 전환할 수 있습니다." },
        { q: "만남 횟수는 언제 차감되나요?", a: "실제로 만난 경우에만 1회로 셉니다. 프로필 제안을 받거나 거절한 것은 횟수에 들어가지 않고 거절 횟수에도 제한이 없습니다. 상대의 노쇼나 회사 사정으로 취소된 만남도 차감되지 않습니다." },
        { q: "첫 만남까지 얼마나 걸리나요?", a: "가입 승인 후 30일 안에 첫 제안을 드리고, 3개월 안에 첫 만남을 주선합니다. 지키지 못하면 회사 책임으로 해지와 배상이 이루어집니다." },
        { q: "교제가 시작되면 멤버십은 어떻게 되나요?", a: "최대 90일(30일씩 3회)까지 홀딩해 멤버십을 멈춰 둘 수 있고, 원하면 해지할 수도 있습니다. 성사비나 성혼사례금은 없습니다." },
        { q: "환불은 어떻게 되나요?", a: "공정거래위원회 소비자분쟁해결기준을 그대로 적용합니다. 프로필 제안 전, 만남 일자 확정 후, 1회 이상 만남 후 등 시점별 환불 비율이 계약서에 표로 적혀 있고, 정액 위약벌은 없습니다." },
        { q: "결혼을 전제로 해야 하나요?", a: "아니요. 진지한 교제를 바라는 분이면 충분합니다. 더 높은 기준과 전담 구성을 원하는 분께는 최상위 등급 RAUM PRIVÉ 를 안내드립니다." },
      ],
    },
  },

  {
    id: "matching.cta",
    page: "matching",
    label: "08 하단 상담 띠 (검은 박스)",
    fields: [t("title", "제목"), ta("body", "설명", "soft"), t("ctaLabel", "버튼 문구")],
    defaults: { title: "1:1 매칭, 상담으로 시작해 보세요", body: "이름과 연락처만 남기면 담당자가 직접 연락드립니다. 가입이 아닌 상담 신청이며, 비용은 없습니다.", ctaLabel: "1:1 매칭 상담 신청" },
  },

  /* ---------- 회원 설문조사 (/s/<토큰>, 2026-11-18 문자 발송용 비밀 링크) ---------- */
  {
    id: "survey.form",
    page: "survey",
    label: "설문 화면 공통 문구",
    description: "모든 회원 설문조사 화면의 버튼·마지막 화면(이름·휴대폰 뒤 4자리 선택 입력)·동의·완료 문구. 질문과 선택지는 코드(lib/survey/definitions.ts)에서 관리합니다. 동의 문구는 개인정보처리방침 제2조 제5-5호와 내용이 맞아야 합니다.",
    fields: [
      t("closeLabel", "오른쪽 위 닫기 문구"), t("startLabel", "첫 화면 시작 버튼"), t("prevLabel", "이전 버튼"), t("nextLabel", "다음 버튼"), t("otherPlaceholder", "「기타」 입력칸 안내"), t("periodLabel", "첫 화면 응답 기간 라벨"), t("minutesLabel", "시작 버튼 아래 소요시간 안내", undefined, "{minutes} 자리에 분 수가 들어갑니다"),
      t("finalTitle", "마지막 화면 제목"), ta("finalSub", "마지막 화면 설명"), t("nameLabel", "이름 칸 라벨"), t("namePlaceholder", "이름 칸 예시"), t("phone4Label", "휴대폰 뒤 4자리 칸 라벨"), t("phone4Placeholder", "뒤 4자리 칸 예시"), t("identifyNote", "입력칸 아래 안내"),
      t("consentTitle", "개인정보 동의 체크 문구"), ta("consentCollect", "동의: 수집 항목"), ta("consentPurpose", "동의: 이용 목적"), ta("consentRetention", "동의: 보관 기간"), ta("consentRefuse", "동의: 거부 시"), ta("consentMore", "동의 아래 안내", undefined, "{privacy} 자리에 개인정보처리방침 링크가 들어갑니다"),
      t("submitLabel", "제출 버튼"), t("submittingLabel", "제출 중 버튼"), ta("submitNote", "제출 버튼 아래 안내", "soft"), t("doneHome", "완료 화면 버튼"), t("againLabel", "다시 응답하기 문구"), t("alreadyTitle", "이미 응답한 기기 제목"), ta("alreadyBody", "이미 응답한 기기 안내", "hard"),
    ],
    defaults: {
      closeLabel: "닫기 ✕", startLabel: "시작하기", prevLabel: "이전", nextLabel: "다음", otherPlaceholder: "직접 적어 주세요", periodLabel: "응답 기간", minutesLabel: "약 {minutes}분이면 충분해요",
      finalTitle: "마지막이에요. 응답자 확인을 도와주세요.", finalSub: "이름과 휴대폰 뒤 4자리는 선택 사항이에요. 남겨 주시면 응답자 혜택 안내와 중복 응답 확인에만 쓰고, 개별 응답 내용은 다른 회원에게 공개되지 않아요.",
      nameLabel: "이름 (선택)", namePlaceholder: "예) 김라움", phone4Label: "휴대폰 뒤 4자리 (선택)", phone4Placeholder: "예) 1234", identifyNote: "비워 두면 무기명으로 제출돼요.",
      consentTitle: "개인정보 수집·이용 동의", consentCollect: "이름, 휴대폰 번호 뒤 4자리(선택)", consentPurpose: "설문 응답자 확인(응답자 혜택 안내, 중복 응답 확인)과 회원별 선호 파악", consentRetention: "응답일로부터 1년, 이후 이름·뒤 4자리는 자동 삭제(응답 내용은 통계로만 남습니다)", consentRefuse: "동의하지 않으면 이름·뒤 4자리 없이 무기명으로 제출할 수 있습니다.",
      consentMore: "자세한 내용은 {privacy}에서 확인하실 수 있습니다.",
      submitLabel: "제출하기", submittingLabel: "보내는 중…", submitNote: "제출 후에는 답을 수정할 수 없어요. 문의: 02-6925-4786", doneHome: "홈으로 돌아가기", againLabel: "다시 응답하기",
      alreadyTitle: "이미 응답해 주셨어요", alreadyBody: "이 기기에서 이미 설문을 제출하셨습니다. 감사합니다!\n다른 분의 응답이라면 아래 「다시 응답하기」를 눌러 주세요.",
    },
  },
  {
    id: "survey.demand2027",
    page: "survey",
    label: "2027 프로그램 수요조사 — 첫 화면 · 완료 · 문자 문구",
    description: "문자로 보내는 「2027 프로그램 수요조사」의 첫 화면 안내와 완료 문구, 어드민 「문자 문구 복사」에 쓰이는 발송 문구 초안. 질문 5개(관심 분야 1·2순위, 네트워킹 방식, 규모, 참여비, 중요 요소)는 코드에 있습니다.",
    fields: [
      t("eyebrow", "첫 화면 작은 제목"), t("title", "첫 화면 제목"), ta("intro", "첫 화면 안내", "hard"), t("note1", "안내 항목 1"), t("note2", "안내 항목 2"),
      t("thanksTitle", "완료 제목"), ta("thanksBody", "완료 안내", "hard"), ta("sms", "문자 발송 문구 초안", "hard", "{link} 자리에 설문 주소가 들어갑니다. (광고) 표기와 무료수신거부 번호는 실제 번호로 바꿔 두세요"),
    ],
    defaults: {
      eyebrow: "RAUM SOCIAL CLUB", title: "2027 프로그램 수요조사",
      intro: "안녕하세요, RAUM SOCIAL CLUB입니다.\n아름다운 공간에서, 서로의 특별함을 발견하는 곳 — 2027년에도 라움의 공간에서 와인, 미식, 웰니스, 공연, 아트를 함께 즐기는 모임을 이어갑니다.\n모든 모임은 마지막에 함께 이야기 나누는 네트워킹 타임으로 마무리되고, 간단한 사전 확인을 거친 멤버들만 함께해요.\n어떤 모임이 가장 기대되는지 알려주세요.",
      note1: "소요시간 약 1분 · 5문항", note2: "모든 응답은 통계 목적으로만 사용되며, 개별 응답 내용은 다른 회원에게 공개되지 않습니다.",
      thanksTitle: "응답해 주셔서 감사합니다", thanksBody: "남겨주신 의견은 2027년 프로그램을 준비하는 데 소중하게 쓰겠습니다.\n라움의 공간에서 곧 다시 뵙겠습니다.",
      sms: "(광고) [RAUM SOCIAL CLUB] 2027년, 어떤 모임을 열까요?\n\n▶ 소요시간: 1분 (5문항)\n▶ 참여링크: {link}\n\n*응답은 프로그램 기획 목적으로만 사용돼요.\n\n무료수신거부 080-000-0000",
    },
  },
  /* ---------- 상담 신청 (/fit-check) ---------- */
  /* ---------- 프로필 진단 (/match-check) + 플로팅 버튼 (2026-11-16, 1:1 매칭 DB 수집) ---------- */
  {
    id: "match.cta",
    page: "matching",
    label: "프로필 진단 플로팅 버튼",
    description: "공개 페이지 아래에 떠 있는 소셜클럽 사전등록(프로필 진단, /match-check?src=prereg) 버튼과 그 위 말풍선. 1:1 매칭 전체 숨김 중에도 보입니다. 「문구 세트」는 버튼 문구 + 말풍선 두 줄이 한 묶음이며 몇 초마다 다음 세트로 함께 바뀝니다. 세트의 버튼 문구를 비우면 아래 기본 버튼 문구가, 세트의 링크를 비우면 아래 기본 링크가 쓰입니다. 상담 신청·설문·진단 화면과 어드민에서는 보이지 않습니다.",
    fields: [bool("visible", "버튼 보이기"), t("label", "기본 버튼 문구 (세트에 버튼 문구가 없을 때)"), link("href", "버튼 링크"), t("hint", "버튼 아래 작은 안내(비우면 없음)")],
    lists: [{ key: "hooks", label: "문구 세트", itemLabel: "세트", min: 1, max: 6, fields: [t("label", "버튼 문구"), t("title", "말풍선 굵은 줄"), t("body", "말풍선 작은 줄"), link("href", "이 세트의 버튼 링크(비우면 아래 기본 링크)")] }],
    defaults: {
      visible: true, label: "프로필 남기고 상담받기", href: "/match-check?src=prereg", hint: "",
      hooks: [
        /* 2026-11-18 소셜클럽 톤으로 교체. 세 세트 모두 기본 링크로 간다 — 사용자 결정(2026-11-19): 행사 보기도 정보부터 입력. 2026-11-23 부터 기본 링크는 /match-check?src=prereg(소셜클럽 사전등록하기 버튼, 어드민에 「사전등록」으로 기록) */
        { label: "이번 달 행사 보기", title: "아무나 오지 않는 곳, 그래서 편안한 곳", body: "가입 심사를 거친 멤버 · 연 77회 행사 · 행사 뒤 네트워킹 시간", href: "" },
        { label: "RSC 멤버십 문의하기", title: "취향으로 모이는 프라이빗 소셜 클럽", body: "전시 · 와인 · 공연 · 웰니스, 그 뒤엔 네트워킹 시간", href: "" },
        { label: "프로필 남기고 상담받기", title: "이번 달, 라움에서 어떤 분들을 만날까요?", body: "같은 기준을 통과한 멤버들과 함께하는 행사", href: "" },
      ],
    },
  },
  {
    id: "match.form",
    page: "matching",
    label: "프로필 진단 화면 (/match-check)",
    description: "한 화면에 한 질문씩 묻는 프로필 진단의 공통 문구. 질문과 선택지 자체는 코드(lib/match/schema.ts)에서 관리합니다. 동의 문구는 개인정보처리방침과 내용이 맞아야 합니다.",
    fields: [
      t("title", "화면 이름(완료 화면 등 공통)"), t("closeLabel", "오른쪽 위 닫기 문구"), t("prevLabel", "이전 버튼"), t("nextLabel", "다음 버튼"), t("confirmLabel", "복수 선택 확인 버튼"), t("skipLabel", "건너뛰기 문구"), t("enterHint", "입력칸 아래 Enter 안내(데스크톱)"),
      t("photoPick", "사진 선택 버튼"), t("photoAdd", "사진 추가 버튼(1장 이상 올린 뒤)"), t("photoChange", "사진 삭제 버튼"), t("photoLater", "사진 건너뛰기 문구"), ta("photoNote", "사진 화면 아래 안내(비우면 없음)", "hard"), t("photoRule", "사진 형식·용량 안내"),
      t("consentTitle", "개인정보 동의 체크 문구"), ta("consentCollect", "동의: 수집 항목"), ta("consentPurpose", "동의: 이용 목적"), t("consentRetention", "동의: 보관 기간"), t("consentRefuse", "동의: 거부 시"), ta("consentMore", "동의 아래 안내", undefined, "{privacy} 자리에 개인정보처리방침 링크, {terms} 자리에 이용약관 링크가 들어갑니다"),
      t("sensitiveTitle", "민감정보 동의 체크 문구"), ta("sensitiveItems", "민감정보: 수집 항목"), t("sensitivePurpose", "민감정보: 이용 목적"), t("sensitiveRetention", "민감정보: 보관 기간"), ta("sensitiveRefuse", "민감정보: 거부 시"),
      t("marketingTitle", "마케팅 수신 동의 체크 문구"), ta("marketingPurpose", "마케팅 목적"), t("marketingMethod", "마케팅 수신 방법"), ta("marketingItems", "마케팅 이용 항목"), ta("marketingRetention", "마케팅 보유·이용 기간"), ta("marketingNote", "마케팅 안내 아래 설명"),
      t("submitLabel", "제출 버튼 문구"), t("submittingLabel", "제출 중 버튼 문구"), ta("submitNote", "제출 버튼 아래 안내", "soft"),
      t("doneTitle", "접수 완료 제목"), ta("doneBody", "접수 완료 안내", "soft"), t("doneHome", "접수 완료 버튼 문구"),
      t("preregTitle", "[사전등록으로 들어왔을 때] 화면 이름", undefined, "「사전등록하기」 링크(/match-check?src=prereg: 플로팅 버튼, 1:1 매칭 사전등록 화면)로 들어오면 화면 이름을 이걸로 바꿉니다. 1:1 매칭 전체 숨김 중에는 「소셜클럽 사전등록」 문구가 대신 쓰입니다"), t("preregDoneTitle", "[사전등록] 접수 완료 제목"), ta("preregDoneBody", "[사전등록] 접수 완료 안내", "soft"),
      t("eventBanner", "[행사 참여로 들어왔을 때] 질문 위 안내", undefined, "소식의 「참여하기」 버튼(/match-check?src=prereg&event=글 주소)으로 들어오면 모든 질문 위에 보입니다. {event} 자리에 소식 제목이 들어갑니다"), t("eventDoneTitle", "[행사 참여] 접수 완료 제목"), ta("eventDoneBody", "[행사 참여] 접수 완료 안내", "soft", "{event} 자리에 소식 제목"), t("eventDoneBack", "[행사 참여] 완료 화면 「소식으로 돌아가기」 버튼"),
      t("eventGateTitle", "[행사 참여] 첫 화면 제목", undefined, "참여하기로 들어온 사람에게 설문 전에 먼저 보이는 화면. 이미 설문을 제출한 사람은 휴대폰 번호만 넣으면 바로 참여 신청됩니다"), ta("eventGateBody", "[행사 참여] 첫 화면 안내", "soft"), t("eventGateSubmit", "[행사 참여] 바로 신청 버튼"), t("eventGateNew", "[행사 참여] 처음이라 설문으로 가는 버튼"), t("eventGateNote", "[행사 참여] 첫 화면 아래 작은 안내"), ta("eventDoneAlready", "[행사 참여] 이미 신청되어 있을 때 안내", "soft"),
    ],
    defaults: {
      title: "3분 프로필 진단", closeLabel: "닫기 ✕", prevLabel: "이전", nextLabel: "다음", confirmLabel: "확인", skipLabel: "이 질문 건너뛰기", enterHint: "Enter ↵ 를 눌러도 돼요",
      photoPick: "사진 선택하기", photoAdd: "사진 추가하기", photoChange: "삭제", photoLater: "나중에 올릴게요", photoNote: "", photoRule: "jpg · png · webp · heic / 장당 10MB 이하 · 최대 3장",
      consentTitle: "개인정보 수집·이용 동의", consentCollect: "이름, 성별, 생년월일, 휴대폰 번호, 혼인 상태, 거주지역(필수) · 자녀 유무, 활동 가능 지역, 키·체중, 학력·대학명, 직업·고용형태·연 소득, 본인 자산 규모, 외모 자기평가, MBTI, 흡연·주량, 만남에서 중요하게 생각하는 항목, 알게 된 경로·초대코드, 사진 최대 3장(선택) · 광고 링크로 들어온 경우 광고 유입 정보(utm 값)",
      consentPurpose: "1:1 매칭 가입 상담의 준비(담당 매니저가 기본 정보와 희망 조건을 미리 확인)와 일정 조율, 문의 응대", consentRetention: "접수일로부터 최대 180일, 이후 자동 삭제 (요청 시 그 전에도 삭제)", consentRefuse: "필수 항목 동의를 거부하면 제출되지 않습니다. 선택 항목은 비워 두어도 됩니다.",
      consentMore: "자세한 내용은 {privacy}에서 확인하실 수 있습니다. 사이트 이용 조건은 {terms}을 참고해 주세요.",
      sensitiveTitle: "종교·건강 정보(민감정보) 수집·이용 동의", sensitiveItems: "종교, 신체적 특이사항(질병·장애 여부 등) — 개인정보 보호법 제23조의 민감정보", sensitivePurpose: "1:1 매칭 상담에서 희망 조건과의 적합성 확인", sensitiveRetention: "프로필 진단 응답과 함께 접수일로부터 최대 180일", sensitiveRefuse: "동의하지 않아도 제출과 상담에 제한이 없습니다. 동의하지 않으면 종교·건강 답변은 저장되지 않습니다.",
      marketingTitle: "마케팅 정보 수신 동의", marketingPurpose: "1:1 매칭 서비스의 맞춤 제안, 이벤트·프로모션 안내, 재상담 안내", marketingMethod: "전화, 문자, 카카오톡", marketingItems: "이름, 휴대폰 번호, 거주지역, 관심 방식·상담 이력", marketingRetention: "수신 동의 철회 시까지 (법령에 따라 2년마다 수신 동의 여부를 확인합니다)",
      marketingNote: "동의하지 않아도 상담 및 기본 서비스 이용에는 제한이 없습니다. 수신 동의는 전화(02-6925-4786)나 이메일로 언제든 철회할 수 있습니다.",
      submitLabel: "제출하고 매니저 연락 받기", submittingLabel: "보내는 중…", submitNote: "제출은 회원 가입이 아니며, 담당 매니저가 연락드린 뒤 상담이 진행됩니다.",
      doneTitle: "프로필이 접수되었습니다", doneBody: "담당 매니저가 남겨주신 번호로 연락드려 어울리는 만남의 방향을 안내해 드립니다. 문의나 취소는 전화(02-6925-4786)로 알려 주세요.", doneHome: "홈으로 돌아가기",
      preregTitle: "1:1 매칭 사전등록", preregDoneTitle: "사전등록이 접수되었습니다", preregDoneBody: "1:1 매칭 정식 오픈 소식과 어울리는 만남의 방향을 담당 매니저가 남겨주신 번호로 안내드립니다. 문의나 취소는 전화(02-6925-4786)나 이메일로 알려 주세요.",
      eventBanner: "「{event}」 참여 신청 — 설문을 마치면 참여 신청이 접수됩니다", eventDoneTitle: "참여 신청이 접수되었습니다", eventDoneBody: "「{event}」 참여 신청이 접수되었습니다. 담당 매니저가 확인 후 참석 확정 여부를 남겨주신 번호로 안내드립니다. 문의나 취소는 전화(02-6925-4786)로 알려 주세요.", eventDoneBack: "소식으로 돌아가기",
      eventGateTitle: "이미 프로필을 남기셨나요?", eventGateBody: "3분 프로필 설문을 제출한 적이 있다면 그때 적은 휴대폰 번호만 입력해 주세요. 설문 없이 바로 참여 신청됩니다. 처음이라면 아래 버튼으로 설문을 시작해 주세요.", eventGateSubmit: "바로 참여 신청", eventGateNew: "처음이에요 — 3분 프로필 설문 시작하기", eventGateNote: "입력한 번호는 기존 프로필을 찾는 데만 쓰이며 저장되지 않습니다. 등록된 번호가 없으면 설문 화면으로 이어집니다.", eventDoneAlready: "「{event}」에 이미 참여 신청이 되어 있습니다. 담당 매니저가 참석 확정 여부를 남겨주신 번호로 안내드립니다. 문의나 취소는 전화(02-6925-4786)로 알려 주세요.",
    },
  },

  {
    id: "apply.form",
    page: "apply",
    label: "상담 신청 양식",
    description: "간단 상담 신청 화면(/fit-check)의 모든 문구. 「관심 있는 방식」 칩의 이름을 바꿔도 어드민 상담 목록에는 소셜클럽 · 1:1 매칭 · 상담 후 결정으로 저장됩니다. 개인정보 동의 문구는 개인정보처리방침과 내용이 맞아야 합니다.",
    fields: [
      t("titleDefault", "제목 (기본)"), t("titleSocial", "제목 (소셜클럽에서 들어왔을 때)"), t("titleMatching", "제목 (1:1 매칭에서 들어왔을 때)"), ta("note", "제목 아래 안내", "soft"),
      t("trackLegend", "관심 방식 항목 이름"), t("chipSocial", "칩 1: 소셜클럽"), t("chipMatching", "칩 2: 1:1 매칭"), t("chipUndecided", "칩 3: 상담 후 결정"),
      t("helpSocial", "칩 1 선택 시 한 줄 설명"), t("helpMatching", "칩 2 선택 시 한 줄 설명"), t("helpUndecided", "칩 3 선택 시 한 줄 설명"),
      t("nameLabel", "이름 항목 이름"), t("namePlaceholder", "이름 입력 안내"), t("phoneLabel", "휴대폰 항목 이름"), t("phoneHelp", "휴대폰 입력 아래 안내"),
      t("jobLabel", "직업 항목 이름"), t("eduLabel", "학력 항목 이름"), t("regionLabel", "거주지역(시/도) 항목 이름"), t("districtLabel", "거주지역(시/군/구) 항목 이름"), t("districtPlaceholder", "시/군/구 입력 안내"), t("selectPlaceholder", "선택 상자 기본 문구", undefined, "직업·학력·거주지역 선택지는 코드(lib/inquiries/profile.ts)에서 관리합니다"),
      t("consentTitle", "동의 체크 문구"),
      t("marketingTitle", "마케팅 수신 동의 체크 문구"), t("marketingOpen", "마케팅 안내 접기 버튼"), t("marketingClosed", "마케팅 안내 펼치기 버튼"), ta("marketingPurposeSocial", "마케팅 목적 · 소셜클럽"), ta("marketingPurposeMatching", "마케팅 목적 · 1:1 매칭"), ta("marketingPurposeUndecided", "마케팅 목적 · 상담 후 결정"), t("marketingMethod", "마케팅 수신 방법"), ta("marketingItems", "마케팅 이용 항목"), ta("marketingRetention", "마케팅 보유·이용 기간"), ta("marketingNote", "마케팅 안내 아래 설명", undefined, "목적·방법·항목·기간 문구를 바꾸면 lib/legal/content.ts 의 MARKETING_CONSENT_VERSION 도 올려야 합니다"), t("consentCollect", "동의: 수집 항목"), t("consentPurpose", "동의: 이용 목적"), t("consentRetention", "동의: 보관 기간"), t("consentRefuse", "동의: 거부 시"),
      ta("consentMore", "동의 아래 안내", undefined, "{privacy} 자리에 개인정보처리방침 링크, {terms} 자리에 이용약관 링크가 들어갑니다"),
      t("submitLabel", "신청 버튼 문구"), t("submittingLabel", "신청 중 버튼 문구"), ta("submitNote", "버튼 아래 안내", "soft"),
      t("doneTitle", "접수 완료 제목"), ta("doneBody", "접수 완료 안내", "soft"), t("doneHome", "접수 완료 버튼 문구"), t("closeLabel", "오른쪽 위 닫기 문구"),
    ],
    defaults: {
      titleDefault: "RSC 상담 신청", titleSocial: "멤버십 상담 신청", titleMatching: "1:1 매칭 상담 신청", note: "남겨주신 연락처로 담당자가 연락드려 멤버십과 이번 달 행사를 안내해 드립니다.",
      trackLegend: "관심 있는 방식", chipSocial: "소셜클럽", chipMatching: "1:1 매칭", chipUndecided: "상담 후 결정",
      helpSocial: "가입 심사를 거친 멤버들과 라움의 공간에서 취향을 나누는 프라이빗 소셜 클럽.", helpMatching: "전담 컨시어지가 검증된 회원 중 한 분을 직접 소개합니다.", helpUndecided: "어느 쪽이 맞을지 모르겠다면 상담에서 함께 정해 드립니다.",
      nameLabel: "이름", namePlaceholder: "이름을 입력해 주세요.", phoneLabel: "휴대폰 번호", phoneHelp: "숫자만 입력하면 하이픈이 자동으로 붙습니다.",
      jobLabel: "직업", eduLabel: "학력", regionLabel: "거주지역 · 시/도", districtLabel: "거주지역 · 시/군/구", districtPlaceholder: "예: 송파구", selectPlaceholder: "선택해 주세요",
      marketingTitle: "마케팅 정보 수신 동의", marketingOpen: "접기", marketingClosed: "펼치기",
      marketingPurposeSocial: "소셜클럽 신규 모임·행사 안내, 이벤트·프로모션 안내, 재상담 안내", marketingPurposeMatching: "1:1 매칭 서비스의 맞춤 제안, 이벤트·프로모션 안내, 재상담 안내", marketingPurposeUndecided: "소셜클럽 모임·행사와 1:1 매칭 서비스 안내, 이벤트·프로모션 안내, 재상담 안내",
      marketingMethod: "전화, 문자, 카카오톡", marketingItems: "이름, 휴대폰 번호, 거주지역, 관심 방식·상담 이력", marketingRetention: "수신 동의 철회 시까지 (법령에 따라 2년마다 수신 동의 여부를 확인합니다)",
      marketingNote: "동의하지 않아도 상담 및 기본 서비스 이용에는 제한이 없습니다. 수신 동의는 전화(02-6925-4786)나 이메일로 언제든 철회할 수 있습니다.",
      consentTitle: "개인정보 수집·이용 동의", consentCollect: "이름, 휴대폰 번호, 직업, 학력, 거주지역(시/도 필수 · 시/군/구 선택) · 광고 링크로 들어온 경우 광고 유입 정보(utm 값)", consentPurpose: "신청하신 가입 상담의 진행과 일정 조율, 문의 응대", consentRetention: "접수일로부터 최대 180일, 이후 자동 삭제 (요청 시 그 전에도 삭제)", consentRefuse: "필수 항목 동의를 거부하면 상담 신청이 접수되지 않습니다.",
      consentMore: "자세한 내용은 {privacy}에서 확인하실 수 있습니다. 사이트 이용 조건은 {terms}을 참고해 주세요.",
      submitLabel: "상담 신청하기", submittingLabel: "접수 중…", submitNote: "신청은 회원 가입이 아니며, 담당자가 연락드린 뒤 상담이 진행됩니다.",
      doneTitle: "신청이 접수되었습니다", doneBody: "담당자가 남겨주신 연락처로 순차적으로 연락드립니다. 신청 취소나 문의는 전화(02-6925-4786) 또는 이메일로 알려 주세요.", doneHome: "홈으로 돌아가기", closeLabel: "닫기 ✕",
    },
  },

  /* ---------- 소식 (/news) ---------- */
  {
    id: "news.page",
    page: "news",
    label: "소식 목록 · 상세 문구",
    description: "소식 페이지의 제목과 설명은 「SEO」 → 페이지별 설정(소식)에서, 글은 「소식 게시판」에서 관리합니다. 여기서는 그 밖의 고정 문구만 바꿉니다.",
    fields: [
      t("eyebrow", "제목 위 작은 영문"), ta("emptyText", "글이 없는 달 안내", undefined, "{y} 자리에 연도, {m} 자리에 월이 들어갑니다"), t("backLabel", "상세 글 하단 「목록으로」 문구"), t("ctaLabel", "상세 글 하단 상담 버튼 문구"),
      t("applyLabel", "「참여하기」 버튼 문구", undefined, "행사 소식의 참여 신청 버튼(소식 목록 카드·상세). 누르면 사전등록 설문(/match-check?src=prereg&event=글 주소)으로 가고, 설문을 마치면 어드민 「가입 신청」에 참여 신청으로 들어옵니다. 글마다 버튼을 끄려면 소식 편집의 「참여하기 버튼 표시」"), t("applyHint", "상세의 참여하기 버튼 옆 안내"), t("applyClosedLabel", "행사 일자가 지난 글의 비활성 버튼 문구", undefined, "행사 일자(소식 편집)가 오늘보다 전이면 「참여하기」 대신 눌리지 않는 이 버튼이 보이고, 서버도 신청을 받지 않습니다"),
      t("scheduleLabel", "카드·상세의 일정 라벨", undefined, "분류 배지 자리에 보이는 문구. 옆에는 소식 편집의 「행사 일자」만 보이고 발행일은 보이지 않습니다"), t("comingSoonLabel", "행사 일자가 없는 글의 일정 문구"),
    ],
    defaults: { eyebrow: "NEWS", emptyText: "{y}년 {m}월에 올라온 소식이 없습니다. 다른 달을 선택해 보세요.", backLabel: "← 소식 목록", ctaLabel: "RSC 상담 신청하기", applyLabel: "참여하기", applyHint: "3분 프로필 설문을 마치면 참여 신청이 접수됩니다.", applyClosedLabel: "참여 종료", scheduleLabel: "프로그램 일정", comingSoonLabel: "Coming soon" },
  },

  /* ---------- 제휴문의 (/partner) ---------- */
  {
    id: "partner.page",
    page: "partner",
    label: "제휴문의 페이지",
    description: "푸터 「제휴문의」 링크로 들어오는 /partner 페이지의 문구와 제휴문의 양식 문구입니다. 접수된 제휴문의는 어드민 「제휴문의」 메뉴에서 봅니다. 첨부 안내의 담당 이메일은 「브랜드 · 연락처」의 제휴 담당 이메일을 씁니다. 페이지 제목·검색 설명은 「SEO」 → 페이지별 설정(제휴문의).",
    fields: [
      t("eyebrow", "제목 위 작은 영문"),
      t("title", "제목", "soft"),
      ta("body", "소개 문단", "soft"),
      t("tracksTitle", "협업 분야 제목"),
      t("trackCta", "협업 분야 카드 버튼 문구", undefined, "누르면 아래 양식에서 그 유형이 선택됩니다"),
      t("contactTitle", "양식 섹션 제목"),
      t("formTitle", "양식 제목"), ta("formNote", "양식 안내", "soft"),
      t("kindLabel", "문의 유형 라벨"), t("kindBrand", "유형 1: 브랜드 · 콘텐츠 협업"), t("kindCorporate", "유형 2: 기업 · 단체 제휴"), t("kindVenue", "유형 3: 공간 · 행사 협업"), t("kindOther", "유형 4: 기타"),
      t("companyLabel", "회사 · 브랜드명 라벨"), t("companyPlaceholder", "회사 · 브랜드명 예시"), t("nameLabel", "담당자명 라벨"), t("namePlaceholder", "담당자명 예시"), t("phoneLabel", "휴대전화 라벨"), t("phoneHelp", "휴대전화 도움말"), t("emailLabel", "이메일 라벨"), t("emailPlaceholder", "이메일 예시"),
      t("messageLabel", "제안 내용 라벨"), ta("messagePlaceholder", "제안 내용 예시(빈 칸 안내)"), t("messageHelp", "제안 내용 글자 수 안내", undefined, "{min}·{max} 자리에 최소·최대 글자 수"), t("readyHint", "보내기 버튼 비활성 시 안내 머리말"), t("attachLabel", "파일 첨부 라벨"), t("attachHelp", "파일 첨부 조건 안내"), t("attachButton", "파일 선택 버튼"), t("attachNote", "파일 첨부 아래 안내", undefined, "{email} 자리에 제휴 담당 이메일이 들어갑니다"),
      t("consentTitle", "개인정보 안내 제목"), t("consentAgree", "동의 체크 문구"), t("consentPurpose", "개인정보: 수집 · 이용 목적"), t("consentCollect", "개인정보: 수집 항목"), ta("consentRetention", "개인정보: 보유 · 이용 기간"), ta("consentRefuse", "개인정보: 동의 거부 관련"), t("consentMore", "개인정보: 맺음 문장", undefined, "{privacy} 자리에 개인정보처리방침 링크"),
      t("submitLabel", "보내기 버튼"), t("submittingLabel", "보내는 중 버튼"), t("submitNote", "버튼 아래 안내"), t("doneTitle", "완료 제목"), ta("doneBody", "완료 안내", "soft"), t("doneHome", "완료 화면 홈 버튼"),
      t("guideTitle", "제안서 안내 제목"),
      ta("guideItems", "제안서에 담을 내용", "hard", "줄마다 하나"),
      ta("guideNote", "제안서 안내 맺음말", "soft"),
    ],
    lists: [
      {
        key: "tracks", label: "협업 분야", itemLabel: "분야", min: 1, max: 6,
        fields: [t("title", "분야 이름"), ta("body", "설명", "soft"), t("examples", "예시 (가운뎃점으로 구분)")],
      },
    ],
    defaults: {
      eyebrow: "PARTNERSHIP",
      title: "라움소셜클럽과 함께할\n파트너를 찾습니다",
      body: "RAUM SOCIAL CLUB은 가입 심사를 거친 멤버들이 라움의 공간에서 취향을 나누는 프라이빗 소셜 클럽입니다.\n멤버의 시간을 더 특별하게 만들어 줄 브랜드·기업·공간과의 협업을 환영합니다.",
      tracksTitle: "이런 협업을 기다립니다",
      trackCta: "이 분야로 제안하기",
      contactTitle: "제휴 · 협업 제안하기",
      formTitle: "제휴문의 남기기", formNote: "아래 내용을 남겨 주시면 제휴 담당이 검토 후 이메일 또는 전화로 연락드립니다.",
      kindLabel: "문의 유형", kindBrand: "브랜드 · 콘텐츠 협업", kindCorporate: "기업 · 단체 제휴", kindVenue: "공간 · 행사 협업", kindOther: "기타 제안",
      companyLabel: "회사 · 브랜드명", companyPlaceholder: "예: 주식회사 라움", nameLabel: "담당자명", namePlaceholder: "이름을 입력해 주세요.", phoneLabel: "휴대전화", phoneHelp: "숫자만 입력하면 하이픈이 자동으로 붙습니다.", emailLabel: "이메일", emailPlaceholder: "name@company.com",
      messageLabel: "제안 내용", messagePlaceholder: "회사 · 브랜드 소개, 제안하는 협업 내용과 기대 효과, 희망 시기 · 규모를 적어 주세요.", messageHelp: "{min}자 이상 {max}자까지 적을 수 있습니다.", readyHint: "보내려면 아직 필요한 것:", attachLabel: "파일 첨부 (선택)", attachHelp: "PDF · HWP · Word · Excel · PowerPoint · JPG · PNG, 파일당 10MB, 최대 3개", attachButton: "파일 선택", attachNote: "용량이 큰 자료는 제휴 담당 이메일({email})로 보내 주셔도 됩니다.",
      consentTitle: "개인정보 수집 및 이용 안내", consentAgree: "개인정보 수집 및 이용 안내에 동의합니다", consentPurpose: "제휴 · 협업 제안의 접수와 검토, 검토 결과 회신과 협의를 위한 연락", consentCollect: "회사 · 브랜드명, 담당자명, 휴대전화번호, 이메일, 제안 내용(제안서에 적힌 정보 포함)", consentRetention: "접수일로부터 1년 보유 후 지체 없이 파기합니다. 동의를 철회하시면 그 즉시 파기하며, 제휴가 성사된 경우 계약 관련 정보는 관계 법령이 정한 기간 동안 보관합니다.", consentRefuse: "정보주체는 위 개인정보 수집 · 이용에 대한 동의를 거부할 권리가 있습니다. 다만 동의를 거부하시는 경우 제휴문의 접수가 제한됩니다.", consentMore: "그 밖의 사항은 {privacy}을 따릅니다.",
      submitLabel: "제휴문의 보내기", submittingLabel: "접수 중…", submitNote: "접수된 제안은 검토 목적으로만 쓰고 외부에 공개하지 않습니다.", doneTitle: "제휴문의가 접수되었습니다", doneBody: "남겨주신 연락처로 제휴 담당이 검토 후 연락드립니다.", doneHome: "홈으로 돌아가기",
      guideTitle: "제안서에 이런 내용을 담아 주세요",
      guideItems: "회사 · 브랜드 소개와 공식 채널\n제안하는 협업 내용과 기대하는 효과\n희망 시기 · 규모 · 예산 범위\n담당자 이름과 연락처",
      guideNote: "제안서·소개 자료는 양식의 파일 첨부로 함께 보내 주세요. 제안 내용은 검토 목적으로만 쓰고 외부에 공개하지 않습니다.",
      tracks: [
        { title: "브랜드 · 콘텐츠 협업", body: "연 77회의 멤버십 행사(아트 워크, 웰니스, 테이스트 테이블, 토크, 공연, 브런치)에 브랜드의 제품과 경험을 더합니다. 검증된 멤버에게 브랜드를 자연스럽게 소개할 수 있습니다.", examples: "와인·F&B 페어링 · 웰니스·뷰티 체험 · 아트·공연 초청 · 멤버 전용 혜택" },
        { title: "기업 · 단체 제휴", body: "임직원 복지로 RAUM SOCIAL CLUB 멤버십과 소셜모닝 초대를 제공합니다. 기업 맞춤 소셜 프로그램과 단체 행사도 함께 기획합니다.", examples: "임직원 복지 멤버십 · 기업 전용 소셜 행사 · 사내 소셜모닝" },
        { title: "공간 · 행사 협업", body: "라움의 가든 · 볼룸 · 라운지 · 테라스에서 열리는 행사를 함께 만들거나, 파트너의 공간에서 RSC 행사를 엽니다. 서로의 공간과 멤버를 잇는 협업입니다.", examples: "공동 행사 기획 · 공간 교류 · 팝업·전시" },
      ],
    },
  },

  /* ---------- 가격 ---------- */
  {
    id: "pricing.hero",
    page: "pricing",
    label: "상단 소개",
    fields: [t("label", "작은 제목"), ta("title", "제목", "hard"), ta("body", "설명", "hard")],
    defaults: { label: "MEMBERSHIP & PRICING", title: "소셜클럽에서 시작해\n1:1 매칭으로 이어지는 멤버십", body: "가입비 하나로 소셜클럽 회원이 되고, 연회비를 더하면 1:1 만남권이 포함된 ACCESS · SIGNATURE 로 전환됩니다. \n모든 금액은 VAT 포함 총액이며 자동 갱신은 없습니다." },
  },
  {
    id: "pricing.plans",
    page: "pricing",
    label: "01 멤버십 카드",
    fields: [t("label", "섹션 라벨")],
    lists: [{ key: "items", label: "멤버십", itemLabel: "멤버십", fields: [t("name", "이름"), { key: "price", label: "가격(원)", type: "number" }, t("unit", "기간·환산 문구"), ta("desc", "설명", "hard"), ta("features", "포함 항목 (줄마다 하나)"), ta("note", "하단 안내", "hard"), bool("dark", "강조(다크 카드)"), t("badge", "배지 문구", undefined, "예: RECOMMENDED")], min: 1, max: 4 }],
    defaults: {
      label: "01 · MEMBERSHIP",
      items: [
        { name: "RSC PREVIEW", price: 165000, unit: "1회 · 생애 최초 1회 한정", desc: "가입 전, RSC의 공간·회원·프로그램을 \n실제 행사로 먼저 경험합니다.", features: "RSC TASTE SOCIAL 1회\n호스트 온보딩 · 공간 안내\n행사 후 멤버십 상담\n행사 당일 주차 3시간", note: "7일 이내 가입 시\n가입비에 165,000원 전액 충당", dark: false, badge: "" },
        { name: "SOCIAL CLUB", price: 1000000, unit: "가입비 · 1년", desc: "라움이 검증한 싱글 커뮤니티. 특정 상대를 소개하지 않는 \n멤버십으로, 월 1회 TASTE SOCIAL 에서 반복해 만납니다.", features: "RSC 회원 자격 1년\nRSC TASTE SOCIAL 6회 참여권 (7회차부터 회당 110,000원)\n지인 초대권 2매\n연회비만 더해 ACCESS · SIGNATURE 전환", note: "결혼중개 아님 · 14일 이내 전액 환불\nFounding Member 100명 가입비 면제", dark: false, badge: "" },
        { name: "RSC ACCESS", price: 3300000, unit: "연회비 · 가입비 1,000,000원 별도 (첫해 4,300,000원)", desc: "소셜클럽에 1:1 만남 5회를 더한 \n결혼중개 멤버십입니다.", features: "1:1 만남 5회 (실제 대면 시에만 차감)\n소셜클럽 전체 포함 (행사 6회 · 초대권 2매)\n3·6·9월 RAUM SOCIAL NIGHT · 11월 GRAND SOCIAL BALL\n라움 라운지·다이닝·공연 공간에서의 만남\n60일 내 SIGNATURE 전환 시 차액 5,500,000원", note: "Founding Member 100명 가입비 면제", dark: false, badge: "" },
        { name: "RSC SIGNATURE", price: 8800000, unit: "연회비 · 가입비 1,000,000원 별도 (첫해 9,800,000원)", desc: "소셜클럽 + 1:1 만남 10회 + RAUM SOLO 1기 + 전담 컨시어지. 결정사 노블 등급 가격대에 공간·커뮤니티·반복 만남까지.", features: "1:1 만남 10회 (실제 대면 시에만 차감)\nRAUM SOLO 1기 포함 · 추가 기수 660,000원\n전담 Relationship Concierge\n소셜클럽 전체 + SOCIAL NIGHT · GRAND SOCIAL BALL\n거절 무제한 · 성혼사례금 없음", note: "Founding Member 100명 가입비 면제", dark: true, badge: "RECOMMENDED" },
      ],
    },
  },
  {
    id: "pricing.programs",
    page: "pricing",
    label: "02 관계 프로그램",
    fields: [t("label", "섹션 라벨"), t("title", "제목"), ta("lead", "설명")],
    lists: [{ key: "rows", label: "프로그램 표", itemLabel: "행", fields: [t("name", "프로그램"), t("sub", "부제"), t("price", "가격"), ta("priceSub", "가격 보조", "hard"), t("unit", "단위"), ta("desc", "내용")], min: 1, max: 12 }],
    defaults: {
      label: "02 · RELATIONSHIP PROGRAMS",
      title: "관계 확장 프로그램",
      lead: "멤버십에 필요한 만큼 더하는 프로그램입니다. 1:1 만남은 실제 대면이 이루어진 경우에만 1회 차감되며(프로필 열람·거절은 차감하지 않음), 교제·성혼을 보장하지 않고 성사비·성혼사례금은 없습니다.",
      rows: [
        { name: "추가 만남", sub: "ACCESS · SIGNATURE 만남권 소진 후", price: "550,000원", priceSub: "", unit: "실제 대면 1회", desc: "전담 컨시어지의 추가 1:1 소개. 라움의 공간에서 만나고, 실제 대면 시에만 차감" },
        { name: "RAUM SOLO 추가 기수", sub: "SIGNATURE 전용 · 연 6기 (1·3·6·8·10·12월)", price: "660,000원", priceSub: "SIGNATURE 첫 기수 포함", unit: "1기 · 6회", desc: "오리엔테이션 → 오프닝 나이트 → 와인 → 웰니스 → 살롱 → 애프터아워즈 → SOLO BALL (Private Choice)" },
        { name: "PRIVATE CONNECTION", sub: "1:1 큐레이션 · 별도 서면 약정", price: "550,000~2,200,000원", priceSub: "", unit: "실제 대면 1회", desc: "심층 인터뷰와 우선 큐레이션, 고난도 조건 설계, 전담 피드백까지 깊이에 따라 설계" },
        { name: "RAUM MERRY", sub: "결혼 목적 플래그십", price: "33,000,000원부터", priceSub: "", unit: "12개월 · 별도 심사", desc: "Relationship Director 전담. 별도 신청·심사·계약, 탐색 난이도에 따른 맞춤 견적. RAUM ORIGIN · RAUM WEDDING 혜택 연결" },
      ],
    },
  },
  {
    id: "pricing.path",
    page: "pricing",
    label: "03 YOUR PATH",
    fields: [t("label", "섹션 라벨"), t("title", "제목")],
    lists: [
      { key: "steps", label: "3단계", itemLabel: "단계", fields: [t("s", "단계 라벨"), t("t", "이름"), t("d", "설명")], min: 1, max: 5 },
      { key: "rows", label: "선택안 표", itemLabel: "행", fields: [t("a", "선택안"), t("b", "결제액"), t("c", "포함 구성"), t("d", "적합 고객"), bool("highlight", "강조")], min: 1, max: 10 },
    ],
    defaults: {
      label: "03 · YOUR PATH",
      title: "어디서 시작하든, 다음 단계가 있습니다",
      steps: [
        { s: "STEP 1 · 경험", t: "PREVIEW", d: "가입 전 행사 1회로 RSC를 확인합니다. 7일 내 가입 시 가입비에 충당." },
        { s: "STEP 2 · 커뮤니티", t: "SOCIAL CLUB", d: "가입비로 1년 회원이 되어 월 1회 TASTE SOCIAL 에서 반복해 마주칩니다." },
        { s: "STEP 3 · 관계", t: "ACCESS · SIGNATURE", d: "연회비만 더해 1:1 만남권(5회 · 10회)과 RAUM SOLO 로 확장합니다." },
      ],
      rows: [
        { a: "SOCIAL CLUB", b: "1,000,000원", c: "회원 자격 1년 + 행사 6회 + 초대권 2매", d: "커뮤니티 중심", highlight: false },
        { a: "ACCESS", b: "첫해 4,300,000원", c: "소셜클럽 + 1:1 만남 5회 + SOCIAL NIGHT · GRAND BALL", d: "관계 탐색 시작", highlight: false },
        { a: "SIGNATURE", b: "첫해 9,800,000원", c: "소셜클럽 + 1:1 만남 10회 + RAUM SOLO 1기 + 전담 컨시어지", d: "대표 선택", highlight: true },
        { a: "RAUM MERRY", b: "33,000,000원부터", c: "결혼 목적 전담 1:1 · 별도 심사", d: "결혼을 목적으로", highlight: false },
      ],
    },
  },
  {
    id: "pricing.policy",
    page: "pricing",
    label: "04 전환 · 운영 기준",
    fields: [t("label", "섹션 라벨"), t("title", "제목"), t("leftTitle", "왼쪽 표 제목"), t("rightTitle", "오른쪽 표 제목"), ta("note", "하단 안내")],
    lists: [
      { key: "conversions", label: "전환 시 차감 기준", itemLabel: "행", fields: [t("k", "항목"), t("v", "내용")], min: 0, max: 12 },
      { key: "rules", label: "운영 원칙", itemLabel: "행", fields: [t("k", "항목"), t("v", "내용")], min: 0, max: 12 },
    ],
    defaults: {
      label: "04 · UPGRADE & POLICY",
      title: "전환 · 운영 기준",
      leftTitle: "전환 시 차감 기준",
      rightTitle: "운영 원칙",
      conversions: [
        { k: "PREVIEW → ACCESS·SIGNATURE", v: "7일 이내 165,000원 전액 차감" },
        { k: "ACCESS → SIGNATURE", v: "60일 이내 전액 차감 · 이후 잔여기간 비례 차감" },
        { k: "SOLO → SIGNATURE", v: "시즌 시작 14일 이내 SOLO 결제액 차감" },
        { k: "CONNECTION → SIGNATURE", v: "30일 이내 미사용 SELECT 결제액 전액 차감" },
        { k: "SIGNATURE → MERRY", v: "잔여 횟수·기간을 MERRY 계약에 반영" },
      ],
      rules: [
        { k: "가격 표시", v: "VAT 포함 총액 · 공개 할인 미운영 (Founding Member 100명 한정 혜택가 제외)" },
        { k: "분납", v: "ACCESS 최대 2회 · SIGNATURE 최대 3회 · MERRY 별도 협의" },
        { k: "갱신", v: "자동 갱신 없음 · 만료 30일 전 안내 후 재결제" },
        { k: "홀드", v: "계약기간 중 1회 · 30~90일 · 객관적 사유 시" },
        { k: "양도·재판매", v: "불가" },
        { k: "가입 자격", v: "만 19세 이상 · 법률상 배우자 없음 · 상담·적합성 심사" },
      ],
      note: "환불은 상품별 산정 기준에 따르며, 관계 법령과 소비자분쟁해결기준 중 회원에게 유리한 기준을 우선 적용합니다. 상세 환불·노쇼·홀드 기준은 상담 시 안내드립니다.",
    },
  },
  {
    id: "pricing.cta",
    page: "pricing",
    label: "하단 CTA",
    fields: [t("label", "작은 제목"), t("title", "제목"), ta("body", "설명", "hard"), t("cta1Label", "버튼 1 문구"), link("cta1Href", "버튼 1 링크"), t("cta2Label", "버튼 2 문구"), link("cta2Href", "버튼 2 링크")],
    defaults: { label: "START WITH A CONVERSATION", title: "어떤 멤버십이 맞을지, 함께 찾아드립니다", body: "상담 후 PREVIEW 행사로 먼저 경험해보세요. \n가입을 결정하시면 PREVIEW 비용은 전액 차감됩니다.", cta1Label: "RSC 상담 신청하기", cta1Href: "/fit-check", cta2Label: "인스타그램", cta2Href: "https://www.instagram.com/raum_socialclub/" },
  },

  /* ---------- 혜택 ---------- */
  {
    id: "benefits.hero",
    page: "benefits",
    label: "상단 소개",
    fields: [t("label", "작은 제목"), t("title", "제목"), ta("body", "설명", "hard"), t("tableTitle", "표 제목"), t("leadNote", "리드 모드 하단 문구", undefined, "리드 모드에서 가격 안내 버튼 대신 보이는 문구")],
    defaults: { label: "RSC MEMBER BENEFITS", title: "정회원 혜택 안내", body: "“아름다운 공간에서, 서로의 특별함을 발견하는 곳”\n라움이 검증한 멤버가 모이는, 싱글 라이프스타일 커뮤니티", tableTitle: "회원 혜택 구성", leadNote: "멤버십 혜택은 상담에서 자세히 안내해 드립니다" },
  },
  {
    id: "benefits.rows",
    page: "benefits",
    label: "혜택 목록",
    description: "같은 '구분' 값끼리 한 묶음으로 표시됩니다. 순서대로 번호가 붙습니다.",
    fields: [],
    lists: [{ key: "items", label: "혜택", itemLabel: "혜택", fields: [t("group", "구분"), t("title", "혜택 이름"), t("badge", "배지"), ta("lines", "설명 (줄마다 하나)"), ta("right", "오른쪽 요약", "hard"), t("rightStrong", "오른쪽 강조 금액", undefined, "예: 160,000원 (없으면 비움)")], min: 1, max: 30 }],
    defaults: {
      items: [
        { group: "이벤트 · 커뮤니티", title: "카테고리 행사 우선참여", badge: "무료 · 우선권", lines: "· ART WALK, TASTE TABLE 등 6개 카테고리 행사 참가비 무료\n· 비회원보다 먼저 예약 가능", right: "회당 평균\n{{strong}} 상당 절감", rightStrong: "160,000원" },
        { group: "이벤트 · 커뮤니티", title: "지인 초대권", badge: "연 8회", lines: "· 분기당 2매, 연 8매 제공\n· 초대받은 지인도 참가비 없이 동행", right: "연 8매\n분기당 2매 제공", rightStrong: "" },
        { group: "스페이스", title: "전용 미팅룸 · 세미나룸", badge: "회원 전용 예약", lines: "· 프라이빗 미팅룸 2개, 세미나룸 2개\n· 사용한 시간만큼만 별도 결제", right: "미팅룸 5만원/h\n세미나룸 10만원/h", rightStrong: "" },
        { group: "스페이스", title: "RSC 라운지", badge: "무료 제공", lines: "· 행사 전후, 미팅 사이 자유롭게 이용\n· 물 · 티 · 커피 무료 제공", right: "상시\n무료 이용", rightStrong: "" },
        { group: "스페이스", title: "평일 무료주차", badge: "평일 1일 1회", lines: "· 평일 1일 1회, 3시간까지 주차료 무료", right: "1일 최대\n{{strong}} 상당 절감", rightStrong: "54,000원" },
        { group: "스페이스", title: "라움 아트센터 대관", badge: "회원 우선", lines: "· 브리제홀, 마제스틱볼룸 등 7개 공간 협의\n· 개인 행사부터 소셜 파티까지 폭넓게 활용", right: "대관료\n별도 문의", rightStrong: "" },
        { group: "파트너 혜택", title: "브런치카페 할인", badge: "할인 제공", lines: "· 지하 1층 브런치 베이커리 카페", right: "회원 할인가\n적용", rightStrong: "" },
        { group: "파트너 혜택", title: "라움 제휴 브랜드 이용", badge: "등록 할인", lines: "· 호텔, 병원, 웰니스센터 등 제휴 브랜드 혜택 이용", right: "이용 시\n할인 제공", rightStrong: "" },
      ],
    },
  },
  {
    id: "benefits.cta",
    page: "benefits",
    label: "하단 CTA",
    fields: [t("label", "작은 제목"), t("title", "제목"), t("cta1Label", "버튼 1 문구"), link("cta1Href", "버튼 1 링크"), t("cta2Label", "버튼 2 문구"), link("cta2Href", "버튼 2 링크")],
    defaults: { label: "RAUM SOCIAL CLUB", title: "멤버십 가격과 혜택을 함께 확인해보세요", cta1Label: "멤버십 가격 안내", cta1Href: "/pricing", cta2Label: "RSC 상담 신청하기", cta2Href: "/fit-check" },
  },

  /* ---------- 약관 (본문은 lib/legal/content.ts 기본값) ---------- */
  ...(["terms", "privacy", "refund"] as const).map((k) => ({
    id: `legal.${k}`,
    page: "legal" as const,
    label: { terms: "이용약관", privacy: "개인정보처리방침", refund: "환불규정" }[k],
    description: "본문 기본값은 2026-11-27 소셜클럽 멤버십 버전(lib/legal/content.ts). 여기서 고치면 저장본이 기본값 대신 쓰입니다. 부칙·개정 이력은 두지 않으니 수정할 때는 본문과 「게시 · 시행일」만 새 날짜로 바꾸세요(이전 본문은 이력에 자동 보관). 자리 문구 배너는 '자리 문구' 스위치를 끄면 사라집니다.",
    fields: [t("title", "제목"), t("updated", "게시 · 시행일 (제목 아래 한 줄)"), bool("placeholder", "자리 문구 배너 표시")],
    lists: [{ key: "sections", label: "조항", itemLabel: "조", fields: [t("title", "조 제목"), ta("body", "내용 (줄마다 한 항)")], min: 1, max: 40 }],
    defaults: { title: { terms: "RAUM SOCIAL CLUB 이용약관", privacy: "개인정보처리방침", refund: "취소 · 환불 규정" }[k], updated: LEGAL_UPDATED, placeholder: k === "refund", sections: [] },
  })),
];

DOCS.push(...SETTINGS_DOCS, ...SEO_DOCS);
export const DOC_BY_ID = new Map(DOCS.map((d) => [d.id, d]));
export const PAGES: { key: DocDef["page"]; label: string; preview: string }[] = [
  { key: "global", label: "브랜드 · 메뉴 · 테마", preview: "/" },
  { key: "home", label: "메인 페이지", preview: "/" },
  { key: "social", label: "소셜클럽", preview: "/social" },
  { key: "matching", label: "1:1 매칭", preview: "/matching" },
  { key: "apply", label: "상담 신청", preview: "/fit-check" },
  { key: "survey", label: "회원 설문조사", preview: "/s" },
  { key: "news", label: "소식", preview: "/news" },
  { key: "partner", label: "제휴문의", preview: "/partner" },
  { key: "pricing", label: "가격 안내 (리드 모드에선 숨김)", preview: "/pricing" },
  { key: "benefits", label: "혜택 안내", preview: "/benefits" },
  { key: "legal", label: "약관", preview: "/terms" },
];
