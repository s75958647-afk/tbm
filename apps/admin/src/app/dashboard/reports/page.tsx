'use client';

import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function ReportsPage() {
  const [from, setFrom] = useState(new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10));
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));
  const [onlyLate, setOnlyLate] = useState(false);
  const [zikrRecords, setZikrRecords] = useState<any[]>([]);
  const [muraqabahRecords, setMuraqabahRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/admin/reports?from=${from}&to=${to}&late=${onlyLate}`);
    const data = await res.json();
    setZikrRecords(data.zikrRecords ?? []);
    setMuraqabahRecords(data.muraqabahRecords ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function exportExcel() {
    const wb = XLSX.utils.book_new();
    const zikrRows = zikrRecords.map((r) => ({
      Date: r.activity_date,
      Member: r.profiles?.full_name ?? '',
      MemberCode: r.profiles?.member_code ?? '',
      Activity: r.activity_name_snapshot,
      Completed: r.completed_quantity,
      Target: r.target_quantity_snapshot,
      DurationSec: r.actual_duration_seconds,
      Status: r.status,
      Late: r.is_late ? 'Yes' : 'No',
    }));
    const murRows = muraqabahRecords.map((r) => ({
      Date: r.activity_date,
      Member: r.profiles?.full_name ?? '',
      MemberCode: r.profiles?.member_code ?? '',
      Session: r.activity_name_snapshot,
      Sessions: r.completed_sessions,
      DurationMin: Math.round((r.actual_duration_seconds ?? 0) / 60),
      TargetMin: r.target_duration_snapshot,
      Status: r.status,
      Late: r.is_late ? 'Yes' : 'No',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(zikrRows), 'Zikr Report');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(murRows), 'Muraqabah Report');
    XLSX.writeFile(wb, `TNM-Report-${from}-to-${to}.xlsx`);
  }

  function exportPdf() {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.setTextColor(0, 85, 34);
    doc.text('Taleemat-e-Naqshbandiya (TNM) — Activity Report', 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(104, 117, 108);
    doc.text(`Period: ${from} to ${to}${onlyLate ? ' (Late Submissions Only)' : ''}`, 14, 25);

    autoTable(doc, {
      startY: 32,
      head: [['Date', 'Member', 'Zikr Activity', 'Completed / Target', 'Status', 'Late']],
      body: zikrRecords.map((r) => [
        r.activity_date,
        r.profiles?.full_name ?? '-',
        r.activity_name_snapshot,
        `${r.completed_quantity} / ${r.target_quantity_snapshot}`,
        r.status,
        r.is_late ? 'Yes' : 'No',
      ]),
      headStyles: { fillColor: [0, 85, 34] },
    });

    doc.save(`TNM-Report-${from}-to-${to}.pdf`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#18251D]">Reports & Analytics</h1>
          <p className="text-sm text-[#68756C]">
            Generate Zikr, Muraqabah, Late Submission, and Period reports with PDF & Excel export
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportPdf} className="tnm-btn-primary">
            <FileText className="h-4 w-4" /> Export PDF
          </button>
          <button onClick={exportExcel} className="tnm-btn-gold">
            <FileSpreadsheet className="h-4 w-4" /> Export Excel
          </button>
        </div>
      </div>

      <div className="tnm-card p-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="text-xs text-[#68756C]">From Date</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="tnm-input mt-1" />
        </div>
        <div>
          <label className="text-xs text-[#68756C]">To Date</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="tnm-input mt-1" />
        </div>
        <label className="flex items-center gap-2 text-sm pb-2">
          <input type="checkbox" checked={onlyLate} onChange={(e) => setOnlyLate(e.target.checked)} />
          Late submissions only
        </label>
        <button onClick={load} className="tnm-btn-outline">
          <Download className="h-4 w-4" /> Generate Report
        </button>
      </div>

      <div className="tnm-card overflow-x-auto">
        <div className="p-4 border-b border-[#DCE5DD] font-semibold text-sm text-[#18251D]">
          Zikr Activity Records ({zikrRecords.length})
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F7F8F4] text-xs uppercase text-[#68756C]">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">Activity</th>
              <th className="px-4 py-3">Progress</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE5DD]">
            {loading ? (
              <tr><td colSpan={5} className="p-6 text-center text-[#68756C]">Loading report...</td></tr>
            ) : zikrRecords.length === 0 ? (
              <tr><td colSpan={5} className="p-6 text-center text-[#68756C]">No Zikr records in this period.</td></tr>
            ) : (
              zikrRecords.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3">{r.activity_date}</td>
                  <td className="px-4 py-3">{r.profiles?.full_name}</td>
                  <td className="px-4 py-3">{r.activity_name_snapshot}</td>
                  <td className="px-4 py-3">{r.completed_quantity} / {r.target_quantity_snapshot}</td>
                  <td className="px-4 py-3 capitalize">{r.status} {r.is_late ? '(Late)' : ''}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
