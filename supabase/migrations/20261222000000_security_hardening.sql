-- Security hardening found in the December 2026 review.

-- 1. maintenance_records and renewals were created before the allowlist and
--    still only checked auth.uid(). Give them the same rules as the other tables.
DROP POLICY IF EXISTS "maintenance_records_select" ON public.maintenance_records;
DROP POLICY IF EXISTS "maintenance_records_insert" ON public.maintenance_records;
DROP POLICY IF EXISTS "maintenance_records_update" ON public.maintenance_records;
DROP POLICY IF EXISTS "maintenance_records_delete" ON public.maintenance_records;

CREATE POLICY "maintenance_records_select" ON public.maintenance_records
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id AND public.is_allowed_user());
CREATE POLICY "maintenance_records_insert" ON public.maintenance_records
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.is_allowed_user());
CREATE POLICY "maintenance_records_update" ON public.maintenance_records
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND public.is_allowed_user())
  WITH CHECK (auth.uid() = user_id AND public.is_allowed_user());
CREATE POLICY "maintenance_records_delete" ON public.maintenance_records
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id AND public.is_allowed_user());

DROP POLICY IF EXISTS "renewals_select" ON public.renewals;
DROP POLICY IF EXISTS "renewals_insert" ON public.renewals;
DROP POLICY IF EXISTS "renewals_update" ON public.renewals;
DROP POLICY IF EXISTS "renewals_delete" ON public.renewals;

CREATE POLICY "renewals_select" ON public.renewals
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id AND public.is_allowed_user());
CREATE POLICY "renewals_insert" ON public.renewals
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.is_allowed_user());
CREATE POLICY "renewals_update" ON public.renewals
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND public.is_allowed_user())
  WITH CHECK (auth.uid() = user_id AND public.is_allowed_user());
CREATE POLICY "renewals_delete" ON public.renewals
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id AND public.is_allowed_user());

-- 2. Older per-bucket storage policies (added by hand in the dashboard) skip
--    the allowlist. The car_cost_files_* policies cover the same access.
DROP POLICY IF EXISTS "receipts_select" ON storage.objects;
DROP POLICY IF EXISTS "receipts_insert" ON storage.objects;
DROP POLICY IF EXISTS "receipts_delete" ON storage.objects;
DROP POLICY IF EXISTS "odometers_select" ON storage.objects;
DROP POLICY IF EXISTS "odometers_insert" ON storage.objects;
DROP POLICY IF EXISTS "odometers_delete" ON storage.objects;
DROP POLICY IF EXISTS "attachments_select" ON storage.objects;
DROP POLICY IF EXISTS "attachments_insert" ON storage.objects;
DROP POLICY IF EXISTS "attachments_delete" ON storage.objects;

-- 3. Helper functions should not be callable over the public API.
--    Trigger functions fire regardless of EXECUTE privilege.
REVOKE EXECUTE ON FUNCTION public.enforce_allowed_auth_email() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_allowed_auth_session() FROM PUBLIC, anon, authenticated;
-- Only used inside other SECURITY DEFINER functions; calling it directly
-- would let anyone test which emails are on the allowlist.
REVOKE EXECUTE ON FUNCTION public.is_allowed_auth_email(TEXT) FROM PUBLIC, anon, authenticated;
-- Needed by signed-in users (row policies, receipt-reading function), not by anon.
REVOKE EXECUTE ON FUNCTION public.is_allowed_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_allowed_user() TO authenticated;

-- 4. Pin the search_path of the updated_at trigger function.
ALTER FUNCTION public.update_updated_at() SET search_path = '';
