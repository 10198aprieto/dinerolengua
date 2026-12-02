ALTER TABLE public.students ADD COLUMN IF NOT EXISTS access_token uuid NOT NULL DEFAULT gen_random_uuid();
CREATE UNIQUE INDEX IF NOT EXISTS students_access_token_key ON public.students(access_token);
CREATE OR REPLACE FUNCTION public.get_student_by_token(_token uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'full_name', s.full_name,
    'class_name', s.class_name,
    'fines', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', f.id, 'amount_cents', f.amount_cents, 'is_paid', f.is_paid, 'occurred_on', f.occurred_on) ORDER BY f.occurred_on DESC) FROM public.fines f WHERE f.student_id = s.id), '[]'::jsonb)
  ) FROM public.students s WHERE s.access_token = _token
$$;
REVOKE ALL ON FUNCTION public.get_student_by_token(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_student_by_token(uuid) TO anon, authenticated, service_role;