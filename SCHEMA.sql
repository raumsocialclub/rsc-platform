-- RSC Supabase schema. Run in SQL editor in order.
create extension if not exists "pgcrypto";

-- ---------- enums
create type member_status as enum ('active','paused','withdrawn');
create type member_role as enum ('member','admin','owner');   -- owner: 주관리자 (M12)
create type program_kind as enum ('single','season');
create type booking_status as enum ('pending','confirmed','cancelled','expired','attended');
create type payment_status as enum ('ready','paid','cancelled','partial_cancelled','failed');
create type inquiry_status as enum ('pending','contacted','invited','closed');

-- ---------- members (1:1 with auth.users)
create table members (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  role member_role not null default 'member',
  status member_status not null default 'active',
  invite_code_id uuid,
  memo text,
  provider text not null default 'email',    -- 가입 경로: email | kakao | google (M7)
  last_login_at timestamptz,                  -- M12
  created_at timestamptz not null default now()
);

-- ---------- membership plans (pricing page reads from here)
create table membership_plans (
  id text primary key,                       -- 'preview','access','signature'
  name text not null,
  price int not null,                        -- KRW, VAT incl.
  founding_price int,
  period_months int,                          -- null = one-off
  basic_events int, premium_events int, invites int,
  meeting_room int, seminar_room int, connection_included int,
  description text,
  sort int default 0
);
insert into membership_plans values
 ('preview','RSC PREVIEW',165000,null,null,1,0,0,0,0,0,'가입 전 1회 경험',1),
 ('access','RSC ACCESS',3300000,2400000,12,8,0,8,2,2,1,'검증된 싱글 커뮤니티',2),
 ('signature','RSC SIGNATURE',8800000,7200000,12,18,4,12,4,4,3,'커뮤니티 + 관계 프로그램 + 컨시어지',3);

create table memberships (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members(id) on delete cascade,
  plan_id text not null references membership_plans(id),
  starts_at date not null,
  ends_at date,
  is_founding boolean default false,
  paid_amount int not null,
  payment_id uuid,
  status text not null default 'active',     -- active | expired | held | cancelled
  created_at timestamptz default now()
);

-- ---------- programs & sessions
create table programs (
  id uuid primary key default gen_random_uuid(),
  kind program_kind not null default 'single',
  name text not null,
  subtitle text,
  category text,                              -- WELLNESS | WINE | SOCIAL | CULTURE | SOLO
  place text,
  short_desc text,
  description text,
  image_url text,
  flow jsonb default '[]',                    -- [{"t":"10:00","d":"체크인"}]
  capacity int not null default 20,
  price int not null,
  member_price int,
  is_published boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table sessions (                       -- one row per date (season = 6 rows)
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references programs(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz,
  capacity int not null,
  seq int default 1,                          -- season week number
  status text default 'open'                  -- open | closed | cancelled
);
create index on sessions(program_id, starts_at);

-- ---------- bookings & payments
create table bookings (
  id uuid primary key default gen_random_uuid(),
  order_id text unique not null,              -- 'RSC-20260918-XXXX' (sent to Toss as orderId)
  member_id uuid not null references members(id),
  program_id uuid not null references programs(id),
  session_id uuid not null references sessions(id),
  qty int not null default 1,
  unit_price int not null,
  amount int not null,
  status booking_status not null default 'pending',
  expires_at timestamptz not null default now() + interval '15 minutes',
  cancelled_at timestamptz,
  created_at timestamptz default now()
);
create index on bookings(member_id, status);
create index on bookings(session_id, status);

create table payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references bookings(id),
  membership_id uuid references memberships(id),
  member_id uuid not null references members(id),
  provider text not null default 'toss',
  payment_key text unique,                    -- Toss paymentKey
  order_id text not null,
  method text,                                -- 카드 | 카카오페이 | 네이버페이 | 토스페이 | 계좌이체
  amount int not null,
  status payment_status not null default 'ready',
  receipt_url text,
  raw jsonb,                                  -- Toss confirm response
  approved_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz default now()
);

-- ---------- inquiries (Fit Check) & invites
-- 개인정보 최소화: answers 에는 {route, slot} 만 저장 (설문 답변 원본은 저장하지 않음). utm 은 광고 유입 매개변수(utm_source 등).
-- 보관 180일 → purge_expired_inquiries 크론이 자동 삭제 (개인정보처리방침 제4조).
create table inquiries (
  id uuid primary key default gen_random_uuid(),
  name text, phone text, email text,
  answers jsonb not null,
  result_type text,
  status inquiry_status not null default 'pending',
  memo text,
  utm jsonb,
  created_at timestamptz default now(),
  -- CRM 시트 연동 (lib/crm/inquiries.ts): 같은 전화번호의 CRM관리 콜 결과(crm_status: done·callback·…)·시도 횟수와, 연동이 마지막으로 적은 상태(crm_applied).
  -- 지금 status 가 crm_applied 와 같거나 pending 일 때만 연동이 다시 적는다 — 관리자가 직접 바꾼 상태는 존중. invited 는 바꾸지 않는다
  crm_status text,
  crm_attempts smallint,
  crm_applied inquiry_status,
  crm_synced_at timestamptz,
  -- 가입 신청 승인 (2026-11-23, 마이그레이션 inquiries_join_approval): 프로필 진단 응답(answers->>'form' = 'match') = 라움소셜클럽 가입 요청자.
  -- 어드민 「가입 신청」(/admin/join)에서 승인하면 approved_at·approved_by 가 적히고 「가입완료」. null 이면 승인 대기. 상담 상태(status)와 별개
  approved_at timestamptz,
  approved_by uuid references members(id) on delete set null
);
create index inquiries_join_idx on inquiries ((answers->>'form'), approved_at);

create table invite_codes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,                  -- RSC-XXXX-XXXX
  inquiry_id uuid references inquiries(id) on delete set null,  -- 상담 기록이 180일 뒤 지워져도 코드 이력은 남긴다
  issued_to_name text, issued_to_phone text,
  expires_at timestamptz default now() + interval '30 days',
  used_by uuid references members(id),
  used_at timestamptz,
  created_by uuid references members(id),
  created_at timestamptz default now()
);

