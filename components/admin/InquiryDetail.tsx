"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BTN_PRIMARY, BTN_SECONDARY, FIELD } from "./ui";
import { IssuedCodeBox } from "./IssuedCodeBox";
import { INQUIRY_STATUS, badgeStyle, fmtDate } from "@/lib/admin/format";
import { consultLink } from "@/lib/calendar/types";
import type { InquiryCrm } from "@/lib/crm/inquiries";
import { STATUS_KO } from "@/lib/crm/types";
import { entryLabel, eventsOf, inquiryTrack, isPrereg, trackLabel } from "@/lib/inquiries/track";
import { APPLY_STATUS_KO, type EventEntry } from "@/lib/posts/apply";
import { profileRows } from "@/lib/inquiries/profile";

export type InquiryRow = {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  result_type: string | null;
  status: string;
  memo: string | null;
  created_at: string;
  /** 저장 항목은 route·slot 뿐. answers 배열은 설문 원본을 저장하던 이전 신청에만 남아 있다. */
  answers: {
    form?: string;          // "apply" = 상담 전 설문(/apply) 응답 · "match" = 프로필 진단(/match-check) 응답 (2026-11-16)
    match?: Record<string, string | string[]>;  // 프로필 진단 응답 원본(키-값)
    photo?: string;         // 프로필 진단 사진의 버킷 경로(match-photos, 첫 장). 어드민은 /api/admin/inquiries/:id/photo?n= 로 본다
    photos?: string[];      // 사진 경로 전체(최대 3장, 2026-11-18)
    source?: string;        // 프로필 진단의 「알게 된 경로」
    inviteCode?: string;    // 프로필 진단 「알게 된 경로」 아래 적은 초대코드(선택, 2026-11-20). 어드민 목록·상세에 표시
    sensitiveConsentAt?: string; // 종교·건강(민감정보) 별도 동의 시각
    linkId?: string;        // 응답이 들어온 설문 링크(apply_links.id)
    ref?: string;           // /apply?ref=코드 (추천인·직접 전달 링크)
    apply?: Record<string, string | string[]>;  // 상담 전 설문 응답 원본(키-값). CSV·목록 요약에 쓴다
    profile?: string;
    route?: string;         // 관심 방식 라벨(간단 신청) 또는 라움과의 인연(설문형)
    track?: string;         // 관심 방식 키: social | matching | undecided (2026-11-09~)
    job?: string; education?: string; region?: string; district?: string; // 직업·학력·거주지역(시/도)·시/군/구 (2026-11-12~, lib/inquiries/profile.ts)
    entryTrack?: string;    // 어느 상담 버튼으로 들어왔는지: social | matching (/fit-check?track=)
    entryPath?: string;     // 직전 페이지 경로("/social") 또는 외부 호스트("ext:instagram.com")
    entrySource?: string;   // "prereg" = 「사전등록하기」 링크(/match-check?src=prereg)로 들어온 프로필 진단 응답 (2026-11-20~, 2026-11-23 부터 플로팅 버튼 포함)
    slot?: string;
    consentAt?: string;
    consentVersion?: string;
    marketing?: boolean;    // 마케팅 정보 수신 동의(선택) 여부 (2026-11-12~). 동의 기록 자체는 marketing_consents 표(/admin/marketing)
    marketingAt?: string; marketingVersion?: string;
    answers?: { key: string; label: string; question: string; answer: string }[];
  } | null;
  /** 소식 「참여하기」(M24) 참여 신청 기록 — event_applications 를 lib/events/admin.ts attachEvents 로 붙인다(가입 신청 화면). 없으면 빈 배열/미정의 */
  events?: EventEntry[] | null;
  /** 광고 유입(UTM). 광고 링크 없이 들어온 신청은 null */
  utm?: { utm_source?: string; utm_medium?: string; utm_campaign?: string; utm_content?: string; utm_term?: string } | null;
  /** 이미 발급된 코드 (있으면) */
  invite?: { code: string; expires_at: string | null; used_at: string | null } | null;
  /** 이 행이 상담 전 설문 응답이면 어느 공용 링크로 들어왔는지(링크 이름) */
  applyLinkName?: string | null;
  /** CRM 시트 연동이 마지막으로 본 콜 결과·시도 횟수·적은 상태 (lib/crm/inquiries.ts) */
  crm_status?: string | null;
  crm_attempts?: number | null;
  crm_applied?: string | null;
};

