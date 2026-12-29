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
