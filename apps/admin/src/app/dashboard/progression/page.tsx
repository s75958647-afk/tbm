'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Plus } from 'lucide-react';
import { useAdminLang } from '@/components/LanguageContext';

export default function ProgressionPage() {
  const { L, statusLabel } = useAdminLang();
  const [data, setData] = useState<any>({ sabaq: [], stages: [], sabaqRequests: [], stageRequests: [] });
  const [apps, setApps] = useState<any[]>([]);
  const [sabaqForm, setSabaqForm] = useState({ application_id: '', code: '', title: '', title_ur: '', instructions: '' });
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const [pRes, aRes] = await Promise.all([fetch('/api/admin/progression'), fetch('/api/admin/applications')]);
    const pJson = await pRes.json();
    const aJson = await aRes.json();
    setData(pJson);
    const appList = aJson.applications ?? [];
    setApps(appList);
    if (appList[0]?.id) {
      setSabaqForm((f) => ({ ...f, application_id: f.application_id || appList[0].id }));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createSabaq(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/progression', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'create_sabaq', ...sabaqForm }),
    });
    if (res.ok) {
      setMsg(L('Sabaq created.', 'سبق تخلیق کر دیا گیا۔'));
      setSabaqForm((f) => ({ ...f, code: '', title: '', title_ur: '', instructions: '' }));
      load();
    }
  }

  async function reviewReq(type: 'review_sabaq_request' | 'review_stage_request', requestId: string, decision: 'approved' | 'rejected') {
    const res = await fetch('/api/admin/progression', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, requestId, decision }),
    });
    if (res.ok) {
      setMsg(L(`Request ${decision}.`, `درخواست ${statusLabel(decision)} کر دی گئی۔`));
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#18251D]">
          {L('Sabaq & Stages (1–35) Progression', 'سبق اور درجات (1–35) کی پیش رفت')}
        </h1>
        <p className="text-sm text-[#68756C]">
          {L(
            'Manage Sabaq curricula, configure Stages 1–35, and approve progression requests',
            'سبق کے نصاب کا انتظام کریں، درجات 1–35 ترتیب دیں، اور ترقی کی درخواستیں منظور کریں'
          )}
        </p>
      </div>

      {msg && (
        <div className="rounded-xl bg-[#E8F4E9] border border-[#005522]/30 px-4 py-3 text-sm text-[#005522]">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Stage Upgrade Requests */}
        <div className="tnm-card p-5">
          <h2 className="font-semibold text-[#18251D] mb-3">
            {L('Stage Upgrade Requests', 'درجہ ترقی کی درخواستیں')}
          </h2>
          {(data.stageRequests ?? []).length === 0 ? (
            <p className="text-sm text-[#68756C]">
              {L('No Stage upgrade requests yet.', 'ابھی تک درجہ ترقی کی کوئی درخواست نہیں ہے۔')}
            </p>
          ) : (
            <div className="divide-y divide-[#DCE5DD]">
              {data.stageRequests.map((req: any) => (
                <div key={req.id} className="py-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold">{req.profiles?.full_name}</div>
                    <div className="text-xs text-[#68756C]">
                      {L('Status:', 'حیثیت:')} <strong className="capitalize">{statusLabel(req.status)}</strong> · {req.member_note || L('No note', 'کوئی نوٹ نہیں')}
                    </div>
                  </div>
                  {req.status === 'pending' && (
                    <div className="flex gap-2">
                      <button onClick={() => reviewReq('review_stage_request', req.id, 'approved')} className="tnm-btn-primary text-xs px-3 py-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {L('Approve', 'منظور کریں')}
                      </button>
                      <button onClick={() => reviewReq('review_stage_request', req.id, 'rejected')} className="rounded-xl bg-red-700 px-3 py-1.5 text-xs font-semibold text-white">
                        <XCircle className="h-3.5 w-3.5 inline" /> {L('Reject', 'مسترد کریں')}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Sabaq Change Requests */}
        <div className="tnm-card p-5">
          <h2 className="font-semibold text-[#18251D] mb-3">
            {L('Sabaq Change Requests', 'سبق تبدیلی کی درخواستیں')}
          </h2>
          {(data.sabaqRequests ?? []).length === 0 ? (
            <p className="text-sm text-[#68756C]">
              {L('No Sabaq change requests yet.', 'ابھی تک سبق تبدیلی کی کوئی درخواست نہیں ہے۔')}
            </p>
          ) : (
            <div className="divide-y divide-[#DCE5DD]">
              {data.sabaqRequests.map((req: any) => (
                <div key={req.id} className="py-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold">{req.profiles?.full_name}</div>
                    <div className="text-xs text-[#68756C]">
                      {L('Status:', 'حیثیت:')} <strong className="capitalize">{statusLabel(req.status)}</strong> · {req.member_note || L('No note', 'کوئی نوٹ نہیں')}
                    </div>
                  </div>
                  {req.status === 'pending' && (
                    <div className="flex gap-2">
                      <button onClick={() => reviewReq('review_sabaq_request', req.id, 'approved')} className="tnm-btn-primary text-xs px-3 py-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {L('Approve', 'منظور کریں')}
                      </button>
                      <button onClick={() => reviewReq('review_sabaq_request', req.id, 'rejected')} className="rounded-xl bg-red-700 px-3 py-1.5 text-xs font-semibold text-white">
                        <XCircle className="h-3.5 w-3.5 inline" /> {L('Reject', 'مسترد کریں')}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Sabaq */}
      <form onSubmit={createSabaq} className="tnm-card p-5 space-y-3">
        <h2 className="font-semibold text-[#18251D]">
          {L('Create Authorised Sabaq Record', 'مجاز سبق کا ریکارڈ بنائیں')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={sabaqForm.application_id}
            onChange={(e) => setSabaqForm({ ...sabaqForm, application_id: e.target.value })}
            className="tnm-input"
            required
          >
            {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <input
            required
            placeholder={L('Sabaq Code (e.g. SBQ-01)', 'سبق کوڈ (مثلاً SBQ-01)')}
            value={sabaqForm.code}
            onChange={(e) => setSabaqForm({ ...sabaqForm, code: e.target.value })}
            className="tnm-input"
          />
          <input
            required
            placeholder={L('Sabaq Title (English)', 'سبق کا عنوان (انگریزی)')}
            value={sabaqForm.title}
            onChange={(e) => setSabaqForm({ ...sabaqForm, title: e.target.value })}
            className="tnm-input"
          />
        </div>
        <textarea
          rows={3}
          placeholder={L('Authorised Sabaq instructions...', 'مجاز سبق کی ہدایات...')}
          value={sabaqForm.instructions}
          onChange={(e) => setSabaqForm({ ...sabaqForm, instructions: e.target.value })}
          className="tnm-input"
        />
        <button type="submit" className="tnm-btn-primary">
          <Plus className="h-4 w-4" /> {L('Save Sabaq', 'سبق محفوظ کریں')}
        </button>
      </form>

      {/* Stages 1-35 Overview */}
      <div className="tnm-card p-5">
        <h2 className="font-semibold text-[#18251D] mb-3">
          {L('Configured Stages (1–35)', 'ترتیب شدہ درجات (1–35)')}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-7 gap-2.5">
          {(data.stages ?? []).map((st: any) => (
            <div key={st.id} className="rounded-xl border border-[#DCE5DD] bg-[#FFFDF5] p-3">
              <div className="text-xs font-bold text-[#005522]">
                {L('Stage', 'درجہ')} {st.stage_number}
              </div>
              <div className="text-xs text-[#18251D] truncate mt-0.5">{st.name}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
