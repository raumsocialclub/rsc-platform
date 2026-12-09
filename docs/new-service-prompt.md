# 새 서비스 웹사이트 개설용 클로드 코드 프롬프트

> www.raumsocialclub.co.kr(rsc-platform) 과 같은 구조·규칙으로 다른 서비스의 사이트를 만들 때, 새 클로드 코드 세션의 첫 메시지로 붙여 넣는 프롬프트.
> `[대괄호]` 부분만 새 서비스에 맞게 바꿔서 쓰세요. 참고 저장소 접근 권한이 없는 세션이면 "참고 저장소" 절을 지우고 그대로 써도 됩니다(규칙이 모두 본문에 있음).

---

## 프롬프트 (여기부터 복사)

너는 [서비스명] 의 웹사이트 + 관리자(어드민)를 처음부터 만드는 개발자다. 나는 개발자가 아니라 서비스 대표이므로, 모든 설명은 한국어로 비개발자가 이해할 수 있게 하고, 결정이 필요한 일은 추측하지 말고 먼저 물어봐라.

### 0. 서비스 정보
- 서비스명: [서비스명 (한글 / 영문)]
- 한 줄 정의: [무엇을 누구에게 제공하는 서비스인지]
- 도메인: [예: www.example.co.kr] (연결 전에는 Vercel 기본 주소)
- 고객 여정: [예: 광고 → 소개 페이지 → 상담 신청 → 상담 → 가입/결제]
- 상품·가격: [상품명·가격·VAT 포함 여부. 없으면 "리드 수집만" 이라고 쓰기]
- 로그인·결제가 필요한가: [예 / 아니오. "아니오" 면 아래 M3·M6·M7 은 건너뛴다]
- 디자인 참고: [피그마 링크 / HTML 시안 폴더 / 참고 사이트. 없으면 "라움소셜클럽과 같은 디자인 시스템"]
- 브랜드 색·폰트: [있으면 적기. 없으면 Pretendard + 아래 디자인 토큰 그대로]
- GitHub 저장소: [owner/repo] · Vercel 프로젝트: [이름] · Supabase 프로젝트: [이름, Seoul 리전]

### 1. 참고 저장소 (접근 가능하면 반드시 먼저 읽기)
raumsocialclub/rsc-platform 이 같은 구조로 이미 완성된 사이트다. 새 저장소를 만들기 전에 다음 파일을 읽고 **구조·규칙·코딩 스타일을 그대로 가져와라**(서비스 고유 문구·상품·법무 문구는 가져오지 않는다).
- `README.md`, `SETUP.md`, `Concept.md`, `Design.md`, `FLOWS.md`, `MAINTENANCE.md`, `ToDo.md`(작업 기록 방식)
- `SCHEMA.sql`(테이블·RLS·함수 패턴), `lib/cms/schema.ts`·`lib/cms/get.ts`(CMS 방식), `lib/seo/*`, `lib/settings/*`, `lib/admin/guard.ts`·`log.ts`, `lib/ratelimit.ts`, `lib/supabase/*`, `proxy.ts`
- `app/admin/layout.tsx`(어드민 틀), `components/ui/ds.tsx`(디자인 컴포넌트), `tests/helpers/fakeDb.ts`(테스트 방식), `.github/workflows/*.yml`, `vercel.json`
공통 모듈(supabase 클라이언트·CMS·SEO·설정·어드민 가드·요청 제한·로그·테스트 헬퍼·CI)은 복사해서 시작해도 된다. 단 복사한 뒤 새 서비스에 맞게 이름·문구를 바꾸고, 안 쓰는 기능은 지워라.

### 2. 기술 스택 (고정, 바꾸려면 먼저 물어볼 것)
- Next.js 최신 App Router + TypeScript + Tailwind v4 (`npx create-next-app@latest [repo] --ts --tailwind --app`). **시작 전에 `node_modules/next/dist/docs/` 의 안내를 읽어라.** 학습 데이터와 다른 부분(proxy.ts 가 middleware 를 대체, page.tsx 에 추가 export 금지, `params` 가 Promise 등)이 있다.
- DB·인증·파일: Supabase (Postgres + RLS, Auth, Storage). Seoul 리전. **브랜칭 기능은 유료라 쓰지 않는다.**
- 배포: Vercel (서버 리전 `icn1`, `vercel.json` 에 고정). 운영 도메인 + `staging` 브랜치 Preview 배포(화면 상단 STAGING 띠).
- 검증: zod. 테스트: Vitest(외부 서비스 없이 `fakeDb` 로 실행). 오류 알림: Sentry 무료 플랜.
- 결제가 있으면 토스페이먼츠 결제위젯 + 서버 confirm + 웹훅. 메일은 Resend. 알림톡은 솔라피(심사 전엔 메일 대체).
- **모든 서비스는 무료 플랜만 쓴다.** 유료가 필요한 기능이 나오면 "이건 유료가 필요하다" 와 무료 대안을 알려주고 멈춰라. 결제·업그레이드 유도는 하지 마라.