create table guest_passes (                    -- 지인 초대권 (연 8/12매)
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members(id),
  membership_id uuid references memberships(id),
  booking_id uuid references bookings(id),
  guest_name text,
  used_at timestamptz default now()
);

-- ---------- seat reservation (atomic)
create or replace function reserve_seat(p_session uuid, p_member uuid, p_qty int)
returns bookings language plpgsql security definer as $$
declare s sessions; p programs; taken int; b bookings; oid text;
begin
  select * into s from sessions where id = p_session for update;
  if s is null or s.status <> 'open' then raise exception 'SESSION_CLOSED'; end if;
  select * into p from programs where id = s.program_id;
  select coalesce(sum(qty),0) into taken from bookings
    where session_id = p_session and status in ('pending','confirmed','attended')
      and (status <> 'pending' or expires_at > now());
  if taken + p_qty > s.capacity then raise exception 'SOLD_OUT'; end if;
  oid := 'RSC-' || to_char(now(),'YYYYMMDD') || '-' || upper(substr(gen_random_uuid()::text,1,6));
  insert into bookings(order_id, member_id, program_id, session_id, qty, unit_price, amount)
    values (oid, p_member, p.id, p_session, p_qty, coalesce(p.member_price, p.price), coalesce(p.member_price, p.price) * p_qty)
    returning * into b;
  return b;
end $$;

-- remaining seats view
create view session_availability as
select s.id as session_id, s.program_id, s.starts_at, s.capacity,
  s.capacity - coalesce((select sum(qty) from bookings b where b.session_id = s.id
     and b.status in ('confirmed','attended') or (b.session_id = s.id and b.status='pending' and b.expires_at > now())),0) as remaining
from sessions s;

-- expire abandoned pending bookings (schedule with pg_cron every 5 min)
create or replace function expire_pending_bookings() returns void language sql as $$
  update bookings set status='expired' where status='pending' and expires_at < now();
$$;

-- ---------- RLS
alter table members enable row level security;
alter table bookings enable row level security;
alter table payments enable row level security;
alter table memberships enable row level security;
alter table programs enable row level security;
alter table sessions enable row level security;
alter table inquiries enable row level security;
alter table invite_codes enable row level security;
alter table guest_passes enable row level security;
alter table membership_plans enable row level security;

-- SECURITY DEFINER: members RLS 정책 안에서 members 를 다시 읽을 때 무한 재귀를 막는다.
-- is_admin: 부관리자·주관리자 모두. 정지(paused)·탈퇴 계정은 권한 없음 (M12)
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from members where id = auth.uid() and role in ('admin','owner') and status = 'active');
$$;
grant execute on function is_admin() to anon, authenticated;
create or replace function is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from members where id = auth.uid() and role = 'owner' and status = 'active');
$$;
grant execute on function is_owner() to anon, authenticated;

create policy "self read" on members for select using (id = auth.uid() or is_admin());
create policy "self update" on members for update using (id = auth.uid() or is_admin());
create policy "admin all members" on members for all using (is_admin());

create policy "published programs" on programs for select using (is_published or is_admin());
create policy "admin programs" on programs for all using (is_admin());
create policy "sessions read" on sessions for select using (true);
create policy "admin sessions" on sessions for all using (is_admin());
create policy "plans read" on membership_plans for select using (true);
create policy "admin plans" on membership_plans for all using (is_admin());

create policy "own bookings" on bookings for select using (member_id = auth.uid() or is_admin());
create policy "admin bookings" on bookings for all using (is_admin());
create policy "own payments" on payments for select using (member_id = auth.uid() or is_admin());
create policy "own memberships" on memberships for select using (member_id = auth.uid() or is_admin());
create policy "own passes" on guest_passes for select using (member_id = auth.uid() or is_admin());

-- (2026-11-04 삭제) create policy "anyone can submit inquiry" on inquiries for insert with check (true);
--   상담 신청·설문 저장은 서버 Route Handler(service role)만 한다. 공개 anon 키로 DB 에 직접 넣는 스팸을 막기 위함 (아래 "공개 API 요청 제한" 참고)
create policy "admin inquiries" on inquiries for all using (is_admin());
create policy "admin invites" on invite_codes for all using (is_admin());
-- invite code validation & booking/payment writes go through server Route Handlers using the service role key.

