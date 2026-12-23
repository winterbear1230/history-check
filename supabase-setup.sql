-- ============================================================================
--  도전 2-1 세계사 완강 · Supabase 설정
--  ([22개정] 2026 한끝 역사 ①-1 · 49강 인강 필기인증 공유 표)
-- ----------------------------------------------------------------------------
--  ※ 독립 프로젝트입니다. 기존 가족 달력(family-calendar) Supabase 프로젝트와
--     섞지 않고 '새 Supabase 프로젝트'에 따로 적용하세요.
--
--  사용법
--   1) https://supabase.com 에서 새 프로젝트(무료)를 만듭니다.
--   2) 왼쪽 메뉴 SQL Editor > New query 에 이 파일 전체를 붙여넣습니다.
--   3) 맨 아래(맨 끝)의 "'여기에_공용_비밀번호_입력'" 부분을 함께 쓰는
--      공용 비밀번호로 바꾼 뒤 RUN 합니다.
--      (이 파일에는 실제 비밀번호를 적지 않았습니다. DB에는 bcrypt 해시로만 남습니다.)
--   4) Project Settings > API(또는 Data API) 에서
--        Project URL       -> config.js 의 SUPABASE_URL
--        anon / publishable -> config.js 의 SUPABASE_ANON_KEY
--      에 넣고 저장소에 올리면 끝입니다.
--
--  보안 구조
--   · anon 키로는 public.hc_participants / public.hc_checks / public.hc_notes 를
--     직접 읽거나 쓸 수 없습니다. (RLS 켜짐 + 정책 없음 + 테이블 권한 회수)
--   · 모든 조회·추가는 아래 RPC 함수로만 가능하고, 모든 함수가 먼저 공용 비밀번호를
--     bcrypt 해시로 확인합니다. 개인 비밀번호도 해시로만 저장·확인합니다.
--   · 인증샷은 브라우저에서 자동 압축한 이미지(최대 변 1200px, WebP/JPEG)를
--     DB에만 저장합니다(공개 Storage 버킷 없음). 열람 또한 공용 비밀번호를 통과해야 합니다.
--   · 「완강 실패」 잠금은 서버 함수(hc_is_locked)가 한국 시간(KST) 기준으로 다시
--     계산하므로, 화면 코드를 고쳐도 잠긴 닉네임은 업로드·수정·삭제할 수 없습니다.
--
--  주차 규칙 (모두 KST = +09:00)
--   · 1강 2027-01-02(토) 시작, 하루 1강, 49강 2027-02-23(화) 완강(8주차)
--   · 설연휴 2027-02-06(토)~02-09(화) 4일은 강의 배정 날짜에서 건너뜀 (35강 2/5 → 다음 36강 2/10)
--   · 지난 주차(마감 23:59:59 KST 지남)마다:
--       그 주차 기간에 올린 인증 횟수 >= min_count 회   또는
--       마감 시각까지 누적 인증 강수 >= 그 주차 목표 누적 강수(goal)
--     (min_count: 1~4·7주차 5회 / 설연휴가 낀 5·6주차는 4회로 완화 / 8주차는 횟수 규칙 없이 누적 49강 완강)
--     둘 다 못 채운 주차가 하나라도 있으면 그 닉네임은 잠금(「완강 실패」).
--   · 하루에 여러 강 인증, 미리 당겨서 이후 날짜 강좌 인증 모두 인정.
--   · 주차별 '인증 횟수' 구간(window_start~deadline)은 연속이다:
--       1주 1/2~1/10 · 2주 1/11~1/17 · 3주 1/18~1/24 · 4주 1/25~1/31 ·
--       5주 2/1~2/7 · 6주 2/8~2/14 · 7주 2/15~2/21 · 8주 2/22~2/23
-- ============================================================================

-- 1) 암호화 확장 -------------------------------------------------------------
create extension if not exists pgcrypto with schema extensions;

-- 2) 비밀 정보 전용 스키마 ---------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
revoke all on schema private from anon, authenticated;

-- 2-1) 공용 비밀번호 해시 (내부 전용)
create table if not exists private.hc_room_secrets (
  room_id       text primary key,
  passcode_hash text not null,
  updated_at    timestamptz not null default now()
);
revoke all on table private.hc_room_secrets from public, anon, authenticated;

