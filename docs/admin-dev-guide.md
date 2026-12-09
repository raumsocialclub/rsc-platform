# RSC 어드민(/admin) 개발 가이드

> 다른 클로드 코드 세션이 이 문서만 읽고 `https://www.raumsocialclub.co.kr/admin` 과 같은 방식으로 관리자 화면을 추가·수정할 수 있도록 쓴 문서. 2026-12-09 기준 코드와 일치한다. 코드가 바뀌면 이 문서도 같이 고친다.
> 공개 사이트 쪽 규칙은 `Design.md`, 전체 구조·마일스톤은 `README.md`·`SETUP.md`·`FLOWS.md`, 새 서비스를 같은 구조로 만드는 프롬프트는 `docs/new-service-prompt.md`.

---

## 0. 한 장 요약

- 어드민은 같은 Next.js 앱 안의 `app/admin/*` 이다. 별도 앱·별도 로그인 없음.
- **요청 흐름**: `proxy.ts`(비로그인 → `/login?next=/admin`, 관리자 허용 IP, 점검 모드) → `app/admin/layout.tsx`(role ∈ {owner, admin} · active 검사, 사이드바) → `app/admin/<메뉴>/page.tsx`(서버 컴포넌트, 데이터 조회) → `components/admin/<메뉴>View.tsx`(표 + 상세 드로어) → 클라이언트 컴포넌트가 `fetch("/api/admin/…")` → Route Handler 가 `requireAdmin()` → zod → DB(RLS) → `logAdmin()` → `{ ok, message }`.
- **권한 2단계**: `owner`(주관리자) / `admin`(부관리자). DB 는 `is_admin()`·`is_owner()` 함수로 RLS, 서버는 `requireAdmin()`·`requireOwner()`.
- **모든 화면 문구는 한국어**, 날짜·집계는 한국 시간(KST), 금액은 `won()`.
- **공개 사이트 문구·설정·SEO 는 코드가 아니라 어드민(CMS 문서)에서 편집**한다. 새 문구가 필요하면 `lib/cms/schema.ts` 에 문서를 추가하지, 컴포넌트에 하드코딩하지 않는다.

---

## 1. 폴더·파일 지도

