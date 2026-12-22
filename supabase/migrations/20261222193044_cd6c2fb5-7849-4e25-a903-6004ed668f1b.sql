DROP POLICY IF EXISTS "Public can view fines" ON public.fines;
REVOKE SELECT ON public.fines FROM anon;

CREATE OR REPLACE VIEW public.public_fines
WITH (security_invoker = false) AS
SELECT
  id,
  class_name,
  student_name,
  amount_cents,
  occurred_on,
  is_paid,
  created_at
FROM public.fines;

REVOKE ALL ON public.public_fines FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_fines TO anon, authenticated;

COMMENT ON VIEW public.public_fines IS 'Public, minimal projection of fines; private notes and ownership fields stay in the protected base table.';