-- 3) 참여자(닉네임) ----------------------------------------------------------
create table if not exists public.hc_participants (
  id         uuid primary key default gen_random_uuid(),
  room_id    text not null default 'history49',
  nickname   text not null check (char_length(btrim(nickname)) between 1 and 12),
  -- 개인 비밀번호 bcrypt 해시 (평문 저장 안 함)
  pw_hash    text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (room_id, nickname)
);

alter table public.hc_participants enable row level security;
revoke all on table public.hc_participants from public, anon, authenticated;

-- 4) 인증샷 (참여자 1명 × 강좌 1개 = 1행) ------------------------------------
create table if not exists public.hc_checks (
  id             uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.hc_participants(id) on delete cascade,
  lecture_no     int  not null check (lecture_no between 1 and 49),
  -- 자동 압축된 인증샷(data:image/...;base64,...) , 썸네일
  image_data     text not null check (char_length(image_data) between 20 and 900000),
  thumb_data     text not null check (char_length(thumb_data) between 20 and 60000),
  -- 처음 인증한 시각(주간 횟수·누적 판정에 사용, 사진을 교체해도 바뀌지 않음)
  certified_at   timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (participant_id, lecture_no)
);

create index if not exists hc_checks_participant_idx
  on public.hc_checks (participant_id, certified_at);

alter table public.hc_checks enable row level security;
revoke all on table public.hc_checks from public, anon, authenticated;

-- 4-1) 응원 포스트잇 (서로 격려하는 짧은 글) ----------------------------------
create table if not exists public.hc_notes (
  id             uuid primary key default gen_random_uuid(),
  room_id        text not null default 'history49',
  participant_id uuid not null references public.hc_participants(id) on delete cascade,
  body           text not null check (char_length(btrim(body)) between 1 and 120),
  created_at     timestamptz not null default now()
);

create index if not exists hc_notes_room_idx
  on public.hc_notes (room_id, created_at desc);

alter table public.hc_notes enable row level security;
revoke all on table public.hc_notes from public, anon, authenticated;

-- 5) 내부 도우미 함수 (private 스키마) --------------------------------------
-- 5-1) 공용 비밀번호 확인
create or replace function private.hc_check_room(p_room_id text, p_passcode text)
returns boolean
language sql
stable
security definer
set search_path = private, extensions, pg_catalog
as $$
  select exists (
    select 1
      from private.hc_room_secrets s
     where s.room_id = p_room_id
       and p_passcode is not null
       and char_length(p_passcode) <= 100
       and s.passcode_hash = extensions.crypt(p_passcode, s.passcode_hash)
  );
$$;

-- 5-2) 8개 주차 일정표 (KST 고정)
--   window_start ~ deadline : 그 주 '인증 횟수'를 세는 구간 (직전 주 마감 다음 날부터)
--   min_count               : 그 주 기간 인증으로 통과하는 최소 횟수 (null = 횟수 규칙 없음)
--   goal                    : 마감까지 목표 누적 강수
create or replace function private.hc_weeks()
returns table (week_no int, window_start timestamptz, deadline timestamptz, min_count int, goal int)
language sql
immutable
as $$
  select *
    from (values
      (1, timestamptz '2027-01-02 00:00:00+09', timestamptz '2027-01-10 23:59:59+09', 5,    9),
      (2, timestamptz '2027-01-11 00:00:00+09', timestamptz '2027-01-17 23:59:59+09', 5,    16),
      (3, timestamptz '2027-01-18 00:00:00+09', timestamptz '2027-01-24 23:59:59+09', 5,    23),
      (4, timestamptz '2027-01-25 00:00:00+09', timestamptz '2027-01-31 23:59:59+09', 5,    30),
      (5, timestamptz '2027-02-01 00:00:00+09', timestamptz '2027-02-07 23:59:59+09', 4,    35),
      (6, timestamptz '2027-02-08 00:00:00+09', timestamptz '2027-02-14 23:59:59+09', 4,    40),
      (7, timestamptz '2027-02-15 00:00:00+09', timestamptz '2027-02-21 23:59:59+09', 5,    47),
      (8, timestamptz '2027-02-22 00:00:00+09', timestamptz '2027-02-23 23:59:59+09', null, 49)
    ) as t(week_no, window_start, deadline, min_count, goal);