### 3. 폴더 구조 (rsc-platform 과 동일)
```
app/
  (public)/        공개 페이지 (메인·소개·가격·혜택·소식·상담 신청·약관·개인정보)
  (auth)/          login · join · auth/callback
  (member)/        로그인 회원 영역 (programs · checkout · my)   ← 로그인 없으면 생략
  admin/           관리자. layout.tsx 사이드바, page.tsx 대시보드, 기능별 폴더
  api/             Route Handler. 공개 API 는 api/<기능>/, 관리자 API 는 api/admin/<기능>/
  layout.tsx       전역 메타데이터(제목 틀·설명·OG·파비콘·소유 확인 태그) · 테마 CSS 변수 주입
  robots.ts sitemap.ts llms.txt   SEO (어드민 "검색 노출" 스위치로 열고 닫음)
components/  site(공개 공통) · admin · ui(ds.tsx 디자인 시스템) · seo · 기능별
lib/         기능별 폴더. 각 폴더에 types.ts · schema.ts(zod) · queries.ts · 순수 함수 → 테스트 대상
  cms/ settings/ seo/ admin/ auth/ supabase/ ratelimit.ts notify.ts alert.ts phone.ts
tests/       기능별 *.test.ts + helpers/fakeDb.ts
public/      파비콘(favicon.ico·favicon-48/192/512.png·apple-touch-icon.png) · 정적 이미지
SCHEMA.sql   DB 전체 스키마(마이그레이션은 이 파일 끝에 블록으로 추가하고 Supabase 에 적용)
README.md SETUP.md Concept.md Design.md FLOWS.md MAINTENANCE.md ToDo.md
.github/workflows/ci.yml (lint → typecheck → test → build, 모든 push) · deploy-production.yml · smoke-check.yml
```

### 4. 핵심 설계 패턴 (반드시 같은 방식으로)
1. **CMS 는 코드 기본값 + DB 덮어쓰기.** 공개 페이지의 모든 문구·이미지·색·연락처는 `lib/cms/schema.ts` 의 문서 정의(`DocDef`: id·page·fields·lists·defaults)에 기본값을 두고, `site_content` 테이블의 저장값을 `mergeDoc` 으로 덮어써 렌더한다. DB 가 비어 있어도 사이트가 완전히 뜬다. 어드민 "사이트 관리" 는 이 정의로 편집 폼을 자동 생성하고, `site_content_history` 로 복원한다. 대표가 문구를 바꿀 때 코드를 고치지 않게 하는 것이 목적이다.
2. **일반 설정(`lib/settings`)** 도 같은 방식: 점검 모드, 리드 모드(사이트를 "광고 → 상담 신청" 전용으로 바꾸는 스위치), 보안 헤더, 관리자 허용 IP, 로그인 실패 잠금, 캐시 시간, 메일 발신자, 환불 정책, 메타 픽셀·채널톡 키. `proxy.ts` 가 30초 캐시로 읽어 요청 앞단에서 적용한다.
3. **SEO 설정(`lib/seo`)**: 검색 노출 스위치(끄면 robots 차단 + noindex), 제목 틀·기본 설명·OG 이미지, 페이지별 제목·설명, 구글·네이버·페이스북 소유 확인 코드(content 값만 입력), AI 크롤러 허용 + llms.txt, 조직 구조화 데이터(JSON-LD). `siteUrl()` 은 `NEXT_PUBLIC_SITE_URL`.
4. **권한**: `members.role` 이 `owner`(주관리자) / `admin`(부관리자) / `member`. DB 함수 `is_admin()`·`is_owner()`(security definer) 로 RLS 를 걸고, Route Handler 는 `requireAdmin()`·`requireOwner()` 로 막는다. 주관리자 전용: 관리자 관리·일반 설정·SEO 저장·CSV 다운로드. 관리자 행동은 `logAdmin()` 으로 `admin_logs` 에 남긴다(실패해도 본 작업은 막지 않음).
5. **Supabase 클라이언트 3종**: `client.ts`(브라우저, anon), `server.ts`(서버 컴포넌트·Route Handler, 쿠키 세션), `admin.ts`(service role, 서버 전용). service role 키는 `NEXT_PUBLIC_` 를 절대 붙이지 않고, 없으면 기능이 조용히 꺼지도록(`hasServiceRoleKey()`) 만든다.
6. **공개 POST API 는 요청 제한**: `rateLimit(key, limit, windowSec)` → DB 함수 `rate_limit_hit`(IP 는 해시만 저장). 서비스 역할 키가 없으면 fail-open.
7. **가격·정원은 서버(DB)가 결정한다.** 클라이언트가 보낸 금액을 믿지 않는다. 동시 예약에도 정원이 넘치지 않게 DB 함수로 처리하고, 미결제 예약은 15분 뒤 `pg_cron` 으로 해제한다.
8. **개인정보 최소 수집·자동 삭제**: 상담 신청은 이름·휴대폰·희망 시간·유입 경로·UTM 만 저장, 설문 원본은 저장하지 않음, 180일 뒤 크론으로 삭제. 마케팅 수신 동의는 별도 테이블에 일시·문구 버전과 함께 저장.
9. **광고 유입 추적**: `?utm_*` 를 브라우저에 30일 기억 → 상담 신청에 자동 저장 → 어드민에서 유입별 필터 + 메타 광고 리드 파일과 같은 열 순서의 CSV.
10. **시간은 전부 한국 시간(KST)** 기준으로 계산·표시한다(통계 집계, 캘린더, CSV).
11. **환경변수**는 `requireEnv()` 로 읽고, 비어 있으면 "어디에 무엇을 넣어야 하는지" 알려주는 에러를 낸다. CI 는 가짜 값으로 빌드만 한다.

