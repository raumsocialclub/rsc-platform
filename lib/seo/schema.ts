import type { DocDef } from "@/lib/cms/schema";

/**
 * SEO · GEO 설정 (M11). site_content 에 'seo.*' 문서로 저장되고 /admin/seo 에서 편집한다.
 * - seo.global : 검색 노출 스위치(기본 꺼짐), 제목 뒤 브랜드명, 기본 설명, 대표 이미지(OG)
 * - seo.verify : 구글 서치콘솔 · 네이버 서치어드바이저 · 페이스북(메타) 도메인 소유 확인 코드
 * - seo.ai     : AI 크롤러 허용(기본 켜짐), llms.txt 본문
 * - seo.org    : 구조화 데이터(조직 · 사업장) 정보
 * - seo.<page> : 페이지별 제목 · 설명 · 대표 이미지 · 검색 제외
 */
const t = (key: string, label: string, hint?: string): DocDef["fields"][number] => ({ key, label, type: "text", hint });
const ta = (key: string, label: string, hint?: string): DocDef["fields"][number] => ({ key, label, type: "textarea", hint });
const img = (key: string, label: string, hint?: string): DocDef["fields"][number] => ({ key, label, type: "image", hint });
const b = (key: string, label: string): DocDef["fields"][number] => ({ key, label, type: "boolean" });

export const DEFAULT_OG_IMAGE = "/images/hero.jpg";
export const DEFAULT_DESCRIPTION = "취향으로 시작해, 관계로 완성되는 클럽. 가입 심사를 거친 멤버들이 서울 강남 라움의 공간에서 취향 행사로 자연스럽게 만나는 프라이빗 소셜 클럽. 모든 행사 뒤 네트워킹 시간. 상담 후 심사를 거쳐 가입합니다.";

export const AI_BOTS = ["GPTBot", "ChatGPT-User", "OAI-SearchBot", "ClaudeBot", "Claude-User", "Claude-SearchBot", "anthropic-ai", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "CCBot"];

/** 공개 페이지 (검색·사이트맵·llms.txt 대상). key 는 seo.<key> 문서 id 와 같다. */
export const PUBLIC_PAGES: { key: string; path: string; label: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" | "yearly" }[] = [
  { key: "home", path: "/", label: "메인", priority: 1, changeFrequency: "weekly" },
  { key: "social", path: "/social", label: "소셜클럽", priority: 0.95, changeFrequency: "weekly" },
  { key: "matching", path: "/matching", label: "1:1 매칭", priority: 0.95, changeFrequency: "weekly" },
  { key: "pricing", path: "/pricing", label: "멤버십 가격 안내", priority: 0.9, changeFrequency: "monthly" },
  { key: "benefits", path: "/benefits", label: "정회원 혜택 안내", priority: 0.8, changeFrequency: "monthly" },
  { key: "news", path: "/news", label: "소식", priority: 0.7, changeFrequency: "weekly" },
  { key: "partner", path: "/partner", label: "제휴문의", priority: 0.5, changeFrequency: "yearly" },
  { key: "fitcheck", path: "/fit-check", label: "RSC 상담 신청", priority: 0.6, changeFrequency: "yearly" },
  { key: "matchcheck", path: "/match-check", label: "3분 프로필 진단", priority: 0.6, changeFrequency: "yearly" },
  { key: "terms", path: "/terms", label: "이용약관", priority: 0.2, changeFrequency: "yearly" },
  { key: "privacy", path: "/privacy", label: "개인정보처리방침", priority: 0.2, changeFrequency: "yearly" },
  { key: "refund", path: "/refund", label: "환불규정", priority: 0.2, changeFrequency: "yearly" },
];