$$;

-- 5-3) 완강 실패 잠금 여부 (지난 주차를 순서대로 판정)
create or replace function private.hc_is_locked(
  p_participant_id uuid,
  p_now            timestamptz default now()
)
returns boolean
language plpgsql
stable
security definer
set search_path = private, public, extensions, pg_catalog
as $$
declare
  w         record;
  v_in_week int;
  v_cum     int;
begin
  for w in select * from private.hc_weeks() order by week_no loop
    -- 아직 마감되지 않은 주차는 판정하지 않는다
    continue when p_now <= w.deadline;

    select count(*) filter (where c.certified_at >= w.window_start and c.certified_at <= w.deadline),
           count(*) filter (where c.certified_at <= w.deadline)
      into v_in_week, v_cum
      from public.hc_checks c
     where c.participant_id = p_participant_id;

    -- (min_count 회 이상) 또는 (누적 goal 강 이상) 이면 통과. 8주차(min_count null)는 누적 49강만.
    if not ((w.min_count is not null and v_in_week >= w.min_count) or v_cum >= w.goal) then
      return true;
    end if;
  end loop;

  return false;
end;
$$;

-- 5-4) 주차별 현황 (확인·디버그용)
create or replace function private.hc_week_report(
  p_participant_id uuid,
  p_now            timestamptz default now()
)
returns jsonb
language plpgsql
stable
security definer
set search_path = private, public, extensions, pg_catalog
as $$
declare
  w         record;
  v_in_week int;
  v_cum     int;
  v_closed  boolean;
  v_passed  boolean;
  v_locked  boolean := false;
  v_failed  int := null;
  v_out     jsonb := '[]'::jsonb;
begin
  for w in select * from private.hc_weeks() order by week_no loop
    select count(*) filter (where c.certified_at >= w.window_start and c.certified_at <= w.deadline),
           count(*) filter (where c.certified_at <= w.deadline)
      into v_in_week, v_cum
      from public.hc_checks c
     where c.participant_id = p_participant_id;

    v_closed := p_now > w.deadline;
    v_passed := null;
    if v_closed then
      v_passed := ((w.min_count is not null and v_in_week >= w.min_count) or v_cum >= w.goal);
      if not v_passed and not v_locked then
        v_locked := true;
        v_failed := w.week_no;
      end if;
    end if;

    v_out := v_out || jsonb_build_object(
      'week_no', w.week_no, 'in_week', v_in_week, 'cumulative', v_cum,
      'min_count', w.min_count, 'goal', w.goal, 'closed', v_closed, 'passed', v_passed
    );
  end loop;

  return jsonb_build_object('locked', v_locked, 'failed_week', v_failed, 'weeks', v_out);
end;
$$;

-- 5-5) 개인 비밀번호 확인 → 참여자 id 반환
create or replace function private.hc_auth_participant(
  p_room_id  text,
  p_nickname text,
  p_pw       text
)
returns uuid
language plpgsql
security definer
set search_path = private, public, extensions, pg_catalog
as $$
declare
  v_row public.hc_participants;
begin
  select * into v_row
    from public.hc_participants p
   where p.room_id = p_room_id
     and p.nickname = btrim(coalesce(p_nickname, ''));

  if not found
     or p_pw is null
     or v_row.pw_hash <> extensions.crypt(p_pw, v_row.pw_hash) then
    raise exception '닉네임이나 개인 비밀번호가 맞지 않아요.' using errcode = '28000';
  end if;

  return v_row.id;
end;
$$;

-- 5-6) 공용 비밀번호 설정 (관리용 · SQL Editor 에서만)
create or replace function private.hc_set_room_passcode(
  p_passcode text,
  p_room_id  text default 'history49'
)
returns void
language sql
security definer
set search_path = private, extensions, pg_catalog
as $$
  insert into private.hc_room_secrets (room_id, passcode_hash, updated_at)
  values (p_room_id, extensions.crypt(p_passcode, extensions.gen_salt('bf', 10)), now())
  on conflict (room_id) do update
     set passcode_hash = excluded.passcode_hash,
         updated_at    = now();
$$;

