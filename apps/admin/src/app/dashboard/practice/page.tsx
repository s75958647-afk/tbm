'use client';

import { useEffect, useState } from 'react';
import { Plus, CheckCircle2, XCircle } from 'lucide-react';
import { useAdminLang } from '@/components/LanguageContext';

export default function PracticeManagementPage() {
  const { L, statusLabel } = useAdminLang();
  const [data, setData] = useState<any>({
    zikrActivities: [],
    muraqabahActivities: [],
    exceptions: [],
    recentZikr: [],
    recentMuraqabah: [],
  });
  const [apps, setApps] = useState<any[]>([]);
  const [zikrForm, setZikrForm] = useState({ application_id: '', title: '', title_ur: '', target_quantity: 1000, target_duration_minutes: 20 });
  const [muraqabahForm, setMuraqabahForm] = useState({ application_id: '', title: '', title_ur: '', target_sessions: 1, target_duration_minutes: 30 });
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    const [pRes, aRes] = await Promise.all([
      fetch('/api/admin/practice'),
      fetch('/api/admin/applications'),
    ]);
    const pJson = await pRes.json();
    const aJson = await aRes.json();
    setData(pJson);
    const appList = aJson.applications ?? [];
    setApps(appList);
    if (appList[0]?.id) {
      setZikrForm((f) => ({ ...f, application_id: f.application_id || appList[0].id }));
      setMuraqabahForm((f) => ({ ...f, application_id: f.application_id || appList[0].id }));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createZikr(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const res = await fetch('/api/admin/practice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'zikr_activity', ...zikrForm }),
    });
    if (res.ok) {
      setNotice(
        L(
          'Zikr activity created with locked member targets.',
          'مقفل رکن اہداف کے ساتھ ذکر کی سرگرمی تخلیق کر دی گئی۔'
        )
      );
      setZikrForm((f) => ({ ...f, title: '', title_ur: '' }));
      load();
    }
  }

  async function createMuraqabah(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const res = await fetch('/api/admin/practice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'muraqabah_activity', ...muraqabahForm }),
    });
    if (res.ok) {
      setNotice(L('Muraqabah session activity created.', 'مراقبہ نشست کی سرگرمی تخلیق کر دی گئی۔'));
      setMuraqabahForm((f) => ({ ...f, title: '', title_ur: '' }));
      load();
    }
  }

  async function reviewException(exceptionId: string, decision: 'approved' | 'rejected') {
    const res = await fetch('/api/admin/practice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'review_exception',
        exceptionId,
        decision,
        validUntil: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
      }),
    });
    if (res.ok) {
      setNotice(
        L(
          `Late submission exception ${decision}.`,
          `تاخیر سے جمع کرانے کی استثناء ${statusLabel(decision)} کر دی گئی۔`
        )
      );
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#18251D]">
          {L('Zikr & Muraqabah Management', 'ذکر و مراقبہ کا انتظام')}
        </h1>
        <p className="text-sm text-[#68756C]">
          {L(
            'Define immutable member targets, review late exception requests, and monitor submissions',
            'اراکین کے مستقل اہداف مقرر کریں، تاخیر کی استثناء درخواستوں کا جائزہ لیں، اور اندراجات کی نگرانی کریں'
          )}
        </p>
      </div>

      {notice && (
        <div className="rounded-xl bg-[#E8F4E9] border border-[#005522]/30 px-4 py-3 text-sm text-[#005522]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={createZikr} className="tnm-card p-5 space-y-3">
          <h2 className="font-semibold text-[#18251D]">
            {L('Add Assigned Zikr Activity', 'تفویض کردہ ذکر کی سرگرمی شامل کریں')}
          </h2>
          <select
            value={zikrForm.application_id}
            onChange={(e) => setZikrForm({ ...zikrForm, application_id: e.target.value })}
            className="tnm-input"
            required
          >
            {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <input
            required
            placeholder={L('Activity Title (English)', 'سرگرمی کا عنوان (انگریزی)')}
            value={zikrForm.title}
            onChange={(e) => setZikrForm({ ...zikrForm, title: e.target.value })}
            className="tnm-input"
          />
          <input
            placeholder={L('Activity Title (Urdu - optional)', 'سرگرمی کا عنوان (اردو - اختیاری)')}
            value={zikrForm.title_ur}
            onChange={(e) => setZikrForm({ ...zikrForm, title_ur: e.target.value })}
            className="tnm-input text-right"
            dir="rtl"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[#68756C]">{L('Target Quantity', 'مطلوبہ تعداد')}</label>
              <input
                type="number"
                min={1}
                value={zikrForm.target_quantity}
                onChange={(e) => setZikrForm({ ...zikrForm, target_quantity: Number(e.target.value) })}
                className="tnm-input mt-1"
              />
            </div>
            <div>
              <label className="text-xs text-[#68756C]">{L('Target Duration (min)', 'مطلوبہ دورانیہ (منٹ)')}</label>
              <input
                type="number"
                min={0}
                value={zikrForm.target_duration_minutes}
                onChange={(e) => setZikrForm({ ...zikrForm, target_duration_minutes: Number(e.target.value) })}
                className="tnm-input mt-1"
              />
            </div>
          </div>
          <button type="submit" className="tnm-btn-primary">
            <Plus className="h-4 w-4" /> {L('Create Zikr Activity', 'ذکر کی سرگرمی بنائیں')}
          </button>
        </form>

        <form onSubmit={createMuraqabah} className="tnm-card p-5 space-y-3">
          <h2 className="font-semibold text-[#18251D]">
            {L('Add Assigned Muraqabah Activity', 'تفویض کردہ مراقبہ کی سرگرمی شامل کریں')}
          </h2>
          <select
            value={muraqabahForm.application_id}
            onChange={(e) => setMuraqabahForm({ ...muraqabahForm, application_id: e.target.value })}
            className="tnm-input"
            required
          >
            {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <input
            required
            placeholder={L('Muraqabah Session Title (English)', 'مراقبہ نشست کا عنوان (انگریزی)')}
            value={muraqabahForm.title}
            onChange={(e) => setMuraqabahForm({ ...muraqabahForm, title: e.target.value })}
            className="tnm-input"
          />
          <input
            placeholder={L('Session Title (Urdu - optional)', 'نشست کا عنوان (اردو - اختیاری)')}
            value={muraqabahForm.title_ur}
            onChange={(e) => setMuraqabahForm({ ...muraqabahForm, title_ur: e.target.value })}
            className="tnm-input text-right"
            dir="rtl"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[#68756C]">{L('Target Sessions', 'مطلوبہ نشستیں')}</label>
              <input
                type="number"
                min={1}
                value={muraqabahForm.target_sessions}
                onChange={(e) => setMuraqabahForm({ ...muraqabahForm, target_sessions: Number(e.target.value) })}
                className="tnm-input mt-1"
              />
            </div>
            <div>
              <label className="text-xs text-[#68756C]">{L('Required Duration (min)', 'لازمی دورانیہ (منٹ)')}</label>
              <input
                type="number"
                min={1}
                value={muraqabahForm.target_duration_minutes}
                onChange={(e) => setMuraqabahForm({ ...muraqabahForm, target_duration_minutes: Number(e.target.value) })}
                className="tnm-input mt-1"
              />
            </div>
          </div>
          <button type="submit" className="tnm-btn-primary">
            <Plus className="h-4 w-4" /> {L('Create Muraqabah Activity', 'مراقبہ کی سرگرمی بنائیں')}
          </button>
        </form>
      </div>

      {/* Late Exception Approvals */}
      <div className="tnm-card p-5">
        <h2 className="font-semibold text-[#18251D] mb-3">
          {L('Late Submission Exception Requests', 'تاخیر سے جمع کرانے کی استثناء درخواستیں')}
        </h2>
        {(data.exceptions ?? []).length === 0 ? (
          <p className="text-sm text-[#68756C]">
            {L('No exception requests recorded.', 'کوئی استثناء درخواست ریکارڈ نہیں کی گئی۔')}
          </p>
        ) : (
          <div className="divide-y divide-[#DCE5DD]">
            {data.exceptions.map((ex: any) => (
              <div key={ex.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold">
                    {ex.profiles?.full_name} ({ex.profiles?.member_code}) · {ex.activity_type} · {ex.activity_date}
                  </div>
                  <div className="text-xs text-[#68756C]">
                    {ex.reason} — {L('Status:', 'حیثیت:')} <strong className="capitalize">{statusLabel(ex.status)}</strong>
                  </div>
                </div>
                {ex.status === 'pending' && (
                  <div className="flex gap-2">
                    <button onClick={() => reviewException(ex.id, 'approved')} className="tnm-btn-primary text-xs px-3 py-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5" /> {L('Approve (48h)', 'منظور کریں (48 گھنٹے)')}
                    </button>
                    <button onClick={() => reviewException(ex.id, 'rejected')} className="rounded-xl bg-red-700 px-3 py-1.5 text-xs font-semibold text-white">
                      <XCircle className="h-3.5 w-3.5 inline mr-1" /> {L('Reject', 'مسترد کریں')}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
