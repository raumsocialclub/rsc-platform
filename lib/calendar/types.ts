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
  attendee_ids: string[];      // 참석자(관리자) — 담당자 외에 함께하는 팀원
  location: string | null;
  memo: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  /** 소식 글의 행사 일자에서 자동으로 만든 항목(읽기 전용). href 는 글 편집 화면 */
  source?: "post";
  href?: string;
};

/** 자동 항목(소식 글 행사)인지 — 캘린더에서 수정·삭제할 수 없고 글 편집으로 보낸다 */
export function isReadonlyEvent(e: Pick<CalendarEvent, "source">): boolean {
  return e.source === "post";
}

/** 상담 신청·가입 신청 상세의 「상담 일정 잡기」 링크: 캘린더를 열면서 등록 창을 미리 채운다 (이름만, 전화번호는 넣지 않는다) */
export function consultLink(name: string | null | undefined, inquiryId: string, kind: "inquiry" | "join" = "inquiry"): string {
  const who = (name ?? "").trim();
  const q = new URLSearchParams({ new: "consult", title: who ? `${who} 님 상담` : "상담", memo: `${kind === "join" ? "가입 신청" : "상담 신청"} 보기: /admin/${kind === "join" ? "join/" + inquiryId : "inquiries?id=" + inquiryId}` });
  return `/admin/calendar?${q.toString()}`;
}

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
  attendee_ids: string[]; // 참석자(관리자 id)
  location: string;
  memo: string;
};