revoke all on function private.hc_check_room(text, text) from public, anon, authenticated;
revoke all on function private.hc_weeks() from public, anon, authenticated;
revoke all on function private.hc_is_locked(uuid, timestamptz) from public, anon, authenticated;
revoke all on function private.hc_week_report(uuid, timestamptz) from public, anon, authenticated;
revoke all on function private.hc_auth_participant(text, text, text) from public, anon, authenticated;
revoke all on function private.hc_set_room_passcode(text, text) from public, anon, authenticated;

-- 6) 앱이 부르는 함수들 (public · anon 키로 실행) ---------------------------
-- 6-1) 공용 비밀번호 확인
create or replace function public.verify_room_passcode(
  p_passcode text,
  p_room_id  text default 'history49'
)
returns boolean
language sql
stable
security definer
set search_path = private, public, extensions, pg_catalog
as $$
  select private.hc_check_room(p_room_id, p_passcode);
$$;

-- 6-2) 표 전체 읽기 (참여자 + 인증 메타만 — 사진은 칸을 누를 때 hc_get_shot 으로 한 장씩)
create or replace function public.hc_list_room(
  p_passcode text,
  p_room_id  text default 'history49'
)
returns jsonb
language plpgsql
stable
security definer
set search_path = private, public, extensions, pg_catalog
as $$
declare
  v_now    timestamptz := now();
  v_people jsonb;
begin
  if not private.hc_check_room(p_room_id, p_passcode) then
    raise exception '공용 비밀번호가 달라요.' using errcode = '28000';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', p.id,
           'nickname', p.nickname,
           'created_at', p.created_at,
           'locked', private.hc_is_locked(p.id, v_now),
           'checks', coalesce((
             select jsonb_agg(jsonb_build_object(
                      'lecture_no', c.lecture_no,
                      'certified_at', c.certified_at,
                      'date_kst', to_char(c.certified_at at time zone 'Asia/Seoul', 'YYYY-MM-DD'),
                      'updated_at', c.updated_at
                    ) order by c.lecture_no)
               from public.hc_checks c
              where c.participant_id = p.id
           ), '[]'::jsonb)
         ) order by p.created_at, p.nickname),
         '[]'::jsonb)
    into v_people
    from public.hc_participants p
   where p.room_id = p_room_id;

  return jsonb_build_object('server_now', v_now, 'participants', v_people);
end;
$$;

-- 6-3) 닉네임 추가 (닉네임 + 개인 비밀번호 등록)
create or replace function public.hc_add_participant(
  p_passcode text,
  p_nickname text,
  p_pw       text,
  p_room_id  text default 'history49'
)
returns jsonb
language plpgsql
security definer
set search_path = private, public, extensions, pg_catalog
as $$
declare
  v_nick text;
  v_row  public.hc_participants;
begin
  if not private.hc_check_room(p_room_id, p_passcode) then
    raise exception '공용 비밀번호가 달라요.' using errcode = '28000';
  end if;

  v_nick := btrim(regexp_replace(coalesce(p_nickname, ''), '\s+', ' ', 'g'));

  if char_length(v_nick) < 1 or char_length(v_nick) > 12 then
    raise exception '닉네임은 1~12자로 정해 주세요.' using errcode = '22023';
  end if;

  if p_pw is null or char_length(p_pw) < 4 or char_length(p_pw) > 40 then
    raise exception '개인 비밀번호는 4자 이상 40자 이하로 정해 주세요.' using errcode = '22023';
  end if;

  if exists (select 1 from public.hc_participants p where p.room_id = p_room_id and p.nickname = v_nick) then
    raise exception '이미 같은 닉네임이 있어요. 다른 닉네임을 쓰거나, 이미 만든 닉네임이면 로그인해 주세요.' using errcode = '23505';
  end if;

  begin
    insert into public.hc_participants (room_id, nickname, pw_hash)
    values (p_room_id, v_nick, extensions.crypt(p_pw, extensions.gen_salt('bf', 10)))
    returning * into v_row;
  exception when unique_violation then
    raise exception '이미 같은 닉네임이 있어요. 다른 닉네임을 쓰거나, 이미 만든 닉네임이면 로그인해 주세요.' using errcode = '23505';
  end;

  return jsonb_build_object('id', v_row.id, 'nickname', v_row.nickname, 'created_at', v_row.created_at);
end;
$$;

