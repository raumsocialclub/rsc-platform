/**
 * 팀 캘린더 달력 계산 (M31). 모든 날짜는 한국 시간(Asia/Seoul) 기준의 "YYYY-MM-DD" 문자열로 다룬다.
 * 클라이언트에서도 import 가능 — 서버 전용 모듈을 넣지 않는다.
 */
import type { CalendarEvent } from "./types";
import { fromKstIso, kstParts } from "@/lib/programs/format";

export type YM = { y: number; m: number };
export const DOW_KO = ["일", "월", "화", "수", "목", "금", "토"];
const pad = (n: number) => String(n).padStart(2, "0");

export function ymd(y: number, m: number, d: number): string {
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** "YYYY-MM-DD" 에 n일 더하기 (달력 계산은 UTC 자정 기준이라 시간대 영향이 없다) */
export function addDays(date: string, n: number): string {
  const t = new Date(`${date}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

/** 요일 (0 = 일) */
export function dowOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/** 그 달의 날 수 */
export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** 오늘(KST) "YYYY-MM-DD" */
export function todayKst(now = new Date()): string {
  return fromKstIso(now.toISOString()).date;
}

export function ymOf(date: string): YM {
  return { y: Number(date.slice(0, 4)), m: Number(date.slice(5, 7)) };
}

export function shiftMonth(ym: YM, n: number): YM {
  const idx = ym.y * 12 + (ym.m - 1) + n;
  return { y: Math.floor(idx / 12), m: (idx % 12) + 1 };
}

/** 월 보기 격자: 일요일 시작, 항상 6주(42칸). 앞뒤 달의 날짜도 채운다 */
export function monthGrid(ym: YM): string[] {
  const first = ymd(ym.y, ym.m, 1);
  const start = addDays(first, -dowOf(first));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

/** 그 날짜가 속한 주(일~토) 7일 */
export function weekOf(date: string): string[] {
  const start = addDays(date, -dowOf(date));
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** 월 보기에서 불러올 기간: 격자의 첫날 ~ 마지막 날 */
export function monthRange(ym: YM): { from: string; to: string } {
  const g = monthGrid(ym);
  return { from: g[0], to: g[g.length - 1] };
}

/** 일정이 걸치는 한국 날짜 목록 (시작일부터 종료일까지, 종료가 자정 정각이면 그 날은 빼지 않음 — 종일 일정은 23:59:59 로 저장되므로 자연스럽게 맞는다) */
export function eventDays(e: Pick<CalendarEvent, "starts_at" | "ends_at">): string[] {
  const s = fromKstIso(e.starts_at).date;
  const en = fromKstIso(e.ends_at).date;
  const out: string[] = [];
  for (let d = s, i = 0; d <= en && i < 366; d = addDays(d, 1), i++) out.push(d);
  return out;
}

/** 날짜별 일정 묶음 (시작 시각 순, 종일 먼저). days 에 없는 날짜는 버린다 */
export function groupByDay<T extends CalendarEvent>(events: T[], days: string[]): Map<string, T[]> {
  const set = new Set(days);
  const map = new Map<string, T[]>();
  for (const d of days) map.set(d, []);
  const sorted = [...events].sort((a, b) => (a.all_day === b.all_day ? a.starts_at.localeCompare(b.starts_at) : a.all_day ? -1 : 1));
  for (const e of sorted) for (const d of eventDays(e)) if (set.has(d)) map.get(d)!.push(e);
  return map;
}

/** "10:00" · 종일은 "종일" · 며칠에 걸치면 "12.8 ~ 12.10" */
export function eventTimeLabel(e: Pick<CalendarEvent, "starts_at" | "ends_at" | "all_day">): string {
  const s = kstParts(e.starts_at);
  const en = kstParts(e.ends_at);
  const multi = s.y !== en.y || s.m !== en.m || s.d !== en.d;
  if (e.all_day) return multi ? `${s.m}.${s.d} ~ ${en.m}.${en.d} 종일` : "종일";
  const t = (p: typeof s) => `${pad(p.hh)}:${pad(p.mm)}`;
  return multi ? `${s.m}.${s.d} ${t(s)} ~ ${en.m}.${en.d} ${t(en)}` : `${t(s)} ~ ${t(en)}`;
}

/** "2026.12.08 (화)" */
export function fmtDateKo(date: string): string {
  const { y, m } = ymOf(date);
  return `${y}.${pad(m)}.${date.slice(8, 10)} (${DOW_KO[dowOf(date)]})`;
}

/** <input type=time> 기본값: 지금 시각을 30분 단위로 올림, 종료는 +1시간 */
export function defaultTimes(now = new Date()): { start: string; end: string } {
  const p = kstParts(now.toISOString());
  let h = p.hh, m = p.mm <= 0 ? 0 : p.mm <= 30 ? 30 : 60;
  if (m === 60) { h = (h + 1) % 24; m = 0; }
  const eh = (h + 1) % 24;
  return { start: `${pad(h)}:${pad(m)}`, end: `${pad(eh)}:${pad(m)}` };
}
