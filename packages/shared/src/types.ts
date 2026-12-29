export type MembershipStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type SubmissionStatus = 'completed' | 'partial' | 'late' | 'missed' | 'exception_approved';
export type RequestStatus = 'pending' | 'approved' | 'rejected';
export type ContentStatus = 'draft' | 'published' | 'archived';
export type LanguageCode = 'en' | 'ur' | 'ar';

export interface ApplicationRecord {
  id: string;
  slug: string;
  name: string;
  short_name: string;
  description: string | null;
  logo_url: string | null;
  theme_config: Record<string, string>;
  android_package_name: string | null;
  ios_bundle_id: string | null;
  registration_fields_config: {
    require_gender?: boolean;
    custom_fields?: Array<{ key: string; label: string; required?: boolean; type?: string }>;
  };
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProfileRecord {
  id: string;
  member_code: string;
  full_name: string;
  email: string;
  mobile: string | null;
  gender: string | null;
  country: string | null;
  preferred_language: LanguageCode;
  avatar_url: string | null;
  push_token: string | null;
  notification_preferences: Record<string, boolean>;
  created_at: string;
  updated_at: string;
}

export interface MembershipRecord {
  id: string;
  application_id: string;
  user_id: string;
  status: MembershipStatus;
  custom_fields: Record<string, unknown>;
  registered_at: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  admin_remarks: string | null;
  suspended_reason: string | null;
}

export interface ZikrActivity {
  id: string;
  application_id: string;
  stage_id: string | null;
  sabaq_id: string | null;
  title: string;
  title_ur: string | null;
  description: string | null;
  instructions: string | null;
  target_quantity: number;
  target_duration_minutes: number;
  sort_order: number;
  is_active: boolean;
}

export interface ZikrRecord {
  id: string;
  application_id: string;
  member_id: string;
  activity_id: string;
  activity_name_snapshot: string;
  target_quantity_snapshot: number;
  completed_quantity: number;
  target_duration_snapshot: number;
  actual_duration_seconds: number;
  activity_date: string;
  submitted_at: string;
  status: SubmissionStatus;
  is_late: boolean;
  exception_id: string | null;
  admin_remarks: string | null;
}

export interface MuraqabahActivity {
  id: string;
  application_id: string;
  stage_id: string | null;
  sabaq_id: string | null;
  title: string;
  title_ur: string | null;
  description: string | null;
  instructions: string | null;
  target_sessions: number;
  target_duration_minutes: number;
  sort_order: number;
  is_active: boolean;
}

export interface MuraqabahRecord {
  id: string;
  application_id: string;
  member_id: string;
  activity_id: string;
  activity_name_snapshot: string;
  target_sessions_snapshot: number;
  completed_sessions: number;
  target_duration_snapshot: number;
  actual_duration_seconds: number;
  started_at: string | null;
  completed_at: string | null;
  activity_date: string;
  submitted_at: string;
  status: SubmissionStatus;
  is_late: boolean;
  exception_id: string | null;
  admin_remarks: string | null;
}

export interface StageRecord {
  id: string;
  application_id: string;
  stage_number: number;
  name: string;
  name_ur: string | null;
  description: string | null;
  instructions: string | null;
  instructions_ur: string | null;
  daily_requirements: Record<string, unknown>;
  eligibility_rules: Record<string, unknown>;
  auto_approve: boolean;
  is_active: boolean;
}

export interface SabaqRecord {
  id: string;
  application_id: string;
  code: string;
  title: string;
  title_ur: string | null;
  description: string | null;
  instructions: string | null;
  instructions_ur: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface ZoomMeetingRecord {
  id: string;
  application_id: string;
  title: string;
  description: string | null;
  join_url: string;
  meeting_date: string;
  start_time: string;
  duration_minutes: number;
  audience_type: 'all' | 'stage' | 'selected';
  target_stage_id: string | null;
  target_member_ids: string[];
  status: ContentStatus;
}

export interface MemberScheduleRecord {
  id: string;
  application_id: string;
  user_id: string | null;
  timezone: string;
  daily_start_time: string;
  daily_end_time: string;
  permitted_windows: Array<{ start: string; end: string; label?: string }>;
  working_days: number[];
  rest_days: number[];
  reminder_minutes_before: number;
  allow_late_submission: boolean;
  late_submission_window_hours: number;
}
