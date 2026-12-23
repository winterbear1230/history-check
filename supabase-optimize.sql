-- ============================================================================
--  도전 2-1 세계사 완강 · 속도 최적화 SQL (1회만 실행)
-- ----------------------------------------------------------------------------
--  표 첫 화면(hc_list_room)이 모든 칸의 인증샷 썸네일(thumb_data)까지 함께
--  내려보내 사진이 쌓일수록 첫 로딩이 무거워지던 문제를 고칩니다.
--    · hc_list_room : 참여자 + 인증 메타(강좌 번호·인증 시각·갱신 시각)만 반환
--    · hc_get_shot  : 칸을 눌러 크게 볼 때 원본 사진(image_data) 한 장만 반환
--  데이터·테이블·기존 사진은 그대로이며, 함수 두 개만 같은 이름·같은 인자로
--  교체(create or replace)합니다. 여러 번 실행해도 안전합니다.
--
--  실행 방법
--   Supabase 대시보드 > SQL Editor > New query 에 이 파일 전체를 붙여넣고 RUN
--   https://supabase.com/dashboard/project/kqophfwdwuxyxexlxxxq/sql/new
-- ============================================================================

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
