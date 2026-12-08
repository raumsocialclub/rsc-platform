import type { Metadata } from "next";
import { CalendarView } from "@/components/admin/CalendarView";
import { getCurrentMember } from "@/lib/auth/session";
import { monthRange, todayKst, ymOf } from "@/lib/calendar/grid";
import { listEvents, listTeammates } from "@/lib/calendar/queries";

export const metadata: Metadata = { title: "팀 캘린더" };

/**
 * /admin/calendar — 팀 캘린더 (M31). 미팅 · 고객 상담 · 내부 행사 일정을 날짜별로 등록하고 팀원 모두가 한 화면에서 본다.
 * 첫 화면(이번 달)은 서버에서 읽어 바로 보여주고, 달을 넘기면 클라이언트가 /api/admin/calendar 로 읽는다. 저장·수정·삭제도 같은 API.
 */
export default async function AdminCalendarPage() {
  const me = await getCurrentMember();
  const today = todayKst();
  const { from, to } = monthRange(ymOf(today));
  const [events, teammates] = await Promise.all([listEvents(from, to), listTeammates()]);
  return <CalendarView initialEvents={events} initialRange={{ from, to }} teammates={teammates} meId={me?.id ?? ""} today={today} />;
}
