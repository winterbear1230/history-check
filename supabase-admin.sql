-- ============================================================================
--  도전 2-1 세계사 완강 · Supabase 관리자 기능 추가 (덧씌우기용)
-- ----------------------------------------------------------------------------
--  ※ 기존 supabase-setup.sql 을 이미 실행한 같은 Supabase 프로젝트에서
--     SQL Editor > New query 에 이 파일 전체를 붙여넣고,
--     맨 아래(맨 끝)의 '여기에_관리자_비밀번호_입력' 부분을 실제 관리자 비밀번호로
--     바꾼 뒤 RUN 하면 됩니다. (기존 닉네임·인증샷·메세지는 그대로 유지)
--  ※ 이 파일에는 실제 관리자 비밀번호를 적지 않았습니다(DB에는 bcrypt 해시만 남음).
--     공개 저장소에 올라가므로 꼭 placeholder 를 바꿔서 실행하세요.
--  ※ 여러 번 다시 실행해도 안전합니다(idempotent).
-- ============================================================================

-- 1) 관리자 비번 해시 컬럼 + 참여자 잠금 예외(bypass) 컬럼 ---------------------
alter table private.hc_room_secrets add column if not exists admin_hash text;
alter table public.hc_participants add column if not exists bypass_lock boolean not null default false;

-- 2) 잠금 판정에 '관리자 예외 해제(bypass_lock)' 반영 -------------------------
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
  v_bypass  boolean := false;
begin
  -- 관리자가 예외 해제한 닉네임은 잠그지 않는다
  select coalesce(p.bypass_lock, false) into v_bypass
    from public.hc_participants p
   where p.id = p_participant_id;
  if v_bypass then
    return false;
  end if;

  for w in select * from private.hc_weeks() order by week_no loop
    -- 아직 마감되지 않은 주차는 판정하지 않는다
    continue when p_now <= w.deadline;

    select count(*) filter (where c.certified_at >= w.window_start and c.certified_at <= w.deadline),
           count(*) filter (where c.certified_at <= w.deadline)
      into v_in_week, v_cum
      from public.hc_checks c
     where c.participant_id = p_participant_id;

    if not ((w.min_count is not null and v_in_week >= w.min_count) or v_cum >= w.goal) then
      return true;
    end if;
  end loop;

  return false;
end;
$$;

-- 3) 주차별 현황(확인·디버그용)에도 bypass 반영 --------------------------------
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
  v_bypass  boolean := false;
  v_out     jsonb := '[]'::jsonb;
begin
  select coalesce(p.bypass_lock, false) into v_bypass
    from public.hc_participants p
   where p.id = p_participant_id;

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

  if v_bypass then
    v_locked := false;
    v_failed := null;
  end if;

  return jsonb_build_object('locked', v_locked, 'failed_week', v_failed, 'bypass', v_bypass, 'weeks', v_out);
end;
$$;

-- 4) 관리자 비번 확인 헬퍼 (내부 전용) ----------------------------------------
create or replace function private.hc_check_admin(p_room_id text, p_admin_pw text)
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
       and s.admin_hash is not null
       and p_admin_pw is not null
       and char_length(p_admin_pw) <= 100
       and s.admin_hash = extensions.crypt(p_admin_pw, s.admin_hash)
  );
$$;

-- 5) 관리자 비번 설정 (관리용 · SQL Editor 에서만) -----------------------------
create or replace function private.hc_set_admin_passcode(
  p_admin_pw text,
  p_room_id  text default 'history49'
)
returns void
language plpgsql
security definer
set search_path = private, extensions, pg_catalog
as $$
begin
  if p_admin_pw is null or char_length(p_admin_pw) < 4 then
    raise exception '관리자 비밀번호는 4자 이상으로 정해 주세요.' using errcode = '22023';
  end if;

  update private.hc_room_secrets s
     set admin_hash = extensions.crypt(p_admin_pw, extensions.gen_salt('bf', 10)),
         updated_at = now()
   where s.room_id = p_room_id;

  if not found then
    raise exception '공용 비밀번호가 아직 설정되지 않았어요. supabase-setup.sql을 먼저 실행해 주세요.' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function private.hc_is_locked(uuid, timestamptz) from public, anon, authenticated;