```
proxy.ts                       요청 앞단. lib/supabase/proxy.ts updateSession() 호출
lib/supabase/proxy.ts          접근 차단·점검 모드·관리자 IP → 세션 갱신·보호 라우트(/admin 포함) → 보안 헤더

app/admin/
  layout.tsx                   관리자 셸. 권한 검사 · 사이드바 메뉴 목록(배지 카운트) · ADMIN_PALETTE(테마 무시)
  loading.tsx                  Suspense 스켈레톤
  page.tsx                     대시보드 (lib/admin/stats.ts + 오늘 일정)
  <메뉴>/page.tsx              서버 페이지. searchParams(Promise) 로 필터·선택 id 를 받아 조회 후 View 에 넘김
  <메뉴>/[id]/page.tsx         상세·편집 페이지가 따로 필요한 경우(소식·프로그램·설문·가입 신청)
  <메뉴>/new/page.tsx          새로 만들기 폼 페이지(소식·프로그램)
app/admin-invite/[token]       부관리자 초대 수락 (로그인 전 화면, 어드민 셸 밖)
app/admin-reset/[token]        관리자 비밀번호 재설정 (어드민 셸 밖)

app/api/admin/<기능>/route.ts            목록 GET · 생성 POST
app/api/admin/<기능>/[id]/route.ts       수정 PUT/PATCH · 삭제 DELETE · 단건 GET
app/api/admin/<기능>/export/route.ts     CSV 다운로드
app/api/admin/upload/route.ts            이미지 업로드(Storage site|programs 버킷) → 공개 URL
app/api/admin/site/[id]/route.ts         CMS 문서 저장·되돌리기·이력 (사이트 관리 · 일반 설정 · SEO 설정이 모두 이 API)
app/api/admin/cache/purge/route.ts       CDN 캐시 비우기

components/admin/
  ui.tsx                       공통 조각: CARD · TH · TD · FIELD · BTN_PRIMARY · BTN_SECONDARY · PageTitle · Badge · EmptyRow
  views.tsx                    상담 신청 등 여러 메뉴의 View 묶음(표 + 드로어)
  AdminSidebar.tsx             사이드바(클라이언트, usePathname 으로 활성 메뉴)
  <메뉴>View.tsx               서버 컴포넌트. 표 + 선택 항목 상세 2열 그리드
  <메뉴>Filter.tsx             클라이언트. 검색·필터를 URLSearchParams 로 바꿔 router.push
  <메뉴>Detail.tsx             클라이언트. 메모·상태 편집 → fetch PATCH → router.refresh()
  <메뉴>RowActions.tsx         클라이언트. 행 단위 버튼(게시·삭제·정지 등), confirm() 후 fetch
  <메뉴>Form.tsx               클라이언트. 생성·수정 폼(소식·프로그램·설문)
  SiteEditor.tsx               CMS 문서 편집기(필드 타입별 입력 · 이미지 업로드 · 목록 항목 추가/삭제 · 이력 복원)
  CopyButton.tsx · PurgeCacheButton.tsx 등 작은 클라이언트 조각

lib/admin/
  guard.ts                     requireAdmin() · requireOwner() · OWNER_ONLY_MESSAGE
  log.ts                       logAdmin(adminId, action, target?, detail?) → admin_logs (service role, 실패해도 본 작업 진행)
  types.ts                     어드민 공용 타입·한글 라벨(클라이언트에서도 import 가능 — 서버 모듈 의존 없음)
  format.ts                    fmtDate · fmtShortDate · won · badgeStyle · 상태별 배지(inquiryBadge 등) · 상태 한글 맵
  queries.ts                   어드민 조회(listMembers · listOrders · filterMembers …). 관계는 in() 으로 모아 Map 으로 합친다
  stats.ts · statsFull.ts      대시보드·통계 집계(KST 기간 버킷)
  leads.ts · marketingCsv.ts   CSV 변환(메타 리드 양식 등)
lib/admins/                    관리자 초대·재설정 토큰(sha256 해시만 저장) · 관리자 목록 조회
lib/auth/session.ts            getCurrentMember() · isAdminRole() · isOwnerRole() · ROLE_KO · initialOf()
lib/cms/schema.ts · get.ts     CMS 문서 정의(DocDef) · mergeDoc(기본값 + DB) · getDoc/getPageDocs · s()/list()/on()
lib/settings/schema.ts · get.ts  일반 설정 문서(settings.*) · getSettings()
lib/seo/schema.ts · get.ts     SEO 문서(seo.*) · getSeo()
lib/<기능>/                    기능별 types.ts · schema.ts(zod) · queries.ts · 순수 함수(테스트 대상)
tests/<기능>.test.ts           API·순수 함수 테스트. tests/helpers/fakeDb.ts 로 Supabase 흉내
SCHEMA.sql                     전체 DB. 새 테이블은 파일 끝에 블록 추가 + Supabase 에 마이그레이션 적용
```

현재 메뉴(사이드바 순서): 대시보드 · 팀 캘린더 · 회원 DB · 프로그램 참여 신청 · 예약 · 결제 · 상담 신청 · 가입 신청 · 콜 현황 · 제휴문의 · 마케팅 수신 · 상담 전 설문 · 설문조사 · 쿠폰 · 초대권 · 통계 · 리포트 · 소식 게시판 · 팝업 · 사이트 관리 · SEO 설정 · 일반 설정 · 관리자 관리(주관리자만).

---

## 2. 권한 모델

| 역할 | `members.role` | 할 수 있는 것 |
|---|---|---|
| 주관리자 | `owner` | 전부. 관리자 초대·정지·권한 해제, 비밀번호 재설정 링크, 일반 설정·SEO 저장, 회원·상담 CSV, 캘린더 구독 링크 발급 |
| 부관리자 | `admin` | 상담·회원·프로그램·예약·소식·사이트 관리·캘린더 등 운영 작업. 일반 설정·SEO 는 보기만, CSV 불가 |
| 회원 | `member` | 어드민 진입 불가 |

