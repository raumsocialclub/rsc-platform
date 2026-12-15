/**
 * 팀 캘린더 → iCalendar(.ics) 문자열 (M31). 구글 캘린더 · 애플 캘린더 · 아웃룩이 「URL 로 구독」할 때 읽는 형식.
 * 순수 함수 — 테스트에서 그대로 검증한다. 시간 일정은 UTC(Z), 종일 일정은 날짜만(DTEND 는 다음 날, iCalendar 규칙).
 */
import { fromKstIso } from "@/lib/programs/format";
import { addDays } from "./grid";
import { CALENDAR_KIND_META, type CalendarEvent } from "./types";

const CRLF = "\r\n";

/** 텍스트 값 이스케이프 (RFC 5545 3.3.11) */
export function icsEscape(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** 75바이트(여기선 안전하게 70자) 넘는 줄은 다음 줄 앞에 공백을 두고 접는다 (RFC 5545 3.1) */
export function foldLine(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 70) {
    out.push(rest.slice(0, 70));
    rest = " " + rest.slice(70);
  }
  out.push(rest);
  return out.join(CRLF);
}

/** 2026-12-10T05:00:00.000Z → 20261210T050000Z */
export function icsUtc(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}
/** YYYY-MM-DD → YYYYMMDD */
const icsDate = (d: string) => d.replace(/-/g, "");

export type IcsOptions = { name: string; domain: string; names?: Record<string, string>; now?: Date };

export function buildIcs(events: CalendarEvent[], opt: IcsOptions): string {
  const names = opt.names ?? {};
  const stamp = icsUtc((opt.now ?? new Date()).toISOString());
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${opt.domain}//Team Calendar//KO`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsEscape(opt.name)}`,
    "X-WR-TIMEZONE:Asia/Seoul",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
  ];
  for (const e of events) {
    const kind = CALENDAR_KIND_META[e.kind]?.label ?? e.kind;
    const who = e.assignee_id ? names[e.assignee_id] : "";
    const att = (e.attendee_ids ?? []).map((id) => names[id]).filter(Boolean).join(", ");
    const desc = [who ? `담당: ${who}` : "", att ? `참석: ${att}` : "", e.memo ?? "", e.source === "post" ? "소식 게시판의 행사 일자에서 자동으로 가져온 일정" : ""].filter(Boolean).join("\n");
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${e.id}@${opt.domain}`);
    lines.push(`DTSTAMP:${stamp}`);
    if (e.all_day) {
      const s = fromKstIso(e.starts_at).date;
      const en = addDays(fromKstIso(e.ends_at).date, 1); // 종료일 다음 날 (배타)
      lines.push(`DTSTART;VALUE=DATE:${icsDate(s)}`);
      lines.push(`DTEND;VALUE=DATE:${icsDate(en)}`);
    } else {
      lines.push(`DTSTART:${icsUtc(e.starts_at)}`);
      lines.push(`DTEND:${icsUtc(e.ends_at)}`);
    }
    lines.push(`SUMMARY:${icsEscape(`[${kind}] ${e.title}`)}`);
    if (e.location) lines.push(`LOCATION:${icsEscape(e.location)}`);
    if (desc) lines.push(`DESCRIPTION:${icsEscape(desc)}`);
    lines.push(`CATEGORIES:${icsEscape(kind)}`);
    if (e.updated_at) lines.push(`LAST-MODIFIED:${icsUtc(e.updated_at)}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join(CRLF) + CRLF;
}
