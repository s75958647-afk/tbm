'use client';

import { useEffect, useState } from 'react';
import { FileSearch } from 'lucide-react';
import { useAdminLang } from '@/components/LanguageContext';

export default function AuditLogsPage() {
  const { L } = useAdminLang();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/audit')
      .then((r) => r.json())
      .then((d) => {
        setLogs(d.logs ?? []);
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#18251D]">{L('Security & Administrative Audit Logs', 'سیکیورٹی اور انتظامی آڈٹ لاگز')}</h1>
        <p className="text-sm text-[#68756C]">
          {L('Immutable record of approvals, role changes, content publishing, and schedule updates', 'منظوریوں، کردار کی تبدیلیوں، مواد کی اشاعت اور شیڈول کی تازہ کاریوں کا غیر متبدل ریکارڈ')}
        </p>
      </div>

      <div className="tnm-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F7F8F4] text-xs uppercase text-[#68756C] border-b border-[#DCE5DD]">
            <tr>
              <th className="px-4 py-3">{L('Timestamp', 'وقت')}</th>
              <th className="px-4 py-3">{L('Actor', 'صارف')}</th>
              <th className="px-4 py-3">{L('Action', 'عمل')}</th>
              <th className="px-4 py-3">{L('Resource', 'وسیلہ')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE5DD]">
            {loading ? (
              <tr><td colSpan={4} className="p-8 text-center text-[#68756C]">{L('Loading audit trail...', 'آڈٹ ریکارڈ لوڈ ہو رہا ہے...')}</td></tr>
            ) : logs.length === 0 ? (
              <tr><td colSpan={4} className="p-8 text-center text-[#68756C]">{L('No audit logs recorded yet.', 'ابھی تک کوئی آڈٹ لاگ ریکارڈ نہیں ہوا۔')}</td></tr>
            ) : (
              logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 text-xs text-[#68756C]">{new Date(l.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3 text-xs font-medium">{l.profiles?.email ?? l.actor_id}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F4E9] px-2.5 py-0.5 text-xs font-semibold text-[#005522]">
                      <FileSearch className="h-3 w-3" /> {l.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-[#68756C]">{l.resource_type} · {l.resource_id}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
