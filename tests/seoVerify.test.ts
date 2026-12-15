import { describe, expect, it } from "vitest";
import { mergeDoc } from "@/lib/cms/get";
import { SEO_DOCS } from "@/lib/seo/schema";

const verify = SEO_DOCS.find((d) => d.id === "seo.verify")!;

describe("seo.verify 소유 확인 코드", () => {
  it("페이스북 코드는 기본값으로 들어가고, 저장된 구글·네이버 값과 합쳐진다", () => {
    const merged = mergeDoc(verify, { google: "g-code", naver: "n-code" });
    expect(merged.google).toBe("g-code");
    expect(merged.naver).toBe("n-code");
    expect(merged.facebook).toBe("eqq17nwogq20hbauqj5crufnbb0lea");
  });
  it("어드민에서 페이스북 값을 바꾸면 그 값이 우선한다", () => {
    expect(mergeDoc(verify, { facebook: "other" }).facebook).toBe("other");
  });
  it("필드 정의에 facebook 이 있다", () => {
    expect(verify.fields.map((f) => f.key)).toEqual(["google", "naver", "facebook"]);
  });
});
