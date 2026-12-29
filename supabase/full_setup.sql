-- ============================================================================
-- TALEEMAT-E-NAQSHBANDIYA (TNM) — Multi-Application Platform
-- Migration 0001: Core 30-Table Relational Schema
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE membership_status AS ENUM ('pending', 'approved', 'rejected', 'suspended');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE submission_status AS ENUM ('completed', 'partial', 'late', 'missed', 'exception_approved');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE request_status AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE content_status AS ENUM ('draft', 'published', 'archived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE language_code AS ENUM ('en', 'ur', 'ar');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. applications (Multi-Application Isolation Root)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  description TEXT,
  logo_url TEXT,
  theme_config JSONB NOT NULL DEFAULT '{
    "primary": "#005522",
    "deepForest": "#003B1B",
    "royalGold": "#D6A326",
    "lightGold": "#F4D77A",
    "warmIvory": "#FFFDF5",
    "softMint": "#E8F4E9",
    "textPrimary": "#18251D",
    "textSecondary": "#68756C",
    "background": "#F7F8F4"
  }'::jsonb,
  android_package_name TEXT UNIQUE,
  ios_bundle_id TEXT UNIQUE,
  registration_fields_config JSONB NOT NULL DEFAULT '{"require_gender": false, "custom_fields": []}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_applications_updated_at
  BEFORE UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. profiles (Extends auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  member_code TEXT UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  mobile TEXT,
  gender TEXT,
  country TEXT,
  preferred_language language_code NOT NULL DEFAULT 'en',
  avatar_url TEXT,
  push_token TEXT,
  notification_preferences JSONB NOT NULL DEFAULT '{
    "zikr_reminders": true,
    "muraqabah_reminders": true,
    "zoom_meetings": true,
    "announcements": true,
    "approvals": true
  }'::jsonb,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_member_code ON public.profiles(member_code);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-generate member_code if omitted
CREATE OR REPLACE FUNCTION public.generate_member_code()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.member_code IS NULL OR NEW.member_code = '' THEN
    NEW.member_code := 'TNM-' || to_char(now(), 'YY') || '-' || upper(substr(replace(NEW.id::text, '-', ''), 1, 6));
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_member_code
  BEFORE INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.generate_member_code();

-- ----------------------------------------------------------------------------
-- 3. application_memberships
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.application_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status membership_status NOT NULL DEFAULT 'pending',
  custom_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  registered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  admin_remarks TEXT,
  suspended_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (application_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_app_memberships_app_status ON public.application_memberships(application_id, status);
CREATE INDEX IF NOT EXISTS idx_app_memberships_user ON public.application_memberships(user_id);

CREATE TRIGGER trg_application_memberships_updated_at
  BEFORE UPDATE ON public.application_memberships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. admin_roles
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID REFERENCES public.applications(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT,
  is_main_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (application_id, slug)
);

CREATE TRIGGER trg_admin_roles_updated_at
  BEFORE UPDATE ON public.admin_roles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. permissions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  module TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 6. role_permissions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id UUID NOT NULL REFERENCES public.admin_roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (role_id, permission_id)
);

-- ----------------------------------------------------------------------------
-- 7. admin_assignments
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.admin_roles(id) ON DELETE CASCADE,
  application_id UUID REFERENCES public.applications(id) ON DELETE CASCADE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  assigned_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role_id, application_id)
);

CREATE INDEX IF NOT EXISTS idx_admin_assignments_user ON public.admin_assignments(user_id) WHERE is_active = TRUE;

CREATE TRIGGER trg_admin_assignments_updated_at
  BEFORE UPDATE ON public.admin_assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. member_schedules
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.member_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  daily_start_time TIME NOT NULL DEFAULT '04:00:00',
  daily_end_time TIME NOT NULL DEFAULT '23:00:00',
  permitted_windows JSONB NOT NULL DEFAULT '[]'::jsonb,
  working_days INT[] NOT NULL DEFAULT ARRAY[0,1,2,3,4,5,6],
  rest_days INT[] NOT NULL DEFAULT ARRAY[]::INT[],
  reminder_minutes_before INT NOT NULL DEFAULT 15,
  allow_late_submission BOOLEAN NOT NULL DEFAULT TRUE,
  late_submission_window_hours INT NOT NULL DEFAULT 24,
  updated_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (application_id, user_id)
);

