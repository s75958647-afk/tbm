'use client';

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
import { DashboardCharts } from '@/components/DashboardCharts';
import { useAdminLang } from '@/components/LanguageContext';

export interface DashboardOverviewProps {
  totalMembers: number;
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
  suspendedCount: number;
  todaySubmissions: number;
  pendingSabaqRequests: number;
  pendingStageRequests: number;
  lateZikrSubmissions: number;
  stageDistribution: Array<{ stage: string; members: number }>;
  upcomingMeetings: Array<{
    id: string;
    title: string;
    start_time: string;
    meeting_date: string;
  }>;
}

export function DashboardOverviewClient(props: DashboardOverviewProps) {
  const { L } = useAdminLang();

  const statusBreakdown = [
    { name: L('Approved', 'منظور شدہ'), value: props.approvedCount },
    { name: L('Pending', 'زیرِ التواء'), value: props.pendingCount },
    { name: L('Rejected', 'مسترد'), value: props.rejectedCount },
    { name: L('Suspended', 'معطل'), value: props.suspendedCount },
  ];

  const stats = [
    {
      label: L('Total Members', 'کل اراکین'),
      value: props.totalMembers,
      icon: Users,
      href: '/dashboard/members',
      tone: 'text-[#005522] bg-[#E8F4E9]',
    },
    {
      label: L('Pending Approvals', 'زیرِ التواء منظوریاں'),
      value: props.pendingCount,
      icon: UserCheck,
      href: '/dashboard/registrations',
      tone: 'text-[#B54708] bg-[#FFFAEB]',
    },
    {
      label: L('Approved Members', 'منظور شدہ اراکین'),
      value: props.approvedCount,
      icon: CheckCircle2,
      href: '/dashboard/members',
      tone: 'text-[#067647] bg-[#ECFDF3]',
    },
    {
      label: L('Rejected / Suspended', 'مسترد / معطل'),
      value: props.rejectedCount + props.suspendedCount,
      icon: XCircle,
      href: '/dashboard/members',
      tone: 'text-[#B42318] bg-[#FEF3F2]',
    },
    {
      label: L("Today's Submissions", 'آج کے اندراجات'),
      value: props.todaySubmissions,
      icon: Clock,
      href: '/dashboard/practice',
      tone: 'text-[#005522] bg-[#E8F4E9]',
    },
    {
      label: L('Pending Sabaq Requests', 'زیرِ التواء سبق کی درخواستیں'),
      value: props.pendingSabaqRequests,
      icon: Layers,
      href: '/dashboard/progression',
      tone: 'text-[#D6A326] bg-[#FFFDF5]',
    },
    {
      label: L('Pending Stage Requests', 'زیرِ التواء درجہ کی درخواستیں'),
      value: props.pendingStageRequests,
      icon: Layers,
      href: '/dashboard/progression',
      tone: 'text-[#D6A326] bg-[#FFFDF5]',
    },
    {
      label: L('Late Zikr Submissions', 'تاخیر سے ذکر کے اندراجات'),
      value: props.lateZikrSubmissions,
      icon: AlertTriangle,
      href: '/dashboard/reports',
      tone: 'text-[#B54708] bg-[#FFFAEB]',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#18251D]">
            {L('Super Admin Dashboard', 'سپر ایڈمن ڈیش بورڈ')}
          </h1>
          <p className="text-sm text-[#68756C]">
            {L(
              'Real-time membership, spiritual practice, progression, and meeting overview',
              'اراکین، روحانی معمولات، منازل کی ترقی اور اجتماعات کا براہِ راست جائزہ'
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/registrations" className="tnm-btn-gold">
            {L(`Review Approvals (${props.pendingCount})`, `منظوریاں دیکھیں (${props.pendingCount})`)}
          </Link>
          <Link href="/dashboard/reports" className="tnm-btn-primary">
            {L('Export Reports', 'رپورٹس ایکسپورٹ کریں')}
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="tnm-card p-5 hover:border-[#005522]/40 transition"
            >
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
        stageDistribution={props.stageDistribution}
        statusBreakdown={statusBreakdown}
      />

      {/* Upcoming Zoom Meetings */}
      <div className="tnm-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Video className="h-4 w-4 text-[#005522]" />
            <h3 className="text-sm font-semibold text-[#18251D]">
              {L('Upcoming Zoom Meetings', 'آنے والے زوم اجتماعات')}
            </h3>
          </div>
          <Link
            href="/dashboard/meetings"
            className="text-xs font-semibold text-[#005522] hover:underline"
          >
            {L('Manage Meetings →', 'اجتماعات کا انتظام ←')}
          </Link>
        </div>
        {props.upcomingMeetings.length === 0 ? (
          <p className="text-sm text-[#68756C]">
            {L('No upcoming Zoom meetings published yet.', 'ابھی تک کوئی آنے والا زوم اجتماع شائع نہیں ہوا۔')}
          </p>
        ) : (
          <div className="divide-y divide-[#DCE5DD]">
            {props.upcomingMeetings.map((m) => (
              <div key={m.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-[#18251D]">{m.title}</div>
                  <div className="text-xs text-[#68756C]">
                    {m.meeting_date} ·{' '}
                    {new Date(m.start_time).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
                <span className="rounded-full bg-[#E8F4E9] px-2.5 py-1 text-xs font-semibold text-[#005522]">
                  {L('Published', 'شائع شدہ')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
