'use client';

import { useEffect, useState } from 'react';
import { FileSearch } from 'lucide-react';

export default function AuditLogsPage() {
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
        <h1 className="font-serif text-2xl font-bold text-[#18251D]">Security & Administrative Audit Logs</h1>
        <p className="text-sm text-[#68756C]">
          Immutable record of approvals, role changes, content publishing, and schedule updates
        </p>
      </div>

      <div className="tnm-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F7F8F4] text-xs uppercase text-[#68756C] border-b border-[#DCE5DD]">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Resource</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE5DD]">
            {loading ? (
              <tr><td colSpan={4} className="p-8 text-center text-[#68756C]">Loading audit trail...</td></tr>
            ) : logs.length === 0 ? (
              <tr><td colSpan={4} className="p-8 text-center text-[#68756C]">No audit logs recorded yet.</td></tr>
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
