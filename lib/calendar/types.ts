/**
 * 팀 캘린더 (M31, 2026-12-08). 클라이언트에서도 import 가능 — 서버 전용 모듈을 넣지 않는다.
 * 관리자(팀원)가 미팅 · 고객 상담 · 내부 행사 일정을 날짜별로 등록하고, 모두가 /admin/calendar 한 화면에서 본다.
 */
export type CalendarKind = "meeting" | "consult" | "event";
export const CALENDAR_KINDS: CalendarKind[] = ["meeting", "consult", "event"];

/** 종류별 이름 · 색 (Wanted DS 상태색: primary · positive · cautionary) */
export const CALENDAR_KIND_META: Record<CalendarKind, { label: string; color: string; bg: string; dot: string }> = {
  meeting: { label: "미팅", color: "#0066ff", bg: "rgba(0,102,255,.10)", dot: "#0066ff" },
  consult: { label: "상담", color: "#009632", bg: "rgba(0,191,64,.12)", dot: "#00bf40" },
  event: { label: "행사", color: "#d17600", bg: "rgba(255,146,0,.14)", dot: "#ff9200" },
};

export type CalendarEvent = {
  id: string;
  kind: CalendarKind;
  title: string;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  assignee_id: string | null;
  location: string | null;
  memo: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

/** 담당자 선택지 (관리자 목록) */
export type Teammate = { id: string; name: string; role: "admin" | "owner" };

/** 화면 폼 값 (날짜·시간은 한국 시간 문자열) */
export type CalendarForm = {
  kind: CalendarKind;
  title: string;
  date: string;       // YYYY-MM-DD (시작일)
  end_date: string;   // YYYY-MM-DD (종료일, 비우면 시작일)
  all_day: boolean;
  start_time: string; // HH:MM
  end_time: string;   // HH:MM
  assignee_id: string; // "" = 담당자 없음
  location: string;
  memo: string;
};
