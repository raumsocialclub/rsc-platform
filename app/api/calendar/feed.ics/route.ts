import { NextResponse } from "next/server";
import { buildIcs } from "@/lib/calendar/ics";
import { listEvents, listTeammates } from "@/lib/calendar/queries";
import { addDays, todayKst } from "@/lib/calendar/grid";
import { limitByIp, tooManyResponse } from "@/lib/ratelimit";
import { siteUrl } from "@/lib/seo/get";
import { createAdminClient, hasServiceRoleKey } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * GET /api/calendar/feed.ics?key=<token> — 팀 캘린더 구독 피드 (M31). 구글 캘린더 등이 로그인 없이 주기적으로 읽는다.
 * 토큰(calendar_feed_tokens, 주관리자가 발급)이 맞을 때만 응답하고, service role 로 읽는다(RLS 우회 — 세션이 없으므로).
 * 범위: 오늘 기준 6개월 전 ~ 12개월 뒤. IP 당 10분에 60회.
 */
export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key") ?? "";
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(key)) return new NextResponse("Not found", { status: 404 });
  const limited = await limitByIp(req, "calendar-feed", 60, 600);
  if (!limited.ok) return tooManyResponse(limited);
  if (!hasServiceRoleKey()) return new NextResponse("Not configured", { status: 503 });
  const db = createAdminClient();
  const { data: tok } = await db.from("calendar_feed_tokens").select("id").eq("token", key).maybeSingle();
  if (!tok) return new NextResponse("Not found", { status: 404 });

  const today = todayKst();
  const [events, teammates] = await Promise.all([listEvents(addDays(today, -183), addDays(today, 366), db), listTeammates(db)]);
  const names = Object.fromEntries(teammates.map((t) => [t.id, t.name]));
  const domain = new URL(siteUrl()).hostname;
  const body = buildIcs(events, { name: "RSC 팀 캘린더", domain, names });
  return new NextResponse(body, {
    status: 200,
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="rsc-team-calendar.ics"', "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}
