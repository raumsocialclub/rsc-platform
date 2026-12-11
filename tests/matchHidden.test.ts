import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MATCHCHECK_HIDDEN_SEO, MATCH_FORM_HIDDEN, MATCH_HIDDEN_PREFIXES, isMatchHiddenHref, isMatchHiddenPath, llmsHidden, matchVisibility } from "@/lib/settings/matchHidden";
import { DOC_BY_ID } from "@/lib/cms/schema";
import { mentionsMatching } from "@/lib/settings/matchPreview";
import { SEO_DOCS } from "@/lib/seo/schema";
import { SETTINGS_DOCS } from "@/lib/settings/schema";

/** 2026-11-23 이전의 llms.txt 기본 본문 — 숨김 정리 규칙 확인용 픽스처 */
const OLD_LLMS = `# 라움소셜클럽 (RAUM SOCIAL CLUB, RSC)

> 라움(RAUM)이 검증한 싱글 회원들이 서울 강남 라움아트센터의 공간에서 문화·미식·운동·회복 프로그램을 함께 경험하고 관계를 이어가는 프라이빗 소셜 커뮤니티입니다. 두 가지 방식으로 만납니다 — 소셜클럽(/social: 함께 경험하며 가까워지는 커뮤니티)과 1:1 매칭(/matching: 전담 디렉터가 검증된 회원 중 한 분을 직접 소개). 상담 후 초대제로 가입합니다.

## 핵심 사실
- 운영: 주식회사 트라움에스앤씨(대표 김진민) · 서울특별시 강남구 언주로 564 (역삼동)
- 가입: 법률상 배우자가 없는 싱글. 사이트에서 상담을 신청하고 가입 심사(신분증·혼인관계증명서·재직 증빙) 후 초대코드로 가입
- 멤버십: 소셜클럽(가입비 · 1년 회원 자격 · 행사 6회 · 초대권 2매 · 결혼중개 아님) · 1:1 매칭(결혼중개) RAUM CLASSIC 가입비 4,400,000원 · RAUM SIGNATURE 8,800,000원 · RAUM PRIVÉ 22,000,000원(모두 VAT 포함, /matching 에 공개) · RSC PREVIEW(가입 전 행사 1회). 소셜클럽 가입비는 상담에서 안내, 자동 갱신 없음, 1:1 만남은 실제 대면 시에만 차감, 성혼사례금 없음
- 프로그램: 월 1회 RSC TASTE SOCIAL(ART WALK, SUNDAY RESET, TASTE TABLE, ONE QUESTION SALON, AFTER HOURS, RUN & BRUNCH) · 1:1 매칭 회원 전용 분기 RAUM SOCIAL NIGHT 와 연말 GRAND SOCIAL BALL · 1:1 매칭 회원 연 6회(1·3·6·8·10·12월) 프리미엄 미팅 파티 RAUM SOLO(1회 참여권 포함)
- 문의: 02-6925-4786 · theraumai@gmail.com · 인스타그램 @raum_socialclub
`;

/** 1:1 매칭 전체 숨김 (2026-11-23, 카카오 비즈니스 채널 심사 「만남주선」 반려 대응): 설정·경로·llms.txt·API 닫힘·화면 배선. 전부 기본 문구·가상 값으로 확인 */
describe("1:1 매칭 전체 숨김 — 설정과 경로", () => {
  it("설정 기본값은 켬이고 사전등록 모드보다 앞에 있는 스위치다", () => {
    const site = SETTINGS_DOCS.find((d) => d.id === "settings.site")!;
    expect(site.defaults.matchHidden).toBe(true);
    const keys = site.fields.map((f) => f.key);
    expect(keys.indexOf("matchHidden")).toBeGreaterThan(keys.indexOf("leadMode"));
    expect(keys.indexOf("matchHidden")).toBeLessThan(keys.indexOf("matchPreview"));
    expect(site.fields.find((f) => f.key === "matchHidden")!.type).toBe("boolean");
    expect(site.description).toMatch(/1:1 매칭 전체 숨김/);
  });
  it("/matching(하위 경로 포함)만 숨기고, 프로필 진단(/match-check)은 소셜클럽 사전등록 창구로 열어 둔다", () => {
    for (const p of ["/matching", "/matching/", "/matching/plans"]) expect(isMatchHiddenPath(p)).toBe(true);
    for (const p of ["/", "/social", "/fit-check", "/match-check", "/match-check/x", "/match", "/matchings", "/news/matching", "/admin/inquiries", "/apply/abc", "/s/abc"]) expect(isMatchHiddenPath(p)).toBe(false);
    expect(isMatchHiddenHref("/matching#plans")).toBe(true);
    expect(isMatchHiddenHref("/match-check?src=prereg")).toBe(false);
    expect(isMatchHiddenHref("/social#faq")).toBe(false);
    expect(MATCH_HIDDEN_PREFIXES).toEqual(["/matching"]);
  });
  it("프로필 진단은 소셜클럽 사전등록 톤으로: 플로팅 버튼 기본 링크 /match-check?src=prereg, 덮어쓰는 문구에 1:1 매칭 없음", () => {
    const cta = DOC_BY_ID.get("match.cta")!;
    expect(cta.defaults.href).toBe("/match-check?src=prereg");
    expect((cta.defaults.hooks as { label: string; href: string }[]).map((h) => h.label)).toEqual(["이번 달 행사 보기", "RSC 멤버십 문의하기", "프로필 남기고 상담받기"]);
    for (const v of Object.values(MATCH_FORM_HIDDEN)) expect(mentionsMatching(v)).toBe(false);
    expect(MATCH_FORM_HIDDEN.preregTitle).toBe("소셜클럽 사전등록");
    for (const k of ["consentPurpose", "sensitivePurpose", "marketingPurpose", "doneBody", "preregTitle", "preregDoneTitle", "preregDoneBody"]) expect(typeof DOC_BY_ID.get("match.form")!.defaults[k]).toBe("string"); // CMS 에 있는 키만 덮어쓴다
    expect(mentionsMatching(MATCHCHECK_HIDDEN_SEO.title + MATCHCHECK_HIDDEN_SEO.description)).toBe(false);
  });
  it("matchVisibility: 전체 숨김이 켜져 있으면 사전등록 모드는 무시되고, 둘 중 하나라도 켜져 있으면 본문 문장을 뺀다", () => {
    expect(matchVisibility({ matchHidden: true, matchPreview: true })).toEqual({ hidden: true, preview: false, scrub: true });
    expect(matchVisibility({ matchHidden: true, matchPreview: false })).toEqual({ hidden: true, preview: false, scrub: true });
    expect(matchVisibility({ matchHidden: false, matchPreview: true })).toEqual({ hidden: false, preview: true, scrub: true });
    expect(matchVisibility({ matchHidden: false, matchPreview: false })).toEqual({ hidden: false, preview: false, scrub: false });
  });
  it("llmsHidden: 1:1 매칭이 든 llms.txt 본문(2026-11-23 이전 기본값)에서 1:1 매칭 언급이 모두 사라지고 사전등록 안내 줄도 없다", () => {
    const before = OLD_LLMS;
    expect(before).toMatch(/1:1 매칭/);
    const after = llmsHidden(before);
    expect(mentionsMatching(after)).toBe(false);
    expect(after).not.toMatch(/사전등록|RAUM SOLO|SOCIAL NIGHT|결혼중개\)/);
    expect(after).toMatch(/소셜클럽\(\/social/);
    expect(after).toMatch(/- 운영: 주식회사 트라움에스앤씨/);
    expect(after).toMatch(/- 프로그램: 월 1회 RSC TASTE SOCIAL/);
    expect(after).toMatch(/- 문의: /);
  });
  it("2026-11-30 기본 llms.txt 본문은 1:1 매칭이 없어 숨김 정리를 거쳐도 그대로다", () => {
    const ai = SEO_DOCS.find((d) => d.id === "seo.ai")!;
    const text = String(ai.defaults.llmsText);
    expect(mentionsMatching(text)).toBe(false);
    expect(llmsHidden(text).trim()).toBe(text.trim());
  });
});

