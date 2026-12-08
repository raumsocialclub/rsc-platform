"use client";

import { useEffect, useMemo, useState } from "react";
import { BTN_PRIMARY, BTN_SECONDARY, CARD, FIELD, PageTitle } from "./ui";
import { DOW_KO, defaultTimes, dowOf, eventTimeLabel, fmtDateKo, groupByDay, monthGrid, monthRange, shiftMonth, weekOf, addDays, ymOf, type YM } from "@/lib/calendar/grid";
import { CALENDAR_KINDS, CALENDAR_KIND_META, isReadonlyEvent, type CalendarEvent, type CalendarForm, type CalendarKind, type Teammate } from "@/lib/calendar/types";
import { fromKstIso } from "@/lib/programs/format";

type View = "month" | "week";
type Modal = { mode: "create"; form: CalendarForm } | { mode: "edit"; id: string; form: CalendarForm };
type Props = { initialEvents: CalendarEvent[]; initialRange: { from: string; to: string }; teammates: Teammate[]; meId: string; today: string; isOwner: boolean; feedUrl: string | null; initialDraft?: Partial<CalendarForm> | null };

const LABEL = "grid gap-[6px] text-[13px] text-labelAlt";
const MUTED = "text-[rgba(55,56,60,.61)]";
const TOOL_BTN = "inline-flex items-center justify-center h-[36px] px-[12px] rounded-ds-sm border border-lineNeutral bg-white text-[13px] font-semibold text-labelNeutral cursor-pointer hover:border-primary hover:text-primary transition-colors disabled:opacity-50";

function emptyForm(date: string, meId: string): CalendarForm {
  const t = defaultTimes();
  return { kind: "meeting", title: "", date, end_date: date, all_day: false, start_time: t.start, end_time: t.end, assignee_id: meId, attendee_ids: [], location: "", memo: "" };
}
function toForm(e: CalendarEvent): CalendarForm {
  const s = fromKstIso(e.starts_at), en = fromKstIso(e.ends_at);
  return { kind: e.kind, title: e.title, date: s.date, end_date: en.date, all_day: e.all_day, start_time: e.all_day ? "10:00" : s.time, end_time: e.all_day ? "11:00" : en.time, assignee_id: e.assignee_id ?? "", attendee_ids: e.attendee_ids ?? [], location: e.location ?? "", memo: e.memo ?? "" };
}

/**
 * 팀 캘린더 화면 (M31): 월/주 보기 · 종류·담당자 필터 · 날짜를 누르면 그 날 일정 목록 · 일정 등록/수정/삭제 모달.
 * 데이터는 보이는 기간만 /api/admin/calendar 로 읽고, 저장 뒤 같은 기간을 다시 읽는다.
 */
