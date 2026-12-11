import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/guard";
import { logAdmin } from "@/lib/admin/log";
import { listEvents, missingTeammates } from "@/lib/calendar/queries";
import { CalendarInputSchema, CalendarRangeSchema, firstIssue, toRow } from "@/lib/calendar/schema";
import { createClient } from "@/lib/supabase/server";

const forbidden = () => NextResponse.json({ ok: false, message: "관리자만 사용할 수 있습니다." }, { status: 403 });

/** GET /api/admin/calendar?from=YYYY-MM-DD&to=YYYY-MM-DD — 기간(한국 날짜, 포함)에 걸치는 팀 일정 (M31) */
export async function GET(req: Request) {
  const me = await requireAdmin();
  if (!me) return forbidden();
  const url = new URL(req.url);
  const parsed = CalendarRangeSchema.safeParse({ from: url.searchParams.get("from") ?? "", to: url.searchParams.get("to") ?? "" });
  if (!parsed.success) return NextResponse.json({ ok: false, message: "조회 기간이 올바르지 않습니다." }, { status: 400 });
  const events = await listEvents(parsed.data.from, parsed.data.to);
  return NextResponse.json({ ok: true, events });
}

/** POST /api/admin/calendar — 일정 등록. 담당자는 활동 중인 관리자만 */
export async function POST(req: Request) {
  const me = await requireAdmin();
  if (!me) return forbidden();
  const parsed = CalendarInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, message: firstIssue(parsed.error) }, { status: 400 });
  if ((await missingTeammates([...(parsed.data.assignee_id ? [parsed.data.assignee_id] : []), ...parsed.data.attendee_ids])).length) return NextResponse.json({ ok: false, message: "담당자와 참석자는 관리자 계정만 지정할 수 있습니다." }, { status: 400 });
  const supabase = await createClient();
  const { data, error } = await supabase.from("calendar_events").insert({ ...toRow(parsed.data), created_by: me.id }).select("id").single();
  if (error || !data) {
    console.error("[admin/calendar POST]", error);
    return NextResponse.json({ ok: false, message: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요." }, { status: 500 });
  }
  await logAdmin(me.id, "calendar.create", data.id, { kind: parsed.data.kind, title: parsed.data.title, date: parsed.data.date });
  return NextResponse.json({ ok: true, id: data.id });
}