-- 6-4) 내 닉네임 로그인 (개인 비밀번호 확인)
create or replace function public.hc_login_participant(
  p_passcode text,
  p_nickname text,
  p_pw       text,
  p_room_id  text default 'history49'
)
returns jsonb
language plpgsql
security definer
set search_path = private, public, extensions, pg_catalog
as $$
declare
  v_nick text := btrim(coalesce(p_nickname, ''));
  v_row  public.hc_participants;
begin
  if not private.hc_check_room(p_room_id, p_passcode) then
    raise exception '공용 비밀번호가 달라요.' using errcode = '28000';
  end if;

  select * into v_row
    from public.hc_participants p
   where p.room_id = p_room_id
     and p.nickname = v_nick;

  if not found
     or p_pw is null
     or v_row.pw_hash <> extensions.crypt(p_pw, v_row.pw_hash) then
    raise exception '닉네임이나 개인 비밀번호가 맞지 않아요.' using errcode = '28000';
  end if;

  return jsonb_build_object(
    'id', v_row.id,
    'nickname', v_row.nickname,
    'locked', private.hc_is_locked(v_row.id, now())
  );
end;
$$;

-- 6-5) 인증샷 원본 크게 보기 (칸을 눌렀을 때 한 장씩)
create or replace function public.hc_get_shot(
  p_passcode       text,
  p_participant_id uuid,
  p_lecture_no     int,
  p_room_id        text default 'history49'
)
returns jsonb
language plpgsql
stable
security definer
set search_path = private, public, extensions, pg_catalog
as $$
declare
  v_row jsonb;
begin
  if not private.hc_check_room(p_room_id, p_passcode) then
    raise exception '공용 비밀번호가 달라요.' using errcode = '28000';
  end if;

  select jsonb_build_object(
           'lecture_no', c.lecture_no,
           'nickname', p.nickname,
           'certified_at', c.certified_at,
           'date_kst', to_char(c.certified_at at time zone 'Asia/Seoul', 'YYYY-MM-DD'),
           'updated_at', c.updated_at,
           'image_data', c.image_data
         )
    into v_row
    from public.hc_checks c
    join public.hc_participants p on p.id = c.participant_id
   where c.participant_id = p_participant_id
     and c.lecture_no = p_lecture_no
     and p.room_id = p_room_id;

  if v_row is null then
    raise exception '인증샷을 찾을 수 없어요.' using errcode = 'P0002';
  end if;

  return v_row;
end;
$$;

-- 6-6) 인증샷 업로드 · 교체 (본인 칸만 · 잠금 재검증)
create or replace function public.hc_upload_shot(
  p_passcode   text,
  p_nickname   text,
  p_pw         text,
  p_lecture_no int,
  p_image      text,
  p_thumb      text,
  p_room_id    text default 'history49'
)
returns jsonb
language plpgsql
security definer
set search_path = private, public, extensions, pg_catalog
as $$
declare
  v_pid     uuid;
  v_existed boolean;
  v_row     public.hc_checks;
begin
  if not private.hc_check_room(p_room_id, p_passcode) then
    raise exception '공용 비밀번호가 달라요.' using errcode = '28000';
  end if;

  v_pid := private.hc_auth_participant(p_room_id, p_nickname, p_pw);

  if p_lecture_no is null or p_lecture_no < 1 or p_lecture_no > 49 then
    raise exception '강좌 번호는 1~49 사이여야 해요.' using errcode = '22023';
  end if;

  if p_image is null
     or p_image !~ '^data:image/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$'
     or char_length(p_image) > 900000 then
    raise exception '인증샷 이미지 형식이 올바르지 않아요.' using errcode = '22023';
  end if;

  if p_thumb is null
     or p_thumb !~ '^data:image/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$'
     or char_length(p_thumb) > 60000 then
    raise exception '썸네일 이미지 형식이 올바르지 않아요.' using errcode = '22023';
  end if;

  -- KST 기준으로 지난 주차들의 통과 여부를 서버에서 다시 계산 (우회 방지)
  if private.hc_is_locked(v_pid, now()) then
    raise exception '완강 실패로 잠긴 계정이라 더는 인증할 수 없어요.' using errcode = '42501';
  end if;

  select exists (
    select 1
      from public.hc_checks c
     where c.participant_id = v_pid
       and c.lecture_no = p_lecture_no
  ) into v_existed;

  insert into public.hc_checks (participant_id, lecture_no, image_data, thumb_data)
  values (v_pid, p_lecture_no, p_image, p_thumb)
  on conflict (participant_id, lecture_no) do update
     set image_data = excluded.image_data,
         thumb_data = excluded.thumb_data,
         updated_at = now()
  returning * into v_row;

  return jsonb_build_object(
    'lecture_no', v_row.lecture_no,
    'certified_at', v_row.certified_at,
    'date_kst', to_char(v_row.certified_at at time zone 'Asia/Seoul', 'YYYY-MM-DD'),
    'updated_at', v_row.updated_at,
    'replaced', v_existed
  );