- 활동 상태(`members.status = 'active'`)가 아니면 관리자여도 막힌다.
- **DB(RLS)**: `is_admin()`(admin 또는 owner, active) · `is_owner()`(owner, active). `security definer` 함수. 어드민이 읽고 쓰는 모든 테이블에 `using (is_admin())` 정책을 건다. 주관리자 전용 쓰기는 `is_owner()`.
- **서버**: Route Handler 와 서버 컴포넌트는 `requireAdmin()`(관리자 허용 IP 까지 검사) 또는 `requireOwner()`. 페이지에서 주관리자 전용이면 `if (!isOwnerRole(me)) redirect("/admin")`.
- **화면**: 주관리자 전용 버튼은 `canExport` 같은 boolean prop 으로 숨긴다. 숨기는 것으로 끝내지 말고 API 에서 반드시 다시 검사한다.
- **본인 보호**: 자기 계정을 휴면·탈퇴·정지·권한 해제할 수 없다(API 에서 `id === me.id` 검사).
- **로그인 보호**: `/api/auth/login` 이 `login_attempts` 로 연속 실패 잠금(일반 설정 `loginMaxFails`·`loginLockMinutes`). 관리자 허용 IP(`adminAllowedIps`)는 proxy 와 `requireAdmin` 양쪽에서 검사(API 는 proxy 매처 밖).
- **관리자 계정 생성**: 가입 화면이 아니라 주관리자 초대 → `admin_invites`(토큰 sha256 해시, 48시간) → `/admin-invite/[token]` 수락 → DB 트리거가 `members.role='admin'` 으로 생성. 비밀번호 재설정은 `/admin-reset/[token]`(24시간 1회용). 첫 주관리자는 SQL 로 `update members set role='owner'`.

---

## 3. 화면 패턴

### 3-1. 서버 페이지 (`app/admin/<메뉴>/page.tsx`)
```tsx
import type { Metadata } from "next";
import { FooView } from "@/components/admin/FooView";
import { listFoo } from "@/lib/foo/queries";
import { getCurrentMember, isOwnerRole } from "@/lib/auth/session";

export const metadata: Metadata = { title: "메뉴 이름" };   // 탭 제목 "메뉴 이름 · RSC ADMIN"

export default async function AdminFooPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; id?: string }> }) {
  const { q = "", status = "", id } = await searchParams;          // Next 16: searchParams 는 Promise
  const rows = await listFoo({ q, status });
  const selected = id ? rows.find((r) => r.id === id) ?? null : null;
  return <FooView rows={rows} selected={selected} filter={{ q, status }} canExport={isOwnerRole(await getCurrentMember())} />;
}
```
- 권한 검사는 layout 이 이미 했다. 페이지에서는 주관리자 전용 여부만 추가로 본다.
- 선택 항목은 `?id=` 쿼리로 표현한다(URL 공유·새로고침 유지). 목록 필터도 모두 쿼리 문자열.
- 매 요청 최신 데이터가 필요하고 캐시가 끼면 `export const dynamic = "force-dynamic"`.
- 데이터 조회는 `lib/<기능>/queries.ts` 에 두고 페이지는 조립만 한다(테스트 가능).

### 3-2. View (서버 컴포넌트, `components/admin/<메뉴>View.tsx`)
- 레이아웃: `PageTitle`(overline 영문 대문자 + 제목 + aside 건수) → 2열 그리드 `grid-cols-1 min-[1201px]:grid-cols-[minmax(0,1fr)_minmax(0,380px)]`: 왼쪽 `CARD` 안의 표, 오른쪽 선택 항목 상세(없으면 안내 문구 카드).
- 표: `<table className="border-collapse w-full">`, 헤더 `TH`, 셀 `TD`, 빈 상태 `EmptyRow`(조건에 맞는 것이 없을 때와 아예 없을 때 문구를 구분). 행 클릭은 `<Link href="?…&id=">`, 선택 행은 `bg-[rgba(0,102,255,.06)]`, 호버 `hover:bg-[rgba(112,115,124,.05)]`.
- 상태는 `<Badge style={badgeStyle("ok"|"warn"|"bad"|"brand"|"mute")}>` + 한글 라벨 맵(`lib/admin/format.ts`·`types.ts`). 새 상태 enum 을 만들면 `XXX_KO` 맵과 `xxxBadge()` 를 같이 만든다.
- 표에는 PII 를 필요한 만큼만(이름·연락처). 긴 값은 상세 드로어로.

### 3-3. Filter (클라이언트)
`useState` 로 입력을 들고, 변경 시 `URLSearchParams` 를 만들어 `router.push("/admin/<메뉴>?…")`. 빈 값은 쿼리에서 뺀다. select 는 즉시, 검색어는 submit 시.