describe("1:1 매칭 전체 숨김 — 화면·SEO 배선 (소스 확인)", () => {
  const src = (p: string) => readFileSync(p, "utf8");
  it("proxy 는 /matching 을 메인으로 보내고 페이지도 직접 redirect 한다. /match-check 는 숨김 모드 문구·SEO 로 열린다", () => {
    expect(src("lib/supabase/proxy.ts")).toMatch(/settings\.matchHidden && isMatchHiddenPath\(pathname\)/);
    expect(src("app/(public)/matching/page.tsx")).toMatch(/if \(matchHidden\) redirect\("\/"\)/);
    const mc = src("app/(public)/match-check/page.tsx");
    expect(mc).not.toMatch(/redirect\(/);
    expect(mc).toMatch(/matchHidden \? \{ \.\.\.doc0, \.\.\.MATCH_FORM_HIDDEN \} : doc0/);
    expect(mc).toMatch(/matchHidden \? MATCHCHECK_HIDDEN_SEO : \{\}/);
    expect(src("app/api/match/route.ts")).not.toMatch(/matchHiddenGuard/);
  });
  it("GNB·푸터 「1:1 매칭」 메뉴, 홈 비교 카드·전환 바는 matchHidden 으로 숨기고 플로팅 버튼은 그대로 둔다", () => {
    const header = src("components/site/SiteHeader.tsx");
    expect(header).toMatch(/\{!matchHidden && <Link href="\/matching"/);
    expect(header).toMatch(/\.\.\.\(!matchHidden \? \[\{ href: "\/matching"/);
    expect(src("components/site/Header.tsx")).toMatch(/matchHidden=\{settings\.matchHidden\}/);
    expect(src("components/site/SiteFooter.tsx")).toMatch(/\{!matchHidden && <Link href="\/matching"/);
    expect(src("app/(public)/page.tsx")).toMatch(/!matchHidden && <TrackCards/);
    expect(src("app/(public)/page.tsx")).toMatch(/hideMatching=\{matchHidden\}/);
    expect(src("app/(public)/social/page.tsx")).toMatch(/\{!matchHidden && <TrackSwitch/);
    expect(src("app/layout.tsx")).toMatch(/<MatchCta visible=\{on\(cta, "visible"\)\}/);
  });
  it("사이트맵·robots·llms.txt 에서 숨김 경로를 뺀다", () => {
    expect(src("app/sitemap.ts")).toMatch(/settings\.matchHidden && isMatchHiddenPath\(p\.path\)/);
    expect(src("app/robots.ts")).toMatch(/settings\.matchHidden \? MATCH_HIDDEN_PREFIXES/);
    expect(src("app/llms.txt/route.ts")).toMatch(/hidden \? llmsHidden\(seo\.llmsText\)/);
    expect(src("app/llms.txt/route.ts")).toMatch(/if \(hidden && isMatchHiddenPath\(p\.path\)\) return;/);
    expect(src("app/llms.txt/route.ts")).toMatch(/hidden && p\.key === "matchcheck"/);
  });
});