export function CalendarView({ initialEvents, initialRange, teammates, meId, today, isOwner, feedUrl, initialDraft = null }: Props) {
  const [view, setView] = useState<View>("month");
  const [cursor, setCursor] = useState(initialDraft?.date ?? today);          // 기준 날짜 (월 보기는 이 날의 달, 주 보기는 이 날의 주)
  const [selected, setSelected] = useState(initialDraft?.date ?? today);      // 아래 패널에 보여줄 날
  const [events, setEvents] = useState<CalendarEvent[]>(initialEvents);
  const [loadedRange, setLoadedRange] = useState(initialRange);
  const [loading, setLoading] = useState(false);
  const [kinds, setKinds] = useState<Set<CalendarKind>>(new Set(CALENDAR_KINDS));
  const [who, setWho] = useState("");                   // "" 전체 · 담당자 id · "none" 담당자 없음
  // 「상담 일정 잡기」 링크로 들어오면 등록 창을 바로 연다 (이름 · 메모만 미리 채움)
  const [modal, setModal] = useState<Modal | null>(() => (initialDraft ? { mode: "create", form: { ...emptyForm(initialDraft.date ?? today, meId), ...initialDraft } } : null));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feed, setFeed] = useState<{ open: boolean; url: string | null; busy: boolean; copied: boolean; err: string | null }>({ open: false, url: feedUrl, busy: false, copied: false, err: null });

  const ym: YM = ymOf(cursor);
  const days = useMemo(() => (view === "month" ? monthGrid(ym) : weekOf(cursor)), [view, ym.y, ym.m, cursor]); // eslint-disable-line react-hooks/exhaustive-deps
  const range = useMemo(() => (view === "month" ? monthRange(ym) : { from: days[0], to: days[6] }), [view, ym.y, ym.m, days]); // eslint-disable-line react-hooks/exhaustive-deps
  const nameOf = useMemo(() => Object.fromEntries(teammates.map((t) => [t.id, t.name])) as Record<string, string>, [teammates]);

  const reload = async (r = range) => {
    setLoading(true); setErr(null);
    try {
      const res = await fetch(`/api/admin/calendar?from=${r.from}&to=${r.to}`, { cache: "no-store" });
      const j = (await res.json().catch(() => null)) as { ok?: boolean; events?: CalendarEvent[]; message?: string } | null;
      if (!j?.ok || !j.events) throw new Error(j?.message ?? "일정을 불러오지 못했습니다.");
      setEvents(j.events); setLoadedRange(r);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "일정을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };
  /** 보이는 기간이 불러온 기간 밖이면 다시 읽는다 (이동·보기 전환 때 호출) */
  const ensureLoaded = (v: View, c: string) => {
    const r = v === "month" ? monthRange(ymOf(c)) : (() => { const w = weekOf(c); return { from: w[0], to: w[6] }; })();
    if (r.from < loadedRange.from || r.to > loadedRange.to) void reload(r);
  };

  // 팀원 필터: 담당자이거나 참석자인 일정
  const visible = useMemo(() => events.filter((e) => kinds.has(e.kind) && (who === "" || (who === "none" ? !e.assignee_id && (e.attendee_ids ?? []).length === 0 : e.assignee_id === who || (e.attendee_ids ?? []).includes(who)))), [events, kinds, who]);
  const byDay = useMemo(() => groupByDay(visible, days), [visible, days]);
  const monthCount = useMemo(() => {
    const { from, to } = view === "month" ? { from: `${ym.y}-${String(ym.m).padStart(2, "0")}-01`, to: addDays(`${ym.y}-${String(ym.m).padStart(2, "0")}-01`, 31) } : range;
    return visible.filter((e) => { const d = fromKstIso(e.starts_at).date; return d >= from && (view === "month" ? d.slice(0, 7) === from.slice(0, 7) : d <= to); }).length;
  }, [visible, view, ym.y, ym.m, range]);

  const go = (n: number) => {
    const next = view === "month" ? (() => { const s = shiftMonth(ym, n); return `${s.y}-${String(s.m).padStart(2, "0")}-01`; })() : addDays(cursor, n * 7);
    setCursor(next); setSelected(next); ensureLoaded(view, next);
  };
  const goToday = () => { setCursor(today); setSelected(today); ensureLoaded(view, today); };
  const changeView = (v: View) => { setView(v); ensureLoaded(v, cursor); };
  const toggleKind = (k: CalendarKind) => setKinds((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const openCreate = (date = selected) => { setErr(null); setModal({ mode: "create", form: emptyForm(date, meId) }); };
  const openEdit = (e: CalendarEvent) => {
    if (isReadonlyEvent(e)) { if (e.href) window.location.href = e.href; return; } // 소식 글 행사는 글 편집으로
    setErr(null); setModal({ mode: "edit", id: e.id, form: toForm(e) });
  };
  const rotateFeed = async () => {
    if (feed.url && !confirm("구독 링크를 새로 만들면 지금 쓰는 링크는 바로 막히고, 팀원 모두 구글 캘린더에 새 링크로 다시 등록해야 합니다. 계속할까요?")) return;
    setFeed((f) => ({ ...f, busy: true, err: null }));
    try {
      const res = await fetch("/api/admin/calendar/feed", { method: "POST" });
      const j = (await res.json().catch(() => null)) as { ok?: boolean; url?: string; message?: string } | null;
      if (!j?.ok || !j.url) throw new Error(j?.message ?? "링크를 만들지 못했습니다.");
      setFeed((f) => ({ ...f, url: j.url!, busy: false, copied: false }));
    } catch (e) {
      setFeed((f) => ({ ...f, busy: false, err: e instanceof Error ? e.message : "링크를 만들지 못했습니다." }));
    }
  };
  const copyFeed = async () => {
    if (!feed.url) return;
    try { await navigator.clipboard.writeText(feed.url); setFeed((f) => ({ ...f, copied: true })); } catch { setFeed((f) => ({ ...f, err: "복사하지 못했습니다. 주소를 직접 선택해 복사해 주세요." })); }
  };

  const save = async () => {
    if (!modal) return;
    setBusy(true); setErr(null);
    try {
      const res = await fetch(modal.mode === "edit" ? `/api/admin/calendar/${modal.id}` : "/api/admin/calendar", { method: modal.mode === "edit" ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(modal.form) });
      const j = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
      if (!j?.ok) throw new Error(j?.message ?? "저장하지 못했습니다.");
      setSelected(modal.form.date);
      if (modal.form.date.slice(0, 7) !== cursor.slice(0, 7) && view === "month") setCursor(modal.form.date);
      setModal(null);
      await reload(range.from <= modal.form.date && modal.form.date <= range.to ? range : monthRange(ymOf(modal.form.date)));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "저장하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!modal || modal.mode !== "edit") return;
    if (!confirm(`「${modal.form.title}」 일정을 삭제할까요? 팀원 모두의 캘린더에서 사라집니다.`)) return;
    setBusy(true); setErr(null);
    try {
      const res = await fetch(`/api/admin/calendar/${modal.id}`, { method: "DELETE" });
      const j = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
      if (!j?.ok) throw new Error(j?.message ?? "삭제하지 못했습니다.");
      setModal(null);
      await reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "삭제하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const title = view === "month" ? `${ym.y}년 ${ym.m}월` : `${fmtDateKo(days[0]).slice(0, 10)} ~ ${fmtDateKo(days[6]).slice(0, 10)}`;
  const selectedEvents = byDay.get(selected) ?? visible.filter((e) => fromKstIso(e.starts_at).date <= selected && fromKstIso(e.ends_at).date >= selected);

  return (
    <>
      <PageTitle overline="TEAM CALENDAR" title="팀 캘린더" aside={<span className={`text-[16px] ${MUTED}`}>{view === "month" ? "이번 달" : "이번 주"} {monthCount}건</span>}>
        <div className="flex gap-[8px]">
          <button type="button" onClick={() => setFeed((f) => ({ ...f, open: true, err: null, copied: false }))} className={BTN_SECONDARY}>구글 캘린더 구독</button>
          <button type="button" onClick={() => openCreate()} className={BTN_PRIMARY}>+ 일정 등록</button>
        </div>
      </PageTitle>
      <div className={`text-[13px] ${MUTED} mb-[12px]`}>팀원 모두가 같은 달력을 봅니다. 날짜를 누르면 아래에 그 날 일정이 보이고, 일정을 누르면 수정할 수 있습니다. 소식 게시판에 행사 일자를 적은 글은 「행사」로 자동 표시되며(누르면 글 편집으로 이동), 고객 상담 일정에는 전화번호 같은 개인정보 대신 이름만 적어 주세요.</div>

      <div className={`${CARD} p-[14px] mb-[16px] flex flex-wrap items-center gap-[10px]`}>
        <div className="flex items-center gap-[6px]">
          <button type="button" onClick={() => go(-1)} className={TOOL_BTN} aria-label="이전">‹</button>
          <button type="button" onClick={goToday} className={TOOL_BTN}>오늘</button>
          <button type="button" onClick={() => go(1)} className={TOOL_BTN} aria-label="다음">›</button>
        </div>
        <b className="text-[17px] text-label min-w-[120px]">{title}</b>
        <div className="flex items-center gap-[4px] ml-auto">
          {(["month", "week"] as View[]).map((v) => (
            <button key={v} type="button" onClick={() => changeView(v)} className={`${TOOL_BTN} ${view === v ? "!bg-primary !border-primary !text-white" : ""}`}>{v === "month" ? "월" : "주"}</button>
          ))}
        </div>
        <div className="flex items-center gap-[6px]">
          {CALENDAR_KINDS.map((k) => {
            const m = CALENDAR_KIND_META[k]; const on = kinds.has(k);
            return (
              <button key={k} type="button" onClick={() => toggleKind(k)} aria-pressed={on} className="inline-flex items-center gap-[6px] h-[32px] px-[10px] rounded-pill border text-[13px] font-semibold cursor-pointer transition-colors" style={on ? { background: m.bg, borderColor: m.color, color: m.color } : { background: "#fff", borderColor: "rgba(112,115,124,.22)", color: "rgba(55,56,60,.5)" }}>
                <span className="w-[8px] h-[8px] rounded-full" style={{ background: on ? m.dot : "rgba(112,115,124,.3)" }} />{m.label}
              </button>
            );
          })}
        </div>
        <select value={who} onChange={(e) => setWho(e.target.value)} className={`${FIELD} !w-auto !min-h-[36px] !py-[4px]`} aria-label="팀원 필터 (담당 또는 참석)">
          <option value="">팀원 전체</option>
          {teammates.map((t) => <option key={t.id} value={t.id}>{t.name}{t.id === meId ? " (나)" : ""}</option>)}
          <option value="none">담당 · 참석 없음</option>
        </select>
      </div>

      {err && !modal && <div className="mb-[12px] text-[13px] text-negativeFg">{err}</div>}

      <div className={`${CARD} overflow-hidden ${loading ? "opacity-60" : ""}`}>
        <div className="grid grid-cols-7 border-b border-lineAlt bg-sand">
          {DOW_KO.map((d, i) => <div key={d} className={`py-[8px] text-center text-[12px] font-semibold ${i === 0 ? "text-negativeFg" : i === 6 ? "text-primary" : "text-labelAlt"}`}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d, i) => {
            const list = byDay.get(d) ?? [];
            const inMonth = view === "week" || d.slice(0, 7) === `${ym.y}-${String(ym.m).padStart(2, "0")}`;
            const isToday = d === today, isSel = d === selected, dow = dowOf(d);
            const max = view === "week" ? 20 : 3;
            return (
              <div key={d} role="button" tabIndex={0} onClick={() => setSelected(d)} onDoubleClick={() => openCreate(d)} onKeyDown={(e) => { if (e.key === "Enter") setSelected(d); }}
                className={`relative border-b border-lineAlt p-[6px] cursor-pointer transition-colors hover:bg-[rgba(0,102,255,.03)] ${i % 7 !== 6 ? "border-r" : ""} ${view === "week" ? "min-h-[260px]" : "min-h-[96px] md:min-h-[118px]"} ${isSel ? "bg-[rgba(0,102,255,.05)]" : ""} ${inMonth ? "" : "bg-[rgba(112,115,124,.04)]"}`}>
                <div className="flex items-center justify-between mb-[4px]">
                  <span className={`inline-flex items-center justify-center w-[24px] h-[24px] rounded-full text-[12px] font-semibold ${isToday ? "bg-primary text-white" : inMonth ? (dow === 0 ? "text-negativeFg" : dow === 6 ? "text-primary" : "text-label") : "text-labelAssist"}`}>{Number(d.slice(8, 10))}</span>
                  {list.length > 0 && <span className={`text-[11px] ${MUTED}`}>{list.length}</span>}
                </div>
                <div className="grid gap-[3px]">
                  {list.slice(0, max).map((e) => {
                    const m = CALENDAR_KIND_META[e.kind];
                    return (
                      <button key={e.id} type="button" onClick={(ev) => { ev.stopPropagation(); openEdit(e); }} title={`${m.label} · ${eventTimeLabel(e)} · ${e.title}${e.assignee_id ? ` · ${nameOf[e.assignee_id] ?? "담당자"}` : ""}`}
                        className={`w-full text-left border-0 rounded-[4px] text-[11px] leading-[1.35] cursor-pointer truncate hover:brightness-95 ${view === "month" ? "px-[4px] py-[2px] sm:px-[6px] sm:py-[3px]" : "px-[6px] py-[3px]"}`} style={{ background: m.bg, color: m.color }}>
                        {/* 좁은 화면의 월 보기는 글자 대신 점만 */}
                        {view === "month" && <span className="sm:hidden inline-block w-[6px] h-[6px] rounded-full align-middle" style={{ background: m.dot }} />}
                        <span className={view === "month" ? "hidden sm:inline" : ""}>
                          {!e.all_day && <span className="font-semibold mr-[4px]">{eventTimeLabel(e).slice(0, 5)}</span>}
                          <span className="font-medium">{isReadonlyEvent(e) ? "📰 " : ""}{e.title}</span>
                        </span>
                        {view === "week" && (e.assignee_id || (e.attendee_ids ?? []).length > 0) && <span className="block text-[10px] opacity-80">{[e.assignee_id ? nameOf[e.assignee_id] ?? "담당자" : "", (e.attendee_ids ?? []).length ? `+${e.attendee_ids.length}명` : ""].filter(Boolean).join(" ")}</span>}
                      </button>
                    );
                  })}
                  {list.length > max && <button type="button" onClick={(ev) => { ev.stopPropagation(); setSelected(d); }} className={`bg-transparent border-0 p-0 text-left text-[11px] ${MUTED} cursor-pointer hover:text-primary`}>+{list.length - max}개 더</button>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className={`${CARD} mt-[16px]`}>
        <div className="flex items-center justify-between gap-[10px] px-[16px] py-[12px] border-b border-lineAlt">
          <b className="text-[14px] text-label">{fmtDateKo(selected)}{selected === today ? " · 오늘" : ""}</b>
          <button type="button" onClick={() => openCreate(selected)} className={`${BTN_SECONDARY} !h-[32px] !px-[12px] !text-[13px]`}>+ 이 날에 일정 추가</button>
        </div>
        {selectedEvents.length === 0 ? (
          <div className={`px-[16px] py-[24px] text-[13px] ${MUTED}`}>이 날에는 일정이 없습니다.</div>
        ) : (
          <ul className="m-0 p-0 list-none divide-y divide-lineAlt">
            {selectedEvents.map((e) => {
              const m = CALENDAR_KIND_META[e.kind];
              return (
                <li key={e.id}>
                  <button type="button" onClick={() => openEdit(e)} className="w-full text-left bg-transparent border-0 px-[16px] py-[12px] grid grid-cols-[96px_minmax(0,1fr)] gap-[12px] items-start cursor-pointer hover:bg-[rgba(112,115,124,.05)]">
                    <div className="text-[13px] font-semibold text-label">{eventTimeLabel(e)}</div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-[8px] flex-wrap">
                        <span className="inline-flex items-center h-[20px] px-[7px] rounded-ds-sm text-[11px] font-semibold" style={{ background: m.bg, color: m.color }}>{m.label}</span>
                        <b className="text-[14px] text-label">{e.title}</b>
                      </div>
                      <div className={`text-[12px] ${MUTED} mt-[4px]`}>
                        {isReadonlyEvent(e) ? "소식 게시판의 행사 일자 · 누르면 글 편집으로 이동" : `담당 ${e.assignee_id ? nameOf[e.assignee_id] ?? "탈퇴한 관리자" : "없음"}${(e.attendee_ids ?? []).length ? ` · 참석 ${e.attendee_ids.map((id) => nameOf[id] ?? "탈퇴한 관리자").join(", ")}` : ""}${e.location ? ` · ${e.location}` : ""}`}
                      </div>
                      {e.memo && <div className="text-[13px] text-labelNeutral mt-[6px] whitespace-pre-wrap">{e.memo}</div>}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {feed.open && (
        <div className="fixed inset-0 z-50 bg-[rgba(23,23,25,.45)] flex items-end md:items-center justify-center p-0 md:p-[20px]" onClick={() => setFeed((f) => ({ ...f, open: false }))}>
          <div role="dialog" aria-modal="true" aria-label="구글 캘린더 구독" onClick={(e) => e.stopPropagation()} className="bg-white w-full md:max-w-[560px] rounded-t-ds md:rounded-ds p-[22px] grid gap-[14px]">
            <div className="flex items-center justify-between"><b className="text-[16px] text-label">구글 캘린더에서 구독하기</b><button type="button" onClick={() => setFeed((f) => ({ ...f, open: false }))} className={`bg-transparent border-0 p-0 text-[13px] ${MUTED} cursor-pointer hover:text-label`}>닫기</button></div>
            <p className={`m-0 text-[13px] leading-[1.7] ${MUTED}`}>아래 주소를 구글 캘린더에 등록하면 팀 캘린더의 일정이 각자의 구글 캘린더에도 보입니다(한 시간 안에 갱신, 읽기 전용). 이 주소를 아는 사람은 로그인 없이 일정 제목을 볼 수 있으니 팀원 외에는 공유하지 마세요.</p>
            {feed.url ? (
              <>
                <div className="flex gap-[8px]">
                  <input readOnly value={feed.url} onFocus={(e) => e.currentTarget.select()} className={`${FIELD} font-mono text-[12px]`} aria-label="구독 주소" />
                  <button type="button" onClick={copyFeed} className={`${BTN_SECONDARY} flex-none`}>{feed.copied ? "복사됨" : "복사"}</button>
                </div>
                <ol className={`m-0 pl-[18px] text-[13px] leading-[1.8] ${MUTED}`}>
                  <li>컴퓨터에서 구글 캘린더를 열고 왼쪽 「다른 캘린더」 옆 「+」를 누릅니다.</li>
                  <li>「URL로 추가」를 고르고 위 주소를 붙여 넣은 뒤 「캘린더 추가」를 누릅니다.</li>
                  <li>휴대폰 구글 캘린더 앱에도 같은 계정이면 자동으로 보입니다. 아이폰 기본 캘린더는 설정 → 캘린더 → 계정 추가 → 기타 → 구독 캘린더 추가에 같은 주소를 넣습니다.</li>
                </ol>
              </>
            ) : (
              <div className={`text-[13px] ${MUTED}`}>아직 구독 주소가 없습니다. {isOwner ? "아래 버튼으로 만들 수 있습니다." : "주관리자가 만들면 여기에 표시됩니다."}</div>
            )}
            {feed.err && <div className="text-[13px] text-negativeFg">{feed.err}</div>}
            {isOwner && (
              <div className="flex items-center justify-between gap-[8px] flex-wrap border-t border-lineAlt pt-[12px]">
                <span className={`text-[12px] ${MUTED}`}>{feed.url ? "링크가 외부에 알려졌다면 새로 만들어 옛 링크를 막으세요." : "주관리자만 만들 수 있습니다."}</span>
                <button type="button" onClick={rotateFeed} disabled={feed.busy} className={BTN_SECONDARY}>{feed.busy ? "만드는 중…" : feed.url ? "새 링크로 바꾸기" : "구독 링크 만들기"}</button>
              </div>
            )}
          </div>
        </div>
      )}

      {modal && (
        <EventModal modal={modal} teammates={teammates} meId={meId} busy={busy} err={err}
          onChange={(f) => setModal({ ...modal, form: f })} onClose={() => { setModal(null); setErr(null); }} onSave={save} onDelete={modal.mode === "edit" ? remove : undefined} />
      )}
    </>
  );
}

function EventModal({ modal, teammates, meId, busy, err, onChange, onClose, onSave, onDelete }: { modal: Modal; teammates: Teammate[]; meId: string; busy: boolean; err: string | null; onChange: (f: CalendarForm) => void; onClose: () => void; onSave: () => void; onDelete?: () => void }) {
  const f = modal.form;
  const set = <K extends keyof CalendarForm>(k: K, v: CalendarForm[K]) => onChange({ ...f, [k]: v });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 bg-[rgba(23,23,25,.45)] flex items-end md:items-center justify-center p-0 md:p-[20px]" onClick={onClose}>
      <form role="dialog" aria-modal="true" aria-label={modal.mode === "edit" ? "일정 수정" : "일정 등록"} onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); onSave(); }}
        className="bg-white w-full md:max-w-[560px] max-h-[92vh] overflow-y-auto rounded-t-ds md:rounded-ds p-[22px] grid gap-[16px]">
        <div className="flex items-center justify-between">
          <b className="text-[16px] text-label">{modal.mode === "edit" ? "일정 수정" : "일정 등록"}</b>
          <button type="button" onClick={onClose} className={`bg-transparent border-0 p-0 text-[13px] ${MUTED} cursor-pointer hover:text-label`}>닫기</button>
        </div>

        <div className="flex gap-[8px]">
          {CALENDAR_KINDS.map((k) => {
            const m = CALENDAR_KIND_META[k]; const on = f.kind === k;
            return <button key={k} type="button" onClick={() => set("kind", k)} aria-pressed={on} className="flex-1 h-[40px] rounded-ds-sm border text-[14px] font-semibold cursor-pointer transition-colors" style={on ? { background: m.bg, borderColor: m.color, color: m.color } : { background: "#fff", borderColor: "rgba(112,115,124,.22)", color: "rgba(55,56,60,.61)" }}>{m.label}</button>;
          })}
        </div>

        <label className={LABEL}>제목<input className={FIELD} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder={f.kind === "consult" ? "예: 홍길동 님 상담" : f.kind === "event" ? "예: 12월 소셜나잇" : "예: 주간 운영 회의"} maxLength={100} autoFocus required /></label>

        <label className="flex items-center gap-[8px] text-[14px] text-label cursor-pointer"><input type="checkbox" checked={f.all_day} onChange={(e) => set("all_day", e.target.checked)} />종일</label>
        <div className="grid grid-cols-2 gap-[10px]">
          <label className={LABEL}>시작일<input type="date" className={FIELD} value={f.date} onChange={(e) => { const d = e.target.value; onChange({ ...f, date: d, end_date: f.end_date < d ? d : f.end_date }); }} required /></label>
          {!f.all_day && <label className={LABEL}>시작 시간<input type="time" className={FIELD} value={f.start_time} onChange={(e) => set("start_time", e.target.value)} required /></label>}
          <label className={LABEL}>종료일<input type="date" className={FIELD} value={f.end_date} min={f.date} onChange={(e) => set("end_date", e.target.value)} /></label>
          {!f.all_day && <label className={LABEL}>종료 시간<input type="time" className={FIELD} value={f.end_time} onChange={(e) => set("end_time", e.target.value)} required /></label>}
        </div>

        <label className={LABEL}>담당자
          <select className={FIELD} value={f.assignee_id} onChange={(e) => onChange({ ...f, assignee_id: e.target.value, attendee_ids: f.attendee_ids.filter((x) => x !== e.target.value) })}>
            <option value="">담당자 없음</option>
            {teammates.map((t) => <option key={t.id} value={t.id}>{t.name}{t.id === meId ? " (나)" : ""}</option>)}
          </select>
        </label>
        <div className={LABEL}>
          <span>참석자 <span className="text-[12px]">· 함께하는 팀원을 누르면 추가됩니다{f.attendee_ids.length ? ` (${f.attendee_ids.length}명)` : ""}</span></span>
          <div className="flex flex-wrap gap-[6px]">
            {teammates.filter((t) => t.id !== f.assignee_id).map((t) => {
              const on = f.attendee_ids.includes(t.id);
              return (
                <button key={t.id} type="button" aria-pressed={on} onClick={() => set("attendee_ids", on ? f.attendee_ids.filter((x) => x !== t.id) : [...f.attendee_ids, t.id])}
                  className={`inline-flex items-center gap-[6px] h-[32px] px-[12px] rounded-pill border text-[13px] font-medium cursor-pointer transition-colors ${on ? "border-primary bg-[rgba(0,102,255,.08)] text-primary" : "border-lineNeutral bg-white text-labelNeutral hover:border-primary hover:text-primary"}`}>
                  {on ? "✓ " : "+ "}{t.name}{t.id === meId ? " (나)" : ""}
                </button>
              );
            })}
            {teammates.filter((t) => t.id !== f.assignee_id).length === 0 && <span className="text-[12px]">추가할 다른 팀원이 없습니다.</span>}
          </div>
        </div>
        <label className={LABEL}>장소 · 링크<input className={FIELD} value={f.location} onChange={(e) => set("location", e.target.value)} placeholder="예: RSC 라운지 / 전화 / 줌 링크" maxLength={200} /></label>
        <label className={LABEL}>메모<textarea className={`${FIELD} min-h-[84px] resize-y`} value={f.memo} onChange={(e) => set("memo", e.target.value)} placeholder="팀원이 알아야 할 내용. 고객 전화번호 등 개인정보는 적지 않습니다." maxLength={2000} /></label>

        {err && <div className="text-[13px] text-negativeFg">{err}</div>}
        <div className="flex items-center gap-[8px] justify-end">
          {onDelete && <button type="button" onClick={onDelete} disabled={busy} className={`${BTN_SECONDARY} mr-auto !text-negativeFg`}>삭제</button>}
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>취소</button>
          <button type="submit" disabled={busy} className={BTN_PRIMARY}>{busy ? "저장 중…" : "저장"}</button>
        </div>
      </form>
    </div>
  );
}
