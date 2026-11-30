import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { DOCS, DOC_BY_ID } from "@/lib/cms/schema";
import { SEO_DOCS } from "@/lib/seo/schema";
import { DRAFT_PAGES, draftIgnoresDb, mergeDoc } from "@/lib/cms/get";
import { mentionsMatching } from "@/lib/settings/matchPreview";

/**
 * 2026-11-30 사이트 문구 초안 — 브랜드북(2026.11.26) 커뮤니케이션 가이드 + 사업전략(2026.11.27).
 * 「쓰지 않는 말」(회원 매칭 · 맞선 · 주선 · 만남 횟수 · 소개 n회 · 결혼정보 · 결혼중개 · 성비 수치 · 이상형)이 공개 문구 기본값에 없는지,
 * 새 섹션 문서가 있는지, 스테이징 초안 모드(CMS_DRAFT)가 공개 문서에만 걸리는지 확인한다. 전부 코드 기본값(가상 데이터 없음).
 */
const BANNED = /매칭|맞선|주선|소개팅|만남 횟수|소개 \d|결혼정보|결혼중개|성혼|이상형|성비|스펙|커플/;
const text = (v: unknown): string => (typeof v === "string" ? v : Array.isArray(v) ? v.map(text).join("\n") : v && typeof v === "object" ? Object.values(v as Record<string, unknown>).map(text).join("\n") : "");

/** 1:1 매칭 전체 숨김일 때 화면에 나오는 공개 문서 (1:1 매칭 탭 전용 문서 · 숨긴 옛 문서 · 리드 모드에서 숨는 가격·혜택 제외) */
const PUBLIC_DOC_IDS = ["global.brand", "global.nav", "home.gate", "home.about", "home.promise", "home.cta", "social.hero", "social.membership", "social.tiers", "home.why", "home.social", "social.formats", "home.spaces", "social.verify", "social.admission", "home.faq", "social.cta", "apply.form", "match.cta", "news.page", "partner.page"];
/** 1:1 매칭 쪽 필드는 숨김 중이라 검사에서 뺀다 (대문의 1:1 매칭 탭 문구, 하단 띠의 1:1 매칭 버튼, 상담 신청의 1:1 매칭 칩) */
const SKIP_KEYS = /^(matching|tabMatching|chipMatching|helpMatching|titleMatching|marketingPurposeMatching|marketingPurposeUndecided|navMatching)/;