type Props = { inquiry: InquiryRow; profileKo?: string; profileBody?: string; crm?: InquiryCrm | null };

/** design/RSC Admin.dc.html "신청 상세" 패널 재현 + 메모/상태 저장 + 초대코드 발급 */
export function InquiryDetail({ inquiry, profileKo, profileBody, crm = null }: Props) {
  const router = useRouter();
  const [memo, setMemo] = useState(inquiry.memo ?? "");
  const [status, setStatus] = useState(inquiry.status);
  const [busy, setBusy] = useState<"save" | "issue" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [issued, setIssued] = useState<{ code: string; expiresAt: string | null; notify?: { sent: boolean; reason?: string } } | null>(
    inquiry.invite ? { code: inquiry.invite.code, expiresAt: inquiry.invite.expires_at } : null,
  );

  const save = async (next?: string) => {
    setBusy("save");
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/inquiries/${inquiry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memo, status: next ?? status }),
      });
      const j = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
      if (!j?.ok) throw new Error(j?.message ?? "저장하지 못했습니다.");
      if (next) setStatus(next);
      setMsg("저장했습니다.");
      router.refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "저장하지 못했습니다.");
    } finally {
      setBusy(null);
    }
  };

  const issue = async () => {
    if (issued && !window.confirm("이미 발급된 코드가 있습니다. 새 코드를 추가로 발급할까요?")) return;
    setBusy("issue");
    setMsg(null);
    try {
      // 메모는 함께 저장
      await fetch(`/api/admin/inquiries/${inquiry.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ memo }) });
      const res = await fetch("/api/admin/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inquiryId: inquiry.id, name: inquiry.name ?? undefined, phone: inquiry.phone ?? undefined, email: inquiry.email ?? undefined }),
      });
      const j = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; code?: string; expiresAt?: string | null; notify?: { sent: boolean; reason?: string } } | null;
      if (!j?.ok || !j.code) throw new Error(j?.message ?? "초대코드를 발급하지 못했습니다.");
      setIssued({ code: j.code, expiresAt: j.expiresAt ?? null, notify: j.notify });
      setStatus("invited");
      router.refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "초대코드를 발급하지 못했습니다.");
    } finally {
      setBusy(null);
    }
  };

  const a = inquiry.answers ?? {};
  const rows: { q: string; a: string }[] = [
    ...(a.answers ?? []).map((x) => ({ q: x.label, a: x.answer })),
    ...(a.form === "apply" && a.route ? [{ q: "가입 경로", a: a.route }] : inquiryTrack(inquiry) ? [{ q: "관심 방식", a: trackLabel(inquiry) }] : a.route ? [{ q: "라움과의 인연", a: a.route }] : []),
    ...eventsOf(inquiry).map((e) => ({ q: "참여 신청 행사", a: `${e.title}${e.status ? ` · ${APPLY_STATUS_KO[e.status]}` : ""}${e.at ? ` · ${fmtDate(e.at, true)}` : ""}` })),
    ...(a.form === "match" ? [{ q: "사진", a: (a.photos?.length ?? (a.photo ? 1 : 0)) ? `${a.photos?.length ?? 1}장 올림 (아래 「사진 보기」)` : "없음 (나중에 받기로 함)" }] : []),
    ...(entryLabel(inquiry) ? [{ q: "들어온 경로", a: entryLabel(inquiry) }] : []),
    ...profileRows(a),
    ...(a.slot ? [{ q: "상담 가능 시간", a: a.slot }] : []),
    ...(a.consentAt ? [{ q: "개인정보 동의", a: `${fmtDate(a.consentAt, true)}${a.consentVersion ? ` · 동의문 ${a.consentVersion}` : ""}` }] : []),
    ...(a.sensitiveConsentAt ? [{ q: "민감정보 동의", a: fmtDate(a.sensitiveConsentAt, true) }] : []),
    ...(a.marketing === true ? [{ q: "마케팅 수신", a: `동의${a.marketingAt ? ` · ${fmtDate(a.marketingAt, true)}` : ""}${a.marketingVersion ? ` · 동의문 ${a.marketingVersion}` : ""}` }] : a.marketing === false ? [{ q: "마케팅 수신", a: "미동의" }] : []),
    ...(inquiry.utm?.utm_source ? [{ q: "유입 광고", a: [inquiry.utm.utm_source, inquiry.utm.utm_medium].filter(Boolean).join(" / ") }] : []),
    ...(inquiry.utm?.utm_campaign ? [{ q: "캠페인", a: inquiry.utm.utm_campaign }] : []),
    ...(inquiry.utm?.utm_content ? [{ q: "광고 소재", a: inquiry.utm.utm_content }] : []),
    ...(inquiry.utm?.utm_term ? [{ q: "검색어", a: inquiry.utm.utm_term }] : []),
  ];

  return (
    <div className="bg-white border border-[rgba(112,115,124,.08)] p-[26px]">
      <div className="text-[12px] tracking-[.02em] text-[rgba(55,56,60,.61)] mb-[16px]">{inquiry.answers?.form === "apply" ? "상담 전 설문 응답" : inquiry.answers?.form === "match" ? (eventsOf(inquiry).length ? "행사 참여 신청 (3분 프로필 설문)" : isPrereg(inquiry) ? "사전등록 응답 (3분 프로필 설문)" : "프로필 진단 응답 (3분 프로필 진단)") : "신청 상세"}</div>
      <div className="text-[20px] font-semibold mb-[4px]">{inquiry.name || "이름 없음"}{a.inviteCode && <span className="ml-[8px] inline-block px-[8px] py-[2px] text-[12px] font-semibold align-middle tracking-[.04em]" style={badgeStyle("brand")} title="프로필 진단에서 입력한 초대코드">초대코드 {a.inviteCode}</span>}</div>
      <div className="flex items-center justify-between gap-[10px] flex-wrap mb-[20px]">
        <div className="text-[13px] text-[rgba(55,56,60,.61)]">{inquiry.phone || "—"} · {fmtDate(inquiry.created_at, true)}</div>
        {/* M31: 팀 캘린더에 상담 일정 등록 (이름만 미리 채움, 전화번호는 넘기지 않음) */}
        <Link href={consultLink(inquiry.name, inquiry.id)} className="inline-flex items-center h-[30px] px-[10px] rounded-ds-sm border border-lineNeutral text-[12px] font-semibold text-labelNeutral hover:border-primary hover:text-primary">📅 상담 일정 잡기</Link>
      </div>

      {inquiry.result_type && (
        <div className="bg-white p-[16px] mb-[20px]">
          <div className="text-[11px] tracking-[.02em] text-primaryStrong mb-[6px]">성향 결과 (설문형 신청)</div>
          <b className="text-[15px]">{inquiry.result_type}{profileKo ? ` · ${profileKo}` : ""}</b>
          {profileBody && <div className="text-[13px] text-[rgba(55,56,60,.61)] mt-[6px] leading-[1.6]">{profileBody}</div>}
        </div>
      )}

      <div className="grid gap-[10px] text-[13px] mb-[24px]">
        {rows.length === 0 && <div className="text-[rgba(55,56,60,.61)]">답변 정보가 없습니다.</div>}
        {rows.map((r, i) => (
          <div key={i} className="flex justify-between gap-[12px] border-b border-[rgba(112,115,124,.08)] pb-[8px]">
            <span className="text-[rgba(55,56,60,.61)] flex-none">{r.q}</span>
            <b className="text-right">{r.a}</b>
          </div>
        ))}
      </div>

      {crm && (
        <div className="bg-white p-[16px] mb-[20px] text-[13px]">
          <div className="flex items-center justify-between gap-[8px] mb-[8px]">
            <span className="text-[11px] tracking-[.02em] text-primaryStrong">CRM 시트 콜 기록</span>
            <span className="inline-block px-[8px] py-[2px] text-[12px] font-semibold" style={badgeStyle(crm.status === "done" ? "ok" : crm.status === "callback" ? "warn" : crm.status === "invalid" || crm.status === "declined" ? "bad" : "mute")}>{STATUS_KO[crm.status]}</span>
          </div>
          <div className="grid gap-[4px]">
            {(["1차", "2차", "3차"] as const).map((k, i) => (
              <div key={k} className="flex justify-between gap-[12px]"><span className="text-[rgba(55,56,60,.61)]">{k} 콜</span><b className="text-right">{crm.calls[i] || "—"}</b></div>
            ))}
            {crm.memo && <div className="mt-[6px] whitespace-pre-wrap leading-[1.6]"><span className="text-[rgba(55,56,60,.61)]">상담 메모 · </span>{crm.memo}</div>}
            {crm.note && <div className="mt-[4px] whitespace-pre-wrap leading-[1.6] text-[rgba(46,47,51,.88)]"><span className="text-[rgba(55,56,60,.61)]">셀 노트 · </span>{crm.note}</div>}
          </div>
          <div className="mt-[8px] text-[12px] text-[rgba(55,56,60,.61)]">시트에 콜이 적히면 상태가 자동으로 바뀝니다. 여기서 직접 바꾸면 그 뒤로는 자동 변경하지 않습니다.</div>
        </div>
      )}
      {issued && <div className="mb-[16px]"><IssuedCodeBox code={issued.code} expiresAt={issued.expiresAt} notify={issued.notify} /></div>}
      {inquiry.answers?.form === "match" && inquiry.answers.photo && (
        <div className="bg-white p-[14px] mb-[16px] text-[13px] flex items-center gap-[10px] flex-wrap">
          <span className="text-[11px] tracking-[.02em] text-primaryStrong">사진</span>
          {(inquiry.answers.photos?.length ? inquiry.answers.photos : [inquiry.answers.photo]).map((_, i, arr) => (
            <a key={i} href={`/api/admin/inquiries/${inquiry.id}/photo?n=${i}`} target="_blank" rel="noreferrer" className={`${BTN_SECONDARY} !h-[32px] !px-[12px] text-[12px]`}>{arr.length > 1 ? `사진 ${i + 1} 보기` : "사진 보기"} (새 창 · 5분 링크)</a>
          ))}
        </div>
      )}
      {inquiry.answers?.form === "apply" && (
        <div className="bg-white p-[14px] mb-[16px] text-[13px]">
          <span className="text-[11px] tracking-[.02em] text-primaryStrong mr-[8px]">설문 링크</span>
          <span className="text-[rgba(46,47,51,.88)]">{inquiry.applyLinkName ? `「${inquiry.applyLinkName}」 링크로 들어온 응답` : "링크 정보 없음"}</span>
        </div>
      )}

      <label className="block text-[12px] text-[rgba(55,56,60,.61)] mb-[6px]">상태</label>
      <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${FIELD} mb-[12px]`}>
        {Object.entries(INQUIRY_STATUS).map(([k, v]) => (
          <option key={k} value={k}>{v}</option>
        ))}
      </select>
      <textarea rows={3} value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="상담 메모" className={`${FIELD} resize-y mb-[12px]`} />
      {msg && <div className="text-[13px] text-[rgba(55,56,60,.61)] mb-[10px]">{msg}</div>}
      <div className="flex gap-[8px]">
        <button type="button" onClick={issue} disabled={busy !== null} className={`${BTN_PRIMARY} flex-1 py-[12px]`}>{busy === "issue" ? "발급 중…" : "초대코드 발급"}</button>
        <button type="button" onClick={() => save()} disabled={busy !== null} className={`${BTN_SECONDARY} py-[12px]`}>{busy === "save" ? "저장 중…" : "저장"}</button>
        <button type="button" onClick={() => save("closed")} disabled={busy !== null} className={`${BTN_SECONDARY} py-[12px]`}>보류</button>
      </div>
    </div>
  );
}