const PAGE_DEFAULTS: Record<string, { title: string; description: string }> = {
  home: { title: "라움소셜클럽 | 취향으로 시작해, 관계로 완성되는 클럽", description: DEFAULT_DESCRIPTION },
  social: { title: "멤버십", description: "RAUM SOCIAL CLUB 멤버십 — 라움의 공간에서 열리는 클럽의 모든 행사(취향 카테고리 · 소셜모닝 · 소셜나잇 · 라움솔로 · 네트워킹 파티)에 초대받고, 모든 행사 뒤 네트워킹 시간을 함께합니다. 라움 클래식 · 라움 프리베 두 가지, 가입 심사 후 가입합니다." },
  matching: { title: "1:1 매칭", description: "프로필 열람이 아닌 전담 컨시어지의 직접 소개. 가입 심사와 커뮤니티 활동으로 검증된 회원 중 한 분을 라움의 공간에서 만나는 RSC 1:1 매칭(RAUM CLASSIC · SIGNATURE · PRIVÉ). 가입비 공개, 실제로 만난 경우에만 차감, 성혼사례금 없음." },
  pricing: { title: "멤버십 안내", description: "소셜클럽 · 1:1 매칭(RAUM CLASSIC · SIGNATURE · PRIVÉ) 멤버십 구성 안내." },
  benefits: { title: "정회원 혜택 안내", description: "6개 카테고리 행사 우선참여, 지인 초대권 연 8매, RSC 라운지·미팅룸, 평일 무료주차, 라움아트센터 대관 우선, 제휴 브랜드 할인까지 라움소셜클럽 정회원 혜택." },
  news: { title: "프로그램", description: "라움소셜클럽의 이번 달 멤버십 행사와 프로그램 일정, 행사 후기, 공지사항을 전합니다." },
  partner: { title: "제휴문의", description: "브랜드·콘텐츠 협업, 기업·단체 제휴, 공간·행사 협업 제안을 기다립니다. RAUM SOCIAL CLUB 제휴 담당 연락처와 제안 안내." },
  fitcheck: { title: "RSC 상담 신청", description: "이름과 연락처만 남기시면 담당자가 연락드려 멤버십과 이번 달 행사를 안내해 드립니다. 상담 후 가입 심사를 거쳐 가입할 수 있습니다." },
  matchcheck: { title: "3분 프로필 진단 · 나에게 맞는 1:1 소개", description: "프로필을 남기면 담당 디렉터가 검증된 회원 중 어울리는 한 분과의 소개 방향을 안내해 드립니다. 가입비 공개, 실제로 만난 경우에만 차감." },
  terms: { title: "이용약관", description: "라움소셜클럽 이용약관" },
  privacy: { title: "개인정보처리방침", description: "라움소셜클럽 개인정보처리방침" },
  refund: { title: "환불규정", description: "라움소셜클럽 취소 · 환불 규정" },
};

