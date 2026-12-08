import type { CalendarEvent, Teammate } from "./types";
import { toKstIso } from "@/lib/programs/format";
import { createClient } from "@/lib/supabase/server";

const COLS = "id, kind, title, starts_at, ends_at, all_day, assignee_id, location, memo, created_by, created_at, updated_at";

/** 한국 날짜 from ~ to(포함)에 걸치는 일정. RLS: 관리자만 */
export async function listEvents(from: string, to: string): Promise<CalendarEvent[]> {
  const supabase = await createClient();
  const start = toKstIso(from, "00:00");
  const endBase = toKstIso(to, "23:59");
  if (!start || !endBase) return [];
  const end = new Date(Date.parse(endBase) + 59_000).toISOString();
  const { data } = await supabase.from("calendar_events").select(COLS).lte("starts_at", end).gte("ends_at", start).order("starts_at");
  return (data ?? []) as CalendarEvent[];
}

/** 담당자 선택지: 활동 중인 관리자(주관리자 먼저, 이름순) */
export async function listTeammates(): Promise<Teammate[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("members").select("id, name, role, status").in("role", ["admin", "owner"]).eq("status", "active");
  const rows = (data ?? []) as (Teammate & { status: string })[];
  return rows
    .map(({ id, name, role }) => ({ id, name: name || "이름 없음", role }))
    .sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name, "ko") : a.role === "owner" ? -1 : 1));
}

/** 담당자로 지정할 수 있는지 (활동 중인 관리자) */
export async function isTeammate(id: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.from("members").select("id").eq("id", id).in("role", ["admin", "owner"]).eq("status", "active").maybeSingle();
  return !!data;
}
