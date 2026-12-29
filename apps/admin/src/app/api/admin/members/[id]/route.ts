import { NextRequest } from 'next/server';
import { PERMISSIONS } from '@tnm/shared';
import { requireApiAdmin } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAdmin([
    PERMISSIONS.MEMBER_MANAGEMENT,
    PERMISSIONS.ACTIVITY_MONITORING,
    PERMISSIONS.REPORT_ACCESS,
  ]);
  if ('error' in auth) return auth.error;

  const { id } = await context.params;
  const service = createSupabaseServiceClient();

  const [
    profileRes,
    membershipRes,
    stageRes,
    sabaqRes,
    zikrRes,
    muraqabahRes,
    achievementsRes,
  ] = await Promise.all([
    service.from('profiles').select('*').eq('id', id).maybeSingle(),
    service
      .from('application_memberships')
      .select('*, applications(id, name, short_name)')
      .eq('user_id', id)
      .order('registered_at', { ascending: false }),
    service
      .from('stage_assignments')
      .select('*, stages(stage_number, name)')
      .eq('member_id', id)
      .order('assigned_at', { ascending: false }),
    service
      .from('sabaq_assignments')
      .select('*, sabaq(code, title)')
      .eq('member_id', id)
      .order('assigned_at', { ascending: false }),
    service
      .from('zikr_records')
      .select('*')
      .eq('member_id', id)
      .order('submitted_at', { ascending: false })
      .limit(100),
    service
      .from('muraqabah_records')
      .select('*')
      .eq('member_id', id)
      .order('submitted_at', { ascending: false })
      .limit(100),
    service
      .from('achievements')
      .select('*')
      .eq('member_id', id)
      .order('awarded_at', { ascending: false }),
  ]);

  if (!profileRes.data) {
    return Response.json({ error: 'Member not found' }, { status: 404 });
  }

  const zikrRecords = zikrRes.data ?? [];
  const muraqabahRecords = muraqabahRes.data ?? [];

  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const activeDates = new Set([
    ...zikrRecords.filter((r) => r.activity_date >= thirtyDaysAgo).map((r) => r.activity_date),
    ...muraqabahRecords.filter((r) => r.activity_date >= thirtyDaysAgo).map((r) => r.activity_date),
  ]);

  return Response.json({
    profile: profileRes.data,
    memberships: membershipRes.data ?? [],
    stageHistory: stageRes.data ?? [],
    sabaqHistory: sabaqRes.data ?? [],
    zikrRecords,
    muraqabahRecords,
    achievements: achievementsRes.data ?? [],
    summary: {
      totalZikrCount: zikrRecords.reduce((a, r) => a + (r.completed_quantity ?? 0), 0),
      totalZikrSubmissions: zikrRecords.length,
      totalMuraqabahSessions: muraqabahRecords.reduce((a, r) => a + (r.completed_sessions ?? 0), 0),
      totalMuraqabahMinutes: Math.round(
        muraqabahRecords.reduce((a, r) => a + (r.actual_duration_seconds ?? 0), 0) / 60
      ),
      lateCount:
        zikrRecords.filter((r) => r.is_late).length +
        muraqabahRecords.filter((r) => r.is_late).length,
      activeDaysLast30: activeDates.size,
    },
  });
}
