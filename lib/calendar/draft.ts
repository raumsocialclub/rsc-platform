import { CALENDAR_KINDS, type CalendarForm, type CalendarKind } from "./types";

export type CalendarSearch = { new?: string; title?: string; memo?: string; date?: string };

/** 주소 파라미터(상담 신청 상세의 「상담 일정 잡기」 등) → 등록 창 미리 채움. new 가 없으면 null */
export function draftFromSearch(sp: CalendarSearch, today: string): Partial<CalendarForm> | null {
  if (!sp.new) return null;
  const kind = (CALENDAR_KINDS as string[]).includes(sp.new) ? (sp.new as CalendarKind) : "consult";
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : today;
  return { kind, title: (sp.title ?? "").slice(0, 100), memo: (sp.memo ?? "").slice(0, 2000), date, end_date: date };
}
