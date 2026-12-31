'use client';

import { useEffect, useState } from 'react';
import { Bell, Send } from 'lucide-react';
import { useAdminLang } from '@/components/LanguageContext';

export default function NotificationsCenterPage() {
  const { L } = useAdminLang();
  const [items, setItems] = useState<any[]>([]);
  const [apps, setApps] = useState<any[]>([]);
  const [form, setForm] = useState({
    application_id: '',
    notification_type: 'announcement',
    title: '',
    body: '',
  });
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const [nRes, aRes] = await Promise.all([
      fetch('/api/admin/notifications'),
      fetch('/api/admin/applications'),
    ]);
    setItems((await nRes.json()).notifications ?? []);
    const aJson = await aRes.json();
    setApps(aJson.applications ?? []);
    if (aJson.applications?.[0]?.id) {
      setForm((f) => ({ ...f, application_id: f.application_id || aJson.applications[0].id }));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function sendNotification(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch('/api/admin/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setMsg(L('Notification dispatched to all approved members of this application.', 'اس ایپلیکیشن کے تمام منظور شدہ اراکین کو نوٹیفیکیشن بھیج دیا گیا۔'));
      setForm((f) => ({ ...f, title: '', body: '' }));
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#18251D]">{L('Notifications & Broadcast Center', 'نوٹیفیکیشنز اور نشریاتی مرکز')}</h1>
        <p className="text-sm text-[#68756C]">
          {L('Send announcements, Zikr/Muraqabah reminders, and Zoom/Zoho meeting alerts to approved members', 'منظور شدہ اراکین کو اعلانات، ذکر و مراقبہ کی یاددہانیاں اور زوم/زوہو اجتماع کے الرٹس بھیجیں')}
        </p>
      </div>

      {msg && <div className="rounded-xl bg-[#E8F4E9] px-4 py-3 text-sm text-[#005522]">{msg}</div>}

      <form onSubmit={sendNotification} className="tnm-card p-5 space-y-3">
        <h2 className="font-semibold text-[#18251D] flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#005522]" /> {L('Broadcast Notification', 'نوٹیفیکیشن نشر کریں')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select value={form.application_id} onChange={(e) => setForm({ ...form, application_id: e.target.value })} className="tnm-input" required>
            {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <select value={form.notification_type} onChange={(e) => setForm({ ...form, notification_type: e.target.value })} className="tnm-input">
            <option value="announcement">{L('Important Announcement', 'اہم اعلان')}</option>
            <option value="zikr_reminder">{L('Daily Zikr Reminder', 'روزانہ ذکر کی یاددہانی')}</option>
            <option value="muraqabah_reminder">{L('Muraqabah Reminder', 'مراقبہ کی یاددہانی')}</option>
            <option value="meeting_alert">{L('Upcoming Live Meeting Alert', 'آنے والے لائیو اجتماع کا الرٹ')}</option>
          </select>
        </div>
        <input required placeholder={L('Notification Title', 'نوٹیفیکیشن کا عنوان')} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="tnm-input" />
        <textarea rows={3} required placeholder={L('Message body...', 'پیغام کی تفصیل...')} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className="tnm-input" />
        <button type="submit" className="tnm-btn-primary">
          <Send className="h-4 w-4" /> {L('Send Broadcast', 'نشریات بھیجیں')}
        </button>
      </form>

      <div className="tnm-card divide-y divide-[#DCE5DD]">
        {items.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#68756C]">{L('No notifications dispatched yet.', 'ابھی تک کوئی نوٹیفیکیشن نہیں بھیجا گیا۔')}</div>
        ) : (
          items.map((n) => (
            <div key={n.id} className="p-4 flex justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[#18251D]">{n.title}</div>
                <div className="text-xs text-[#68756C] mt-0.5">{n.body}</div>
              </div>
              <div className="text-right shrink-0">
                <span className="inline-block rounded-full bg-[#E8F4E9] px-2.5 py-0.5 text-[11px] font-semibold text-[#005522]">
                  {n.profiles?.full_name ?? L('All Approved Members', 'تمام منظور شدہ اراکین')}
                </span>
                <div className="text-[11px] text-[#68756C] mt-1">{new Date(n.created_at).toLocaleString()}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
