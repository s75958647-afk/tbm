import Link from 'next/link';
import {
  Users,
  UserCheck,
  Clock,
  AlertTriangle,
  Video,
  Layers,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { requireAdmin } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';
import { DashboardCharts } from '@/components/DashboardCharts';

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

  const statusBreakdown = [
    { name: 'Approved', value: approvedCount },
    { name: 'Pending', value: pendingCount },
    { name: 'Rejected', value: rejectedCount },
    { name: 'Suspended', value: suspendedCount },
  ];

  const stats = [
    { label: 'Total Members', value: totalMembers, icon: Users, href: '/dashboard/members', tone: 'text-[#005522] bg-[#E8F4E9]' },
    { label: 'Pending Approvals', value: pendingCount, icon: UserCheck, href: '/dashboard/registrations', tone: 'text-[#B54708] bg-[#FFFAEB]' },
    { label: 'Approved Members', value: approvedCount, icon: CheckCircle2, href: '/dashboard/members', tone: 'text-[#067647] bg-[#ECFDF3]' },
    { label: 'Rejected / Suspended', value: rejectedCount + suspendedCount, icon: XCircle, href: '/dashboard/members', tone: 'text-[#B42318] bg-[#FEF3F2]' },
    { label: "Today's Submissions", value: (zikrTodayRes.count ?? 0) + (muraqabahTodayRes.count ?? 0), icon: Clock, href: '/dashboard/practice', tone: 'text-[#005522] bg-[#E8F4E9]' },
    { label: 'Pending Sabaq Requests', value: sabaqReqRes.count ?? 0, icon: Layers, href: '/dashboard/progression', tone: 'text-[#D6A326] bg-[#FFFDF5]' },
    { label: 'Pending Stage Requests', value: stageReqRes.count ?? 0, icon: Layers, href: '/dashboard/progression', tone: 'text-[#D6A326] bg-[#FFFDF5]' },
    { label: 'Late Zikr Submissions', value: lateZikrRes.count ?? 0, icon: AlertTriangle, href: '/dashboard/reports', tone: 'text-[#B54708] bg-[#FFFAEB]' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#18251D]">
            Super Admin Dashboard
          </h1>
          <p className="text-sm text-[#68756C]">
            Real-time membership, spiritual practice, progression, and meeting overview
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/registrations" className="tnm-btn-gold">
            Review Approvals ({pendingCount})
          </Link>
          <Link href="/dashboard/reports" className="tnm-btn-primary">
            Export Reports
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link key={stat.label} href={stat.href} className="tnm-card p-5 hover:border-[#005522]/40 transition">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-[#68756C]">{stat.label}</span>
                <span className={`p-2 rounded-xl ${stat.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className="text-2xl font-bold text-[#18251D]">{stat.value}</div>
            </Link>
          );
        })}
      </div>

      {/* Interactive Recharts Visualizations */}
      <DashboardCharts
        stageDistribution={stageDistribution}
        statusBreakdown={statusBreakdown}
      />

      {/* Upcoming Zoom Meetings */}
      <div className="tnm-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Video className="h-4 w-4 text-[#005522]" />
            <h3 className="text-sm font-semibold text-[#18251D]">Upcoming Zoom Meetings</h3>
          </div>
          <Link href="/dashboard/meetings" className="text-xs font-semibold text-[#005522] hover:underline">
            Manage Meetings →
          </Link>
        </div>
        {(meetingsRes.data ?? []).length === 0 ? (
          <p className="text-sm text-[#68756C]">No upcoming Zoom meetings published yet.</p>
        ) : (
          <div className="divide-y divide-[#DCE5DD]">
            {(meetingsRes.data ?? []).map((m) => (
              <div key={m.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-[#18251D]">{m.title}</div>
                  <div className="text-xs text-[#68756C]">
                    {m.meeting_date} · {new Date(m.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
                <span className="rounded-full bg-[#E8F4E9] px-2.5 py-1 text-xs font-semibold text-[#005522]">
                  Published
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
