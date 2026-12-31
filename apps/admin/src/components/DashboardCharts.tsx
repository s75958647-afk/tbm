'use client';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { useAdminLang } from '@/components/LanguageContext';

const PIE_COLORS = ['#005522', '#D6A326', '#B42318', '#68756C'];

export function DashboardCharts({
  stageDistribution,
  statusBreakdown,
}: {
  stageDistribution: Array<{ stage: string; members: number }>;
  statusBreakdown: Array<{ name: string; value: number }>;
}) {
  const { L } = useAdminLang();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="tnm-card p-5 lg:col-span-2">
        <h3 className="text-sm font-semibold text-[#18251D] mb-1">
          {L('Members by Stage (Stages 1–35)', 'درجات کے لحاظ سے اراکین (درجہ 1 تا 35)')}
        </h3>
        <p className="text-xs text-[#68756C] mb-4">
          {L(
            'Live distribution of active members across spiritual progression stages',
            'روحانی درجات میں فعال اراکین کی براہِ راست تقسیم'
          )}
        </p>
        <div className="h-64 w-full" dir="ltr">
          {stageDistribution.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-[#68756C]">
              {L(
                'No active stage assignments yet. Approve members to populate this chart.',
                'ابھی تک کوئی فعال درجہ تفویض نہیں ہوا۔ اس چارٹ کے لیے اراکین کو منظور کریں۔'
              )}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8F4E9" />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#68756C' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#68756C' }} />
                <Tooltip cursor={{ fill: 'rgba(0, 85, 34, 0.06)' }} />
                <Bar
                  dataKey="members"
                  name={L('Members', 'اراکین')}
                  fill="#005522"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="tnm-card p-5">
        <h3 className="text-sm font-semibold text-[#18251D] mb-1">
          {L('Membership Status Breakdown', 'رکنیت کی حیثیت کی تفصیل')}
        </h3>
        <p className="text-xs text-[#68756C] mb-4">
          {L(
            'Approved, Pending, Rejected, and Suspended accounts',
            'منظور شدہ، زیرِ التواء، مسترد اور معطل اکاؤنٹس'
          )}
        </p>
        <div className="h-64 w-full" dir="ltr">
          {statusBreakdown.every((s) => s.value === 0) ? (
            <div className="h-full flex items-center justify-center text-xs text-[#68756C]">
              {L('No member registrations recorded yet.', 'ابھی تک کوئی رکنیت رجسٹر نہیں ہوئی۔')}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  startAngle={90}
                  endAngle={-270}
                  innerRadius={45}
                  outerRadius={72}
                  paddingAngle={2}
                >
                  {statusBreakdown.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend
                  verticalAlign="bottom"
                  height={28}
                  iconType="circle"
                  wrapperStyle={{ fontSize: '11px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