end;
$$;

-- 6-7) 인증샷 삭제 (본인 칸만 · 잠금 재검증)
create or replace function public.hc_delete_shot(
  p_passcode   text,
  p_nickname   text,
  p_pw         text,
  p_lecture_no int,
  p_room_id    text default 'history49'
)
returns jsonb
language plpgsql
security definer
set search_path = private, public, extensions, pg_catalog
as $$
declare
  v_pid     uuid;
  v_deleted boolean := false;
begin
  if not private.hc_check_room(p_room_id, p_passcode) then
    raise exception '공용 비밀번호가 달라요.' using errcode = '28000';
  end if;

  v_pid := private.hc_auth_participant(p_room_id, p_nickname, p_pw);

  if private.hc_is_locked(v_pid, now()) then
    raise exception '완강 실패로 잠긴 계정이라 인증샷을 바꿀 수 없어요.' using errcode = '42501';
  end if;

  delete from public.hc_checks c
   where c.participant_id = v_pid
     and c.lecture_no = p_lecture_no;

  v_deleted := found;

  return jsonb_build_object('deleted', v_deleted);
end;
$$;

-- 6-8) 응원 포스트잇 조회 (공용 비밀번호만 통과하면 누구나 · 잠긴 닉네임도 읽기 가능)
create or replace function public.hc_list_notes(
  p_passcode text,
  p_room_id  text default 'history49'
)
returns jsonb
language plpgsql
stable
security definer
set search_path = private, public, extensions, pg_catalog
as $$
declare
  v_notes jsonb;
begin
  if not private.hc_check_room(p_room_id, p_passcode) then
    raise exception '공용 비밀번호가 달라요.' using errcode = '28000';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', n.id,
           'participant_id', n.participant_id,
           'nickname', p.nickname,
           'body', n.body,
           'created_at', n.created_at,
           'date_kst', to_char(n.created_at at time zone 'Asia/Seoul', 'YYYY-MM-DD')
         ) order by n.created_at desc, n.id desc), '[]'::jsonb)
    into v_notes
    from public.hc_notes n
    join public.hc_participants p on p.id = n.participant_id
   where n.room_id = p_room_id;

  return jsonb_build_object('server_now', now(), 'notes', v_notes);
end;
$$;

-- 6-9) 응원 포스트잇 작성 (내 닉네임 + 개인 비밀번호 로그인 상태에서만 · 1~120자)
--      ※ 완강 실패로 잠긴 닉네임도 인증샷은 막히지만 응원 메모 작성·삭제는 할 수 있다.
create or replace function public.hc_add_note(
  p_passcode text,
  p_nickname text,
  p_pw       text,
  p_body     text,
  p_room_id  text default 'history49'
)
returns jsonb
language plpgsql
security definer
set search_path = private, public, extensions, pg_catalog
as $$
declare
  v_pid  uuid;
  v_body text;
  v_row  public.hc_notes;
begin
  if not private.hc_check_room(p_room_id, p_passcode) then
    raise exception '공용 비밀번호가 달라요.' using errcode = '28000';
  end if;

  v_pid := private.hc_auth_participant(p_room_id, p_nickname, p_pw);

  v_body := btrim(regexp_replace(coalesce(p_body, ''), '\s+', ' ', 'g'));
  if char_length(v_body) < 1 or char_length(v_body) > 120 then
    raise exception '응원 메모는 1~120자로 적어 주세요.' using errcode = '22023';
  end if;

  insert into public.hc_notes (room_id, participant_id, body)
  values (p_room_id, v_pid, v_body)
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'participant_id', v_row.participant_id,
    'nickname', (select p.nickname from public.hc_participants p where p.id = v_row.participant_id),
    'body', v_row.body,
    'created_at', v_row.created_at,
    'date_kst', to_char(v_row.created_at at time zone 'Asia/Seoul', 'YYYY-MM-DD')
  );
