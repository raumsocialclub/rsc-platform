import { createClient } from "@/lib/supabase/server";
import { DOCS, DOC_BY_ID, type DocDef } from "./schema";
import { LEGAL_DEFAULT_SECTIONS } from "@/lib/legal/content";

export type DocData = Record<string, unknown>;

/**
 * 문구 초안 미리보기 (2026-11-30, 브랜드북·사업전략 반영 초안).
 * 배포 환경변수 CMS_DRAFT=1 이면(스테이징에만 설정) 공개 페이지 문서는 DB(site_content)의 수정값을 무시하고 코드 기본값(새 초안)만 보여준다.
 * 운영과 스테이징이 같은 DB를 쓰므로, DB 를 건드리지 않고도 스테이징에서 초안을 검토하기 위한 장치다.
 * 설정(settings.*) · 색상 테마(global.theme*) · SEO(seo.*) · 약관(legal.*)은 초안 모드에서도 DB 값을 그대로 쓴다.
 * 운영 반영 때는 이 변수를 쓰지 않고, 덮어쓰고 있는 DB 행을 정리(백업 후 삭제 또는 새 값 저장)한다.
 */
export const DRAFT_PAGES: ReadonlySet<DocDef["page"]> = new Set<DocDef["page"]>(["global", "home", "social", "matching", "apply", "news", "partner", "pricing", "benefits"]);
export const isDraftMode = (): boolean => process.env.CMS_DRAFT === "1";
/** 초안 모드에서 DB 값을 무시할 문서인지 */
export const draftIgnoresDb = (def: DocDef, draft = isDraftMode()): boolean => draft && DRAFT_PAGES.has(def.page) && !def.id.startsWith("global.theme");

/** 기본값 위에 DB 값을 덮어쓴다(얕은 병합: 리스트는 통째로 교체). 약관 조항 기본값은 lib/legal/content.ts */
export function mergeDoc(def: DocDef, dbData: DocData | null | undefined): DocData {
  const base: DocData = { ...def.defaults };
  if (def.page === "legal") {
    const k = def.id.split(".")[1] as keyof typeof LEGAL_DEFAULT_SECTIONS;
    base.sections = LEGAL_DEFAULT_SECTIONS[k] ?? [];
  }
  if (!dbData) return base;
  const out: DocData = { ...base };
  for (const [k, v] of Object.entries(dbData)) if (v !== undefined && v !== null) out[k] = v;
  return out;
}

async function loadRows(ids: string[]): Promise<Map<string, DocData>> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("site_content").select("id, data").in("id", ids);
    return new Map((data ?? []).map((r) => [r.id as string, (r.data ?? {}) as DocData]));
  } catch {
    return new Map();
  }
}

/** 한 페이지의 문서들을 id → data 로 */
export async function getPageDocs(page: DocDef["page"] | DocDef["page"][]): Promise<Record<string, DocData>> {
  const pages = Array.isArray(page) ? page : [page];
  const defs = DOCS.filter((d) => pages.includes(d.page));
  const rows = await loadRows(defs.map((d) => d.id));
  const out: Record<string, DocData> = {};
  for (const d of defs) out[d.id] = mergeDoc(d, draftIgnoresDb(d) ? null : rows.get(d.id));
  return out;
}

export async function getDoc(id: string): Promise<DocData> {
  const def = DOC_BY_ID.get(id);
  if (!def) return {};
  const rows = await loadRows([id]);
  return mergeDoc(def, draftIgnoresDb(def) ? null : rows.get(id));
}

/** 문자열 접근 헬퍼 */
export const s = (d: DocData, k: string): string => (typeof d[k] === "string" ? (d[k] as string) : d[k] == null ? "" : String(d[k]));
export const list = <T = Record<string, string>>(d: DocData, k: string): T[] => (Array.isArray(d[k]) ? (d[k] as T[]) : []);
export const on = (d: DocData, k: string): boolean => d[k] !== false;

export type Theme = { cream: string; ink: string; brown: string; brownHover: string; gold: string; goldHover: string; sand: string; sandDeep: string };
/** "#4d1b20" → "77,27,32" (rgba(var(--ds-primary-rgb), .08) 같은 반투명 포인트 색에 쓴다). 형식이 틀리면 기본 파랑 */
export function hexToRgb(hex: string): string {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  return m ? `${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)}` : "0,102,255";
}
export async function getTheme(): Promise<Theme> {
  const d = await getDoc("global.theme2"); // 2026-11-04 새 디자인 토큰 문서 (옛 global.theme 은 이전 디자인 전용)
  const def = DOC_BY_ID.get("global.theme2")!.defaults as Theme;
  const pick = (k: keyof Theme) => (/^#[0-9a-f]{6}$/i.test(s(d, k)) ? s(d, k) : def[k]);
  return { cream: pick("cream"), ink: pick("ink"), brown: pick("brown"), brownHover: pick("brownHover"), gold: pick("gold"), goldHover: pick("goldHover"), sand: pick("sand"), sandDeep: pick("sandDeep") };
}

/** 메뉴 이름(global.nav) — 문자열만 */
export async function getNav(): Promise<Record<string, string>> {
  const d = await getDoc("global.nav");
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(d)) out[k] = typeof v === "string" ? v : "";
  return out;
}

export type Brand = Record<string, string>;
export async function getBrand(): Promise<Brand> {
  const d = await getDoc("global.brand");
  const out: Brand = {};
  for (const [k, v] of Object.entries(d)) out[k] = typeof v === "string" ? v : "";
  return out;
}
