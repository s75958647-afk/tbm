'use client';

import { useEffect, useState } from 'react';
import { Bell, Send } from 'lucide-react';

export default function NotificationsCenterPage() {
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
      setMsg('Notification dispatched to all approved members of this application.');
      setForm((f) => ({ ...f, title: '', body: '' }));
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#18251D]">Notifications & Broadcast Center</h1>
        <p className="text-sm text-[#68756C]">
          Send announcements, Zikr/Muraqabah reminders, and Zoom/Zoho meeting alerts to approved members
        </p>
      </div>

      {msg && <div className="rounded-xl bg-[#E8F4E9] px-4 py-3 text-sm text-[#005522]">{msg}</div>}

      <form onSubmit={sendNotification} className="tnm-card p-5 space-y-3">
        <h2 className="font-semibold text-[#18251D] flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#005522]" /> Broadcast Notification
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select value={form.application_id} onChange={(e) => setForm({ ...form, application_id: e.target.value })} className="tnm-input" required>
            {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <select value={form.notification_type} onChange={(e) => setForm({ ...form, notification_type: e.target.value })} className="tnm-input">
            <option value="announcement">Important Announcement</option>
            <option value="zikr_reminder">Daily Zikr Reminder</option>
            <option value="muraqabah_reminder">Muraqabah Reminder</option>
            <option value="meeting_alert">Upcoming Live Meeting Alert</option>
          </select>
        </div>
        <input required placeholder="Notification Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="tnm-input" />
        <textarea rows={3} required placeholder="Message body..." value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className="tnm-input" />
        <button type="submit" className="tnm-btn-primary">
          <Send className="h-4 w-4" /> Send Broadcast
        </button>
      </form>

      <div className="tnm-card divide-y divide-[#DCE5DD]">
        {items.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#68756C]">No notifications dispatched yet.</div>
        ) : (
          items.map((n) => (
            <div key={n.id} className="p-4 flex justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[#18251D]">{n.title}</div>
                <div className="text-xs text-[#68756C] mt-0.5">{n.body}</div>
              </div>
              <div className="text-right shrink-0">
                <span className="inline-block rounded-full bg-[#E8F4E9] px-2.5 py-0.5 text-[11px] font-semibold text-[#005522]">
                  {n.profiles?.full_name ?? 'All Approved Members'}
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
