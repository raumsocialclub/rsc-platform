import { NextResponse } from "next/server";
import { OWNER_ONLY_MESSAGE, requireAdmin, requireOwner } from "@/lib/admin/guard";
import { logAdmin } from "@/lib/admin/log";
import { feedUrl, getFeedToken, rotateFeedToken } from "@/lib/calendar/queries";
import { siteUrl } from "@/lib/seo/get";

/** GET /api/admin/calendar/feed — 현재 구독 주소 (관리자 누구나). 없으면 url: null */
export async function GET() {
  const me = await requireAdmin();
  if (!me) return NextResponse.json({ ok: false, message: "관리자만 사용할 수 있습니다." }, { status: 403 });
  const token = await getFeedToken();
  return NextResponse.json({ ok: true, url: token ? feedUrl(siteUrl(), token) : null });
}

/** POST /api/admin/calendar/feed — 구독 주소 발급·재발급 (주관리자). 재발급하면 옛 주소는 바로 막힌다 */
export async function POST() {
  const me = await requireOwner();
  if (!me) return NextResponse.json({ ok: false, message: OWNER_ONLY_MESSAGE }, { status: 403 });
  const token = await rotateFeedToken(me.id);
  if (!token) return NextResponse.json({ ok: false, message: "링크를 만들지 못했습니다. 잠시 후 다시 시도해 주세요." }, { status: 500 });
  await logAdmin(me.id, "calendar.feed.rotate", null, {});
  return NextResponse.json({ ok: true, url: feedUrl(siteUrl(), token) });
}
