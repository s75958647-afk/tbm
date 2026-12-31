'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Award, Calendar, Clock, FileText, AlertTriangle } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useAdminLang } from '@/components/LanguageContext';

export default function MemberSupervisionDetailPage() {
  const { L, statusLabel } = useAdminLang();
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    fetch(`/api/admin/members/${params.id}`)
      .then((r) => r.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      });
  }, [params?.id]);

  function exportMemberPdf() {
    if (!data?.profile) return;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.setTextColor(0, 85, 34);
    doc.text(`Member Progress Report — ${data.profile.full_name}`, 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(104, 117, 108);
    doc.text(
      `Member ID: ${data.profile.member_code} | Email: ${data.profile.email} | Active Days (30d): ${data.summary.activeDaysLast30}/30`,
      14,
      25
    );

    autoTable(doc, {
      startY: 32,
      head: [['Date', 'Zikr Activity', 'Completed / Target', 'Duration (min)', 'Status']],
      body: (data.zikrRecords ?? []).map((r: any) => [
        r.activity_date,
        r.activity_name_snapshot,
        `${r.completed_quantity} / ${r.target_quantity_snapshot}`,
        Math.round((r.actual_duration_seconds ?? 0) / 60),
        `${r.status}${r.is_late ? ' (Late)' : ''}`,
      ]),
      headStyles: { fillColor: [0, 85, 34] },
    });

    doc.save(`TNM-Member-${data.profile.member_code}.pdf`);
  }

  if (loading) {
    return (
      <div className="p-8 text-center text-sm text-[#68756C]">
        {L('Loading member supervision profile...', 'رکن کی نگرانی کا پروفائل لوڈ ہو رہا ہے...')}
      </div>
    );
  }

  if (!data?.profile) {
    return (
      <div className="space-y-4">
        <Link href="/dashboard/members" className="tnm-btn-outline inline-flex">
          <ArrowLeft className="h-4 w-4" /> {L('Back to Members', 'اراکین کی فہرست پر واپس جائیں')}
        </Link>
        <div className="tnm-card p-8 text-center text-sm text-[#68756C]">
          {L('Member record not found.', 'رکن کا ریکارڈ نہیں ملا۔')}
        </div>
      </div>
    );
  }

  const currentStage = (data.stageHistory ?? []).find((s: any) => s.is_current);
  const currentSabaq = (data.sabaqHistory ?? []).find((s: any) => s.is_current);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/members" className="tnm-btn-outline px-3 py-2">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-serif text-2xl font-bold text-[#18251D]">{data.profile.full_name}</h1>
            <p className="text-xs text-[#68756C]">
              {data.profile.member_code} · {data.profile.email} · {data.profile.mobile || L('No mobile', 'موبائل نمبر دستیاب نہیں')} · {data.profile.country || L('Country N/A', 'ملک نامعلوم')}
            </p>
          </div>
        </div>
        <button onClick={exportMemberPdf} className="tnm-btn-primary">
          <FileText className="h-4 w-4" /> {L('Export Member PDF', 'رکن کی پی ڈی ایف ایکسپورٹ کریں')}
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="tnm-card p-4">
          <div className="text-xs text-[#68756C]">{L('Current Stage / Sabaq', 'موجودہ درجہ / سبق')}</div>
          <div className="text-sm font-bold text-[#005522] mt-1">
            {currentStage ? `${L('Stage', 'درجہ')} ${currentStage.stages?.stage_number}` : L('Unassigned', 'غیر تفویض شدہ')}
          </div>
          <div className="text-xs text-[#68756C] truncate">
            {currentSabaq ? `${currentSabaq.sabaq?.code} — ${currentSabaq.sabaq?.title}` : L('No Sabaq assigned', 'کوئی سبق تفویض نہیں کیا گیا')}
          </div>
        </div>
        <div className="tnm-card p-4">
          <div className="text-xs text-[#68756C] flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {L('30-Day Consistency', '30 دن کی پابندی')}</div>
          <div className="text-2xl font-bold text-[#18251D] mt-1">{data.summary.activeDaysLast30} / 30 {L('days', 'دن')}</div>
        </div>
        <div className="tnm-card p-4">
          <div className="text-xs text-[#68756C] flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {L('Total Zikr / Muraqabah', 'کل ذکر / مراقبہ')}</div>
          <div className="text-lg font-bold text-[#18251D] mt-1">{data.summary.totalZikrCount.toLocaleString()} {L('Zikr', 'ذکر')}</div>
          <div className="text-xs text-[#68756C]">{data.summary.totalMuraqabahMinutes} {L('min Muraqabah', 'منٹ مراقبہ')}</div>
        </div>
        <div className="tnm-card p-4">
          <div className="text-xs text-[#68756C] flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" /> {L('Late Submissions', 'تاخیر سے جمع کردہ')}</div>
          <div className="text-2xl font-bold text-[#B54708] mt-1">{data.summary.lateCount}</div>
        </div>
      </div>

      {/* Achievements / Milestones */}
      <div className="tnm-card p-5">
        <h2 className="font-semibold text-[#18251D] mb-3 flex items-center gap-2">
          <Award className="h-4 w-4 text-[#D6A326]" /> {L('Earned Milestones & Badges', 'حاصل کردہ سنگِ میل اور بیجز')}
        </h2>
        {(data.achievements ?? []).length === 0 ? (
          <p className="text-xs text-[#68756C]">{L('No milestones earned yet.', 'ابھی تک کوئی سنگِ میل حاصل نہیں کیا گیا۔')}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {data.achievements.map((ach: any) => (
              <div key={ach.id} className="rounded-xl border border-[#D6A326]/40 bg-[#FFFDF5] px-3 py-2">
                <div className="text-xs font-bold text-[#005522]">{ach.title}</div>
                <div className="text-[11px] text-[#68756C]">{ach.description}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="tnm-card p-5">
          <h2 className="font-semibold text-[#18251D] mb-3">{L('Zikr Activity Timeline', 'ذکر سرگرمی کی ٹائم لائن')}</h2>
          {(data.zikrRecords ?? []).length === 0 ? (
            <p className="text-xs text-[#68756C]">{L('No Zikr records submitted yet.', 'ابھی تک ذکر کا کوئی ریکارڈ جمع نہیں کیا گیا۔')}</p>
          ) : (
            <div className="divide-y divide-[#DCE5DD]">
              {data.zikrRecords.map((r: any) => (
                <div key={r.id} className="py-2.5 flex justify-between text-xs">
                  <div>
                    <div className="font-semibold text-[#18251D]">{r.activity_name_snapshot}</div>
                    <div className="text-[#68756C]">{r.activity_date} · {r.completed_quantity}/{r.target_quantity_snapshot}</div>
                  </div>
                  <span className="capitalize font-semibold text-[#005522]">
                    {statusLabel(r.status)}{r.is_late ? ` (${L('Late', 'تاخیر سے')})` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="tnm-card p-5">
          <h2 className="font-semibold text-[#18251D] mb-3">{L('Muraqabah Session Timeline', 'مراقبہ نشستوں کی ٹائم لائن')}</h2>
          {(data.muraqabahRecords ?? []).length === 0 ? (
            <p className="text-xs text-[#68756C]">{L('No Muraqabah sessions recorded yet.', 'ابھی تک مراقبہ کی کوئی نشست ریکارڈ نہیں کی گئی۔')}</p>
          ) : (
            <div className="divide-y divide-[#DCE5DD]">
              {data.muraqabahRecords.map((r: any) => (
                <div key={r.id} className="py-2.5 flex justify-between text-xs">
                  <div>
                    <div className="font-semibold text-[#18251D]">{r.activity_name_snapshot}</div>
                    <div className="text-[#68756C]">
                      {r.activity_date} · {Math.round((r.actual_duration_seconds ?? 0) / 60)} {L('min', 'منٹ')} / {r.target_duration_snapshot} {L('min', 'منٹ')}
                    </div>
                  </div>
                  <span className="capitalize font-semibold text-[#005522]">
                    {statusLabel(r.status)}{r.is_late ? ` (${L('Late', 'تاخیر سے')})` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
