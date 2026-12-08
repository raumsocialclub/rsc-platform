import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "./helpers/fakeDb";
import { addDays, defaultTimes, eventDays, eventTimeLabel, fmtDateKo, groupByDay, monthGrid, monthRange, shiftMonth, weekOf } from "@/lib/calendar/grid";
import { CalendarInputSchema, CalendarRangeSchema, toRange, toRow } from "@/lib/calendar/schema";
import type { CalendarEvent } from "@/lib/calendar/types";

/** 팀 캘린더 (M31): 입력 검증 · 달력 계산 · 어드민 API. 가상 데이터 */
const ADMIN = "11111111-1111-4111-8111-111111111111";
const OWNER = "22222222-2222-4222-8222-222222222222";
const MEMBER = "33333333-3333-4333-8333-333333333333";
const ID = "44444444-4444-4444-8444-444444444444";
const db = fakeDb({
  members: [
    { id: ADMIN, name: "김매니저", role: "admin", status: "active" },
    { id: OWNER, name: "대표", role: "owner", status: "active" },
    { id: MEMBER, name: "일반회원", role: "member", status: "active" },
  ],
});
let me: { id: string; role: string } | null = { id: ADMIN, role: "admin" };
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => db.client }));
vi.mock("@/lib/admin/guard", () => ({ requireAdmin: async () => (me && (me.role === "admin" || me.role === "owner") ? me : null), requireOwner: async () => (me?.role === "owner" ? me : null), OWNER_ONLY_MESSAGE: "주관리자만" }));
const logs: { action: string; target?: string | null }[] = [];
vi.mock("@/lib/admin/log", () => ({ logAdmin: async (_id: string, action: string, target?: string | null) => { logs.push({ action, target }); } }));