### 3-4. Detail / RowActions (클라이언트)
```tsx
const save = async () => {
  setBusy(true); setMsg(null);
  try {
    const res = await fetch(`/api/admin/foo/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ memo, status }) });
    const j = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
    if (!j?.ok) throw new Error(j?.message ?? "저장하지 못했습니다.");
    setMsg("저장했습니다.");
    router.refresh();                      // 서버 컴포넌트 재조회 → 표·배지 갱신
  } catch (e) { setMsg(e instanceof Error ? e.message : "저장하지 못했습니다."); }
  finally { setBusy(false); }
};
```
- 되돌릴 수 없는 동작(삭제·환불·정지)은 `confirm()` 으로 한 번 묻고, 환불처럼 중요한 것은 사유 입력을 필수로.
- 버튼은 `BTN_PRIMARY`(파랑 solid) · `BTN_SECONDARY`(assistive). 위험 동작은 글자색 `text-negativeFg` 텍스트 버튼.
- 입력은 `FIELD`(40px, 14px 글자). 공개 사이트의 `INPUT`(48px)보다 밀도가 높다.
- 드로어 컴포넌트에 `key={`${id}-${status}`}` 를 줘서 다른 항목을 선택하면 내부 state 가 초기화되게 한다.

### 3-5. 사이드바 메뉴 등록
`app/admin/layout.tsx` 의 `items` 배열에 `{ href, label, badge? }` 추가. 배지는 "처리 대기 건수" 처럼 관리자가 행동해야 하는 수만(count 쿼리는 `head: true`). 주관리자 전용 메뉴는 `...(owner ? [...] : [])`, 보기 전용이면 라벨에 `(보기)`.

### 3-6. 디자인 규칙
- 색은 Wanted DS 토큰(`text-label`·`text-labelAlt`·`text-primary`·`border-lineAlt`·`bg-sand` …)과 `ui.tsx` 상수만. 어드민은 `ADMIN_PALETTE` 로 사이트 테마와 무관하게 흰 배경·파란 포인트 고정.
- 900px 이하: 사이드바가 상단 가로 스크롤 바. 1200px 이하: 2열 → 1열. 표는 `overflow-x-auto` 로 감싼다.
- 어드민 화면은 `robots: { index: false }`(layout metadata) — 검색엔진에 노출 금지.

---

## 4. API 패턴 (`app/api/admin/**/route.ts`)

```ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/guard";
import { logAdmin } from "@/lib/admin/log";
import { createClient } from "@/lib/supabase/server";

const Body = z.object({ memo: z.string().max(2000).optional(), status: z.enum(["active", "paused", "withdrawn"]).optional() });
const forbidden = () => NextResponse.json({ ok: false, message: "관리자만 사용할 수 있습니다." }, { status: 403 });