### 5. 디자인 규칙 (rsc-platform `Design.md` 와 동일)
- 폰트 Pretendard Variable(`next/font/local`), `word-break: keep-all`, 크기는 `t-*` 유틸리티 클래스로만.
- 색은 `app/globals.css` 의 `--ds-*` CSS 변수 → `tailwind.config.ts` 이름(label·labelAlt·primary·line·fill·sand·positive·cautionary·negative …)으로만 쓴다. 임의 hex 금지. 어드민 "색상 테마" 가 이 변수를 바꾼다.
- 공통 컴포넌트는 `components/ui/ds.tsx`(Button·Card·Chip·Input·Badge…) 만 쓴다. 모바일 우선, 16px 좌우 여백, 가로 스크롤 금지.
- 카피는 대표가 준 문구를 그대로 쓰고 임의로 바꾸지 않는다. 바꿔야 하면 제안만 한다.
- 브랜드 색이 따로 있으면 `--ds-primary` 계열만 바꾸고 나머지 토큰은 유지한다.

### 6. 보안·개인정보 규칙 (절대)
- 고객 개인정보·비밀번호·API 키·토큰·연결 문자열을 답변·보고서·커밋·코드 주석에 쓰지 마라. 비밀값을 채팅으로 요구하지 마라(환경변수 설정 방법만 안내).
- 실제 고객 데이터를 읽거나 출력하지 말고 코드·스키마·설정과 가상 데이터로 확인해라.
- DB 변경은 `SCHEMA.sql` 에 블록을 추가하고 마이그레이션으로 적용한다. 고객 데이터 삭제·테이블 삭제는 내가 지시할 때만.
- 모든 테이블에 RLS. 공개 API 는 zod 검증 + 요청 제한. 관리자 API 는 `requireAdmin`.
- 사이트 문구·디자인·게시글은 어드민에서 대표가 편집한다. 네가 임의로 바꾸지 마라.

### 7. 작업 방식 (매 작업마다)
1. 큰 작업 전에는 무엇을 어떤 순서로 할지 짧게 알리고, 선택이 필요하면 물어본다.
2. 작업 단위가 끝나면: `npm run lint`, `npm run typecheck`, `npm test` 통과 → 로컬에서 화면 확인 → `ToDo.md` 에 M번호 항목으로 "무엇을 했고, 사용자가 할 일이 무엇인지" 기록 → 커밋 → 작업 브랜치와 `staging` 브랜치에 푸시 → 멈춘다.
3. 보고는 한국어로: 무엇이 바뀌었는지 + **비개발자가 직접 확인할 체크리스트**(어디를 열어 무엇을 보면 되는지) + 내가 해야 할 일(키 발급·계정 설정 등).
4. `main` 은 직접 건드리지 않는다. PR 은 초안(draft)으로 만들고, 병합은 내가 "PR 병합해라" 라고 할 때만.
5. 운영 배포는 내가 **"배포해"** 라고 할 때만. 배포 후 실서버에서 핵심 페이지·API 응답을 확인하고 결과를 보고한다.
6. 알림은 실패하거나 조치가 필요한 것 위주로. 빌드 중·완료 같은 단순 알림은 생략.
7. 외부 서비스(Supabase·Vercel·토스·메일 등)는 전부 무료 플랜. 유료가 필요하면 먼저 알린다.
8. 테스트는 외부 서비스 없이 도는 순수 함수·API 단위 테스트로 쓴다(`fakeDb`). 결제·환불·가입·예약처럼 돈·권한이 걸린 로직은 반드시 테스트를 붙인다.
9. 문서(`README.md`·`SETUP.md`·`FLOWS.md`)를 기능이 생길 때마다 같이 갱신한다. 나중에 다른 개발자가 README 만 읽고 이어받을 수 있어야 한다.