-- ---------- auth trigger: create members row on signup
-- 이메일 가입은 메타데이터의 invite_code 가 유효해야만 계정이 만들어진다 (초대제 원칙을 DB에서 강제).
-- 소셜 가입은 코드 없이 계정이 만들어지고, members.invite_code_id 가 비어 있으면 앱에서 코드 입력을 요구한다.
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare v_code text; v invite_codes; v_provider text; v_inv admin_invites; v_inv_id uuid;
begin
  v_provider := coalesce(new.raw_app_meta_data->>'provider', 'email');
  -- M12: admin_invite(초대 id, user_metadata 또는 app_metadata) 가 있고 초대 이메일이 계정 이메일과 같으면 초대코드 없이 관리자 계정.
  -- (GoTrue admin createUser 는 app_metadata 를 INSERT 뒤에 붙일 수 있어 user_metadata 로도 받는다)
  v_inv_id := nullif(coalesce(new.raw_app_meta_data->>'admin_invite', new.raw_user_meta_data->>'admin_invite', ''), '')::uuid;
  if v_inv_id is not null then
    select * into v_inv from admin_invites where id = v_inv_id for update;
    if v_inv.id is null or v_inv.kind <> 'invite' or v_inv.used_at is not null or v_inv.revoked_at is not null or v_inv.expires_at < now()
       or lower(v_inv.email) <> lower(coalesce(new.email, '')) then
      raise exception 'ADMIN_INVITE_INVALID';
    end if;
    insert into members(id, name, email, role, provider)
    values (new.id, coalesce(nullif(new.raw_user_meta_data->>'name', ''), v_inv.name, ''), new.email, v_inv.role, v_provider)
    on conflict (id) do nothing;
    update admin_invites set used_at = now(), used_by = new.id where id = v_inv.id;
    return new;
  end if;
  v_code := upper(trim(coalesce(new.raw_user_meta_data->>'invite_code', '')));
  if v_code <> '' then
    select * into v from invite_codes where code = v_code for update;
  end if;
  if v_provider = 'email' then
    if v.id is null then raise exception 'INVITE_REQUIRED'; end if;
    if v.used_by is not null or (v.expires_at is not null and v.expires_at < now()) then raise exception 'INVITE_INVALID'; end if;
  end if;
  insert into members(id, name, email, phone, invite_code_id, provider)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name', ''),
    new.email,
    new.raw_user_meta_data->>'phone',
    case when v.id is not null and v.used_by is null then v.id else null end,
    v_provider
  )
  on conflict (id) do nothing;
  if v.id is not null and v.used_by is null then
    update invite_codes set used_by = new.id, used_at = now() where id = v.id;
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- ---------- invite code RPCs (M3)
-- 가입 전 검증: 로그인 없이 호출. 코드 존재·미사용·미만료 여부만 알려준다.
create or replace function verify_invite_code(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v invite_codes;
begin
  select * into v from invite_codes where code = upper(trim(p_code));
  if v.id is null then return jsonb_build_object('valid', false, 'reason', 'NOT_FOUND'); end if;
  if v.used_by is not null then return jsonb_build_object('valid', false, 'reason', 'USED'); end if;
  if v.expires_at is not null and v.expires_at < now() then return jsonb_build_object('valid', false, 'reason', 'EXPIRED'); end if;
  return jsonb_build_object('valid', true, 'code', v.code, 'name', v.issued_to_name);
end $$;
revoke all on function verify_invite_code(text) from public;
grant execute on function verify_invite_code(text) to anon, authenticated;

-- 로그인한 사용자가 코드를 사용 처리한다 (소셜 가입 후 코드 입력). 원자적.
create or replace function consume_invite_code(p_code text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v invite_codes; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select * into v from invite_codes where code = upper(trim(p_code)) for update;
  if v.id is null or v.used_by is not null or (v.expires_at is not null and v.expires_at < now()) then return false; end if;
  update invite_codes set used_by = uid, used_at = now() where id = v.id;
  update members set invite_code_id = v.id where id = uid;
  return true;
end $$;
revoke all on function consume_invite_code(text) from public, anon;
grant execute on function consume_invite_code(text) to authenticated;

-- ---------- invite code issue (M4, 어드민 전용, 30일 만료)
create or replace function issue_invite_code(p_inquiry uuid default null, p_name text default null, p_phone text default null)
returns invite_codes language plpgsql security definer set search_path = public as $$
declare v invite_codes; v_code text; alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i int;
begin
  if not is_admin() then raise exception 'FORBIDDEN'; end if;
  loop
    v_code := 'RSC-';
    for i in 1..8 loop
      v_code := v_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
      if i = 4 then v_code := v_code || '-'; end if;
    end loop;
    exit when not exists (select 1 from invite_codes where code = v_code);
  end loop;
  insert into invite_codes(code, inquiry_id, issued_to_name, issued_to_phone, expires_at, created_by)
  values (v_code, p_inquiry, p_name, p_phone, now() + interval '30 days', auth.uid())
  returning * into v;
  if p_inquiry is not null then
    update inquiries set status = 'invited' where id = p_inquiry;
  end if;
  return v;
end $$;
revoke all on function issue_invite_code(uuid, text, text) from public, anon;
grant execute on function issue_invite_code(uuid, text, text) to authenticated;

-- ---------- security hardening (Supabase security advisor 권고, 2026-09-22)
alter view session_availability set (security_invoker = true);
alter function reserve_seat(uuid, uuid, int) set search_path = public;
alter function expire_pending_bookings() set search_path = public;
alter function is_admin() set search_path = public;
alter function handle_new_user() set search_path = public;
-- SECURITY DEFINER 함수는 서버(service role)·트리거에서만 호출한다.
revoke execute on function reserve_seat(uuid, uuid, int) from anon, authenticated, public;
revoke execute on function handle_new_user() from anon, authenticated, public;
revoke execute on function expire_pending_bookings() from anon, authenticated, public;

-- ---------- M5: Storage 버킷 (프로그램 이미지, 공개 읽기 · 관리자 쓰기)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('programs', 'programs', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true;
create policy "programs public read" on storage.objects for select using (bucket_id = 'programs');
create policy "programs admin insert" on storage.objects for insert with check (bucket_id = 'programs' and public.is_admin());
create policy "programs admin update" on storage.objects for update using (bucket_id = 'programs' and public.is_admin());
create policy "programs admin delete" on storage.objects for delete using (bucket_id = 'programs' and public.is_admin());

-- ---------- M5: 잔여석 함수 (회원은 bookings RLS 때문에 남의 예약을 못 보므로 SECURITY DEFINER 로 계산)
create or replace function session_remaining(p_session uuid)
returns int language sql stable security definer set search_path = public as $$
  select s.capacity - coalesce((
    select sum(b.qty)::int from bookings b
    where b.session_id = s.id
      and (b.status in ('confirmed','attended') or (b.status = 'pending' and b.expires_at > now()))
  ), 0)
  from sessions s where s.id = p_session;
$$;
grant execute on function session_remaining(uuid) to anon, authenticated;
drop view if exists session_availability;
create view session_availability with (security_invoker = true) as
select s.id as session_id, s.program_id, s.starts_at, s.capacity, session_remaining(s.id) as remaining
from sessions s;
grant select on session_availability to anon, authenticated;

-- programs.updated_at 자동 갱신
create or replace function set_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
create trigger programs_updated_at before update on programs for each row execute function set_updated_at();

-- ---------- M6: pg_cron — 15분 미결제 예약 만료 (Dashboard → Database → Extensions → pg_cron 켠 뒤 실행)
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
select cron.schedule('expire-bookings', '*/5 * * * *', $$select public.expire_pending_bookings()$$);

-- ---------- M6: 로그인 회원 본인 예약 (reserve_seat 래퍼, member_id = auth.uid())
-- 같은 회차에 이미 유효한 예약(확정 또는 미만료 pending)이 있으면 그 예약을 돌려준다(중복 홀드 방지).
create or replace function book_session(p_session uuid)
returns bookings language plpgsql security definer set search_path = public as $$
declare m members; b bookings; p programs; s sessions;
begin
  select * into m from members where id = auth.uid();
  if m is null then raise exception 'NOT_MEMBER'; end if;
  if m.status <> 'active' then raise exception 'MEMBER_INACTIVE'; end if;
  if m.invite_code_id is null then raise exception 'NOT_INVITED'; end if;
  select * into s from sessions where id = p_session;
  if s is null then raise exception 'SESSION_NOT_FOUND'; end if;
  select * into p from programs where id = s.program_id;
  if p is null or not coalesce(p.is_published, false) then raise exception 'PROGRAM_UNPUBLISHED'; end if;
  if s.starts_at < now() then raise exception 'SESSION_PAST'; end if;
  select * into b from bookings
    where member_id = m.id and session_id = p_session
      and (status in ('confirmed','attended') or (status = 'pending' and expires_at > now()))
    order by created_at desc limit 1;
  if b is not null then return b; end if;
  b := reserve_seat(p_session, m.id, 1);
  return b;
end $$;
revoke all on function book_session(uuid) from public, anon;
grant execute on function book_session(uuid) to authenticated;

-- ---------- M9: 사이트 콘텐츠 관리(CMS) + 접속 통계 + 관리자 활동 로그
create table site_content (
  id text primary key,                        -- 'home.hero' 등 (lib/cms/schema.ts)
  page text not null,                         -- global | home | pricing | benefits | legal
  data jsonb not null default '{}',
  updated_at timestamptz default now(),
  updated_by uuid references members(id)
);
create table site_content_history (
  id bigserial primary key,
  content_id text not null,
  data jsonb not null,
  saved_at timestamptz default now(),
  saved_by uuid references members(id)
);
create index on site_content_history(content_id, saved_at desc);
create table page_views (
  id bigserial primary key,
  ts timestamptz not null default now(),
  path text not null,
  referrer text, ref_host text,
  utm_source text, utm_medium text, utm_campaign text,
  visitor_id text, member_id uuid,
  device text, country text
);
create index on page_views(ts);
create index on page_views(path, ts);
create table admin_logs (
  id bigserial primary key,
  ts timestamptz not null default now(),
  admin_id uuid references members(id),
  action text not null,
  target text,
  detail jsonb
);
create index on admin_logs(ts desc);
alter table site_content enable row level security;
alter table site_content_history enable row level security;
alter table page_views enable row level security;
alter table admin_logs enable row level security;
create policy "site content public read" on site_content for select using (true);
create policy "site content admin write" on site_content for all using (is_admin());
create policy "site history admin" on site_content_history for all using (is_admin());
create policy "page views admin read" on page_views for select using (is_admin());   -- insert 는 서버(service role)
create policy "admin logs admin" on admin_logs for all using (is_admin());

create or replace function stats_page_views(p_from timestamptz, p_to timestamptz)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not is_admin() then raise exception 'FORBIDDEN'; end if;
  select jsonb_build_object(
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', d, 'pv', pv, 'uv', uv) order by d), '[]') from (
        select to_char(ts at time zone 'Asia/Seoul', 'YYYY-MM-DD') d, count(*) pv, count(distinct visitor_id) uv
        from page_views where ts >= p_from and ts < p_to group by 1) x),
    'paths', (select coalesce(jsonb_agg(jsonb_build_object('path', path, 'pv', pv, 'uv', uv) order by pv desc), '[]') from (
        select path, count(*) pv, count(distinct visitor_id) uv from page_views where ts >= p_from and ts < p_to group by 1 order by 2 desc limit 15) x),
    'referrers', (select coalesce(jsonb_agg(jsonb_build_object('host', host, 'pv', pv) order by pv desc), '[]') from (
        select coalesce(nullif(ref_host, ''), '(직접 접속)') host, count(*) pv from page_views where ts >= p_from and ts < p_to group by 1 order by 2 desc limit 10) x),
    'devices', (select coalesce(jsonb_agg(jsonb_build_object('device', device, 'pv', pv)), '[]') from (
        select coalesce(device, 'unknown') device, count(*) pv from page_views where ts >= p_from and ts < p_to group by 1) x),
    'countries', (select coalesce(jsonb_agg(jsonb_build_object('country', country, 'pv', pv) order by pv desc), '[]') from (
        select coalesce(country, '??') country, count(*) pv from page_views where ts >= p_from and ts < p_to group by 1 order by 2 desc limit 8) x),
    'totals', (select jsonb_build_object('pv', count(*), 'uv', count(distinct visitor_id), 'members', count(distinct member_id)) from page_views where ts >= p_from and ts < p_to)
  ) into r;
  return r;
end $$;
revoke all on function stats_page_views(timestamptz, timestamptz) from public, anon;
grant execute on function stats_page_views(timestamptz, timestamptz) to authenticated;

-- 사이트 이미지 버킷 (로고·섹션 사진)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site', 'site', true, 10485760, array['image/jpeg','image/png','image/webp','image/svg+xml'])
on conflict (id) do update set public = true;
create policy "site public read" on storage.objects for select using (bucket_id = 'site');
create policy "site admin insert" on storage.objects for insert with check (bucket_id = 'site' and public.is_admin());
create policy "site admin update" on storage.objects for update using (bucket_id = 'site' and public.is_admin());
create policy "site admin delete" on storage.objects for delete using (bucket_id = 'site' and public.is_admin());

-- ---------- M10: 일반 설정 — 로그인 연속 실패 잠금 (서버 service role 전용, 정책 없음)
create table login_attempts (
  key text primary key,                       -- email:… 또는 ip:…
  fails int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table login_attempts enable row level security;
-- 일반 설정 값은 site_content 의 'settings.*' 문서에 저장 (lib/settings/schema.ts)

-- ---------- M11: SEO · GEO + 소식 게시판
-- SEO 설정 값은 site_content 의 'seo.*' 문서에 저장 (lib/seo/schema.ts). FAQ 는 'home.faq'
create table posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,                  -- /news/<slug>
  title text not null,
  category text not null default '소식',      -- 소식 | 프로그램 | 행사 후기 | 공지
  summary text,
  body text not null default '',              -- 간단 마크다운 (components/Markdown.tsx)
  cover_image text,
  published boolean not null default false,
  published_at timestamptz,
  event_date date,                            -- M16: 행사 일자(선택). 소식 목록 연도·월 탭 분류 기준, 비우면 발행일
  apply_open boolean not null default true,   -- M24: 소식 목록·상세에 「참여하기」 버튼(→ /match-check?src=prereg&event=slug 사전등록 설문으로 참여 신청) 표시
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references members(id)
);
create index posts_published_idx on posts(published, published_at desc);

-- M24 (2026-11-25): 소식(프로그램) 참여 신청자 DB. 소식 「참여하기」 → 사전등록 설문(또는 이미 설문을 낸 사람은 휴대폰 확인) → 한 사람(inquiries 행)당 소식 하나에 한 건.
-- inquiries 가 180일 뒤 자동 삭제되면 함께 지워진다(on delete cascade) → 보관 기간이 설문 응답과 같다. 어드민 「프로그램 참여 신청」(/admin/events)에서 참석 확정·취소·메모·CSV.
create table event_applications (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts(id) on delete cascade,
  inquiry_id uuid not null references inquiries(id) on delete cascade,
  status text not null default 'applied' check (status in ('applied','confirmed','cancelled')), -- 신청 | 참석 확정 | 취소
  source text not null default 'quick' check (source in ('quick','survey')),                   -- quick 휴대폰 확인으로 바로 신청 | survey 설문 제출과 함께
  memo text,
  status_at timestamptz,
  status_by uuid references members(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (post_id, inquiry_id)
);
create index event_applications_post_idx on event_applications(post_id, created_at desc);
create index event_applications_inquiry_idx on event_applications(inquiry_id);
create trigger event_applications_updated_at before update on event_applications for each row execute function set_updated_at();
alter table event_applications enable row level security;
create policy "admin event_applications" on event_applications for all using (is_admin()) with check (is_admin());
create trigger posts_updated_at before update on posts for each row execute function set_updated_at();
alter table posts enable row level security;
create policy "posts public read" on posts for select using (published = true or is_admin());
create policy "posts admin write" on posts for all using (is_admin()) with check (is_admin());

-- ---------- M17: 홈 팝업 — 어드민 /admin/popups 에서 1:1(1000×1000) · 4:5(1080×1350) 사진 등록. 켜짐 + 기간 안인 것만 홈에 노출
create table popups (
  id uuid primary key default gen_random_uuid(),
  title text not null,                        -- 관리용 이름
  image_url text not null,                    -- site 버킷 공개 URL (업로드 시 비율에 맞춰 잘라 저장)
  ratio text not null default '1:1' check (ratio in ('1:1', '4:5')),
  link_url text,                              -- 클릭 시 이동 (/경로 또는 https://)
  starts_at timestamptz,                      -- 비우면 바로
  ends_at timestamptz,                        -- 비우면 계속
  active boolean not null default true,
  sort_order int not null default 0,          -- 작을수록 먼저
  created_by uuid references members(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index popups_live_idx on popups(active, sort_order);
create trigger popups_updated_at before update on popups for each row execute function set_updated_at();
alter table popups enable row level security;
create policy "popups public read" on popups for select using ((active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now())) or is_admin());
create policy "popups admin write" on popups for all using (is_admin()) with check (is_admin());

-- ---------- M18: 콜 현황 대시보드 — 구글 시트(CRM)의 1차·2차·3차 콜 결과와 인터뷰 메모를 /admin/calls 에서 실시간으로 본다.
-- 시트는 Apps Script 웹앱(deploy/crm-sheet-webapp.gs)으로 읽고, 여기에는 "바뀐 칸" 만 남긴다. 이름·전화 등 개인정보는 저장하지 않는다(키는 시트 id 또는 전화 해시).
create table crm_call_state (
  lead_key text primary key,                  -- 'p:<전화 sha256 앞 16자>' (같은 전화면 탭이 달라도 한 사람. 2026-10-27 전에는 '<탭>|<시트 id>')
  tab text not null,
  calls jsonb not null default '[]',          -- ["1차 셀","2차 셀","3차 셀"] 마지막으로 본 값
  memo text not null default '',
  note_hash text not null default '',        -- 인터뷰 노트는 내용 대신 해시만 (변경 감지용)
  first_seen_at timestamptz not null default now(),
  changed_at timestamptz not null default now()
);
create table crm_call_events (
  id bigserial primary key,
  lead_key text not null,
  tab text not null,
  field text not null check (field in ('call1', 'call2', 'call3', 'memo', 'note', 'new')),
  "before" text not null default '',
  "after" text not null default '',
  at timestamptz not null default now()
);
create index crm_call_events_at_idx on crm_call_events(at desc);
alter table crm_call_state enable row level security;
alter table crm_call_events enable row level security;
create policy "crm call state admin" on crm_call_state for all using (is_admin()) with check (is_admin());
create policy "crm call events admin" on crm_call_events for all using (is_admin()) with check (is_admin());
-- 이벤트는 앱이 읽을 때마다 30일 지난 것을 지운다 (lib/crm/events.ts)

-- ---------- M12: 관리자 관리 — 주관리자(owner)가 부관리자(admin) 초대. 링크 토큰은 해시만 저장, 48시간, 1회용
-- (members.role 에 'owner' 추가, members.last_login_at, is_admin/is_owner, handle_new_user 의 admin_invite 경로는 위에 반영)
create table admin_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text not null default '',
  role member_role not null default 'admin',
  token_hash text not null unique,
  invited_by uuid references members(id),
  expires_at timestamptz not null default now() + interval '48 hours',
  used_at timestamptz,
  used_by uuid,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  -- M16: 'invite' 부관리자 초대(48h) · 'reset' 관리자 비밀번호 재설정 링크(24h). 재설정 행은 계정 생성에 쓸 수 없다(handle_new_user 가 거부)
  kind text not null default 'invite' check (kind in ('invite', 'reset'))
);
create index admin_invites_email_idx on admin_invites(email);
alter table admin_invites enable row level security;
create policy "admin invites owner" on admin_invites for all using (is_owner()) with check (is_owner());
-- 주관리자 지정: update members set role = 'owner' where lower(email) = '<주관리자 이메일>';

-- ---------- 개인정보처리방침 보유 기간과 일치 (매일 03:17 UTC):
--   로그인 보안 기록 30일, 접속 기록 1년, 관리자 활동 기록 1년(방침 제4조 7호),
--   관리자 접근권한 부여·변경·말소 이력(action 'admin.*')은 안전성 확보조치 기준에 따라 3년 보관 후 삭제.
create or replace function purge_expired_logs() returns void language sql security definer set search_path = public as $$
  delete from login_attempts where updated_at < now() - interval '30 days';
  delete from page_views where ts < now() - interval '1 year';
  delete from admin_logs where ts < now() - interval '1 year' and action not like 'admin.%';
  delete from admin_logs where ts < now() - interval '3 years';
$$;
revoke all on function purge_expired_logs() from public, anon, authenticated;
select cron.schedule('purge-expired-logs', '17 3 * * *', $$select public.purge_expired_logs()$$);

-- ---------- 상담 신청(inquiries) 180일 보관 → 자동 삭제 (매일 03:23 UTC). invite_codes.inquiry_id 는 on delete set null.
create or replace function purge_expired_inquiries() returns void language sql security definer set search_path = public as $$
  delete from inquiries where created_at < now() - interval '180 days';
$$;
revoke all on function purge_expired_inquiries() from public, anon, authenticated;
select cron.schedule('purge-expired-inquiries', '23 3 * * *', $$select public.purge_expired_inquiries()$$);

-- ---------- 2026-11-04: 공개 API 요청 제한 + 익명 insert 정책 제거 (바이브코딩 보안 점검)
-- rate_limits: 같은 IP(해시) 가 짧은 시간에 공개 API 를 너무 많이 부르면 429 (lib/ratelimit.ts). 서버 service role 전용, 정책 없음.
create table if not exists rate_limits (
  key text primary key,                       -- 용도:IP해시 (원본 IP 는 저장하지 않음)
  hits int not null default 0,
  window_start timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table rate_limits enable row level security;
-- 한 번 호출 = 1회 기록. 창이 지났으면 1부터 다시 센다. 반환 {allowed, hits, retry_after(초)}
create or replace function rate_limit_hit(p_key text, p_limit int, p_window_sec int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r rate_limits; v_now timestamptz := now(); v_win interval := make_interval(secs => p_window_sec);
begin
  insert into rate_limits(key, hits, window_start, updated_at) values (p_key, 1, v_now, v_now)
  on conflict (key) do update set
    hits = case when rate_limits.window_start + v_win <= v_now then 1 else rate_limits.hits + 1 end,
    window_start = case when rate_limits.window_start + v_win <= v_now then v_now else rate_limits.window_start end,
    updated_at = v_now
  returning * into r;
  return jsonb_build_object('allowed', r.hits <= p_limit, 'hits', r.hits,
    'retry_after', greatest(1, ceil(extract(epoch from (r.window_start + v_win - v_now)))::int));
end $$;
revoke all on function rate_limit_hit(text, int, int) from public, anon, authenticated;
-- 하루 지난 제한 기록은 매일 purge_expired_logs 가 지운다
create or replace function purge_expired_logs() returns void language sql security definer set search_path = public as $$
  delete from login_attempts where updated_at < now() - interval '30 days';
  delete from rate_limits where updated_at < now() - interval '1 day';
  delete from page_views where ts < now() - interval '1 year';
  delete from admin_logs where ts < now() - interval '1 year' and action not like 'admin.%';
  delete from admin_logs where ts < now() - interval '3 years';
$$;
-- inquiries 익명 insert 정책 제거: 공개 anon 키로 REST 에 직접 insert 하던 길을 막는다. 저장은 /api/inquiries·/api/apply (service role) 만.
drop policy if exists "anyone can submit inquiry" on inquiries;

-- ---------- 2026-11-04: 상담 전 설문(/apply/<토큰>) 공용 비밀 링크. 관리자가 만들어 전화 상담을 마친 분들에게 전달, 로그인 없이 누구나 작성·재전달 가능, 기본 90일, 취소 가능.
-- 응답은 inquiries 행(answers.form = 'apply', answers.linkId = 링크 id). phone·inquiry_id·response_id·used_at 은 처음(개인별 1회 링크) 설계의 흔적으로 쓰지 않는다.
create table apply_links (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,                 -- /apply/<token> (22자 base64url 난수)
  name text not null default '',              -- 링크 이름(용도, 예: 11월 전화상담 완료자)
  phone text,                                 -- (미사용)
  memo text,
  inquiry_id uuid references inquiries(id) on delete set null,   -- (미사용)
  response_id uuid references inquiries(id) on delete set null,  -- (미사용)
  created_by uuid references members(id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '90 days',
  used_at timestamptz,                        -- (미사용)
  revoked_at timestamptz,                     -- 관리자 취소
  uses int not null default 0,                -- 응답 수(표시용. 정확한 수는 inquiries 에서 센다)
  last_used_at timestamptz                    -- 마지막 응답 시각
);
alter table apply_links enable row level security;
create policy "admin apply links" on apply_links for all using (is_admin()) with check (is_admin());
-- 방문자 쪽 토큰 확인·제출 처리는 서버(service role)만 한다 (app/api/apply, app/(public)/apply/[token])

-- ---------- 2026-11-11: 제휴문의 (/partner 양식 → /admin/partners). 상담 신청(inquiries)과 분리: CRM·초대코드·리드 모드와 무관한 사업 제휴 접수.
-- 저장은 /api/partner (service role) 만. 보관 1년 → purge_expired_partner_inquiries 크론.
create table partner_inquiries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('brand', 'corporate', 'venue', 'other')),  -- 브랜드·콘텐츠 / 기업·단체 / 공간·행사 / 기타
  company text not null,                      -- 회사 · 브랜드명
  name text not null,                         -- 담당자명
  phone text not null,
  email text not null,
  message text not null,
  status text not null default 'new' check (status in ('new', 'reviewing', 'done', 'declined')),
  memo text,
  consent_at timestamptz not null default now(),
  consent_version text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index partner_inquiries_list_idx on partner_inquiries(status, created_at desc);
create trigger partner_inquiries_updated_at before update on partner_inquiries for each row execute function set_updated_at();
alter table partner_inquiries enable row level security;
create policy "admin partner inquiries" on partner_inquiries for all using (is_admin()) with check (is_admin());
create or replace function purge_expired_partner_inquiries() returns void language sql security definer set search_path = public as $$
  delete from partner_inquiries where created_at < now() - interval '1 year';
$$;
revoke all on function purge_expired_partner_inquiries() from public, anon, authenticated;
select cron.schedule('purge-expired-partner-inquiries', '41 3 * * *', $$select public.purge_expired_partner_inquiries()$$);

-- ---------- 2026-11-11: 제휴문의 첨부 파일. 비공개 버킷 partner-files(파일당 10MB · 무료 저장 용량 1GB 고려), 경로 inbox/<uuid>/file.<확장자>(저장소 키는 영문·숫자만, 원래 파일명은 files[].name). 확장자(pdf·hwp·hwpx·doc·docx·xls·xlsx·ppt·pptx·jpg·png)·개수(3)는 서버 /api/partner/upload-url 가 검사하고
-- 브라우저가 서명된 업로드 URL 로 직접 올린다(Vercel 요청 본문 4.5MB 한도 회피). 어드민은 /api/admin/partners/:id/file?i= 로 서명 URL 을 받아 내려받는다.
insert into storage.buckets (id, name, public, file_size_limit)
values ('partner-files', 'partner-files', false, 10485760)
on conflict (id) do update set public = false, file_size_limit = 10485760;
alter table partner_inquiries add column if not exists files jsonb not null default '[]'::jsonb;  -- [{path, name, size}]
create policy "partner files admin read" on storage.objects for select using (bucket_id = 'partner-files' and public.is_admin());
create policy "partner files admin delete" on storage.objects for delete using (bucket_id = 'partner-files' and public.is_admin());
-- 보관 1년: 행과 함께 첨부도 지운다. 제출되지 않은 채 하루 지난 업로드(inbox 고아 파일)도 지운다.
create or replace function purge_expired_partner_inquiries() returns void language sql security definer set search_path = public as $$
  delete from storage.objects o where o.bucket_id = 'partner-files' and exists (
    select 1 from partner_inquiries p, jsonb_array_elements(p.files) f where f->>'path' = o.name and p.created_at < now() - interval '1 year');
  delete from partner_inquiries where created_at < now() - interval '1 year';
  delete from storage.objects o where o.bucket_id = 'partner-files' and o.created_at < now() - interval '1 day' and not exists (
    select 1 from partner_inquiries p, jsonb_array_elements(p.files) f where f->>'path' = o.name);
$$;
revoke all on function purge_expired_partner_inquiries() from public, anon, authenticated;

-- ---------- 2026-11-12: 마케팅 정보 수신 동의(선택). 상담 신청(/fit-check) 개인정보 동의 아래 체크 → /api/inquiries 가 inquiries 행과 함께 저장.
-- 상담 신청은 180일 뒤 지워지지만 수신 동의는 철회 시까지 유효해야 하므로 별도 표(크론 삭제 대상 아님). inquiry_id 는 상담 신청이 지워지면 null.
-- 철회(/admin/marketing)는 withdrawn_at 기록으로 발송을 멈추고, 철회 기록은 1년 뒤 자동 삭제. 2년마다 수신 동의 재확인은 어드민이 재확인 예정일(동의일+2년)을 보고 진행.
create table marketing_consents (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid references inquiries(id) on delete set null,
  name text not null,
  phone text not null,
  region text,                                -- 거주지역(시/도)
  track text,                                 -- 관심 방식: social | matching | undecided
  channels text not null default '전화, 문자, 카카오톡',
  consent_at timestamptz not null default now(),
  consent_version text not null,
  withdrawn_at timestamptz,
  withdrawn_by uuid references members(id) on delete set null,
  created_at timestamptz not null default now()
);
create index marketing_consents_list_idx on marketing_consents(withdrawn_at, consent_at desc);
create index marketing_consents_phone_idx on marketing_consents(phone);
alter table marketing_consents enable row level security;
create policy "admin marketing consents" on marketing_consents for all using (is_admin()) with check (is_admin());
create or replace function purge_withdrawn_marketing_consents() returns void language sql security definer set search_path = public as $$
  delete from marketing_consents where withdrawn_at is not null and withdrawn_at < now() - interval '1 year';
$$;
revoke all on function purge_withdrawn_marketing_consents() from public, anon, authenticated;
select cron.schedule('purge-withdrawn-marketing-consents', '47 3 * * *', $$select public.purge_withdrawn_marketing_consents()$$);

-- ---------- 2026-11-16: 프로필 진단 「내게 맞는 인연 알아보기」(/match-check, 1:1 매칭 DB 수집). 응답은 inquiries 에 answers.form = 'match' 행으로 쌓인다(별도 표 없음).
-- 사진 1장은 비공개 버킷 match-photos(파일당 10MB · jpg/png/webp/heic), 경로 inbox/<uuid>/photo.<확장자>. 브라우저가 /api/match/upload-url 의 서명 URL 로 직접 올리고
-- 제출 때 경로만 보내면 서버(/api/match)가 버킷에 실제로 있는지 확인한 뒤 answers.photo 에 기록. 어드민은 /api/admin/inquiries/:id/photo 로 5분짜리 서명 URL 을 받아 본다.
insert into storage.buckets (id, name, public, file_size_limit)
values ('match-photos', 'match-photos', false, 10485760)
on conflict (id) do update set public = false, file_size_limit = 10485760;
create policy "match photos admin read" on storage.objects for select using (bucket_id = 'match-photos' and public.is_admin());
create policy "match photos admin delete" on storage.objects for delete using (bucket_id = 'match-photos' and public.is_admin());
-- 보관 180일: 상담 신청 행과 함께 사진도 지운다. 제출되지 않은 채 하루 지난 업로드(inbox 고아 파일)도 지운다. (크론 purge-expired-inquiries 는 그대로)
create or replace function purge_expired_inquiries() returns void language sql security definer set search_path = public as $$
  -- 사진은 answers.photo(첫 장) 또는 answers.photos(배열, 2026-11-18 최대 3장)로 참조된다
  delete from storage.objects o where o.bucket_id = 'match-photos' and exists (
    select 1 from inquiries i where (i.answers->>'photo' = o.name or (jsonb_typeof(i.answers->'photos') = 'array' and i.answers->'photos' ? o.name)) and i.created_at < now() - interval '180 days');
  delete from inquiries where created_at < now() - interval '180 days';
  delete from storage.objects o where o.bucket_id = 'match-photos' and o.created_at < now() - interval '1 day' and not exists (
    select 1 from inquiries i where i.answers->>'photo' = o.name or (jsonb_typeof(i.answers->'photos') = 'array' and i.answers->'photos' ? o.name));
$$;
revoke all on function purge_expired_inquiries() from public, anon, authenticated;

-- ---------- 2026-11-18: 회원 설문조사 (/s/<토큰> 비밀 링크 → /admin/surveys). 문자로 회원에게 보내는 프로그램·행사 선호 조사. 문항은 코드(lib/survey/definitions.ts, kind 별).
-- 응답은 survey_responses (문항 답 jsonb + 선택 입력한 이름·휴대폰 뒤 4자리). 저장은 /api/survey (service role) 만. 이름·뒤 4자리는 1년 뒤 자동 삭제(익명화), 답변은 통계로 남긴다 (개인정보처리방침 제4조 제1-2호).
create table surveys (
  id uuid primary key default gen_random_uuid(),
  kind text not null,                         -- 설문 정의 키 (예: demand2027)
  token text not null unique,                 -- /s/<token> (22자 base64url 난수)
  name text not null default '',              -- 설문 이름(용도, 예: 2027 수요조사 · 11월 발송)
  memo text,
  created_by uuid references members(id),
  created_at timestamptz not null default now(),
  closes_at timestamptz,                      -- 마감일(없으면 null = 관리자가 직접 마감)
  closed_at timestamptz,                      -- 관리자 마감
  last_response_at timestamptz
);
create table survey_responses (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid not null references surveys(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb, -- 문항 키 → 값(문자열 또는 문자열 배열, 순위형은 배열 순서 = 순위)
  name text,                                  -- 선택 입력. 1년 뒤 자동 삭제
  phone_last4 text,                           -- 선택 입력(숫자 4자리). 1년 뒤 자동 삭제
  consent_at timestamptz,                     -- 이름·뒤 4자리를 적은 경우의 개인정보 동의 시각
  consent_version text,
  created_at timestamptz not null default now()
);
create index survey_responses_survey_idx on survey_responses(survey_id, created_at desc);
alter table surveys enable row level security;
alter table survey_responses enable row level security;
create policy "admin surveys" on surveys for all using (is_admin()) with check (is_admin());
create policy "admin survey responses" on survey_responses for all using (is_admin()) with check (is_admin());
-- 방문자 쪽 토큰 확인·제출 처리는 서버(service role)만 한다 (app/api/survey, app/(public)/s/[token])
create or replace function purge_expired_survey_identities() returns void language sql security definer set search_path = public as $$
  update survey_responses set name = null, phone_last4 = null, consent_at = null, consent_version = null
  where created_at < now() - interval '1 year' and (name is not null or phone_last4 is not null or consent_at is not null);
$$;
revoke all on function purge_expired_survey_identities() from public, anon, authenticated;
select cron.schedule('purge-expired-survey-identities', '52 3 * * *', $$select public.purge_expired_survey_identities()$$);

-- ---------- 2026-12-08 (M31): 팀 캘린더 — /admin/calendar. 관리자(팀원)가 미팅 · 고객 상담 · 내부 행사 일정을 날짜별로 등록하고 모두가 한 화면에서 본다.
-- 담당자(assignee_id)는 관리자 계정(members.role ∈ admin·owner)만. 고객 개인정보는 적지 않는 것이 원칙(이름 정도만, 전화번호·주소는 상담 신청 DB 에 있음).
create table calendar_events (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('meeting', 'consult', 'event')),   -- 미팅 | 상담 | 행사
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,     -- 종일: starts_at 00:00 ~ ends_at 23:59:59 (한국 시간)
  assignee_id uuid references members(id) on delete set null,   -- 담당자(관리자). 계정이 지워지면 비움
  attendee_ids uuid[] not null default '{}',  -- 참석자(관리자 여러 명, 앱에서 관리자인지 검증. 2026-12-08 추가)
  location text,                              -- 장소 또는 온라인 링크 메모
  memo text,
  created_by uuid references members(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at >= starts_at)
);
create index calendar_events_range_idx on calendar_events(starts_at, ends_at);
create index calendar_events_assignee_idx on calendar_events(assignee_id);
create trigger calendar_events_updated_at before update on calendar_events for each row execute function set_updated_at();
alter table calendar_events enable row level security;
create policy "admin calendar events" on calendar_events for all using (is_admin()) with check (is_admin());

-- 팀 캘린더 구독 링크 (ICS). 구글 캘린더 등에서 /api/calendar/feed.ics?key=<token> 으로 구독한다. 링크를 아는 사람은 로그인 없이 일정 제목을 읽을 수 있으므로
-- 토큰은 관리자만 읽고(RLS) 주관리자만 발급·재발급한다. 재발급하면 옛 링크는 바로 막힌다. 행은 항상 1개(앱이 지우고 새로 넣는다).
create table calendar_feed_tokens (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,                 -- base64url 32자 난수
  created_by uuid references members(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table calendar_feed_tokens enable row level security;
create policy "admin read calendar feed token" on calendar_feed_tokens for select using (is_admin());
create policy "owner write calendar feed token" on calendar_feed_tokens for all using (is_owner()) with check (is_owner());
-- 피드 응답은 서버(service role)가 토큰을 대조한 뒤 만든다 (app/api/calendar/feed.ics)