const DEFAULT_LLMS = `# 라움소셜클럽 (RAUM SOCIAL CLUB, RSC)

> 취향으로 시작해, 관계로 완성되는 클럽. RAUM SOCIAL CLUB은 가입 심사를 거친 싱글 멤버들이 서울 강남 라움의 공간(가든 · 볼룸 · 라운지 · 테라스)에서 취향 행사로 자연스럽게 만나는 프라이빗 소셜 클럽입니다. 특정 상대를 소개하지 않으며, 모든 행사 뒤에 멤버끼리 대화하는 네트워킹 시간이 있습니다. 어떤 관계가 될지는 멤버가 정합니다. 상담 후 대면 인터뷰 · 서류 확인을 거쳐 가입합니다.

## 핵심 사실
- 운영: 주식회사 트라움에스앤씨(대표 김진민) · 서울특별시 강남구 언주로 564 (역삼동)
- 가입: 법률상 배우자가 없는 분으로 가입 기준(전문직 · 공공·교육 · 대기업·언론·금융 · 사업가 · 학력 · 셀럽 · 소득·자산) 중 한 가지 이상 충족. 웹사이트 상담 신청 → 상담 콜 → 라움 대면 인터뷰 · 심사(신분증 · 혼인관계증명서 · 재직 또는 자격 증빙) → 승인 · 가입비 납부 → 첫 행사 초대
- 멤버십: 회원 자격 1년 · 라움 클래식 / 라움 프리베 두 가지 · 가입비와 세부 구성은 상담에서 안내 · 자동 갱신 없음 · 클럽의 모든 행사 초대와 행사 회원가 · 지인 초대 · 라움 공간과 제휴 혜택
- 프로그램: 매달 열리는 취향 카테고리 행사(RAUM ART WALK 전시 · SOCIAL WELLNESS 요가·바레·명상 · TASTE TABLE 와인·미식 디너 · TALK & INSIGHT 질문 살롱·연사 토크 · MUSIC & PERFORMANCE 공연→애프터 소셜 · BRUNCH SOCIAL TIME 가벼운 운동→브런치) · RAUM SOCIAL MORNING 금요일 아침 · RAUM SOCIAL NIGHT 라운지 나잇 · RAUM SOLO 소규모 프리미엄 파티 · NETWORKING PARTY 계절의 파티와 연말 GRAND SOCIAL BALL
- 행사 흐름: 웰컴 → 취향 프로그램 → 네트워킹 시간(호스트가 테이블 이동과 대화를 도움) → 다음 행사에서 다시
- 문의: 02-6925-4786 · theraumai@gmail.com · 인스타그램 @raum_socialclub
- 제휴 문의(/partner): 010-9272-7783 · se.na@theraum.co.kr
`;

