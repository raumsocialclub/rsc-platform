import type { Metadata } from "next";
import { CalendarView } from "@/components/admin/CalendarView";
import { getCurrentMember, isOwnerRole } from "@/lib/auth/session";
import { monthRange, todayKst, ymOf } from "@/lib/calendar/grid";
import { feedUrl, getFeedToken, listEvents, listTeammates } from "@/lib/calendar/queries";
import { draftFromSearch, type CalendarSearch } from "@/lib/calendar/draft";
import { siteUrl } from "@/lib/seo/get";

export const metadata: Metadata = { title: "팀 캘린더" };

/**
 * /admin/calendar — 팀 캘린더 (M31). 미팅 · 고객 상담 · 내부 행사 일정을 날짜별로 등록하고 팀원 모두가 한 화면에서 본다.
 * 첫 화면(이번 달)은 서버에서 읽어 바로 보여주고, 달을 넘기면 클라이언트가 /api/admin/calendar 로 읽는다. 저장·수정·삭제도 같은 API.
 * 소식 글의 행사 일자는 읽기 전용 「행사」로 자동 표시. ?new=consult&title=… 로 열면 등록 창이 미리 채워진다.
 */
export default async function AdminCalendarPage({ searchParams }: { searchParams: Promise<CalendarSearch> }) {
  const [me, sp] = await Promise.all([getCurrentMember(), searchParams]);
  const today = todayKst();
  const { from, to } = monthRange(ymOf(today));
  const [events, teammates, token] = await Promise.all([listEvents(from, to), listTeammates(), getFeedToken()]);
  return (
    <CalendarView
      initialEvents={events}
      initialRange={{ from, to }}
      teammates={teammates}
      meId={me?.id ?? ""}
      today={today}
      isOwner={isOwnerRole(me)}
      feedUrl={token ? feedUrl(siteUrl(), token) : null}
      initialDraft={draftFromSearch(sp, today)}
    />
  );
}