/** PATCH /api/admin/foo/[id] { memo?, status? } — 한 줄 설명 (M번호) */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const me = await requireAdmin();                                   // 1) 권한
  if (!me) return forbidden();
  const { id } = await ctx.params;                                   // 2) params 는 Promise
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ ok: false, message: "잘못된 요청입니다." }, { status: 400 });
  const parsed = Body.safeParse(await req.json().catch(() => null)); // 3) zod (본문이 JSON 이 아니어도 500 이 아니라 400)
  if (!parsed.success) return NextResponse.json({ ok: false, message: "잘못된 요청입니다." }, { status: 400 });
  const supabase = await createClient();                             // 4) 관리자 세션 + RLS
  const { data, error } = await supabase.from("foo").update(parsed.data).eq("id", id).select("id").maybeSingle();
  if (error) { console.error("[admin/foo PATCH]", error); return NextResponse.json({ ok: false, message: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요." }, { status: 500 }); }
  if (!data) return NextResponse.json({ ok: false, message: "항목을 찾을 수 없습니다." }, { status: 404 });
  await logAdmin(me.id, "foo.update", id, { status: parsed.data.status ?? null });   // 5) 활동 로그
  return NextResponse.json({ ok: true });                            // 6) 응답 모양 고정
}
```
규칙
- 응답은 항상 `{ ok: true, … }` 또는 `{ ok: false, message }`. message 는 **비개발자가 읽을 한국어 한 문장**. 상태 코드: 400 입력 오류 · 403 권한 · 404 없음 · 409 중복 · 413 너무 큼 · 429 요청 제한 · 500 저장 실패.
- 주관리자 전용은 `requireOwner()` + `OWNER_ONLY_MESSAGE`.
- 기본은 `createClient()`(세션 + RLS). `createAdminClient()`(service role)는 RLS 로 할 수 없는 일에만: 활동 로그·요청 제한·접속 통계 insert·Auth 관리(사용자 생성·초대)·크론. 서비스 키가 없으면 `hasServiceRoleKey()` 로 조용히 건너뛴다.
- 공개 페이지에 보이는 데이터를 바꾸면 `revalidatePath()`(소식 → `revalidateNews`, CMS → `pathsFor`). 어드민 화면은 `router.refresh()` 로 충분.
- 관계 데이터는 `in()` 으로 한 번에 가져와 Map 으로 합친다(`lib/admin/queries.ts hydrateOrders` 참고). Supabase 는 한 번에 1000행이므로 전체를 모을 때는 `.range(from, from+999)` 로 페이지를 돈다.
- 큰 본문은 `req.text()` 길이로 먼저 막는다(CMS 는 200KB).
- **CSV**: `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="rsc-<종류>-<기간>.csv"`, `Cache-Control: private, no-store`. 셀은 `"…"` 로 감싸고 `"` 는 `""`. 긴 숫자 ID 는 엑셀 지수 표기를 피하려 텍스트로, 셀 첫 글자 `= + - @` 는 무력화. 개인정보가 든 CSV 는 주관리자 전용.
- **업로드**: `/api/admin/upload?bucket=site|programs`, multipart `file`, JPG·PNG·WEBP·SVG, 10MB. 클라이언트는 올리기 전에 긴 변 2000px 로 줄인다(`SiteEditor shrink()`). 경로 `YYYY-MM-DD/<uuid>.<ext>`, 공개 URL 을 돌려준다.
- 외부 서비스(토스 환불·메일)는 실패해도 본 작업 결과를 정확히 알리고, 운영 알림은 `lib/alert.ts opsAlert()`.

### 활동 로그 action 이름
`<대상>.<동사>` 소문자 점 표기. 현재 쓰는 이름: `admin.invite` `admin.invite.revoke` `admin.accept` `admin.role` `admin.status` `admin.reset.issue` `admin.reset.request` `admin.reset.done` `apply_link.issue` `apply_link.revoke` `cache.purge` `calendar.create/update/delete` `calendar.feed.rotate` `event.delete` `event.export` `invite.issue` `member.update` `order.refund` `partner.update` `popup.create/update/delete/active` `post.create/update/publish/delete` `program.create/update/publish/delete` `settings.save` `seo.save` `site.save` `site.reset` `survey.create`. detail 에는 식별에 필요한 최소 정보만(이름·제목·상태), 개인정보 원문은 넣지 않는다. 로그는 통계 → 관리자 활동 CSV 로 내려받는다.

---

## 5. CMS · 일반 설정 · SEO 편집기 (코드 없이 바꾸는 값)

- 문서 정의 `DocDef { id: "page.name", page, label, description?, anchor?, hidden?, fields, lists?, defaults }`. 필드 타입 `text | textarea | image | link | number | boolean | color | select`. 목록(`lists`)은 반복 항목(FAQ·카드)용, `min/max`.
- 저장 위치는 전부 `site_content(id, page, data jsonb)` + 이력 `site_content_history`. **읽을 때 `mergeDoc(def, db)` 로 기본값 위에 DB 값을 덮는다 → DB 가 비어도 화면이 완전히 뜬다.**
- 페이지별 정의 파일: 공개 문구 `lib/cms/schema.ts`(DOCS · DOC_BY_ID · PAGES), 일반 설정 `lib/settings/schema.ts`(`settings.*`), SEO `lib/seo/schema.ts`(`seo.*`). 세 곳 모두 `DOC_BY_ID` 에 합쳐져 같은 편집기(`SiteEditor`)·같은 저장 API(`PUT /api/admin/site/[id]`)를 쓴다.
- 저장 API 는 `sanitize()` 로 **정의에 있는 키만** 남기고 타입을 맞춘 뒤(문자열 5000자 제한) upsert → 이력 insert → `logAdmin` → `revalidatePath`(`pathsFor(id)` 에 그 문서가 쓰이는 공개 경로를 적는다). `settings.*`·`seo.*` 는 주관리자만 저장.
- 새 문구·스위치를 추가하는 순서: ① 스키마에 필드 + 기본값 ② 읽는 쪽(`s(doc,"key")`·`on(doc,"key")`·`getSettings()` 타입) ③ `pathsFor` 에 경로 확인 ④ 테스트(`mergeDoc` 기본값·우선순위) ⑤ 어드민에서 저장 → 공개 화면 반영 확인. **DB 의 저장값은 건드리지 않는다**(대표가 편집한 내용).
- 어드민 「사이트 관리」 는 페이지 탭 → 섹션(라벨 번호 순 정렬) → 편집기, 상단 「문구 검색」 은 모든 문서의 현재 값에서 찾는다(`lib/cms/search.ts`). 새 섹션 라벨은 `"03. 멤버십"` 처럼 화면 순서 번호로 시작한다.

---

## 6. DB 변경 규칙

- `SCHEMA.sql` 끝에 `-- ---------- M번호: 기능` 블록으로 추가하고, 같은 SQL 을 Supabase 마이그레이션으로 적용한다(브랜칭은 유료라 쓰지 않음). 기존 블록은 수정하지 않고 `alter` 블록을 새로 붙인다.
- 새 테이블 기본 꼴: `id uuid primary key default gen_random_uuid()`, `created_at/updated_at timestamptz not null default now()`, `set_updated_at` 트리거, 조회 열 인덱스, `enable row level security`, 정책 `"admin <table>" for all using (is_admin())`(주관리자 전용 쓰기는 `is_owner()`), 공개 읽기가 필요하면 `for select using (true)` 를 따로.
- 상태 열은 `check (status in (…))`, 기간은 `check (ends_at >= starts_at)` 처럼 DB 에도 제약을 둔다.
- 개인정보 테이블(inquiries · members · payments · marketing_consents · survey_responses · event_applications · partner_inquiries · crm_*)은 보존 기간과 자동 삭제 크론(`purge-*`)을 함께 정한다.
- 집계는 DB 함수(`security definer`, 안에서 `if not is_admin() then raise exception 'FORBIDDEN'`)로 만들고 KST(`at time zone 'Asia/Seoul'`)로 버킷을 자른다.

---

## 7. 테스트 패턴 (`tests/<기능>.test.ts`, Vitest)

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "./helpers/fakeDb";
const ADMIN = "11111111-1111-4111-8111-111111111111", OWNER = "2222…", MEMBER = "3333…";
const db = fakeDb({ members: [{ id: ADMIN, name: "김매니저", role: "admin", status: "active" }, /* … */], foo: [] });
let me: { id: string; role: string } | null = { id: ADMIN, role: "admin" };
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => db.client }));
vi.mock("@/lib/admin/guard", () => ({ requireAdmin: async () => (me && (me.role === "admin" || me.role === "owner") ? me : null), requireOwner: async () => (me?.role === "owner" ? me : null), OWNER_ONLY_MESSAGE: "주관리자만" }));
const logs: { action: string }[] = [];
vi.mock("@/lib/admin/log", () => ({ logAdmin: async (_id: string, action: string) => { logs.push({ action }); } }));
const req = (url: string, method: string, body?: unknown) => new Request(`https://test.example${url}`, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

it("비관리자는 403, 관리자는 저장하고 로그를 남긴다", async () => {
  const { PATCH } = await import("@/app/api/admin/foo/[id]/route");
  me = { id: MEMBER, role: "member" };
  expect((await PATCH(req("/api/admin/foo/x", "PATCH", {}), ctx(ID))).status).toBe(403);
  me = { id: ADMIN, role: "admin" };
  const res = await PATCH(req("/api/admin/foo/x", "PATCH", { status: "paused" }), ctx(ID));
  expect(res.status).toBe(200);
  expect(db.calls.at(-1)).toMatchObject({ table: "foo", op: "update" });
  expect(logs.at(-1)?.action).toBe("foo.update");
});
```
- 외부 서비스는 절대 호출하지 않는다(`tests/helpers/setup.ts` 가 메일·알림·설정을 mock). 가상 데이터만 쓴다.
- 반드시 테스트할 것: 권한(비관리자 403, 부관리자 vs 주관리자), 입력 검증(400), 본인 보호, 상태 전이, 금액·환불 계산, CSV 열 순서·이스케이프, KST 날짜 계산, `mergeDoc` 기본값.
- `fakeDb` 가 지원하는 연산: select(count·head 포함)/eq/neq/in/is/ilike/gte/gt/lte/lt/order/limit/range/maybeSingle/single, insert/update/upsert/delete(`calls` 에 기록), `rpc.handlers`, `auth` 관리 호출. `.or()` 같은 없는 연산이 필요하면 헬퍼를 확장한다(사이드바 배지 count 쿼리의 `or` 는 layout 에만 있어 테스트 대상이 아니다).
- 실행: `npm run lint && npm run typecheck && npm test`(= `npm run check`). CI 가 모든 push 에서 같은 검사를 돌린다.

---

## 8. 새 어드민 메뉴를 추가하는 순서 (체크리스트)

1. **설계 한 줄**: 누가(owner/admin) · 무엇을(목록·상세·생성·수정·삭제·CSV) · 어떤 공개 화면에 영향(캐시 갱신 경로).
2. **DB**: `SCHEMA.sql` 블록 + RLS + 인덱스 → 마이그레이션 적용.
3. **lib/<기능>/**: `types.ts`(행 타입·한글 라벨·배지), `schema.ts`(zod 입력 스키마 + `toRow()` + `firstIssue()`), `queries.ts`(목록·단건·필터).
4. **API**: `app/api/admin/<기능>/route.ts`(GET·POST) · `[id]/route.ts`(PUT/PATCH·DELETE) · 필요하면 `export/route.ts`. 4장 템플릿 그대로.
5. **화면**: `app/admin/<기능>/page.tsx` → `components/admin/<기능>View.tsx` + `Filter` + `Detail`/`Form`/`RowActions`.
6. **사이드바**: `layout.tsx items` 에 추가(대기 건수 배지는 꼭 필요할 때만).
7. **테스트**: `tests/<기능>.test.ts` 권한·검증·CRUD·로그.
8. **검사·확인**: `npm run check` → 로컬 `npm run dev` 로 화면 확인(관리자 계정 로그인) → 스크린샷.
9. **문서**: `ToDo.md` 에 M항목(무엇을 했고 사용자가 할 일), `README.md` 해당 절, 필요하면 `FLOWS.md`.
10. **푸시**: 작업 브랜치 + `staging`. 운영 배포는 대표가 「배포해」 라고 할 때만.

---

## 9. 하지 말 것

- 어드민 API 에서 `requireAdmin()` 없이 DB 를 만지는 것. 화면에서 버튼만 숨기고 API 를 열어 두는 것.
- service role 클라이언트로 일반 조회·수정을 하는 것(RLS 우회). `NEXT_PUBLIC_` 접두사가 붙은 비밀값.
- 공개 사이트 문구·설정값을 컴포넌트에 하드코딩하거나 DB 의 `site_content` 저장값을 SQL 로 고치는 것(대표가 어드민에서 편집한 내용).
- 실제 고객 데이터를 테스트·디버그·채팅·커밋에 쓰는 것. 활동 로그 detail 에 전화번호·이메일 원문을 넣는 것.
- 표에 개인정보 열을 늘리는 것(필요한 최소만, 나머지는 드로어). 개인정보 CSV 를 부관리자에게 여는 것.
- UTC 로 날짜를 자르는 것. 모든 집계·표시·CSV 는 KST.
- 응답 `message` 를 영어나 개발자 용어로 쓰는 것. "저장하지 못했습니다. 잠시 후 다시 시도해 주세요." 처럼 쓴다.
- `page.tsx` 에 page 외의 export 를 두는 것(Next 16 거부). 서버 모듈(`@/lib/supabase/server`)을 클라이언트 컴포넌트에서 import 하는 것 — 공용 타입·라벨은 `lib/admin/types.ts` 처럼 서버 의존 없는 파일에 둔다.
- 유료 플랜이 필요한 기능(Supabase 브랜칭·Pro, Vercel Pro, 유료 메일 한도)을 묻지 않고 붙이는 것.

---

## 10. 로컬에서 확인하기

- `.env.local` 에 Supabase URL·anon 키(+ 서버 기능은 service role)가 있으면 `npm run dev` → `http://localhost:3000/admin`. 관리자 계정은 `members.role` 이 `owner`/`admin` 인 계정으로 로그인.
- 외부 키 없이 화면만 보려면 `NEXT_PUBLIC_SUPABASE_URL` 을 PostgREST 흉내 서버(세션에서 만든 mock)로 돌릴 수 있지만 저장소에는 포함돼 있지 않다. 가상 데이터로만 확인한다.
- 개발 서버를 끈 뒤 `.next/dev/types` 가 지워진 페이지를 참조해 `tsc` 가 실패하면 그 폴더를 지우고 다시 돌린다.
- 스테이징 `https://rsc-platform-git-staging-theraumai-5200.vercel.app` 은 운영 DB 를 공유한다. 실데이터를 만들거나 지우지 않는다.