revoke all on function private.hc_week_report(uuid, timestamptz) from public, anon, authenticated;
revoke all on function private.hc_check_admin(text, text) from public, anon, authenticated;
revoke all on function private.hc_set_admin_passcode(text, text) from public, anon, authenticated;

-- 6) 앱이 부르는 함수들 (public · anon 키로 실행) ----------------------------
-- 6-1) 표 전체 읽기 — 관리자 화면에서 '잠금 예외' 상태를 볼 수 있게 bypass 추가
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
           'bypass', coalesce(p.bypass_lock, false),
           'locked', private.hc_is_locked(p.id, v_now),
           'checks', coalesce((
             select jsonb_agg(jsonb_build_object(
                      'lecture_no', c.lecture_no,
                      'certified_at', c.certified_at,
                      'date_kst', to_char(c.certified_at at time zone 'Asia/Seoul', 'YYYY-MM-DD'),
                      'thumb_data', c.thumb_data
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

-- 6-2) 관리자 로그인 확인
create or replace function public.hc_admin_login(
  p_passcode text,
  p_admin_pw text,
  p_room_id  text default 'history49'
)
returns boolean
language plpgsql
stable
security definer
set search_path = private, public, extensions, pg_catalog
as $$
begin
  if not private.hc_check_room(p_room_id, p_passcode) then
    raise exception '공용 비밀번호가 달라요.' using errcode = '28000';
  end if;
  return private.hc_check_admin(p_room_id, p_admin_pw);
end;
$$;

-- 6-3) 잠금 예외 해제(p_bypass = true) / 다시 규칙 적용(p_bypass = false)
create or replace function public.hc_admin_toggle_unlock(
  p_passcode       text,
  p_admin_pw       text,
  p_participant_id uuid,
  p_bypass         boolean,
  p_room_id        text default 'history49'
)
returns jsonb
language plpgsql
security definer
set search_path = private, public, extensions, pg_catalog
as $$
declare
  v_row public.hc_participants;
begin
  if not private.hc_check_room(p_room_id, p_passcode) then
    raise exception '공용 비밀번호가 달라요.' using errcode = '28000';
  end if;
  if not private.hc_check_admin(p_room_id, p_admin_pw) then
    raise exception '관리자 비밀번호가 맞지 않아요.' using errcode = '28000';
  end if;

  update public.hc_participants p
     set bypass_lock = coalesce(p_bypass, false),
         updated_at  = now()
   where p.id = p_participant_id
     and p.room_id = p_room_id
  returning * into v_row;

  if not found then
    raise exception '참여자를 찾을 수 없어요.' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'id', v_row.id,
    'nickname', v_row.nickname,
    'bypass_lock', v_row.bypass_lock,
    'locked', private.hc_is_locked(v_row.id, now())
  );
end;
$$;

-- 6-4) 참여자 개인 비밀번호 재설정
create or replace function public.hc_admin_reset_pw(
  p_passcode       text,
  p_admin_pw       text,
  p_participant_id uuid,
  p_new_pw         text,
  p_room_id        text default 'history49'
)
returns jsonb
language plpgsql
security definer
set search_path = private, public, extensions, pg_catalog
as $$
declare
  v_row public.hc_participants;
begin
  if not private.hc_check_room(p_room_id, p_passcode) then
    raise exception '공용 비밀번호가 달라요.' using errcode = '28000';
  end if;
  if not private.hc_check_admin(p_room_id, p_admin_pw) then
    raise exception '관리자 비밀번호가 맞지 않아요.' using errcode = '28000';
  end if;

  if p_new_pw is null or char_length(p_new_pw) < 4 or char_length(p_new_pw) > 40 then
    raise exception '개인 비밀번호는 4자 이상 40자 이하로 정해 주세요.' using errcode = '22023';
  end if;

  update public.hc_participants p
     set pw_hash = extensions.crypt(p_new_pw, extensions.gen_salt('bf', 10)),
         updated_at = now()
   where p.id = p_participant_id
     and p.room_id = p_room_id
  returning * into v_row;

  if not found then
    raise exception '참여자를 찾을 수 없어요.' using errcode = 'P0002';
  end if;

  return jsonb_build_object('id', v_row.id, 'nickname', v_row.nickname, 'updated', true);