end;
$$;

-- 6-10) 응원 포스트잇 삭제 (본인이 쓴 메모만)
create or replace function public.hc_delete_note(
  p_passcode text,
  p_nickname text,
  p_pw       text,
  p_note_id  uuid,
  p_room_id  text default 'history49'
)
returns jsonb
language plpgsql
security definer
set search_path = private, public, extensions, pg_catalog
as $$
declare
  v_pid     uuid;
  v_deleted boolean := false;
begin
  if not private.hc_check_room(p_room_id, p_passcode) then
    raise exception '공용 비밀번호가 달라요.' using errcode = '28000';
  end if;

  v_pid := private.hc_auth_participant(p_room_id, p_nickname, p_pw);

  delete from public.hc_notes n
   where n.id = p_note_id
     and n.participant_id = v_pid
     and n.room_id = p_room_id;
  v_deleted := found;

  return jsonb_build_object('deleted', v_deleted);
end;
$$;

-- 7) 권한: 앱(anon 키)에는 public RPC 실행 권한만 부여 ----------------------
revoke all on function public.verify_room_passcode(text, text) from public;
revoke all on function public.hc_list_room(text, text) from public;
revoke all on function public.hc_add_participant(text, text, text, text) from public;
revoke all on function public.hc_login_participant(text, text, text, text) from public;
revoke all on function public.hc_get_shot(text, uuid, int, text) from public;
revoke all on function public.hc_upload_shot(text, text, text, int, text, text, text) from public;
revoke all on function public.hc_delete_shot(text, text, text, int, text) from public;
revoke all on function public.hc_list_notes(text, text) from public;
revoke all on function public.hc_add_note(text, text, text, text, text) from public;
revoke all on function public.hc_delete_note(text, text, text, uuid, text) from public;

grant execute on function public.verify_room_passcode(text, text) to anon, authenticated;
grant execute on function public.hc_list_room(text, text) to anon, authenticated;
grant execute on function public.hc_add_participant(text, text, text, text) to anon, authenticated;
grant execute on function public.hc_login_participant(text, text, text, text) to anon, authenticated;
grant execute on function public.hc_get_shot(text, uuid, int, text) to anon, authenticated;
grant execute on function public.hc_upload_shot(text, text, text, int, text, text, text) to anon, authenticated;
grant execute on function public.hc_delete_shot(text, text, text, int, text) to anon, authenticated;
grant execute on function public.hc_list_notes(text, text) to anon, authenticated;
grant execute on function public.hc_add_note(text, text, text, text, text) to anon, authenticated;
grant execute on function public.hc_delete_note(text, text, text, uuid, text) to anon, authenticated;

-- 8) 공용 비밀번호 설정 ------------------------------------------------------
-- ↓↓↓ 아래 한 줄의 따옴표 안을 함께 쓰는 공용 비밀번호로 바꿔서 실행하세요 ↓↓↓
--     (실제 비밀번호는 이 파일 · 화면 코드 · README 어디에도 저장하지 않습니다)
select private.hc_set_room_passcode('여기에_공용_비밀번호_입력');

-- 나중에 공용 비밀번호를 바꾸고 싶으면 위 한 줄만 고쳐서 다시 실행하면 됩니다.
-- (이미 올라간 인증샷·닉네임은 그대로 남습니다)

-- PostgREST 스키마 캐시 새로고침
notify pgrst, 'reload schema';

-- ----------------------------------------------------------------------------
-- 확인용 (선택): 아래 주석을 풀고 공용 비밀번호를 넣어 실행해 보세요.
--   select public.verify_room_passcode('공용비밀번호');            -- true 면 정상
--   select public.hc_list_room('공용비밀번호');                    -- {"participants": []} 면 정상
--   select public.hc_list_notes('공용비밀번호');                   -- {"notes": []} 면 정상
--   select private.hc_week_report('참여자 uuid', now());           -- 주차별 현황
-- ----------------------------------------------------------------------------
