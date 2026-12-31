import { requireAdmin } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';
import { DashboardOverviewClient } from '@/components/DashboardOverviewClient';

export default async function DashboardOverviewPage() {
  await requireAdmin();
  const service = createSupabaseServiceClient();
  const today = new Date().toISOString().slice(0, 10);

  const [
    membershipsRes,
    sabaqReqRes,
    stageReqRes,
    zikrTodayRes,
    muraqabahTodayRes,
    lateZikrRes,
    meetingsRes,
    stageAssignRes,
  ] = await Promise.all([
    service.from('application_memberships').select('status'),
    service.from('sabaq_change_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    service.from('stage_upgrade_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    service.from('zikr_records').select('id', { count: 'exact', head: true }).eq('activity_date', today),
    service.from('muraqabah_records').select('id', { count: 'exact', head: true }).eq('activity_date', today),
    service.from('zikr_records').select('id', { count: 'exact', head: true }).eq('is_late', true),
    service
      .from('zoom_meetings')
      .select('id, title, start_time, meeting_date')
      .eq('status', 'published')
      .gte('meeting_date', today)
      .order('start_time', { ascending: true })
      .limit(5),
    service
      .from('stage_assignments')
      .select('stages(stage_number, name)')
      .eq('is_current', true),
  ]);

  const memberships = membershipsRes.data ?? [];
  const totalMembers = memberships.length;
  const approvedCount = memberships.filter((m) => m.status === 'approved').length;
  const pendingCount = memberships.filter((m) => m.status === 'pending').length;
  const rejectedCount = memberships.filter((m) => m.status === 'rejected').length;
  const suspendedCount = memberships.filter((m) => m.status === 'suspended').length;

  const stageMap = new Map<number, number>();
  for (const row of (stageAssignRes.data ?? []) as Array<any>) {
    const num = row.stages?.stage_number;
    if (typeof num === 'number') {
      stageMap.set(num, (stageMap.get(num) ?? 0) + 1);
    }
  }
  const stageDistribution = Array.from(stageMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([num, members]) => ({ stage: `S${num}`, members }));

  return (
    <DashboardOverviewClient
      totalMembers={totalMembers}
      approvedCount={approvedCount}
      pendingCount={pendingCount}
      rejectedCount={rejectedCount}
      suspendedCount={suspendedCount}
      todaySubmissions={(zikrTodayRes.count ?? 0) + (muraqabahTodayRes.count ?? 0)}
      pendingSabaqRequests={sabaqReqRes.count ?? 0}
      pendingStageRequests={stageReqRes.count ?? 0}
      lateZikrSubmissions={lateZikrRes.count ?? 0}
      stageDistribution={stageDistribution}
      upcomingMeetings={meetingsRes.data ?? []}
    />
  );
}