export const SEO_DOCS: DocDef[] = [
  {
    id: "seo.global",
    page: "seo",
    label: "검색 노출 · 공유 기본값",
    description: "검색 노출을 끄면 모든 페이지에 '검색 제외' 표시가 붙고 robots.txt 가 검색엔진을 막습니다. 오픈할 때 켜 주세요. (AI 크롤러 허용은 아래 'AI 검색' 에서 따로 정합니다)",
    fields: [
      b("indexing", "검색 노출 켜기 (구글 · 네이버 등 검색엔진)"),
      t("titleSuffix", "페이지 제목 뒤에 붙는 브랜드명", "예: 라움소셜클럽 → '멤버십 가격 안내 · 라움소셜클럽'"),
      ta("defaultDescription", "기본 설명", "페이지별 설명이 비어 있을 때 쓰입니다. 80~160자 권장"),
      t("keywords", "검색 키워드", "쉼표로 구분. 네이버가 참고합니다"),
      img("ogImage", "대표 이미지 (카카오톡 · 인스타 공유 미리보기)", "가로 1200 × 세로 630px 권장. 비우면 메인 히어로 사진"),
    ],
    defaults: { indexing: false, titleSuffix: "라움소셜클럽", defaultDescription: DEFAULT_DESCRIPTION, keywords: "라움소셜클럽, RAUM SOCIAL CLUB, 프라이빗 소셜 클럽, 소셜클럽 멤버십, 강남 소셜클럽, 싱글 소셜클럽, 네트워킹 파티, 소셜모닝, 라움 클래식, 라움 프리베", ogImage: DEFAULT_OG_IMAGE },
  },
  {
    id: "seo.verify",
    page: "seo",
    label: "검색엔진 소유 확인",
    description: "실도메인을 연결한 뒤 구글 서치콘솔 · 네이버 서치어드바이저 · 페이스북(메타 비즈니스) 도메인 인증에서 받은 'HTML 태그' 의 content 값만 붙여 넣습니다. 저장하면 모든 페이지에 확인 태그가 들어갑니다.",
    fields: [
      t("google", "구글 서치콘솔 확인 코드", "<meta name=\"google-site-verification\" content=\"여기값\"> 의 여기값"),
      t("naver", "네이버 서치어드바이저 확인 코드", "<meta name=\"naver-site-verification\" content=\"여기값\"> 의 여기값"),
      t("facebook", "페이스북(메타) 도메인 인증 코드", "<meta name=\"facebook-domain-verification\" content=\"여기값\"> 의 여기값. 메타 비즈니스 → 브랜드 안전 및 적합성 → 도메인"),
    ],
    // facebook 기본값: 2026-12-09 메타 비즈니스에서 받은 코드. 어드민에서 바꾸면 그 값이 우선한다
    defaults: { google: "", naver: "", facebook: "eqq17nwogq20hbauqj5crufnbb0lea" },
  },
  {
    id: "seo.ai",
    page: "seo",
    label: "AI 검색 (GEO)",
    description: "챗GPT · 클로드 · 퍼플렉시티 · 구글 AI 가 사이트를 읽고 인용할 수 있게 합니다. llms.txt 는 AI 가 사이트를 요약할 때 먼저 읽는 소개 파일입니다(/llms.txt).",
    fields: [b("aiCrawlers", "AI 크롤러 허용 (GPTBot · ClaudeBot · PerplexityBot · Google-Extended 등)"), ta("llmsText", "llms.txt 본문", "마크다운. 아래에 공개 페이지 목록과 최근 소식이 자동으로 붙습니다")],
    defaults: { aiCrawlers: true, llmsText: DEFAULT_LLMS },
  },
  {
    id: "seo.org",
    page: "seo",
    label: "조직 · 사업장 정보 (구조화 데이터)",
    description: "구글이 '라움소셜클럽' 검색 결과에 정보 패널을 만들고, AI 가 상호·주소·전화를 정확히 인용하는 데 쓰는 값입니다. 전화 · 이메일 · 인스타그램은 사이트 관리 → 브랜드 · 연락처 값을 함께 씁니다.",
    fields: [
      t("name", "상호(한글)"),
      t("alternateName", "상호(영문)"),
      t("legalName", "법인명 · 사업자명", "예: 주식회사 라움"),
      ta("description", "한 줄 소개"),
      t("streetAddress", "도로명 주소", "예: 언주로 564"),
      t("addressLocality", "구", "예: 강남구"),
      t("addressRegion", "시 · 도", "예: 서울특별시"),
      t("postalCode", "우편번호"),
      t("openingHours", "운영 시간", "예: Mo-Fr 10:00-19:00 (schema.org 형식)"),
      t("priceRange", "가격대", "예: ₩₩₩₩"),
      ta("sameAs", "공식 채널 링크", "줄마다 하나. 인스타그램은 자동 포함"),
      img("logo", "로고 (정사각형 · 배경 있는 PNG 권장)", "비우면 엠블럼"),
    ],
    defaults: { name: "라움소셜클럽", alternateName: "RAUM SOCIAL CLUB", legalName: "주식회사 트라움에스앤씨", description: "취향으로 시작해, 관계로 완성되는 클럽. 가입 심사를 거친 멤버들이 라움의 공간에서 취향을 나누는 프라이빗 소셜 클럽", streetAddress: "언주로 564", addressLocality: "강남구", addressRegion: "서울특별시", postalCode: "", openingHours: "", priceRange: "₩₩₩₩", sameAs: "", logo: "" },
  },
  ...PUBLIC_PAGES.map<DocDef>((p) => ({
    id: `seo.${p.key}`,
    page: "seo",
    label: `페이지 · ${p.label} (${p.path})`,
    description: p.key === "home" ? "메인 페이지 제목은 브랜드명을 붙이지 않고 그대로 씁니다." : undefined,
    fields: [t("title", "검색 결과 제목", "30자 안팎 권장"), ta("description", "검색 결과 설명", "80~160자 권장. 비우면 기본 설명"), img("ogImage", "이 페이지 대표 이미지", "비우면 기본 대표 이미지"), b("noindex", "이 페이지만 검색 제외")],
    defaults: { title: PAGE_DEFAULTS[p.key].title, description: PAGE_DEFAULTS[p.key].description, ogImage: "", noindex: false },
  })),
];