end;
$$;

-- 6-5) 참여자 삭제 (닉네임 + 인증샷 + 메세지 — 외래키 on delete cascade)
create or replace function public.hc_admin_delete_participant(
  p_passcode       text,
  p_admin_pw       text,
  p_participant_id uuid,
  p_room_id        text default 'history49'
)
returns jsonb
language plpgsql
security definer
set search_path = private, public, extensions, pg_catalog
as $$
declare
  v_deleted boolean := false;
begin
  if not private.hc_check_room(p_room_id, p_passcode) then
    raise exception '공용 비밀번호가 달라요.' using errcode = '28000';
  end if;
  if not private.hc_check_admin(p_room_id, p_admin_pw) then
    raise exception '관리자 비밀번호가 맞지 않아요.' using errcode = '28000';
  end if;

  delete from public.hc_participants p
   where p.id = p_participant_id
     and p.room_id = p_room_id;
  v_deleted := found;

  return jsonb_build_object('deleted', v_deleted);
end;
$$;

-- 6-6) 메세지 삭제 (관리자)
create or replace function public.hc_admin_delete_note(
  p_passcode text,
  p_admin_pw text,
  p_note_id  uuid,
  p_room_id  text default 'history49'
)
returns jsonb
language plpgsql
security definer
set search_path = private, public, extensions, pg_catalog
as $$
declare
  v_deleted boolean := false;
begin
  if not private.hc_check_room(p_room_id, p_passcode) then
    raise exception '공용 비밀번호가 달라요.' using errcode = '28000';
  end if;
  if not private.hc_check_admin(p_room_id, p_admin_pw) then
    raise exception '관리자 비밀번호가 맞지 않아요.' using errcode = '28000';
  end if;

  delete from public.hc_notes n
   where n.id = p_note_id
     and n.room_id = p_room_id;
  v_deleted := found;

  return jsonb_build_object('deleted', v_deleted);
end;
$$;

-- 7) 권한: 앱(anon 키)에는 public RPC 실행 권한만 부여 ------------------------
revoke all on function public.hc_list_room(text, text) from public;
revoke all on function public.hc_admin_login(text, text, text) from public;
revoke all on function public.hc_admin_toggle_unlock(text, text, uuid, boolean, text) from public;
revoke all on function public.hc_admin_reset_pw(text, text, uuid, text, text) from public;
revoke all on function public.hc_admin_delete_participant(text, text, uuid, text) from public;
revoke all on function public.hc_admin_delete_note(text, text, uuid, text) from public;

grant execute on function public.hc_list_room(text, text) to anon, authenticated;
grant execute on function public.hc_admin_login(text, text, text) to anon, authenticated;
grant execute on function public.hc_admin_toggle_unlock(text, text, uuid, boolean, text) to anon, authenticated;
grant execute on function public.hc_admin_reset_pw(text, text, uuid, text, text) to anon, authenticated;
grant execute on function public.hc_admin_delete_participant(text, text, uuid, text) to anon, authenticated;
grant execute on function public.hc_admin_delete_note(text, text, uuid, text) to anon, authenticated;

-- 8) 관리자 비밀번호 설정 -----------------------------------------------------
-- ↓↓↓ 아래 한 줄의 따옴표 안을 실제 관리자 비밀번호로 바꿔서 실행하세요 ↓↓↓
--     (실제 비밀번호는 이 파일 · 화면 코드 · README 어디에도 저장하지 않습니다)
select private.hc_set_admin_passcode('여기에_관리자_비밀번호_입력');

-- 나중에 관리자 비밀번호를 바꾸고 싶으면 위 한 줄만 고쳐서 다시 실행하면 됩니다.

-- PostgREST 스키마 캐시 새로고침
notify pgrst, 'reload schema';

-- ----------------------------------------------------------------------------
-- 확인용 (선택): 아래 주석을 풀고 공용·관리자 비밀번호를 넣어 실행해 보세요.
--   select public.hc_admin_login('공용비밀번호', '관리자비밀번호');      -- true 면 정상
--   select public.hc_list_room('공용비밀번호');                          -- participants 에 bypass 포함
-- ----------------------------------------------------------------------------
