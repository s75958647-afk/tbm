'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Plus } from 'lucide-react';

export default function ProgressionPage() {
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
      setMsg('Sabaq created.');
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
      setMsg(`Request ${decision}.`);
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#18251D]">Sabaq & Stages (1–35) Progression</h1>
        <p className="text-sm text-[#68756C]">
          Manage Sabaq curricula, configure Stages 1–35, and approve progression requests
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
          <h2 className="font-semibold text-[#18251D] mb-3">Stage Upgrade Requests</h2>
          {(data.stageRequests ?? []).length === 0 ? (
            <p className="text-sm text-[#68756C]">No Stage upgrade requests yet.</p>
          ) : (
            <div className="divide-y divide-[#DCE5DD]">
              {data.stageRequests.map((req: any) => (
                <div key={req.id} className="py-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold">{req.profiles?.full_name}</div>
                    <div className="text-xs text-[#68756C]">Status: <strong className="capitalize">{req.status}</strong> · {req.member_note || 'No note'}</div>
                  </div>
                  {req.status === 'pending' && (
                    <div className="flex gap-2">
                      <button onClick={() => reviewReq('review_stage_request', req.id, 'approved')} className="tnm-btn-primary text-xs px-3 py-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button onClick={() => reviewReq('review_stage_request', req.id, 'rejected')} className="rounded-xl bg-red-700 px-3 py-1.5 text-xs font-semibold text-white">
                        <XCircle className="h-3.5 w-3.5 inline" /> Reject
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
          <h2 className="font-semibold text-[#18251D] mb-3">Sabaq Change Requests</h2>
          {(data.sabaqRequests ?? []).length === 0 ? (
            <p className="text-sm text-[#68756C]">No Sabaq change requests yet.</p>
          ) : (
            <div className="divide-y divide-[#DCE5DD]">
              {data.sabaqRequests.map((req: any) => (
                <div key={req.id} className="py-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold">{req.profiles?.full_name}</div>
                    <div className="text-xs text-[#68756C]">Status: <strong className="capitalize">{req.status}</strong> · {req.member_note || 'No note'}</div>
                  </div>
                  {req.status === 'pending' && (
                    <div className="flex gap-2">
                      <button onClick={() => reviewReq('review_sabaq_request', req.id, 'approved')} className="tnm-btn-primary text-xs px-3 py-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button onClick={() => reviewReq('review_sabaq_request', req.id, 'rejected')} className="rounded-xl bg-red-700 px-3 py-1.5 text-xs font-semibold text-white">
                        <XCircle className="h-3.5 w-3.5 inline" /> Reject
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
        <h2 className="font-semibold text-[#18251D]">Create Authorised Sabaq Record</h2>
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
            placeholder="Sabaq Code (e.g. SBQ-01)"
            value={sabaqForm.code}
            onChange={(e) => setSabaqForm({ ...sabaqForm, code: e.target.value })}
            className="tnm-input"
          />
          <input
            required
            placeholder="Sabaq Title (English)"
            value={sabaqForm.title}
            onChange={(e) => setSabaqForm({ ...sabaqForm, title: e.target.value })}
            className="tnm-input"
          />
        </div>
        <textarea
          rows={3}
          placeholder="Authorised Sabaq instructions..."
          value={sabaqForm.instructions}
          onChange={(e) => setSabaqForm({ ...sabaqForm, instructions: e.target.value })}
          className="tnm-input"
        />
        <button type="submit" className="tnm-btn-primary">
          <Plus className="h-4 w-4" /> Save Sabaq
        </button>
      </form>

      {/* Stages 1-35 Overview */}
      <div className="tnm-card p-5">
        <h2 className="font-semibold text-[#18251D] mb-3">Configured Stages (1–35)</h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-7 gap-2.5">
          {(data.stages ?? []).map((st: any) => (
            <div key={st.id} className="rounded-xl border border-[#DCE5DD] bg-[#FFFDF5] p-3">
              <div className="text-xs font-bold text-[#005522]">Stage {st.stage_number}</div>
              <div className="text-xs text-[#18251D] truncate mt-0.5">{st.name}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
