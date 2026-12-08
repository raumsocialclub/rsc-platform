import { z } from "zod";
import { CALENDAR_KINDS } from "./types";
import { toKstIso } from "@/lib/programs/format";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

/** 어드민 일정 저장 입력 (POST /api/admin/calendar, PUT /api/admin/calendar/[id]) — 화면 폼(CalendarForm) 그대로 */
export const CalendarInputSchema = z
  .object({
    kind: z.enum(CALENDAR_KINDS as [string, ...string[]], { message: "일정 종류를 선택해 주세요." }),
    title: z.string().trim().min(1, "일정 제목을 입력해 주세요.").max(100, "제목은 100자 이내로 입력해 주세요."),
    date: z.string().trim().regex(DATE, "시작일을 선택해 주세요."),
    end_date: z.string().trim().regex(/^(\d{4}-\d{2}-\d{2})?$/, "종료일 형식이 올바르지 않습니다.").default(""),
    all_day: z.boolean().default(false),
    start_time: z.string().trim().regex(/^(\d{2}:\d{2})?$/, "시작 시간 형식이 올바르지 않습니다.").default(""),
    end_time: z.string().trim().regex(/^(\d{2}:\d{2})?$/, "종료 시간 형식이 올바르지 않습니다.").default(""),
    assignee_id: z.string().trim().default("").refine((v) => v === "" || z.string().uuid().safeParse(v).success, "담당자 값이 올바르지 않습니다."),
    attendee_ids: z.array(z.string().uuid("참석자 값이 올바르지 않습니다.")).max(20, "참석자는 20명까지 넣을 수 있습니다.").default([]).transform((a) => [...new Set(a)]),
    location: z.string().trim().max(200, "장소는 200자 이내로 입력해 주세요.").default(""),
    memo: z.string().trim().max(2000, "메모는 2000자 이내로 입력해 주세요.").default(""),
  })
  .superRefine((v, ctx) => {
    if (!v.all_day) {
      if (!TIME.test(v.start_time)) ctx.addIssue({ code: "custom", path: ["start_time"], message: "시작 시간을 입력해 주세요." });
      if (!TIME.test(v.end_time)) ctx.addIssue({ code: "custom", path: ["end_time"], message: "종료 시간을 입력해 주세요." });
    }
    const range = toRange(v);
    if (range && range.ends_at < range.starts_at) ctx.addIssue({ code: "custom", path: ["end_time"], message: "종료가 시작보다 빠릅니다." });
  });
export type CalendarInput = z.infer<typeof CalendarInputSchema>;

/** 입력값 → 시작·종료 ISO(UTC). 종일이면 시작일 00:00 ~ 종료일 23:59:59 (한국 시간). 형식이 깨졌으면 null */
export function toRange(v: Pick<CalendarInput, "date" | "end_date" | "all_day" | "start_time" | "end_time">): { starts_at: string; ends_at: string } | null {
  const endDate = v.end_date || v.date;
  if (v.all_day) {
    const s = toKstIso(v.date, "00:00");
    const e = toKstIso(endDate, "23:59");
    if (!s || !e) return null;
    return { starts_at: s, ends_at: new Date(Date.parse(e) + 59_000).toISOString() };
  }
  const s = toKstIso(v.date, v.start_time);
  const e = toKstIso(endDate, v.end_time);
  return s && e ? { starts_at: s, ends_at: e } : null;
}

/** 입력값 → DB 행 (범위 검증은 스키마에서 끝났다고 가정) */
export function toRow(v: CalendarInput) {
  const range = toRange(v)!;
  return {
    kind: v.kind,
    title: v.title,
    starts_at: range.starts_at,
    ends_at: range.ends_at,
    all_day: v.all_day,
    assignee_id: v.assignee_id || null,
    attendee_ids: v.attendee_ids,
    location: v.location || null,
    memo: v.memo || null,
  };
}

/** GET /api/admin/calendar?from=YYYY-MM-DD&to=YYYY-MM-DD (한국 날짜, 둘 다 포함) */
export const CalendarRangeSchema = z
  .object({ from: z.string().regex(DATE), to: z.string().regex(DATE) })
  .refine((v) => v.from <= v.to, "기간이 올바르지 않습니다.")
  .refine((v) => Date.parse(v.to) - Date.parse(v.from) <= 93 * 86_400_000, "한 번에 3개월까지만 조회할 수 있습니다.");

export function firstIssue(err: z.ZodError): string {
  return err.issues[0]?.message ?? "입력값을 확인해 주세요.";
}