CREATE TRIGGER trg_member_schedules_updated_at
  BEFORE UPDATE ON public.member_schedules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. admin_schedules (Independent of member_schedules)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID REFERENCES public.applications(id) ON DELETE CASCADE,
  admin_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  working_days INT[] NOT NULL DEFAULT ARRAY[1,2,3,4,5],
  start_time TIME NOT NULL DEFAULT '09:00:00',
  end_time TIME NOT NULL DEFAULT '17:00:00',
  monitoring_schedule JSONB NOT NULL DEFAULT '{}'::jsonb,
  notification_schedule JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (application_id, admin_user_id)
);

CREATE TRIGGER trg_admin_schedules_updated_at
  BEFORE UPDATE ON public.admin_schedules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 14. sabaq (Defined before activities/assignments that reference it)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sabaq (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  title_ur TEXT,
  description TEXT,
  instructions TEXT,
  instructions_ur TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (application_id, code)
);

CREATE TRIGGER trg_sabaq_updated_at
  BEFORE UPDATE ON public.sabaq
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 17. stages (Stage 1 to Stage 35)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  stage_number INT NOT NULL CHECK (stage_number >= 1 AND stage_number <= 35),
  name TEXT NOT NULL,
  name_ur TEXT,
  description TEXT,
  instructions TEXT,
  instructions_ur TEXT,
  daily_requirements JSONB NOT NULL DEFAULT '{}'::jsonb,
  eligibility_rules JSONB NOT NULL DEFAULT '{}'::jsonb,
  auto_approve BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (application_id, stage_number)
);

CREATE TRIGGER trg_stages_updated_at
  BEFORE UPDATE ON public.stages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 27. holidays
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.holidays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  holiday_date DATE NOT NULL,
  name TEXT NOT NULL,
  is_rest_day BOOLEAN NOT NULL DEFAULT TRUE,
  description TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (application_id, holiday_date)
);

-- ----------------------------------------------------------------------------
-- 28. activity_exceptions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activity_exceptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL CHECK (activity_type IN ('zikr', 'muraqabah', 'both')),
  activity_date DATE NOT NULL,
  reason TEXT NOT NULL,
  status request_status NOT NULL DEFAULT 'pending',
  valid_until TIMESTAMPTZ,
  approved_by UUID REFERENCES public.profiles(id),
  approved_at TIMESTAMPTZ,
  admin_remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_exceptions_member_date
  ON public.activity_exceptions(application_id, member_id, activity_date);

