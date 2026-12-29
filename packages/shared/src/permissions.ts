export const PERMISSIONS = {
  REGISTRATION_APPROVAL: 'registration_approval',
  MEMBER_MANAGEMENT: 'member_management',
  ACTIVITY_MONITORING: 'activity_monitoring',
  ZIKR_MANAGEMENT: 'zikr_management',
  MURAQABAH_MANAGEMENT: 'muraqabah_management',
  SABAQ_MANAGEMENT: 'sabaq_management',
  STAGE_MANAGEMENT: 'stage_management',
  CONTENT_MANAGEMENT: 'content_management',
  VIDEO_MANAGEMENT: 'video_management',
  DOCUMENT_MANAGEMENT: 'document_management',
  ZOOM_MANAGEMENT: 'zoom_management',
  REPORT_ACCESS: 'report_access',
  SCHEDULE_CONFIGURATION: 'schedule_configuration',
  ADMIN_MANAGEMENT: 'admin_management',
  APPLICATION_CONFIGURATION: 'application_configuration',
  AUDIT_ACCESS: 'audit_access',
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: { code: PermissionCode; name: string; module: string }[] = [
  { code: PERMISSIONS.REGISTRATION_APPROVAL, name: 'Registration Approval', module: 'Members' },
  { code: PERMISSIONS.MEMBER_MANAGEMENT, name: 'Member Management', module: 'Members' },
  { code: PERMISSIONS.ACTIVITY_MONITORING, name: 'Activity Monitoring', module: 'Practice' },
  { code: PERMISSIONS.ZIKR_MANAGEMENT, name: 'Zikr Management', module: 'Practice' },
  { code: PERMISSIONS.MURAQABAH_MANAGEMENT, name: 'Muraqabah Management', module: 'Practice' },
  { code: PERMISSIONS.SABAQ_MANAGEMENT, name: 'Sabaq Management', module: 'Progression' },
  { code: PERMISSIONS.STAGE_MANAGEMENT, name: 'Stage Management', module: 'Progression' },
  { code: PERMISSIONS.CONTENT_MANAGEMENT, name: 'Content Management', module: 'CMS' },
  { code: PERMISSIONS.VIDEO_MANAGEMENT, name: 'Video Management', module: 'CMS' },
  { code: PERMISSIONS.DOCUMENT_MANAGEMENT, name: 'Document Management', module: 'CMS' },
  { code: PERMISSIONS.ZOOM_MANAGEMENT, name: 'Zoom Management', module: 'Meetings' },
  { code: PERMISSIONS.REPORT_ACCESS, name: 'Report Access', module: 'Analytics' },
  { code: PERMISSIONS.SCHEDULE_CONFIGURATION, name: 'Schedule Configuration', module: 'Schedules' },
  { code: PERMISSIONS.ADMIN_MANAGEMENT, name: 'Admin Management', module: 'Security' },
  { code: PERMISSIONS.APPLICATION_CONFIGURATION, name: 'Application Configuration', module: 'Platform' },
  { code: PERMISSIONS.AUDIT_ACCESS, name: 'Audit Log Access', module: 'Security' },
];

export function hasPermission(
  granted: string[],
  required: PermissionCode | PermissionCode[],
  isMainSuperAdmin = false
): boolean {
  if (isMainSuperAdmin) return true;
  const reqList = Array.isArray(required) ? required : [required];
  return reqList.some((perm) => granted.includes(perm));
}