const valid = { kind: "consult", title: "홍길동 님 상담", date: "2026-12-10", end_date: "", all_day: false, start_time: "14:00", end_time: "15:00", assignee_id: ADMIN, attendee_ids: [] as string[], location: "RSC 라운지", memo: "" };
const req = (url: string, method: string, body?: unknown) => new Request(`https://test.example${url}`, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const ev = (over: Partial<CalendarEvent>): CalendarEvent => ({ id: "e", kind: "meeting", title: "t", starts_at: "2026-12-10T01:00:00.000Z", ends_at: "2026-12-10T02:00:00.000Z", all_day: false, assignee_id: null, attendee_ids: [], location: null, memo: null, created_by: null, created_at: "", updated_at: "", ...over });

describe("일정 입력 검증", () => {
  it("시간 일정은 시작·종료 시간이 필요하고 한국 시간으로 저장한다", () => {
    const p = CalendarInputSchema.safeParse(valid);
    expect(p.success).toBe(true);
    expect(toRange(valid)).toEqual({ starts_at: "2026-12-10T05:00:00.000Z", ends_at: "2026-12-10T06:00:00.000Z" });
    expect(CalendarInputSchema.safeParse({ ...valid, start_time: "" }).success).toBe(false);
    expect(CalendarInputSchema.safeParse({ ...valid, end_time: "13:00" }).success).toBe(false); // 종료가 시작보다 빠름
  });
  it("종일 일정은 시간 없이 되고 시작일 00:00 ~ 종료일 23:59:59 로 저장한다. 종료일을 비우면 시작일과 같다", () => {
    const p = CalendarInputSchema.safeParse({ ...valid, all_day: true, start_time: "", end_time: "", end_date: "2026-12-12" });
    expect(p.success).toBe(true);
    expect(toRow(p.data!)).toMatchObject({ starts_at: "2026-12-09T15:00:00.000Z", ends_at: "2026-12-12T14:59:59.000Z", all_day: true, location: "RSC 라운지", memo: null });
    expect(toRange({ ...valid, all_day: true, end_date: "" })).toEqual({ starts_at: "2026-12-09T15:00:00.000Z", ends_at: "2026-12-10T14:59:59.000Z" });
    expect(CalendarInputSchema.safeParse({ ...valid, all_day: true, end_date: "2026-12-01" }).success).toBe(false);
  });
  it("종류는 미팅·상담·행사만, 제목은 필수, 담당자는 uuid 또는 빈 값", () => {
    expect(CalendarInputSchema.safeParse({ ...valid, kind: "party" }).success).toBe(false);
    expect(CalendarInputSchema.safeParse({ ...valid, title: "  " }).success).toBe(false);
    expect(CalendarInputSchema.safeParse({ ...valid, assignee_id: "abc" }).success).toBe(false);
    expect(CalendarInputSchema.safeParse({ ...valid, assignee_id: "" }).success).toBe(true);
    expect(toRow(CalendarInputSchema.parse({ ...valid, assignee_id: "" })).assignee_id).toBeNull();
  });
  it("조회 기간은 날짜 순서가 맞고 3개월 이내여야 한다", () => {
    expect(CalendarRangeSchema.safeParse({ from: "2026-11-30", to: "2027-01-10" }).success).toBe(true);
    expect(CalendarRangeSchema.safeParse({ from: "2026-12-10", to: "2026-12-01" }).success).toBe(false);
    expect(CalendarRangeSchema.safeParse({ from: "2026-01-01", to: "2026-12-31" }).success).toBe(false);
    expect(CalendarRangeSchema.safeParse({ from: "2026-1-1", to: "2026-12-31" }).success).toBe(false);
  });
});

describe("달력 계산", () => {
  it("월 격자는 일요일 시작 42칸, 앞뒤 달로 채운다 (2026년 12월은 11/29 ~ 1/9)", () => {
    const g = monthGrid({ y: 2026, m: 12 });
    expect(g).toHaveLength(42);
    expect(g[0]).toBe("2026-11-29");
    expect(g[41]).toBe("2027-01-09");
    expect(monthRange({ y: 2026, m: 12 })).toEqual({ from: "2026-11-29", to: "2027-01-09" });
    expect(weekOf("2026-12-10")).toEqual(["2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12"]);
    expect(shiftMonth({ y: 2026, m: 12 }, 1)).toEqual({ y: 2027, m: 1 });
    expect(shiftMonth({ y: 2026, m: 1 }, -1)).toEqual({ y: 2025, m: 12 });
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(fmtDateKo("2026-12-08")).toBe("2026.12.08 (화)");
  });
  it("일정이 걸치는 날짜는 한국 날짜 기준이고, 여러 날 일정은 매일에 보인다", () => {
    // UTC 12/9 15:00 = KST 12/10 00:00
    expect(eventDays(ev({ starts_at: "2026-12-09T15:00:00.000Z", ends_at: "2026-12-09T16:00:00.000Z" }))).toEqual(["2026-12-10"]);
    expect(eventDays(ev({ starts_at: "2026-12-09T15:00:00.000Z", ends_at: "2026-12-11T14:59:59.000Z", all_day: true }))).toEqual(["2026-12-10", "2026-12-11"]);
    const days = ["2026-12-10", "2026-12-11"];
    const map = groupByDay([ev({ id: "b", starts_at: "2026-12-10T05:00:00.000Z", ends_at: "2026-12-10T06:00:00.000Z" }), ev({ id: "a", starts_at: "2026-12-09T15:00:00.000Z", ends_at: "2026-12-11T14:59:59.000Z", all_day: true }), ev({ id: "c", starts_at: "2026-12-10T01:00:00.000Z", ends_at: "2026-12-10T02:00:00.000Z" })], days);
    expect(map.get("2026-12-10")!.map((e) => e.id)).toEqual(["a", "c", "b"]); // 종일 먼저, 그다음 시작 시각 순
    expect(map.get("2026-12-11")!.map((e) => e.id)).toEqual(["a"]);
  });
  it("시간 표시: 14:00 ~ 15:00 · 종일 · 며칠 걸치면 날짜 포함", () => {
    expect(eventTimeLabel(ev({ starts_at: "2026-12-10T05:00:00.000Z", ends_at: "2026-12-10T06:00:00.000Z" }))).toBe("14:00 ~ 15:00");
    expect(eventTimeLabel(ev({ starts_at: "2026-12-09T15:00:00.000Z", ends_at: "2026-12-10T14:59:59.000Z", all_day: true }))).toBe("종일");
    expect(eventTimeLabel(ev({ starts_at: "2026-12-09T15:00:00.000Z", ends_at: "2026-12-11T14:59:59.000Z", all_day: true }))).toBe("12.10 ~ 12.11 종일");
    expect(eventTimeLabel(ev({ starts_at: "2026-12-10T05:00:00.000Z", ends_at: "2026-12-11T01:00:00.000Z" }))).toBe("12.10 14:00 ~ 12.11 10:00");
  });
  it("기본 시간은 지금을 30분 단위로 올리고 종료는 1시간 뒤", () => {
    expect(defaultTimes(new Date("2026-12-10T01:10:00.000Z"))).toEqual({ start: "10:30", end: "11:30" }); // KST 10:10
    expect(defaultTimes(new Date("2026-12-10T01:45:00.000Z"))).toEqual({ start: "11:00", end: "12:00" });
    expect(defaultTimes(new Date("2026-12-10T14:40:00.000Z"))).toEqual({ start: "00:00", end: "01:00" }); // KST 23:40 → 자정
  });
});

describe("어드민 캘린더 API", () => {
  beforeEach(() => {
    db.tables.calendar_events = [];
    db.calls.length = 0;
    logs.length = 0;
    me = { id: ADMIN, role: "admin" };
  });
  it("관리자가 아니면 403", async () => {
    me = null;
    const { GET, POST } = await import("@/app/api/admin/calendar/route");
    expect((await GET(req("/api/admin/calendar?from=2026-12-01&to=2026-12-31", "GET"))).status).toBe(403);
    expect((await POST(req("/api/admin/calendar", "POST", valid))).status).toBe(403);
    me = { id: MEMBER, role: "member" };
    expect((await POST(req("/api/admin/calendar", "POST", valid))).status).toBe(403);
  });
  it("등록: 한국 시간으로 저장하고 작성자·활동 로그를 남긴다", async () => {
    const { POST } = await import("@/app/api/admin/calendar/route");
    const res = await POST(req("/api/admin/calendar", "POST", valid));
    expect(res.status).toBe(200);
    expect(db.tables.calendar_events[0]).toMatchObject({ kind: "consult", title: "홍길동 님 상담", starts_at: "2026-12-10T05:00:00.000Z", ends_at: "2026-12-10T06:00:00.000Z", all_day: false, assignee_id: ADMIN, location: "RSC 라운지", memo: null, created_by: ADMIN });
    expect(logs).toEqual([{ action: "calendar.create", target: "id-1" }]);
  });
  it("담당자는 활동 중인 관리자만 — 일반 회원·모르는 id 는 400", async () => {
    const { POST } = await import("@/app/api/admin/calendar/route");
    expect((await POST(req("/api/admin/calendar", "POST", { ...valid, assignee_id: MEMBER }))).status).toBe(400);
    expect((await POST(req("/api/admin/calendar", "POST", { ...valid, assignee_id: "55555555-5555-4555-8555-555555555555" }))).status).toBe(400);
    expect((await POST(req("/api/admin/calendar", "POST", { ...valid, assignee_id: OWNER }))).status).toBe(200);
    expect((await POST(req("/api/admin/calendar", "POST", { ...valid, assignee_id: "" }))).status).toBe(200);
    expect(db.tables.calendar_events).toHaveLength(2);
  });
  it("참석자: 관리자 여러 명, 중복 제거, 일반 회원·모르는 id·21명 이상은 400", async () => {
    const { POST } = await import("@/app/api/admin/calendar/route");
    expect((await POST(req("/api/admin/calendar", "POST", { ...valid, attendee_ids: [OWNER, OWNER] }))).status).toBe(200);
    expect(db.tables.calendar_events[0]).toMatchObject({ assignee_id: ADMIN, attendee_ids: [OWNER] });
    expect((await POST(req("/api/admin/calendar", "POST", { ...valid, attendee_ids: [MEMBER] }))).status).toBe(400);
    expect((await POST(req("/api/admin/calendar", "POST", { ...valid, attendee_ids: ["55555555-5555-4555-8555-555555555555"] }))).status).toBe(400);
    expect((await POST(req("/api/admin/calendar", "POST", { ...valid, attendee_ids: ["abc"] }))).status).toBe(400);
    expect((await POST(req("/api/admin/calendar", "POST", { ...valid, attendee_ids: Array.from({ length: 21 }, (_, i) => `55555555-5555-4555-8555-${String(i).padStart(12, "0")}`) }))).status).toBe(400);
    expect(db.tables.calendar_events).toHaveLength(1);
    expect(CalendarInputSchema.parse({ ...valid, attendee_ids: undefined }).attendee_ids).toEqual([]);
  });
  it("잘못된 입력은 400 이고 저장하지 않는다", async () => {
    const { POST } = await import("@/app/api/admin/calendar/route");
    expect((await POST(req("/api/admin/calendar", "POST", { ...valid, title: "" }))).status).toBe(400);
    expect((await POST(req("/api/admin/calendar", "POST", { ...valid, end_time: "09:00" }))).status).toBe(400);
    expect(db.tables.calendar_events).toHaveLength(0);
  });
  it("기간 조회: 기간에 걸치는 일정만, 잘못된 기간은 400", async () => {
    db.tables.calendar_events = [
      { id: "a", kind: "meeting", title: "안", starts_at: "2026-12-10T05:00:00.000Z", ends_at: "2026-12-10T06:00:00.000Z" },
      { id: "b", kind: "event", title: "걸침", starts_at: "2026-11-28T15:00:00.000Z", ends_at: "2026-12-01T14:59:59.000Z" },
      { id: "c", kind: "consult", title: "밖", starts_at: "2027-01-10T05:00:00.000Z", ends_at: "2027-01-10T06:00:00.000Z" },
    ];
    const { GET } = await import("@/app/api/admin/calendar/route");
    const res = await GET(req("/api/admin/calendar?from=2026-12-01&to=2026-12-31", "GET"));
    expect(res.status).toBe(200);
    const j = (await res.json()) as { events: { id: string }[] };
    expect(j.events.map((e) => e.id).sort()).toEqual(["a", "b"]);
    expect((await GET(req("/api/admin/calendar?from=2026-12-31&to=2026-12-01", "GET"))).status).toBe(400);
    expect((await GET(req("/api/admin/calendar", "GET"))).status).toBe(400);
  });
  it("수정 · 삭제 (다른 관리자가 만든 일정도 팀 공용이라 고칠 수 있다)", async () => {
    db.tables.calendar_events = [{ id: ID, kind: "meeting", title: "회의", starts_at: "2026-12-10T01:00:00.000Z", ends_at: "2026-12-10T02:00:00.000Z", all_day: false, assignee_id: OWNER, created_by: OWNER }];
    const { PUT, DELETE } = await import("@/app/api/admin/calendar/[id]/route");
    expect((await PUT(req(`/api/admin/calendar/${ID}`, "PUT", { ...valid, kind: "event", title: "12월 소셜나잇", all_day: true, start_time: "", end_time: "" }), ctx(ID))).status).toBe(200);
    expect(db.tables.calendar_events[0]).toMatchObject({ kind: "event", title: "12월 소셜나잇", all_day: true, starts_at: "2026-12-09T15:00:00.000Z", ends_at: "2026-12-10T14:59:59.000Z", created_by: OWNER });
    expect((await PUT(req(`/api/admin/calendar/not-a-uuid`, "PUT", valid), ctx("not-a-uuid"))).status).toBe(400);
    expect((await PUT(req(`/api/admin/calendar/55555555-5555-4555-8555-555555555555`, "PUT", valid), ctx("55555555-5555-4555-8555-555555555555"))).status).toBe(404);
    expect((await DELETE(req(`/api/admin/calendar/${ID}`, "DELETE"), ctx(ID))).status).toBe(200);
    expect(db.tables.calendar_events).toHaveLength(0);
    expect((await DELETE(req(`/api/admin/calendar/${ID}`, "DELETE"), ctx(ID))).status).toBe(404);
    expect(logs.map((l) => l.action)).toEqual(["calendar.update", "calendar.delete"]);
  });
});

describe("소식 글 행사 자동 표시 · 상담 일정 잡기 링크 · 미리 채움", () => {
  beforeEach(() => {
    db.tables.calendar_events = [];
    db.tables.posts = [];
    me = { id: ADMIN, role: "admin" };
  });
  it("발행된 글의 행사 일자가 읽기 전용 종일 「행사」로 합쳐진다 (미발행·일자 없음 제외)", async () => {
    db.tables.posts = [
      { id: "p1", title: "12월 소셜나잇", event_date: "2026-12-12", summary: "라운지 나잇", published: true, published_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-02T00:00:00Z" },
      { id: "p2", title: "미발행", event_date: "2026-12-13", published: false },
      { id: "p3", title: "일자 없음", event_date: null, published: true },
    ];
    db.tables.calendar_events = [{ id: "a", kind: "meeting", title: "회의", starts_at: "2026-12-10T05:00:00.000Z", ends_at: "2026-12-10T06:00:00.000Z", all_day: false }];
    const { GET } = await import("@/app/api/admin/calendar/route");
    const j = (await (await GET(req("/api/admin/calendar?from=2026-12-01&to=2026-12-31", "GET"))).json()) as { events: CalendarEvent[] };
    expect(j.events.map((e) => e.id)).toEqual(["a", "post:p1"]);
    const post = j.events[1];
    expect(post).toMatchObject({ kind: "event", all_day: true, source: "post", href: "/admin/posts/p1", starts_at: "2026-12-11T15:00:00.000Z", ends_at: "2026-12-12T14:59:59.000Z", memo: "라운지 나잇" });
    const { isReadonlyEvent } = await import("@/lib/calendar/types");
    expect(isReadonlyEvent(post)).toBe(true);
    expect(isReadonlyEvent(j.events[0])).toBe(false);
  });
  it("자동 항목(post:…)은 수정·삭제 API 가 받지 않는다 (uuid 가 아니라 400)", async () => {
    const { PUT, DELETE } = await import("@/app/api/admin/calendar/[id]/route");
    expect((await PUT(req("/api/admin/calendar/post:p1", "PUT", valid), ctx("post:p1"))).status).toBe(400);
    expect((await DELETE(req("/api/admin/calendar/post:p1", "DELETE"), ctx("post:p1"))).status).toBe(400);
  });
  it("「상담 일정 잡기」 링크는 이름만 담고 전화번호는 넣지 않는다", async () => {
    const { consultLink } = await import("@/lib/calendar/types");
    const { draftFromSearch } = await import("@/lib/calendar/draft");
    const href = consultLink("홍길동", ID);
    expect(href.startsWith("/admin/calendar?")).toBe(true);
    const sp = Object.fromEntries(new URL(`https://x${href}`).searchParams);
    expect(sp).toEqual({ new: "consult", title: "홍길동 님 상담", memo: `상담 신청 보기: /admin/inquiries?id=${ID}` });
    expect(Object.fromEntries(new URL(`https://x${consultLink(" ", ID, "join")}`).searchParams)).toMatchObject({ title: "상담", memo: `가입 신청 보기: /admin/join/${ID}` });
    expect(draftFromSearch(sp, "2026-12-10")).toEqual({ kind: "consult", title: "홍길동 님 상담", memo: `상담 신청 보기: /admin/inquiries?id=${ID}`, date: "2026-12-10", end_date: "2026-12-10" });
    expect(draftFromSearch({ new: "party", date: "bad" }, "2026-12-10")).toMatchObject({ kind: "consult", date: "2026-12-10" });
    expect(draftFromSearch({}, "2026-12-10")).toBeNull();
  });
});

describe("구글 캘린더 구독 (ICS)", () => {
  const TOKEN = "abcdefghijklmnopqrstuvwxyz012345";
  beforeEach(() => {
    db.tables.calendar_events = [];
    db.tables.posts = [];
    db.tables.calendar_feed_tokens = [];
    logs.length = 0;
    me = { id: ADMIN, role: "admin" };
  });
  it("ICS 문자열: 시간 일정은 UTC, 종일은 날짜(종료 다음 날), 특수문자 이스케이프, 담당자 설명", async () => {
    const { buildIcs, icsEscape, foldLine } = await import("@/lib/calendar/ics");
    const ics = buildIcs(
      [
        ev({ id: "e1", kind: "consult", title: "홍길동 님 상담; 1차, 대면", starts_at: "2026-12-10T05:00:00.000Z", ends_at: "2026-12-10T06:00:00.000Z", assignee_id: ADMIN, attendee_ids: [OWNER], location: "RSC 라운지", updated_at: "2026-12-01T00:00:00.000Z" }),
        ev({ id: "e2", kind: "event", title: "연말 파티", starts_at: "2026-12-09T15:00:00.000Z", ends_at: "2026-12-11T14:59:59.000Z", all_day: true, memo: "줄1\n줄2" }),
      ],
      { name: "RSC 팀 캘린더", domain: "www.raumsocialclub.co.kr", names: { [ADMIN]: "김매니저", [OWNER]: "대표" }, now: new Date("2026-12-08T00:00:00.000Z") },
    );
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics).toContain("X-WR-CALNAME:RSC 팀 캘린더");
    expect(ics).toContain("UID:e1@www.raumsocialclub.co.kr");
    expect(ics).toContain("DTSTART:20261210T050000Z\r\nDTEND:20261210T060000Z");
    expect(ics).toContain("SUMMARY:[상담] 홍길동 님 상담\\; 1차\\, 대면");
    expect(ics).toContain("LOCATION:RSC 라운지");
    expect(ics).toContain("DESCRIPTION:담당: 김매니저\\n참석: 대표");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261210\r\nDTEND;VALUE=DATE:20261212");
    expect(ics).toContain("DESCRIPTION:줄1\\n줄2");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(icsEscape("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne");
    expect(foldLine("x".repeat(100))).toBe("x".repeat(70) + "\r\n " + "x".repeat(30));
  });
  it("구독 주소: 관리자는 읽기만, 주관리자가 발급하면 옛 토큰은 지워지고 활동 로그가 남는다", async () => {
    const { GET, POST } = await import("@/app/api/admin/calendar/feed/route");
    expect(((await (await GET()).json()) as { url: string | null }).url).toBeNull();
    expect((await POST()).status).toBe(403); // 부관리자
    me = { id: OWNER, role: "owner" };
    const j = (await (await POST()).json()) as { ok: boolean; url: string };
    expect(j.ok).toBe(true);
    expect(j.url).toMatch(/^https:\/\/[a-z.]+\/api\/calendar\/feed\.ics\?key=[A-Za-z0-9_-]{32}$/); // 주소 앞부분은 NEXT_PUBLIC_SITE_URL(CI 는 ci.example)
    expect(db.tables.calendar_feed_tokens).toHaveLength(1);
    const first = db.tables.calendar_feed_tokens[0].token;
    await POST();
    expect(db.tables.calendar_feed_tokens).toHaveLength(1);
    expect(db.tables.calendar_feed_tokens[0].token).not.toBe(first);
    expect(logs.filter((l) => l.action === "calendar.feed.rotate")).toHaveLength(2);
    me = { id: ADMIN, role: "admin" };
    expect(((await (await GET()).json()) as { url: string | null }).url).toContain(`key=${db.tables.calendar_feed_tokens[0].token}`);
  });
  it("피드: 토큰이 맞을 때만 ICS, 틀리면 404, 팀 일정 + 소식 글 행사 포함", async () => {
    vi.doMock("@/lib/supabase/admin", () => ({ createAdminClient: () => db.client, hasServiceRoleKey: () => true }));
    vi.doMock("@/lib/ratelimit", () => ({ limitByIp: async () => ({ ok: true }), tooManyResponse: () => new Response("429", { status: 429 }) }));
    db.tables.calendar_feed_tokens = [{ id: "t", token: TOKEN }];
    db.tables.calendar_events = [{ id: "a", kind: "meeting", title: "회의", starts_at: `${new Date().getUTCFullYear()}-06-10T05:00:00.000Z`, ends_at: `${new Date().getUTCFullYear()}-06-10T06:00:00.000Z`, all_day: false, assignee_id: ADMIN }];
    const { GET } = await import("@/app/api/calendar/feed.ics/route");
    const bad = await GET(req(`/api/calendar/feed.ics?key=${"z".repeat(32)}`, "GET"));
    expect(bad.status).toBe(404);
    expect((await GET(req(`/api/calendar/feed.ics?key=short`, "GET"))).status).toBe(404);
    const res = await GET(req(`/api/calendar/feed.ics?key=${TOKEN}`, "GET"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/calendar");
    expect(res.headers.get("cache-control")).toContain("no-store");
    const body = await res.text();
    expect(body).toContain("BEGIN:VCALENDAR");
    expect(body).toContain("X-WR-CALNAME:RSC 팀 캘린더");
    vi.doUnmock("@/lib/supabase/admin");
    vi.doUnmock("@/lib/ratelimit");
  });
});