### 8. 마일스톤 순서 (이 순서로, 하나 끝날 때마다 보고하고 멈춤)
- **M0 준비**: 저장소·Next 프로젝트 생성, 디자인 토큰·폰트·`ds.tsx`, CI 워크플로, `SETUP.md`(준비물 체크리스트: 사업자·결제 가맹·소셜 로그인 앱·도메인), `Concept.md`(서비스 정의·원칙·기술 결정). Supabase 프로젝트 생성은 나에게 안내하고 키는 내가 넣는다.
- **M1 브랜드 사이트**: 메인·소개·[가격·혜택]·약관·개인정보처리방침·404/오류. 키 없이도 화면이 뜨게. SEO 기본(메타·OG·robots·sitemap·llms.txt·JSON-LD, 검색 노출 기본 "꺼짐").
- **M2 상담 신청**: 신청 폼 → `inquiries` 저장(요청 제한·zod·UTM·동의) → 관리자 메일 알림(Resend, 키 있을 때만).
- **M3 가입·로그인** [필요할 때만]: Supabase Auth 이메일 + 카카오(+ 네이버 직접 연동). 초대제면 `invite_codes`.
- **M4 어드민 기본**: `/admin` 로그인·권한(owner/admin)·대시보드·상담 신청 목록/상세/상태/메모·CSV·관리자 초대·활동 로그.
- **M5 상품/프로그램** [필요할 때만]: 어드민 등록·게시, 회원 목록·상세, Storage 이미지 업로드.
- **M6 예약·결제** [필요할 때만]: 토스 결제위젯·서버 confirm·웹훅·환불 정책·정원 제어·15분 홀드.
- **M7 어드민 고도화**: 사이트 관리(CMS)·일반 설정·SEO 설정·통계(매출·회원·상담·접속·전환 퍼널)·팝업·소식(블로그)·팀 캘린더.
- **M8 운영 준비**: Sentry, 점검 모드, 보안 헤더, 리드 모드, `MAINTENANCE.md`(월 1회 점검), smoke-check 워크플로, 실도메인 연결 안내(DNS·`NEXT_PUBLIC_SITE_URL`·Supabase Redirect URL·소셜 로그인 Redirect URI·웹훅 URL 변경 목록), 검색엔진 등록 안내(구글 서치콘솔·네이버 서치어드바이저·메타 도메인 인증은 어드민 SEO 설정에 content 값만 입력).

### 9. 환경변수 (SETUP.md 에 같은 표로 적어라)
```
NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY                 # 서버 전용
NEXT_PUBLIC_SITE_URL                      # 운영 https://도메인, 스테이징은 Preview 주소
NEXT_PUBLIC_APP_ENV                       # production / staging (STAGING 띠)
NEXT_PUBLIC_AUTH_PROVIDERS                # kakao,naver (준비되면)
NAVER_CLIENT_ID / NAVER_CLIENT_SECRET     # 네이버 직접 연동 시
NEXT_PUBLIC_TOSS_CLIENT_KEY / TOSS_SECRET_KEY / TOSS_WEBHOOK_SECRET   # 결제 시
RESEND_API_KEY / NOTIFY_FROM_EMAIL        # 메일
NEXT_PUBLIC_SENTRY_DSN                    # 오류 알림
VERCEL_DEPLOY_HOOK_PRODUCTION             # GitHub Secret (main 배포 게이트)
```

### 10. 지금 바로 할 일
1. 위 0번 서비스 정보에서 비어 있거나 애매한 항목을 질문 목록으로 정리해 나에게 물어봐라(한 번에 모아서).
2. 참고 저장소에 접근할 수 있으면 1번 파일들을 읽고 "가져올 것 / 새로 만들 것 / 버릴 것" 목록을 보여줘라.
3. 내 답을 받은 뒤 M0 부터 시작해라.

## (여기까지 복사)

---

### 사용 메모
- 새 세션에 GitHub 저장소 2개(새 저장소 + `raumsocialclub/rsc-platform`)를 함께 연결하면 1번 "참고 저장소" 절이 그대로 동작한다. 연결할 수 없으면 그 절을 지워도 나머지 규칙만으로 같은 구조가 나온다.
- 디자인 시안(피그마·HTML)이 있으면 0번 "디자인 참고" 에 링크를 넣고 `design/` 폴더에 HTML 을 두라고 지시하면 된다.
- 이 사이트에서 유료 전환을 피하려고 쓴 결정(Supabase 브랜칭 미사용, Vercel Hobby, Sentry 무료, Resend 무료 한도)이 2번·7번에 들어 있다.