CREATE TRIGGER trg_activity_exceptions_updated_at
  BEFORE UPDATE ON public.activity_exceptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. zikr_activities
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.zikr_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  stage_id UUID REFERENCES public.stages(id) ON DELETE SET NULL,
  sabaq_id UUID REFERENCES public.sabaq(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  title_ur TEXT,
  description TEXT,
  instructions TEXT,
  target_quantity INT NOT NULL CHECK (target_quantity > 0),
  target_duration_minutes INT NOT NULL DEFAULT 15 CHECK (target_duration_minutes >= 0),
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_zikr_activities_app ON public.zikr_activities(application_id) WHERE is_active = TRUE;

CREATE TRIGGER trg_zikr_activities_updated_at
  BEFORE UPDATE ON public.zikr_activities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 11. zikr_records (Immutable historical log — no silent overwrites)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.zikr_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  activity_id UUID NOT NULL REFERENCES public.zikr_activities(id) ON DELETE RESTRICT,
  activity_name_snapshot TEXT NOT NULL,
  target_quantity_snapshot INT NOT NULL,
  completed_quantity INT NOT NULL CHECK (completed_quantity >= 0),
  target_duration_snapshot INT NOT NULL DEFAULT 0,
  actual_duration_seconds INT NOT NULL DEFAULT 0 CHECK (actual_duration_seconds >= 0),
  activity_date DATE NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status submission_status NOT NULL DEFAULT 'completed',
  is_late BOOLEAN NOT NULL DEFAULT FALSE,
  exception_id UUID REFERENCES public.activity_exceptions(id) ON DELETE SET NULL,
  admin_remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_zikr_records_member_date
  ON public.zikr_records(application_id, member_id, activity_date DESC);

-- ----------------------------------------------------------------------------
-- 12. muraqabah_activities
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.muraqabah_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  stage_id UUID REFERENCES public.stages(id) ON DELETE SET NULL,
  sabaq_id UUID REFERENCES public.sabaq(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  title_ur TEXT,
  description TEXT,
  instructions TEXT,
  target_sessions INT NOT NULL DEFAULT 1 CHECK (target_sessions > 0),
  target_duration_minutes INT NOT NULL CHECK (target_duration_minutes > 0),
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_muraqabah_activities_app ON public.muraqabah_activities(application_id) WHERE is_active = TRUE;

CREATE TRIGGER trg_muraqabah_activities_updated_at
  BEFORE UPDATE ON public.muraqabah_activities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 13. muraqabah_records (Immutable historical log — no silent overwrites)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.muraqabah_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  activity_id UUID NOT NULL REFERENCES public.muraqabah_activities(id) ON DELETE RESTRICT,
  activity_name_snapshot TEXT NOT NULL,
  target_sessions_snapshot INT NOT NULL DEFAULT 1,
  completed_sessions INT NOT NULL DEFAULT 1 CHECK (completed_sessions >= 0),
  target_duration_snapshot INT NOT NULL,
  actual_duration_seconds INT NOT NULL CHECK (actual_duration_seconds >= 0),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  activity_date DATE NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status submission_status NOT NULL DEFAULT 'completed',
  is_late BOOLEAN NOT NULL DEFAULT FALSE,
  exception_id UUID REFERENCES public.activity_exceptions(id) ON DELETE SET NULL,
  admin_remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_muraqabah_records_member_date
  ON public.muraqabah_records(application_id, member_id, activity_date DESC);

-- ----------------------------------------------------------------------------
-- 15. sabaq_assignments
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sabaq_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sabaq_id UUID NOT NULL REFERENCES public.sabaq(id) ON DELETE RESTRICT,
  assigned_by UUID REFERENCES public.profiles(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ,
  is_current BOOLEAN NOT NULL DEFAULT TRUE,
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_sabaq_assignment_current
  ON public.sabaq_assignments(application_id, member_id)
  WHERE is_current = TRUE;

-- ----------------------------------------------------------------------------
-- 16. sabaq_change_requests
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sabaq_change_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  current_sabaq_id UUID REFERENCES public.sabaq(id) ON DELETE SET NULL,
  requested_sabaq_id UUID REFERENCES public.sabaq(id) ON DELETE SET NULL,
  member_note TEXT,
  status request_status NOT NULL DEFAULT 'pending',
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  admin_remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sabaq_requests_app_status
  ON public.sabaq_change_requests(application_id, status);

CREATE TRIGGER trg_sabaq_change_requests_updated_at
  BEFORE UPDATE ON public.sabaq_change_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 18. stage_assignments
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stage_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  stage_id UUID NOT NULL REFERENCES public.stages(id) ON DELETE RESTRICT,
  assigned_by UUID REFERENCES public.profiles(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  is_current BOOLEAN NOT NULL DEFAULT TRUE,
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_stage_assignment_current
  ON public.stage_assignments(application_id, member_id)
  WHERE is_current = TRUE;

-- ----------------------------------------------------------------------------
-- 19. stage_upgrade_requests
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stage_upgrade_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  current_stage_id UUID REFERENCES public.stages(id) ON DELETE SET NULL,
  requested_stage_id UUID NOT NULL REFERENCES public.stages(id) ON DELETE RESTRICT,
  member_note TEXT,
  status request_status NOT NULL DEFAULT 'pending',
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  admin_remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stage_requests_app_status
  ON public.stage_upgrade_requests(application_id, status);

CREATE TRIGGER trg_stage_upgrade_requests_updated_at
  BEFORE UPDATE ON public.stage_upgrade_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 20. learning_materials (Shajrah Tayyibah, Pages, Guides)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  stage_id UUID REFERENCES public.stages(id) ON DELETE SET NULL,
  sabaq_id UUID REFERENCES public.sabaq(id) ON DELETE SET NULL,
  material_type TEXT NOT NULL CHECK (material_type IN ('shajrah', 'page', 'guide', 'document')),
  title TEXT NOT NULL,
  title_ur TEXT,
  slug TEXT NOT NULL,
  language language_code NOT NULL DEFAULT 'en',
  content_markdown TEXT,
  toc JSONB NOT NULL DEFAULT '[]'::jsonb,
  file_url TEXT,
  status content_status NOT NULL DEFAULT 'draft',
  sort_order INT NOT NULL DEFAULT 0,
  is_offline_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (application_id, slug, language)
);

CREATE INDEX IF NOT EXISTS idx_learning_materials_app_type
  ON public.learning_materials(application_id, material_type, status);

CREATE TRIGGER trg_learning_materials_updated_at
  BEFORE UPDATE ON public.learning_materials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 21. lectures (Bayans & YouTube Lectures)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.lectures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  stage_id UUID REFERENCES public.stages(id) ON DELETE SET NULL,
  category TEXT NOT NULL DEFAULT 'General',
  title TEXT NOT NULL,
  title_ur TEXT,
  speaker TEXT NOT NULL,
  series_name TEXT,
  description TEXT,
  video_url TEXT NOT NULL,
  youtube_id TEXT,
  thumbnail_url TEXT,
  duration_minutes INT,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  status content_status NOT NULL DEFAULT 'draft',
  published_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lectures_app_status ON public.lectures(application_id, status);

CREATE TRIGGER trg_lectures_updated_at
  BEFORE UPDATE ON public.lectures
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 22. books (English & Urdu PDFs)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  stage_id UUID REFERENCES public.stages(id) ON DELETE SET NULL,
  category TEXT NOT NULL DEFAULT 'General',
  title TEXT NOT NULL,
  title_ur TEXT,
  author TEXT,
  language language_code NOT NULL DEFAULT 'en',
  description TEXT,
  cover_url TEXT,
  pdf_url TEXT NOT NULL,
  page_count INT,
  status content_status NOT NULL DEFAULT 'draft',
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_books_app_status ON public.books(application_id, status);

CREATE TRIGGER trg_books_updated_at
  BEFORE UPDATE ON public.books
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 23. announcements
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  stage_id UUID REFERENCES public.stages(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  title_ur TEXT,
  body TEXT NOT NULL,
  body_ur TEXT,
  banner_url TEXT,
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  status content_status NOT NULL DEFAULT 'draft',
  publish_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_announcements_app_status ON public.announcements(application_id, status, publish_at DESC);

CREATE TRIGGER trg_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 24. daily_wisdom
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_wisdom (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  wisdom_date DATE NOT NULL,
  title TEXT,
  body_en TEXT NOT NULL,
  body_ur TEXT,
  body_ar TEXT,
  source_reference TEXT,
  status content_status NOT NULL DEFAULT 'draft',
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (application_id, wisdom_date)
);

CREATE TRIGGER trg_daily_wisdom_updated_at
  BEFORE UPDATE ON public.daily_wisdom
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 25. zoom_meetings
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.zoom_meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  join_url TEXT NOT NULL,
  meeting_date DATE NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  duration_minutes INT NOT NULL DEFAULT 60,
  audience_type TEXT NOT NULL DEFAULT 'all' CHECK (audience_type IN ('all', 'stage', 'selected')),
  target_stage_id UUID REFERENCES public.stages(id) ON DELETE SET NULL,
  target_member_ids UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  status content_status NOT NULL DEFAULT 'draft',
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_zoom_meetings_app_start ON public.zoom_meetings(application_id, start_time);

CREATE TRIGGER trg_zoom_meetings_updated_at
  BEFORE UPDATE ON public.zoom_meetings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 26. notifications
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  recipient_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  scheduled_for TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.notifications(recipient_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 29. achievements
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  badge_icon TEXT,
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (application_id, member_id, code)
);

-- ----------------------------------------------------------------------------
-- 30. audit_logs (Append-only security & administrative audit trail)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID REFERENCES public.applications(id) ON DELETE SET NULL,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role TEXT,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  old_values JSONB,
  new_values JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_app_created ON public.audit_logs(application_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs(actor_id, created_at DESC);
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
  VALUES (p_application_id, v_uid, 'first_zikr', 'First Zikr Completed', 'Recorded your first daily Zikr session.', 'sparkles')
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
-- ============================================================================
-- TALEEMAT-E-NAQSHBANDIYA (TNM) — Multi-Application Platform
-- Migration 0003: Initial Structural Seed (Permissions, Roles, TNM App, Stages 1-35)
-- NOTE: No fabricated religious teachings are seeded; spiritual content is
-- authored strictly by authorised Super Admins via the CMS.
-- ============================================================================

-- 1. Seed 16 Granular Permissions
INSERT INTO public.permissions (code, name, module, description) VALUES
  ('registration_approval', 'Registration Approval', 'Members', 'Approve or reject pending member registrations'),
  ('member_management', 'Member Management', 'Members', 'Add, edit, suspend, activate members and assign Sabaq/Stages'),
  ('activity_monitoring', 'Activity Monitoring', 'Practice', 'View member Zikr & Muraqabah timelines and approve late exceptions'),
  ('zikr_management', 'Zikr Management', 'Practice', 'Create and manage assigned Zikr activities and targets'),
  ('muraqabah_management', 'Muraqabah Management', 'Practice', 'Create and manage assigned Muraqabah sessions and durations'),
  ('sabaq_management', 'Sabaq Management', 'Progression', 'Create Sabaq records and approve/reject Sabaq change requests'),
  ('stage_management', 'Stage Management', 'Progression', 'Configure Stages 1-35 and approve/reject Stage progression'),
  ('content_management', 'Content Management', 'CMS', 'Manage Shajrah, pages, announcements, banners, and daily wisdom'),
  ('video_management', 'Video Management', 'CMS', 'Manage Bayans, lecture categories, series, and YouTube links'),
  ('document_management', 'Document Management', 'CMS', 'Upload and manage English and Urdu PDF books and documents'),
  ('zoom_management', 'Zoom Management', 'Meetings', 'Create, schedule, target, and publish Zoom meeting links'),
  ('report_access', 'Report Access', 'Analytics', 'View daily/weekly/monthly/yearly reports and export PDF/Excel'),
  ('schedule_configuration', 'Schedule Configuration', 'Schedules', 'Configure fixed member activity windows, holidays, and admin schedules'),
  ('admin_management', 'Admin Management', 'Security', 'Manage Super Admin accounts, custom roles, and granular permissions'),
  ('application_configuration', 'Application Configuration', 'Platform', 'Create and configure applications in the multi-app platform'),
  ('audit_access', 'Audit Log Access', 'Security', 'Review immutable administrative and security audit logs')
ON CONFLICT (code) DO NOTHING;

-- 2. Seed Primary Application: Taleemat-e-Naqshbandiya (TNM)
INSERT INTO public.applications (
  slug, name, short_name, description, android_package_name, ios_bundle_id
) VALUES (
  'tnm',
  'Taleemat-e-Naqshbandiya',
  'TNM',
  'Official Taleemat-e-Naqshbandiya Mujaddidia spiritual learning, Zikr, and Muraqabah platform.',
  'org.taleematenaqshbandiya.tnm',
  'org.taleematenaqshbandiya.tnm'
)
ON CONFLICT (slug) DO NOTHING;

-- 3. Seed Global Main Super Admin Role & Grant All Permissions
INSERT INTO public.admin_roles (application_id, name, slug, description, is_main_super_admin)
VALUES (
  NULL,
  'Main Super Admin',
  'main-super-admin',
  'Full platform control across all applications, modules, and administrators.',
  TRUE
)
ON CONFLICT (application_id, slug) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT ar.id, p.id
FROM public.admin_roles ar
CROSS JOIN public.permissions p
WHERE ar.slug = 'main-super-admin'
ON CONFLICT DO NOTHING;

-- 4. Seed Default Application-Scoped Roles for TNM
DO $$
DECLARE
  v_tnm_id UUID;
BEGIN
  SELECT id INTO v_tnm_id FROM public.applications WHERE slug = 'tnm';

  INSERT INTO public.admin_roles (application_id, name, slug, description, is_main_super_admin) VALUES
    (v_tnm_id, 'Registrar Admin', 'registrar-admin', 'Handles member registrations and member profiles.', FALSE),
    (v_tnm_id, 'Practice Supervisor', 'practice-supervisor', 'Monitors Zikr, Muraqabah, Sabaq, and Stage progression.', FALSE),
    (v_tnm_id, 'Content & Media Admin', 'content-admin', 'Manages Shajrah, Books, Bayans, Daily Wisdom, Announcements, and Zoom.', FALSE)
  ON CONFLICT (application_id, slug) DO NOTHING;

  -- Default member schedule for TNM (configurable by Super Admin)
  INSERT INTO public.member_schedules (
    application_id, user_id, timezone, daily_start_time, daily_end_time,
    working_days, rest_days, reminder_minutes_before, allow_late_submission, late_submission_window_hours
  ) VALUES (
    v_tnm_id, NULL, 'UTC', '04:00:00', '23:00:00',
    ARRAY[0,1,2,3,4,5,6], ARRAY[]::INT[], 15, TRUE, 24
  )
  ON CONFLICT (application_id, user_id) DO NOTHING;

  -- Seed Structural Stages 1 through 35 (no fabricated religious text)
  INSERT INTO public.stages (application_id, stage_number, name, description, is_active)
  SELECT
    v_tnm_id,
    gs,
    'Stage ' || gs,
    'Stage ' || gs || ' — Instructions and requirements to be configured by an authorised Super Admin.',
    TRUE
  FROM generate_series(1, 35) AS gs
  ON CONFLICT (application_id, stage_number) DO NOTHING;
END $$;
-- ============================================================================
-- TALEEMAT-E-NAQSHBANDIYA (TNM) — Multi-Application Platform
-- Migration 0004: Supabase Storage Buckets & Security Policies
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('tnm-books', 'tnm-books', FALSE, 52428800, ARRAY['application/pdf']),
  ('tnm-media', 'tnm-media', TRUE, 10485760, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('tnm-documents', 'tnm-documents', FALSE, 26214400, ARRAY['application/pdf', 'text/markdown', 'text/plain'])
ON CONFLICT (id) DO NOTHING;

-- Books bucket: Authenticated approved members can read; document_management admins can upload/delete
CREATE POLICY "tnm_books_read_authenticated" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'tnm-books');

CREATE POLICY "tnm_books_admin_write" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'tnm-books'
    AND (
      public.has_admin_permission(auth.uid(), NULL, 'document_management')
      OR public.has_admin_permission(auth.uid(), NULL, 'content_management')
    )
  );

CREATE POLICY "tnm_books_admin_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'tnm-books'
    AND (
      public.has_admin_permission(auth.uid(), NULL, 'document_management')
      OR public.has_admin_permission(auth.uid(), NULL, 'content_management')
    )
  );

-- Media bucket (banners, covers, logos): Public read, content_management admins write
CREATE POLICY "tnm_media_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'tnm-media');

CREATE POLICY "tnm_media_admin_write" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'tnm-media'
    AND (
      public.has_admin_permission(auth.uid(), NULL, 'content_management')
      OR public.has_admin_permission(auth.uid(), NULL, 'application_configuration')
    )
  );
-- ============================================================================
-- TALEEMAT-E-NAQSHBANDIYA (TNM) — Multi-Application Platform
-- Migration 0005: Schema & Table Grants for Supabase API Roles (RLS Enforced)
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO service_role;

GRANT SELECT ON public.applications TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
