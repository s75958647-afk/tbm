'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { useAdminLang } from '@/components/LanguageContext';

export default function MembersPage() {
  const { L, statusLabel } = useAdminLang();
  const [members, setMembers] = useState<any[]>([]);
  const [stages, setStages] = useState<any[]>([]);
  const [sabaqList, setSabaqList] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const [mRes, pRes] = await Promise.all([
      fetch(`/api/admin/members?status=${status}&q=${encodeURIComponent(query)}`),
      fetch('/api/admin/progression'),
    ]);
    const mData = await mRes.json();
    const pData = await pRes.json();
    setMembers(mData.members ?? []);
    setStages(pData.stages ?? []);
    setSabaqList(pData.sabaq ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [status]);

  async function updateStatus(membershipId: string, newStatus: 'approved' | 'suspended') {
    setMsg(null);
    const res = await fetch('/api/admin/registrations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ membershipId, status: newStatus }),
    });
    if (res.ok) {
      setMsg(
        L(
          `Member status updated to ${newStatus}.`,
          `رکن کی حیثیت ${statusLabel(newStatus)} پر اپ ڈیٹ کر دی گئی۔`
        )
      );
      load();
    }
  }

  async function assignStage(applicationId: string, memberId: string, stageId: string) {
    if (!stageId) return;
    const res = await fetch('/api/admin/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'assign_stage', applicationId, memberId, stageId }),
    });
    if (res.ok) {
      setMsg(L('Stage assignment updated and audited.', 'درجہ کی تفویض اپ ڈیٹ اور آڈٹ کر دی گئی۔'));
      load();
    }
  }

  async function assignSabaq(applicationId: string, memberId: string, sabaqId: string) {
    if (!sabaqId) return;
    const res = await fetch('/api/admin/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'assign_sabaq', applicationId, memberId, sabaqId }),
    });
    if (res.ok) {
      setMsg(L('Sabaq assignment updated and audited.', 'سبق کی تفویض اپ ڈیٹ اور آڈٹ کر دی گئی۔'));
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#18251D]">
          {L('Member Management', 'اراکین کا انتظام')}
        </h1>
        <p className="text-sm text-[#68756C]">
          {L(
            'Search members, manage account status, and assign Sabaq or Stage (1–35)',
            'اراکین تلاش کریں، اکاؤنٹ کی حیثیت منظم کریں، اور سبق یا درجہ (1–35) تفویض کریں'
          )}
        </p>
      </div>

      <div className="tnm-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 flex items-center">
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#68756C]">
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            placeholder={L(
              'Search by name, email, member ID, or mobile...',
              'نام، ای میل، ممبر آئی ڈی، یا موبائل سے تلاش کریں...'
            )}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            className="tnm-input pl-11"
          />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="tnm-input sm:w-44">
          <option value="all">{L('All Statuses', 'تمام حیثیتیں')}</option>
          <option value="approved">{L('Approved', 'منظور شدہ')}</option>
          <option value="pending">{L('Pending', 'زیرِ التواء')}</option>
          <option value="rejected">{L('Rejected', 'مسترد')}</option>
          <option value="suspended">{L('Suspended', 'معطل')}</option>
        </select>
        <button onClick={load} className="tnm-btn-primary">{L('Search', 'تلاش کریں')}</button>
      </div>

      {msg && (
        <div className="rounded-xl bg-[#E8F4E9] border border-[#005522]/30 px-4 py-3 text-sm text-[#005522]">
          {msg}
        </div>
      )}

      <div className="tnm-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F7F8F4] text-xs uppercase text-[#68756C] border-b border-[#DCE5DD]">
            <tr>
              <th className="px-4 py-3">{L('Member', 'رکن')}</th>
              <th className="px-4 py-3">{L('App / Status', 'ایپ / حیثیت')}</th>
              <th className="px-4 py-3">{L('Current Stage', 'موجودہ درجہ')}</th>
              <th className="px-4 py-3">{L('Current Sabaq', 'موجودہ سبق')}</th>
              <th className="px-4 py-3 text-right">{L('Actions', 'اقدامات')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE5DD]">
            {loading ? (
              <tr><td colSpan={5} className="p-8 text-center text-[#68756C]">{L('Loading members...', 'اراکین لوڈ ہو رہے ہیں...')}</td></tr>
            ) : members.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-[#68756C]">{L('No matching members found.', 'کوئی مماثل رکن نہیں ملا۔')}</td></tr>
            ) : (
              members.map((m) => (
                <tr key={m.id} className="hover:bg-[#FFFDF5]">
                  <td className="px-4 py-3">
                    <Link
                      href={`/dashboard/members/${m.user_id}`}
                      className="font-semibold text-[#005522] hover:underline"
                    >
                      {m.profiles?.full_name}
                    </Link>
                    <div className="text-xs text-[#68756C]">{m.profiles?.member_code} · {m.profiles?.email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-xs font-semibold text-[#005522]">{m.applications?.short_name}</div>
                    <span className="inline-block mt-1 rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize bg-[#E8F4E9] text-[#18251D]">
                      {statusLabel(m.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={m.current_stage?.id ?? ''}
                      onChange={(e) => assignStage(m.application_id, m.user_id, e.target.value)}
                      className="tnm-input py-1.5 text-xs"
                    >
                      <option value="">{L('Unassigned', 'غیر تفویض شدہ')}</option>
                      {stages
                        .filter((s) => s.application_id === m.application_id)
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {L('Stage', 'درجہ')} {s.stage_number}: {s.name}
                          </option>
                        ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={m.current_sabaq?.id ?? ''}
                      onChange={(e) => assignSabaq(m.application_id, m.user_id, e.target.value)}
                      className="tnm-input py-1.5 text-xs"
                    >
                      <option value="">{L('Unassigned', 'غیر تفویض شدہ')}</option>
                      {sabaqList
                        .filter((s) => s.application_id === m.application_id)
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.code} — {s.title}
                          </option>
                        ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {m.status === 'suspended' ? (
                      <button
                        onClick={() => updateStatus(m.id, 'approved')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#005522] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> {L('Activate', 'فعال کریں')}
                      </button>
                    ) : (
                      <button
                        onClick={() => updateStatus(m.id, 'suspended')}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" /> {L('Suspend', 'معطل کریں')}
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
