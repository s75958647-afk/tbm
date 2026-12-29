-- ============================================================================
-- TALEEMAT-E-NAQSHBANDIYA (TNM) — Multi-Application Platform
-- Migration 0002: Security Helpers, Row Level Security (RLS), and Server RPCs
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Security Helper Functions (SECURITY DEFINER to avoid recursive RLS lookups)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_main_super_admin(p_uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_assignments aa
    JOIN public.admin_roles ar ON ar.id = aa.role_id
    WHERE aa.user_id = p_uid
      AND aa.is_active = TRUE
      AND ar.is_main_super_admin = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_any_admin(p_uid UUID, p_app_id UUID DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_main_super_admin(p_uid) OR EXISTS (
    SELECT 1
    FROM public.admin_assignments aa
    WHERE aa.user_id = p_uid
      AND aa.is_active = TRUE
      AND (p_app_id IS NULL OR aa.application_id IS NULL OR aa.application_id = p_app_id)
  );
$$;

CREATE OR REPLACE FUNCTION public.has_admin_permission(p_uid UUID, p_app_id UUID, p_perm_code TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_main_super_admin(p_uid) OR EXISTS (
    SELECT 1
    FROM public.admin_assignments aa
    JOIN public.role_permissions rp ON rp.role_id = aa.role_id
    JOIN public.permissions p ON p.id = rp.permission_id
    WHERE aa.user_id = p_uid
      AND aa.is_active = TRUE
      AND p.code = p_perm_code
      AND (p_app_id IS NULL OR aa.application_id IS NULL OR aa.application_id = p_app_id)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_approved_member(p_uid UUID, p_app_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.application_memberships am
    WHERE am.user_id = p_uid
      AND am.application_id = p_app_id
      AND am.status = 'approved'
  );
$$;

-- ----------------------------------------------------------------------------
-- Enable RLS on ALL 30 Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zikr_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zikr_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.muraqabah_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.muraqabah_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sabaq ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sabaq_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sabaq_change_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stage_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stage_upgrade_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lectures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_wisdom ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zoom_meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_exceptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- RLS Policies
-- ----------------------------------------------------------------------------

-- 1. applications: Public read for active apps (needed on registration/splash), admin write
CREATE POLICY "apps_select_active" ON public.applications
  FOR SELECT USING (is_active = TRUE OR public.is_any_admin(auth.uid(), id));
CREATE POLICY "apps_admin_manage" ON public.applications
  FOR ALL USING (public.has_admin_permission(auth.uid(), id, 'application_configuration'));

-- 2. profiles: Own profile read/update; admins with member_management or registration_approval read
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (
    id = auth.uid()
    OR public.is_any_admin(auth.uid(), NULL)
  );
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (id = auth.uid());
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE USING (
    id = auth.uid()
    OR public.has_admin_permission(auth.uid(), NULL, 'member_management')
  );

-- 3. application_memberships: Own read & pending self-insert; admins manage
CREATE POLICY "memberships_select_own_or_admin" ON public.application_memberships
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.has_admin_permission(auth.uid(), application_id, 'member_management')
    OR public.has_admin_permission(auth.uid(), application_id, 'registration_approval')
    OR public.has_admin_permission(auth.uid(), application_id, 'report_access')
  );
CREATE POLICY "memberships_insert_pending_self" ON public.application_memberships
  FOR INSERT WITH CHECK (
    user_id = auth.uid() AND status = 'pending'
  );
CREATE POLICY "memberships_admin_update" ON public.application_memberships
  FOR UPDATE USING (
    public.has_admin_permission(auth.uid(), application_id, 'member_management')
    OR public.has_admin_permission(auth.uid(), application_id, 'registration_approval')
  );

-- 4-7. RBAC tables: Admins read own/org; admin_management writes
CREATE POLICY "admin_roles_select" ON public.admin_roles
  FOR SELECT USING (public.is_any_admin(auth.uid(), application_id));
CREATE POLICY "admin_roles_manage" ON public.admin_roles
  FOR ALL USING (public.has_admin_permission(auth.uid(), application_id, 'admin_management'));

CREATE POLICY "permissions_select" ON public.permissions
  FOR SELECT USING (public.is_any_admin(auth.uid(), NULL));

CREATE POLICY "role_permissions_select" ON public.role_permissions
  FOR SELECT USING (public.is_any_admin(auth.uid(), NULL));
CREATE POLICY "role_permissions_manage" ON public.role_permissions
  FOR ALL USING (public.has_admin_permission(auth.uid(), NULL, 'admin_management'));

CREATE POLICY "admin_assignments_select" ON public.admin_assignments
  FOR SELECT USING (user_id = auth.uid() OR public.has_admin_permission(auth.uid(), application_id, 'admin_management'));
CREATE POLICY "admin_assignments_manage" ON public.admin_assignments
  FOR ALL USING (public.has_admin_permission(auth.uid(), application_id, 'admin_management'));

-- 8. member_schedules: Approved members read own/default; ONLY schedule_configuration admins write
CREATE POLICY "member_schedules_select" ON public.member_schedules
  FOR SELECT USING (
    (public.is_approved_member(auth.uid(), application_id) AND (user_id IS NULL OR user_id = auth.uid()))
    OR public.has_admin_permission(auth.uid(), application_id, 'schedule_configuration')
    OR public.has_admin_permission(auth.uid(), application_id, 'activity_monitoring')
  );
CREATE POLICY "member_schedules_admin_manage" ON public.member_schedules
  FOR ALL USING (public.has_admin_permission(auth.uid(), application_id, 'schedule_configuration'));

-- 9. admin_schedules: Strictly admin-only (never visible to regular members)
CREATE POLICY "admin_schedules_select" ON public.admin_schedules
  FOR SELECT USING (
    admin_user_id = auth.uid()
    OR public.has_admin_permission(auth.uid(), application_id, 'schedule_configuration')
    OR public.has_admin_permission(auth.uid(), application_id, 'admin_management')
  );
CREATE POLICY "admin_schedules_manage" ON public.admin_schedules
  FOR ALL USING (
    admin_user_id = auth.uid()
    OR public.has_admin_permission(auth.uid(), application_id, 'schedule_configuration')
  );

-- 10. zikr_activities: Approved members read; ONLY zikr_management admins write (users cannot alter targets)
CREATE POLICY "zikr_activities_select" ON public.zikr_activities
  FOR SELECT USING (
    (is_active = TRUE AND public.is_approved_member(auth.uid(), application_id))
    OR public.has_admin_permission(auth.uid(), application_id, 'zikr_management')
    OR public.has_admin_permission(auth.uid(), application_id, 'activity_monitoring')
  );
CREATE POLICY "zikr_activities_admin_manage" ON public.zikr_activities
  FOR ALL USING (public.has_admin_permission(auth.uid(), application_id, 'zikr_management'));

-- 11. zikr_records: Members read own; insert ONLY via server RPC (no direct UPDATE/DELETE to prevent overwrites)
CREATE POLICY "zikr_records_select" ON public.zikr_records
  FOR SELECT USING (
    member_id = auth.uid()
    OR public.has_admin_permission(auth.uid(), application_id, 'activity_monitoring')
    OR public.has_admin_permission(auth.uid(), application_id, 'report_access')
  );
CREATE POLICY "zikr_records_admin_remarks_update" ON public.zikr_records
  FOR UPDATE USING (public.has_admin_permission(auth.uid(), application_id, 'activity_monitoring'));

-- 12. muraqabah_activities: Approved members read; ONLY muraqabah_management admins write
CREATE POLICY "muraqabah_activities_select" ON public.muraqabah_activities
  FOR SELECT USING (
    (is_active = TRUE AND public.is_approved_member(auth.uid(), application_id))
    OR public.has_admin_permission(auth.uid(), application_id, 'muraqabah_management')
    OR public.has_admin_permission(auth.uid(), application_id, 'activity_monitoring')
  );
CREATE POLICY "muraqabah_activities_admin_manage" ON public.muraqabah_activities
  FOR ALL USING (public.has_admin_permission(auth.uid(), application_id, 'muraqabah_management'));

-- 13. muraqabah_records: Members read own; insert ONLY via server RPC (immutable history)
CREATE POLICY "muraqabah_records_select" ON public.muraqabah_records
  FOR SELECT USING (
    member_id = auth.uid()
    OR public.has_admin_permission(auth.uid(), application_id, 'activity_monitoring')
    OR public.has_admin_permission(auth.uid(), application_id, 'report_access')
  );
CREATE POLICY "muraqabah_records_admin_remarks_update" ON public.muraqabah_records
  FOR UPDATE USING (public.has_admin_permission(auth.uid(), application_id, 'activity_monitoring'));

-- 14-16. Sabaq tables
CREATE POLICY "sabaq_select" ON public.sabaq
  FOR SELECT USING (
    (is_active = TRUE AND public.is_approved_member(auth.uid(), application_id))
    OR public.has_admin_permission(auth.uid(), application_id, 'sabaq_management')
    OR public.has_admin_permission(auth.uid(), application_id, 'member_management')
  );
CREATE POLICY "sabaq_admin_manage" ON public.sabaq
  FOR ALL USING (public.has_admin_permission(auth.uid(), application_id, 'sabaq_management'));

CREATE POLICY "sabaq_assignments_select" ON public.sabaq_assignments
  FOR SELECT USING (
    member_id = auth.uid()
    OR public.has_admin_permission(auth.uid(), application_id, 'sabaq_management')
    OR public.has_admin_permission(auth.uid(), application_id, 'member_management')
    OR public.has_admin_permission(auth.uid(), application_id, 'report_access')
  );
CREATE POLICY "sabaq_assignments_admin_manage" ON public.sabaq_assignments
  FOR ALL USING (public.has_admin_permission(auth.uid(), application_id, 'sabaq_management'));

CREATE POLICY "sabaq_requests_select" ON public.sabaq_change_requests
  FOR SELECT USING (
    member_id = auth.uid()
    OR public.has_admin_permission(auth.uid(), application_id, 'sabaq_management')
  );
CREATE POLICY "sabaq_requests_member_insert" ON public.sabaq_change_requests
  FOR INSERT WITH CHECK (
    member_id = auth.uid()
    AND status = 'pending'
    AND public.is_approved_member(auth.uid(), application_id)
  );
CREATE POLICY "sabaq_requests_admin_update" ON public.sabaq_change_requests
  FOR UPDATE USING (public.has_admin_permission(auth.uid(), application_id, 'sabaq_management'));

-- 17-19. Stage tables (Stages 1-35)
CREATE POLICY "stages_select" ON public.stages
  FOR SELECT USING (
    (is_active = TRUE AND public.is_approved_member(auth.uid(), application_id))
    OR public.has_admin_permission(auth.uid(), application_id, 'stage_management')
    OR public.has_admin_permission(auth.uid(), application_id, 'member_management')
  );
CREATE POLICY "stages_admin_manage" ON public.stages
  FOR ALL USING (public.has_admin_permission(auth.uid(), application_id, 'stage_management'));

CREATE POLICY "stage_assignments_select" ON public.stage_assignments
  FOR SELECT USING (
    member_id = auth.uid()
    OR public.has_admin_permission(auth.uid(), application_id, 'stage_management')
    OR public.has_admin_permission(auth.uid(), application_id, 'member_management')
    OR public.has_admin_permission(auth.uid(), application_id, 'report_access')
  );
CREATE POLICY "stage_assignments_admin_manage" ON public.stage_assignments
  FOR ALL USING (public.has_admin_permission(auth.uid(), application_id, 'stage_management'));

CREATE POLICY "stage_requests_select" ON public.stage_upgrade_requests
  FOR SELECT USING (
    member_id = auth.uid()
    OR public.has_admin_permission(auth.uid(), application_id, 'stage_management')
  );
CREATE POLICY "stage_requests_member_insert" ON public.stage_upgrade_requests
  FOR INSERT WITH CHECK (
    member_id = auth.uid()
    AND status = 'pending'
    AND public.is_approved_member(auth.uid(), application_id)
  );
CREATE POLICY "stage_requests_admin_update" ON public.stage_upgrade_requests
  FOR UPDATE USING (public.has_admin_permission(auth.uid(), application_id, 'stage_management'));

-- 20-24. Learning Library & CMS (Published only for approved members; isolated by application_id)
CREATE POLICY "learning_materials_select" ON public.learning_materials
  FOR SELECT USING (
    (status = 'published' AND public.is_approved_member(auth.uid(), application_id))
    OR public.has_admin_permission(auth.uid(), application_id, 'content_management')
  );
CREATE POLICY "learning_materials_admin_manage" ON public.learning_materials
  FOR ALL USING (public.has_admin_permission(auth.uid(), application_id, 'content_management'));

CREATE POLICY "lectures_select" ON public.lectures
  FOR SELECT USING (
    (status = 'published' AND public.is_approved_member(auth.uid(), application_id))
    OR public.has_admin_permission(auth.uid(), application_id, 'video_management')
    OR public.has_admin_permission(auth.uid(), application_id, 'content_management')
  );
CREATE POLICY "lectures_admin_manage" ON public.lectures
  FOR ALL USING (
    public.has_admin_permission(auth.uid(), application_id, 'video_management')
    OR public.has_admin_permission(auth.uid(), application_id, 'content_management')
  );

CREATE POLICY "books_select" ON public.books
  FOR SELECT USING (
    (status = 'published' AND public.is_approved_member(auth.uid(), application_id))
    OR public.has_admin_permission(auth.uid(), application_id, 'document_management')
    OR public.has_admin_permission(auth.uid(), application_id, 'content_management')
  );
CREATE POLICY "books_admin_manage" ON public.books
  FOR ALL USING (
    public.has_admin_permission(auth.uid(), application_id, 'document_management')
    OR public.has_admin_permission(auth.uid(), application_id, 'content_management')
  );

CREATE POLICY "announcements_select" ON public.announcements
  FOR SELECT USING (
    (status = 'published' AND public.is_approved_member(auth.uid(), application_id))
    OR public.has_admin_permission(auth.uid(), application_id, 'content_management')
  );
CREATE POLICY "announcements_admin_manage" ON public.announcements
  FOR ALL USING (public.has_admin_permission(auth.uid(), application_id, 'content_management'));

CREATE POLICY "daily_wisdom_select" ON public.daily_wisdom
  FOR SELECT USING (
    (status = 'published' AND public.is_approved_member(auth.uid(), application_id))
    OR public.has_admin_permission(auth.uid(), application_id, 'content_management')
  );
CREATE POLICY "daily_wisdom_admin_manage" ON public.daily_wisdom
  FOR ALL USING (public.has_admin_permission(auth.uid(), application_id, 'content_management'));

-- 25. zoom_meetings (Audience-aware RLS)
CREATE POLICY "zoom_meetings_select" ON public.zoom_meetings
  FOR SELECT USING (
    public.has_admin_permission(auth.uid(), application_id, 'zoom_management')
    OR (
      status = 'published'
      AND public.is_approved_member(auth.uid(), application_id)
      AND (
        audience_type = 'all'
        OR (audience_type = 'selected' AND auth.uid() = ANY(target_member_ids))
        OR (
          audience_type = 'stage'
          AND EXISTS (
            SELECT 1 FROM public.stage_assignments sa
            WHERE sa.application_id = zoom_meetings.application_id
              AND sa.member_id = auth.uid()
              AND sa.is_current = TRUE
              AND sa.stage_id = zoom_meetings.target_stage_id
          )
        )
      )
    )
  );
CREATE POLICY "zoom_meetings_admin_manage" ON public.zoom_meetings
  FOR ALL USING (public.has_admin_permission(auth.uid(), application_id, 'zoom_management'));

-- 26. notifications
CREATE POLICY "notifications_select" ON public.notifications
  FOR SELECT USING (
    recipient_id = auth.uid()
    OR (recipient_id IS NULL AND public.is_approved_member(auth.uid(), application_id))
    OR public.is_any_admin(auth.uid(), application_id)
  );
CREATE POLICY "notifications_mark_read" ON public.notifications
  FOR UPDATE USING (recipient_id = auth.uid());
CREATE POLICY "notifications_admin_insert" ON public.notifications
  FOR INSERT WITH CHECK (public.is_any_admin(auth.uid(), application_id));

-- 27. holidays
CREATE POLICY "holidays_select" ON public.holidays
  FOR SELECT USING (
    public.is_approved_member(auth.uid(), application_id)
    OR public.is_any_admin(auth.uid(), application_id)
  );
CREATE POLICY "holidays_admin_manage" ON public.holidays
  FOR ALL USING (public.has_admin_permission(auth.uid(), application_id, 'schedule_configuration'));

-- 28. activity_exceptions
CREATE POLICY "exceptions_select" ON public.activity_exceptions
  FOR SELECT USING (
    member_id = auth.uid()
    OR public.has_admin_permission(auth.uid(), application_id, 'activity_monitoring')
    OR public.has_admin_permission(auth.uid(), application_id, 'schedule_configuration')
  );
CREATE POLICY "exceptions_member_insert" ON public.activity_exceptions
  FOR INSERT WITH CHECK (
    member_id = auth.uid()
    AND status = 'pending'
    AND public.is_approved_member(auth.uid(), application_id)
  );
CREATE POLICY "exceptions_admin_update" ON public.activity_exceptions
  FOR UPDATE USING (
    public.has_admin_permission(auth.uid(), application_id, 'activity_monitoring')
    OR public.has_admin_permission(auth.uid(), application_id, 'schedule_configuration')
  );

-- 29. achievements
CREATE POLICY "achievements_select" ON public.achievements
  FOR SELECT USING (
    member_id = auth.uid()
    OR public.has_admin_permission(auth.uid(), application_id, 'activity_monitoring')
    OR public.has_admin_permission(auth.uid(), application_id, 'report_access')
  );

-- 30. audit_logs (Admin read-only; no updates/deletes ever)
CREATE POLICY "audit_logs_admin_select" ON public.audit_logs
  FOR SELECT USING (
    public.is_main_super_admin(auth.uid())
    OR public.has_admin_permission(auth.uid(), application_id, 'admin_management')
    OR public.has_admin_permission(auth.uid(), application_id, 'report_access')
  );
CREATE POLICY "audit_logs_admin_insert" ON public.audit_logs
  FOR INSERT WITH CHECK (public.is_any_admin(auth.uid(), application_id));

-- ============================================================================
-- SERVER-SIDE VALIDATED RPCs (Anti-Tamper Time, Schedule & Approval Workflows)
-- ============================================================================

-- 1. Submit Zikr Record (Enforces approved membership, DB targets, server clock & late window)
CREATE OR REPLACE FUNCTION public.submit_zikr_record(
  p_application_id UUID,
  p_activity_id UUID,
  p_completed_quantity INT,
  p_actual_duration_seconds INT,
  p_activity_date DATE DEFAULT CURRENT_DATE
)
RETURNS public.zikr_records
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_activity public.zikr_activities;
  v_schedule public.member_schedules;
  v_exception public.activity_exceptions;
  v_now TIMESTAMPTZ := now();
  v_server_today DATE;
  v_server_time TIME;
  v_is_late BOOLEAN := FALSE;
  v_status submission_status := 'completed';
  v_hours_diff NUMERIC;
  v_record public.zikr_records;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT public.is_approved_member(v_uid, p_application_id) THEN
    RAISE EXCEPTION 'Only approved members may submit Zikr activities';
  END IF;

  SELECT * INTO v_activity
  FROM public.zikr_activities
  WHERE id = p_activity_id AND application_id = p_application_id AND is_active = TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Zikr activity not found or inactive for this application';
  END IF;

  -- Load member-specific schedule or fall back to app default schedule
  SELECT * INTO v_schedule
  FROM public.member_schedules
  WHERE application_id = p_application_id AND (user_id = v_uid OR user_id IS NULL)
  ORDER BY user_id NULLS LAST
  LIMIT 1;

  v_server_today := (v_now AT TIME ZONE COALESCE(v_schedule.timezone, 'UTC'))::date;
  v_server_time := (v_now AT TIME ZONE COALESCE(v_schedule.timezone, 'UTC'))::time;

  IF p_activity_date > v_server_today THEN
    RAISE EXCEPTION 'Cannot submit Zikr for a future date';
  END IF;

  -- Check schedule window & late submission policy using SERVER time
  IF p_activity_date < v_server_today THEN
    v_is_late := TRUE;
    v_hours_diff := EXTRACT(EPOCH FROM (v_now - (p_activity_date::timestamp + COALESCE(v_schedule.daily_end_time, '23:59:59'::time)))) / 3600.0;

    -- Check for an approved exception
    SELECT * INTO v_exception
    FROM public.activity_exceptions
    WHERE application_id = p_application_id
      AND member_id = v_uid
      AND activity_date = p_activity_date
      AND activity_type IN ('zikr', 'both')
      AND status = 'approved'
      AND (valid_until IS NULL OR valid_until >= v_now)
    ORDER BY approved_at DESC
    LIMIT 1;

    IF v_exception.id IS NULL THEN
      IF NOT COALESCE(v_schedule.allow_late_submission, FALSE)
         OR v_hours_diff > COALESCE(v_schedule.late_submission_window_hours, 0) THEN
        RAISE EXCEPTION 'Submission period for % has expired. Request an administrator exception.', p_activity_date;
      END IF;
    END IF;
  ELSIF v_schedule.id IS NOT NULL THEN
    -- Same day: verify within daily window
    IF v_server_time < v_schedule.daily_start_time OR v_server_time > v_schedule.daily_end_time THEN
      v_is_late := TRUE;
    END IF;
  END IF;

  IF v_exception.id IS NOT NULL THEN
    v_status := 'exception_approved';
  ELSIF v_is_late THEN
    v_status := 'late';
  ELSIF p_completed_quantity < v_activity.target_quantity THEN
    v_status := 'partial';
  ELSE
    v_status := 'completed';
  END IF;

  INSERT INTO public.zikr_records (
    application_id, member_id, activity_id,
    activity_name_snapshot, target_quantity_snapshot, completed_quantity,
    target_duration_snapshot, actual_duration_seconds,
    activity_date, submitted_at, status, is_late, exception_id
  ) VALUES (
    p_application_id, v_uid, v_activity.id,
    v_activity.title, v_activity.target_quantity, GREATEST(0, p_completed_quantity),
    v_activity.target_duration_minutes, GREATEST(0, p_actual_duration_seconds),
    p_activity_date, v_now, v_status, v_is_late, v_exception.id
  )
  RETURNING * INTO v_record;

  -- Award first Zikr achievement automatically
  INSERT INTO public.achievements (application_id, member_id, code, title, description, badge_icon)
  VALUES (p_application_id, v_uid, 'first_zikr', 'First Zikr Completed', 'Recorded your first daily Zikr session.', 'award')
  ON CONFLICT (application_id, member_id, code) DO NOTHING;

  RETURN v_record;
END;
$$;

-- 2. Submit Muraqabah Record (Server clock & schedule enforced)
CREATE OR REPLACE FUNCTION public.submit_muraqabah_record(
  p_application_id UUID,
  p_activity_id UUID,
  p_completed_sessions INT,
  p_actual_duration_seconds INT,
  p_started_at TIMESTAMPTZ DEFAULT NULL,
  p_completed_at TIMESTAMPTZ DEFAULT NULL,
  p_activity_date DATE DEFAULT CURRENT_DATE
)
RETURNS public.muraqabah_records
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_activity public.muraqabah_activities;
  v_schedule public.member_schedules;
  v_exception public.activity_exceptions;
  v_now TIMESTAMPTZ := now();
  v_server_today DATE;
  v_server_time TIME;
  v_is_late BOOLEAN := FALSE;
  v_status submission_status := 'completed';
  v_hours_diff NUMERIC;
  v_record public.muraqabah_records;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT public.is_approved_member(v_uid, p_application_id) THEN
    RAISE EXCEPTION 'Only approved members may submit Muraqabah sessions';
  END IF;

  SELECT * INTO v_activity
  FROM public.muraqabah_activities
  WHERE id = p_activity_id AND application_id = p_application_id AND is_active = TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Muraqabah activity not found or inactive for this application';
  END IF;

  SELECT * INTO v_schedule
  FROM public.member_schedules
  WHERE application_id = p_application_id AND (user_id = v_uid OR user_id IS NULL)
  ORDER BY user_id NULLS LAST
  LIMIT 1;

  v_server_today := (v_now AT TIME ZONE COALESCE(v_schedule.timezone, 'UTC'))::date;
  v_server_time := (v_now AT TIME ZONE COALESCE(v_schedule.timezone, 'UTC'))::time;

  IF p_activity_date > v_server_today THEN
    RAISE EXCEPTION 'Cannot submit Muraqabah for a future date';
  END IF;

  IF p_activity_date < v_server_today THEN
    v_is_late := TRUE;
    v_hours_diff := EXTRACT(EPOCH FROM (v_now - (p_activity_date::timestamp + COALESCE(v_schedule.daily_end_time, '23:59:59'::time)))) / 3600.0;

    SELECT * INTO v_exception
    FROM public.activity_exceptions
    WHERE application_id = p_application_id
      AND member_id = v_uid
      AND activity_date = p_activity_date
      AND activity_type IN ('muraqabah', 'both')
      AND status = 'approved'
      AND (valid_until IS NULL OR valid_until >= v_now)
    ORDER BY approved_at DESC
    LIMIT 1;

    IF v_exception.id IS NULL THEN
      IF NOT COALESCE(v_schedule.allow_late_submission, FALSE)
         OR v_hours_diff > COALESCE(v_schedule.late_submission_window_hours, 0) THEN
        RAISE EXCEPTION 'Submission period for % has expired. Request an administrator exception.', p_activity_date;
      END IF;
    END IF;
  ELSIF v_schedule.id IS NOT NULL THEN
    IF v_server_time < v_schedule.daily_start_time OR v_server_time > v_schedule.daily_end_time THEN
      v_is_late := TRUE;
    END IF;
  END IF;

  IF v_exception.id IS NOT NULL THEN
    v_status := 'exception_approved';
  ELSIF v_is_late THEN
    v_status := 'late';
  ELSIF p_actual_duration_seconds < (v_activity.target_duration_minutes * 60) THEN
    v_status := 'partial';
  ELSE
    v_status := 'completed';
  END IF;

  INSERT INTO public.muraqabah_records (
    application_id, member_id, activity_id,
    activity_name_snapshot, target_sessions_snapshot, completed_sessions,
    target_duration_snapshot, actual_duration_seconds,
    started_at, completed_at, activity_date, submitted_at,
    status, is_late, exception_id
  ) VALUES (
    p_application_id, v_uid, v_activity.id,
    v_activity.title, v_activity.target_sessions, GREATEST(1, p_completed_sessions),
    v_activity.target_duration_minutes, GREATEST(0, p_actual_duration_seconds),
    COALESCE(p_started_at, v_now - make_interval(secs => GREATEST(0, p_actual_duration_seconds))),
    COALESCE(p_completed_at, v_now),
    p_activity_date, v_now, v_status, v_is_late, v_exception.id
  )
  RETURNING * INTO v_record;

  INSERT INTO public.achievements (application_id, member_id, code, title, description, badge_icon)
  VALUES (p_application_id, v_uid, 'first_muraqabah', 'First Muraqabah Completed', 'Completed your first Muraqabah session.', 'moon')
  ON CONFLICT (application_id, member_id, code) DO NOTHING;

  RETURN v_record;
END;
$$;

-- 3. Review Member Registration (Admin RPC with audit log & notification)
CREATE OR REPLACE FUNCTION public.review_member_registration(
  p_membership_id UUID,
  p_new_status membership_status,
  p_remarks TEXT DEFAULT NULL
)
RETURNS public.application_memberships
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin UUID := auth.uid();
  v_old public.application_memberships;
  v_new public.application_memberships;
BEGIN
  SELECT * INTO v_old FROM public.application_memberships WHERE id = p_membership_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Membership not found';
  END IF;

  IF NOT public.has_admin_permission(v_admin, v_old.application_id, 'registration_approval')
     AND NOT public.has_admin_permission(v_admin, v_old.application_id, 'member_management') THEN
    RAISE EXCEPTION 'Insufficient permission to review member registration';
  END IF;

  UPDATE public.application_memberships
  SET status = p_new_status,
      admin_remarks = COALESCE(p_remarks, admin_remarks),
      reviewed_by = v_admin,
      reviewed_at = now(),
      suspended_reason = CASE WHEN p_new_status = 'suspended' THEN p_remarks ELSE NULL END
  WHERE id = p_membership_id
  RETURNING * INTO v_new;

  -- If approved and no stage assigned yet, assign Stage 1 automatically
  IF p_new_status = 'approved' THEN
    INSERT INTO public.stage_assignments (application_id, member_id, stage_id, assigned_by, is_current, remarks)
    SELECT v_new.application_id, v_new.user_id, s.id, v_admin, TRUE, 'Initial stage upon registration approval'
    FROM public.stages s
    WHERE s.application_id = v_new.application_id AND s.stage_number = 1
    ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO public.audit_logs (application_id, actor_id, action, resource_type, resource_id, old_values, new_values)
  VALUES (
    v_new.application_id, v_admin, 'membership.' || p_new_status::text,
    'application_memberships', v_new.id::text,
    to_jsonb(v_old), to_jsonb(v_new)
  );

  INSERT INTO public.notifications (application_id, recipient_id, notification_type, title, body, created_by)
  VALUES (
    v_new.application_id, v_new.user_id, 'registration_' || p_new_status::text,
    'Registration ' || initcap(p_new_status::text),
    COALESCE(p_remarks, 'Your membership status has been updated to ' || p_new_status::text || '.'),
    v_admin
  );

  RETURN v_new;
END;
$$;

-- 4. Review Sabaq Change Request (Atomic switch only upon approval)
CREATE OR REPLACE FUNCTION public.review_sabaq_change_request(
  p_request_id UUID,
  p_decision request_status,
  p_remarks TEXT DEFAULT NULL
)
RETURNS public.sabaq_change_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin UUID := auth.uid();
  v_req public.sabaq_change_requests;
BEGIN
  SELECT * INTO v_req FROM public.sabaq_change_requests WHERE id = p_request_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Sabaq change request not found'; END IF;

  IF NOT public.has_admin_permission(v_admin, v_req.application_id, 'sabaq_management') THEN
    RAISE EXCEPTION 'Insufficient permission: sabaq_management required';
  END IF;

  UPDATE public.sabaq_change_requests
  SET status = p_decision, reviewed_by = v_admin, reviewed_at = now(), admin_remarks = p_remarks
  WHERE id = p_request_id
  RETURNING * INTO v_req;

  IF p_decision = 'approved' AND v_req.requested_sabaq_id IS NOT NULL THEN
    UPDATE public.sabaq_assignments
    SET is_current = FALSE, ended_at = now()
    WHERE application_id = v_req.application_id AND member_id = v_req.member_id AND is_current = TRUE;

    INSERT INTO public.sabaq_assignments (application_id, member_id, sabaq_id, assigned_by, is_current, remarks)
    VALUES (v_req.application_id, v_req.member_id, v_req.requested_sabaq_id, v_admin, TRUE, p_remarks);
  END IF;

  INSERT INTO public.audit_logs (application_id, actor_id, action, resource_type, resource_id, new_values)
  VALUES (v_req.application_id, v_admin, 'sabaq_request.' || p_decision::text, 'sabaq_change_requests', v_req.id::text, to_jsonb(v_req));

  INSERT INTO public.notifications (application_id, recipient_id, notification_type, title, body, created_by)
  VALUES (
    v_req.application_id, v_req.member_id, 'sabaq_change_' || p_decision::text,
    'Sabaq Change ' || initcap(p_decision::text),
    COALESCE(p_remarks, 'Your Sabaq change request was ' || p_decision::text || '.'),
    v_admin
  );

  RETURN v_req;
END;
$$;

-- 5. Review Stage Upgrade Request (Atomic progression Stage 1-35 only upon approval)
CREATE OR REPLACE FUNCTION public.review_stage_upgrade_request(
  p_request_id UUID,
  p_decision request_status,
  p_remarks TEXT DEFAULT NULL
)
RETURNS public.stage_upgrade_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin UUID := auth.uid();
  v_req public.stage_upgrade_requests;
BEGIN
  SELECT * INTO v_req FROM public.stage_upgrade_requests WHERE id = p_request_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Stage upgrade request not found'; END IF;

  IF NOT public.has_admin_permission(v_admin, v_req.application_id, 'stage_management') THEN
    RAISE EXCEPTION 'Insufficient permission: stage_management required';
  END IF;

  UPDATE public.stage_upgrade_requests
  SET status = p_decision, reviewed_by = v_admin, reviewed_at = now(), admin_remarks = p_remarks
  WHERE id = p_request_id
  RETURNING * INTO v_req;

  IF p_decision = 'approved' THEN
    UPDATE public.stage_assignments
    SET is_current = FALSE, completed_at = now()
    WHERE application_id = v_req.application_id AND member_id = v_req.member_id AND is_current = TRUE;

    INSERT INTO public.stage_assignments (application_id, member_id, stage_id, assigned_by, is_current, remarks)
    VALUES (v_req.application_id, v_req.member_id, v_req.requested_stage_id, v_admin, TRUE, p_remarks);
  END IF;

  INSERT INTO public.audit_logs (application_id, actor_id, action, resource_type, resource_id, new_values)
  VALUES (v_req.application_id, v_admin, 'stage_request.' || p_decision::text, 'stage_upgrade_requests', v_req.id::text, to_jsonb(v_req));

  INSERT INTO public.notifications (application_id, recipient_id, notification_type, title, body, created_by)
  VALUES (
    v_req.application_id, v_req.member_id, 'stage_upgrade_' || p_decision::text,
    'Stage Progression ' || initcap(p_decision::text),
    COALESCE(p_remarks, 'Your Stage upgrade request was ' || p_decision::text || '.'),
    v_admin
  );

  RETURN v_req;
END;
$$;
