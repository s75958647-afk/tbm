'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Clock, RefreshCw } from 'lucide-react';

export default function RegistrationsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<'pending' | 'approved' | 'rejected' | 'suspended' | 'all'>('pending');
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/admin/registrations?status=${statusFilter}`);
    const data = await res.json();
    setItems(data.registrations ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [statusFilter]);

  async function review(membershipId: string, status: 'approved' | 'rejected' | 'suspended') {
    setBusyId(membershipId);
    setBanner(null);
    const res = await fetch('/api/admin/registrations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        membershipId,
        status,
        remarks: remarksMap[membershipId] ?? '',
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setBanner(`Member registration marked as ${status}.`);
      await load();
    } else {
      setBanner(data.error ?? 'Failed to update registration');
    }
    setBusyId(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#18251D]">Registration Approval Queue</h1>
          <p className="text-sm text-[#68756C]">
            Approve or reject pending member registrations with auditable administrator remarks
          </p>
        </div>
        <button onClick={load} className="tnm-btn-outline">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['pending', 'approved', 'rejected', 'suspended', 'all'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setStatusFilter(tab)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold capitalize transition ${
              statusFilter === tab
                ? 'bg-[#005522] text-white'
                : 'bg-white border border-[#DCE5DD] text-[#18251D] hover:bg-[#E8F4E9]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {banner && (
        <div className="rounded-xl border border-[#005522]/30 bg-[#E8F4E9] px-4 py-3 text-sm font-medium text-[#005522]">
          {banner}
        </div>
      )}

      <div className="tnm-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#68756C]">Loading registrations...</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#68756C]">
            No {statusFilter === 'all' ? '' : statusFilter} registrations found.
          </div>
        ) : (
          <div className="divide-y divide-[#DCE5DD]">
            {items.map((item) => (
              <div key={item.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-[#18251D]">
                      {item.profiles?.full_name ?? 'Unnamed Member'}
                    </span>
                    <span className="text-xs font-mono bg-[#F7F8F4] px-2 py-0.5 rounded border border-[#DCE5DD]">
                      {item.profiles?.member_code}
                    </span>
                    <span className="text-xs font-semibold rounded-full px-2.5 py-0.5 bg-[#E8F4E9] text-[#005522]">
                      {item.applications?.short_name ?? 'TNM'}
                    </span>
                    <span className="text-xs font-semibold capitalize rounded-full px-2.5 py-0.5 bg-[#FFFDF5] border border-[#D6A326]/40 text-[#18251D]">
                      {item.status}
                    </span>
                  </div>
                  <div className="text-xs text-[#68756C]">
                    {item.profiles?.email} · {item.profiles?.mobile || 'No mobile'} · {item.profiles?.country || 'Country N/A'}
                  </div>
                  <div className="text-xs text-[#68756C] flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Registered {new Date(item.registered_at).toLocaleString()}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 lg:w-[460px]">
                  <input
                    type="text"
                    placeholder="Admin remarks (optional)..."
                    value={remarksMap[item.id] ?? item.admin_remarks ?? ''}
                    onChange={(e) => setRemarksMap({ ...remarksMap, [item.id]: e.target.value })}
                    className="tnm-input text-xs flex-1"
                  />
                  <button
                    disabled={busyId === item.id}
                    onClick={() => review(item.id, 'approved')}
                    className="tnm-btn-primary text-xs px-3 py-2"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </button>
                  <button
                    disabled={busyId === item.id}
                    onClick={() => review(item.id, 'rejected')}
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
