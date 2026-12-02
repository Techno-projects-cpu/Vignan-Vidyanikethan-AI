-- Carry the whole quiz result into the account history, and let one quiz be
-- recorded only once.
--
-- Two problems, one cause: the account history was a thinner record than the
-- device history, so a device could never be rebuilt from the account.
--
-- 1. `record_vignan_result` stored topic, percent, day and date, then threw away
--    score, total and xp. The numbers on the Progress screen — marks correct out
--    of questions asked, and the accuracy percentage — are computed from exactly
--    those fields, so a second device restored from the account would have shown
--    "20%" and "0 / 0 marks" side by side. The fields are stored now.
--
-- 2. There was no way to tell whether a result had already been sent. Sync and a
--    retry both called the same function, so the same quiz could be counted
--    twice if a request succeeded on the server and the response was lost. The
--    new optional p_result_id makes the function idempotent per account: a repeat
--    of an id that is already in the history changes nothing and returns the
--    profile unchanged.
--
-- The old JSON shape is not rewritten. Entries recorded before this migration
-- simply have no score/total/xp, and the client treats a missing field as unknown
-- rather than as zero — see mergeServerProgress() in js/progress.js.

create or replace function public.record_vignan_result(
  p_user_id uuid,
  p_topic text,
  p_percent integer,
  p_score numeric,
  p_total integer,
  p_xp integer,
  p_day date,
  p_result_id text default null
) returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current public.profiles;
  v_streak integer;
  v_best_streak integer;
  v_total_correct numeric;
  v_total_questions integer;
  v_average numeric;
  v_entry jsonb;
  v_percent integer := greatest(0, least(100, coalesce(p_percent, 0)));
  v_score numeric := greatest(0, coalesce(p_score, 0));
  v_total integer := greatest(0, coalesce(p_total, 0));
  v_xp integer := greatest(0, coalesce(p_xp, 0));
  v_result_id text := nullif(left(coalesce(p_result_id, ''), 120), '');
begin
  select * into v_current from public.profiles where id = p_user_id for update;
  if not found then
    return null;
  end if;

  -- Already recorded. Returning the profile unchanged is what makes a retry safe.
  if v_result_id is not null and exists (
    select 1 from jsonb_array_elements(coalesce(v_current.history, '[]'::jsonb)) as entry
     where entry ->> 'resultId' = v_result_id
  ) then
    return v_current;
  end if;

  if v_current.last_result_day = p_day then
    v_streak := v_current.streak;
  elsif v_current.last_result_day = p_day - 1 then
    v_streak := v_current.streak + 1;
  else
    v_streak := 1;
  end if;

  v_best_streak := greatest(v_current.best_streak, v_streak);
  v_total_correct := v_current.total_correct + v_score;
  v_total_questions := v_current.total_questions + v_total;
  v_average := case when v_total_questions > 0
    then round(100.0 * v_total_correct / v_total_questions, 2)
    else 0 end;

  v_entry := jsonb_build_object(
    'topic', left(coalesce(p_topic, 'Chapter quiz'), 120),
    'percent', v_percent,
    'day', p_day,
    'date', now()
  );
  -- Added only when known, so an older client posting the same shape does not
  -- start writing zeroes into a record it cannot fill.
  if p_score is not null then v_entry := v_entry || jsonb_build_object('score', v_score); end if;
  if p_total is not null then v_entry := v_entry || jsonb_build_object('total', v_total); end if;
  if p_xp is not null then v_entry := v_entry || jsonb_build_object('xp', v_xp); end if;
  if v_result_id is not null then v_entry := v_entry || jsonb_build_object('resultId', v_result_id); end if;

  update public.profiles
     set xp = xp + v_xp,
         streak = v_streak,
         best_streak = v_best_streak,
         best = greatest(best, v_percent),
         quizzes = quizzes + 1,
         total_correct = v_total_correct,
         total_questions = v_total_questions,
         average = v_average,
         last_result_day = p_day,
         history = jsonb_build_array(v_entry) || history,
         updated_at = now()
   where id = p_user_id
  returning * into v_current;

  update public.profiles
     set history = (
       select coalesce(jsonb_agg(entry), '[]'::jsonb)
       from (
         select entry
           from jsonb_array_elements(v_current.history) with ordinality as t(entry, ord)
          order by ord
          limit 10
       ) s
     )
   where id = p_user_id
  returning * into v_current;

  return v_current;
end;
$$;

revoke all on function public.record_vignan_result(uuid, text, integer, numeric, integer, integer, date, text) from public;
grant execute on function public.record_vignan_result(uuid, text, integer, numeric, integer, integer, date, text) to service_role;