describe("브랜드 보이스 (2026-11-30 초안)", () => {
  it("공개 문서 기본값에 「쓰지 않는 말」과 1:1 매칭 언급이 없다", () => {
    for (const id of PUBLIC_DOC_IDS) {
      const def = DOC_BY_ID.get(id);
      expect(def, id).toBeDefined();
      const body = Object.entries(def!.defaults).filter(([k]) => !SKIP_KEYS.test(k)).map(([, v]) => text(v)).join("\n");
      expect(body, `${id} 에 금지어`).not.toMatch(BANNED);
      expect(mentionsMatching(body), `${id} 에 1:1 매칭 언급`).toBe(false);
    }
  });
  it("핵심 메시지 「아무나 오지 않는 곳, 그래서 편안한 곳.」이 대문 · 푸터 · 검색 설명에 들어 있다", () => {
    expect(DOC_BY_ID.get("home.gate")!.defaults.socialTitle).toBe("아무나 오지 않는 곳,\n그래서 편안한 곳.");
    expect(DOC_BY_ID.get("global.brand")!.defaults.footerHeadline).toBe("아무나 오지 않는 곳,\n그래서 편안한 곳.");
    expect(String(DOC_BY_ID.get("global.brand")!.defaults.metaDescription)).toMatch(/아무나 오지 않는 곳/);
    expect(String(SEO_DOCS.find((d) => d.id === "seo.global")!.defaults.defaultDescription)).toMatch(/아무나 오지 않는 곳/);
  });
  it("멤버십 페이지의 새 섹션 문서: 두 가지 멤버십(금액 없음) · 정기 포맷 4가지(연 77회) · 가입 절차 5단계", () => {
    const tiers = DOC_BY_ID.get("social.tiers")!;
    expect(tiers.page).toBe("social");
    const tierItems = tiers.defaults.items as { name: string; features: string }[];
    expect(tierItems.map((t) => t.name)).toEqual(["라움 클래식", "라움 프리베"]);
    expect(text(tiers.defaults)).not.toMatch(/\d[\d,]*\s*(만\s*)?원/); // 가입비는 상담 안내 — 금액 없음
    const formats = DOC_BY_ID.get("social.formats")!;
    const f = formats.defaults.items as { label: string; count: string }[];
    expect(f.map((x) => x.label)).toEqual(["RAUM SOCIAL MORNING", "RAUM SOCIAL NIGHT", "RAUM SOLO", "NETWORKING PARTY"]);
    expect(f.reduce((n, x) => n + Number(x.count), 0) + 12).toBe(77); // 47 + 8 + 6 + 4 + 카테고리 12 = 연 77회
    expect(formats.defaults.summaryTitle).toBe("연 77회");
    const adm = DOC_BY_ID.get("social.admission")!;
    expect((adm.defaults.steps as unknown[]).length).toBe(5);
    expect((DOC_BY_ID.get("home.social")!.defaults.items as unknown[]).length).toBe(6);
    expect((DOC_BY_ID.get("home.why")!.defaults.items as { label: string }[]).map((x) => x.label.split(" ")[0])).toEqual(["STEP", "STEP", "STEP", "STEP"]);
  });
  it("멤버십 페이지가 새 섹션을 그리고, 상담 버튼은 모두 /fit-check?track=social", () => {
    const page = readFileSync("app/(public)/social/page.tsx", "utf8");
    for (const k of ['d["social.tiers"]', 'd["social.formats"]', 'd["social.admission"]', 'id="tiers"', 'id="formats"', 'id="admission"']) expect(page).toContain(k);
    expect(page).toMatch(/whyItems\.length >= 4 \? "md:grid-cols-4"/);
    expect(DOC_BY_ID.get("social.hero")!.defaults.cta1Href).toBe("/fit-check?track=social");
  });
});

describe("스테이징 문구 초안 모드 (CMS_DRAFT=1)", () => {
  it("공개 페이지 문서만 DB 값을 무시하고, 설정 · 색상 테마 · SEO · 약관은 DB 값을 그대로 쓴다", () => {
    const by = (id: string) => DOC_BY_ID.get(id)!;
    expect(draftIgnoresDb(by("home.gate"), true)).toBe(true);
    expect(draftIgnoresDb(by("social.membership"), true)).toBe(true);
    expect(draftIgnoresDb(by("partner.page"), true)).toBe(true);
    expect(draftIgnoresDb(by("global.brand"), true)).toBe(true);
    expect(draftIgnoresDb(by("global.theme2"), true)).toBe(false);
    expect(draftIgnoresDb(by("settings.site"), true)).toBe(false);
    expect(draftIgnoresDb(by("seo.global"), true)).toBe(false);
    expect(draftIgnoresDb(by("legal.privacy"), true)).toBe(false);
    expect(draftIgnoresDb(by("home.gate"), false)).toBe(false); // 모드 꺼짐(운영)
    expect(DRAFT_PAGES.has("settings")).toBe(false);
    expect(DRAFT_PAGES.has("legal")).toBe(false);
  });
  it("초안 모드가 꺼져 있으면(운영) DB 값이 기본값을 덮는다", () => {
    const def = DOC_BY_ID.get("home.about")!;
    const merged = mergeDoc(def, { title: "DB 제목" });
    expect(merged.title).toBe("DB 제목");
    expect(mergeDoc(def, null).title).toBe(def.defaults.title);
    expect(DOCS.some((d) => d.id === "social.tiers")).toBe(true);
  });
});
