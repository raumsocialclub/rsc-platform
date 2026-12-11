import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/guard";
import { logAdmin } from "@/lib/admin/log";
import { missingTeammates } from "@/lib/calendar/queries";
import { CalendarInputSchema, firstIssue, toRow } from "@/lib/calendar/schema";
import { createClient } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ id: string }> };
const Id = z.string().uuid();
const forbidden = () => NextResponse.json({ ok: false, message: "관리자만 사용할 수 있습니다." }, { status: 403 });
const badId = () => NextResponse.json({ ok: false, message: "잘못된 요청입니다." }, { status: 400 });
const notFound = () => NextResponse.json({ ok: false, message: "일정을 찾을 수 없습니다. 이미 삭제되었을 수 있습니다." }, { status: 404 });

/** PUT /api/admin/calendar/[id] — 일정 수정 (M31). 관리자는 누구나 어느 일정이든 고칠 수 있다(팀 공용 달력) */
export async function PUT(req: Request, ctx: Ctx) {
  const me = await requireAdmin();
  if (!me) return forbidden();
  const { id } = await ctx.params;
  if (!Id.safeParse(id).success) return badId();
  const parsed = CalendarInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, message: firstIssue(parsed.error) }, { status: 400 });
  if ((await missingTeammates([...(parsed.data.assignee_id ? [parsed.data.assignee_id] : []), ...parsed.data.attendee_ids])).length) return NextResponse.json({ ok: false, message: "담당자와 참석자는 관리자 계정만 지정할 수 있습니다." }, { status: 400 });
  const supabase = await createClient();
  const { data, error } = await supabase.from("calendar_events").update(toRow(parsed.data)).eq("id", id).select("id").maybeSingle();
  if (error) {
    console.error("[admin/calendar PUT]", error);
    return NextResponse.json({ ok: false, message: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요." }, { status: 500 });
  }
  if (!data) return notFound();
  await logAdmin(me.id, "calendar.update", id, { kind: parsed.data.kind, title: parsed.data.title, date: parsed.data.date });
  return NextResponse.json({ ok: true });
}

/** DELETE /api/admin/calendar/[id] */
export async function DELETE(_req: Request, ctx: Ctx) {
  const me = await requireAdmin();
  if (!me) return forbidden();
  const { id } = await ctx.params;
  if (!Id.safeParse(id).success) return badId();
  const supabase = await createClient();
  const { data, error } = await supabase.from("calendar_events").delete().eq("id", id).select("title, kind").maybeSingle();
  if (error) return NextResponse.json({ ok: false, message: "삭제하지 못했습니다." }, { status: 500 });
  if (!data) return notFound();
  await logAdmin(me.id, "calendar.delete", id, { kind: data.kind, title: data.title });
  return NextResponse.json({ ok: true });
}
