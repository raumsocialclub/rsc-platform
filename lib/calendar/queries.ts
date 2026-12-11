import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CalendarEvent, Teammate } from "./types";
import { toKstIso } from "@/lib/programs/format";
import { createClient } from "@/lib/supabase/server";

const COLS = "id, kind, title, starts_at, ends_at, all_day, assignee_id, attendee_ids, location, memo, created_by, created_at, updated_at";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = SupabaseClient<any, any, any>;

/** 한국 날짜 from ~ to(포함) → UTC ISO 범위 */
export function kstDayRange(from: string, to: string): { start: string; end: string } | null {
  const start = toKstIso(from, "00:00");
  const endBase = toKstIso(to, "23:59");
  if (!start || !endBase) return null;
  return { start, end: new Date(Date.parse(endBase) + 59_000).toISOString() };
}

/** 팀 일정 (calendar_events) — 기간에 걸치는 것. 클라이언트는 호출자가 고른다(세션 또는 service role) */
export async function queryTeamEvents(db: Db, from: string, to: string): Promise<CalendarEvent[]> {
  const r = kstDayRange(from, to);
  if (!r) return [];
  const { data } = await db.from("calendar_events").select(COLS).lte("starts_at", r.end).gte("ends_at", r.start).order("starts_at");
  return (data ?? []) as CalendarEvent[];
}

/**
 * 소식 글(발행됨)의 행사 일자를 읽기 전용 「행사」 일정으로. id 는 post:<글 id>, 종일, 글 편집 화면으로 연결.
 * 어드민이 소식 글에 행사 일자를 적으면 캘린더에 자동으로 보인다 — 캘린더에서 고치려면 글의 행사 일자를 고친다.
 */
export async function queryPostEvents(db: Db, from: string, to: string): Promise<CalendarEvent[]> {
  const { data } = await db.from("posts").select("id, title, event_date, summary, published_at, updated_at").eq("published", true).gte("event_date", from).lte("event_date", to).order("event_date");
  const rows = (data ?? []) as { id: string; title: string; event_date: string | null; summary: string | null; published_at: string | null; updated_at: string | null }[];
  return rows
    .filter((p) => p.event_date && /^\d{4}-\d{2}-\d{2}/.test(p.event_date))
    .map((p) => {
      const d = p.event_date!.slice(0, 10);
      const r = kstDayRange(d, d)!;
      return {
        id: `post:${p.id}`,
        kind: "event" as const,
        title: p.title,
        starts_at: r.start,
        ends_at: r.end,
        all_day: true,
        assignee_id: null,
        attendee_ids: [],
        location: null,
        memo: p.summary || null,
        created_by: null,
        created_at: p.published_at ?? "",
        updated_at: p.updated_at ?? p.published_at ?? "",
        source: "post" as const,
        href: `/admin/posts/${p.id}`,
      };
    });
}

/** 팀 일정 + 소식 글 행사, 시작 시각 순. RLS: 관리자만 */
export async function listEvents(from: string, to: string, db?: Db): Promise<CalendarEvent[]> {
  const client = db ?? (await createClient());
  const [team, posts] = await Promise.all([queryTeamEvents(client, from, to), queryPostEvents(client, from, to)]);
  return [...team, ...posts].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
}

/** 담당자 선택지: 활동 중인 관리자(주관리자 먼저, 이름순) */
export async function listTeammates(db?: Db): Promise<Teammate[]> {
  const client = db ?? (await createClient());
  const { data } = await client.from("members").select("id, name, role, status").in("role", ["admin", "owner"]).eq("status", "active");
  const rows = (data ?? []) as (Teammate & { status: string })[];
  return rows
    .map(({ id, name, role }) => ({ id, name: name || "이름 없음", role }))
    .sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name, "ko") : a.role === "owner" ? -1 : 1));
}

/** 담당자로 지정할 수 있는지 (활동 중인 관리자) */
export async function isTeammate(id: string): Promise<boolean> {
  return (await missingTeammates([id])).length === 0;
}

/** 주어진 id 중 활동 중인 관리자가 아닌 것 (담당자·참석자 검증) */
export async function missingTeammates(ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("members").select("id").in("id", ids).in("role", ["admin", "owner"]).eq("status", "active");
  const ok = new Set(((data ?? []) as { id: string }[]).map((r) => r.id));
  return ids.filter((id) => !ok.has(id));
}

/** 구독 링크 토큰 (관리자 누구나 읽음). 없으면 null */
export async function getFeedToken(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("calendar_feed_tokens").select("token").order("created_at", { ascending: false }).limit(1).maybeSingle();
  return (data as { token?: string } | null)?.token ?? null;
}

/** 구독 링크 발급·재발급 (주관리자, RLS). 옛 토큰은 모두 지워 바로 막는다 */
export async function rotateFeedToken(by: string): Promise<string | null> {
  const supabase = await createClient();
  const token = randomBytes(24).toString("base64url");
  const del = await supabase.from("calendar_feed_tokens").delete().neq("token", token);
  if (del.error) return null;
  const { error } = await supabase.from("calendar_feed_tokens").insert({ token, created_by: by });
  return error ? null : token;
}

/** 구독 주소 (.ics) */
export function feedUrl(base: string, token: string): string {
  return `${base.replace(/\/+$/, "")}/api/calendar/feed.ics?key=${encodeURIComponent(token)}`;
}
