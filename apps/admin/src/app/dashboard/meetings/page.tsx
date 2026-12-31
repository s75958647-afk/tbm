'use client';

import { useEffect, useState } from 'react';
import { Video, Plus, Trash2, ExternalLink } from 'lucide-react';
import { useAdminLang } from '@/components/LanguageContext';

export default function MeetingsPage() {
  const { L } = useAdminLang();
  const [meetings, setMeetings] = useState<any[]>([]);
  const [apps, setApps] = useState<any[]>([]);
  const [form, setForm] = useState({
    application_id: '',
    title: '',
    description: '',
    join_url: '',
    meeting_date: new Date().toISOString().slice(0, 10),
    start_time: '19:00',
    duration_minutes: 60,
    audience_type: 'all' as 'all' | 'stage' | 'selected',
  });
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const [mRes, aRes] = await Promise.all([fetch('/api/admin/meetings'), fetch('/api/admin/applications')]);
    setMeetings((await mRes.json()).meetings ?? []);
    const aJson = await aRes.json();
    setApps(aJson.applications ?? []);
    if (aJson.applications?.[0]?.id) {
      setForm((f) => ({ ...f, application_id: f.application_id || aJson.applications[0].id }));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createMeeting(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const startIso = new Date(`${form.meeting_date}T${form.start_time}:00Z`).toISOString();
    const res = await fetch('/api/admin/meetings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        start_time: startIso,
        status: 'published',
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setMsg(L('Zoom meeting published to targeted members.', 'زوم اجتماع منتخب اراکین کے لیے شائع کر دیا گیا۔'));
      setForm((f) => ({ ...f, title: '', description: '', join_url: '' }));
      load();
    } else {
      setMsg(json.error ?? L('Failed to publish meeting', 'اجتماع شائع کرنے میں ناکامی'));
    }
  }

  async function removeMeeting(id: string) {
    await fetch(`/api/admin/meetings?id=${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#18251D]">{L('Live Meetings (Zoom & Zoho Meeting)', 'لائیو اجتماعات (زوم اور زوہو میٹنگ)')}</h1>
        <p className="text-sm text-[#68756C]">
          {L('Publish administrator-provided Zoom, Zoho Meeting, or web conference links for all or targeted members', 'تمام یا منتخب اراکین کے لیے زوم، زوہو میٹنگ یا ویب کانفرنس لنکس شائع کریں')}
        </p>
      </div>

      {msg && <div className="rounded-xl bg-[#E8F4E9] px-4 py-3 text-sm text-[#005522]">{msg}</div>}

      <form onSubmit={createMeeting} className="tnm-card p-5 space-y-3">
        <h2 className="font-semibold text-[#18251D]">{L('Schedule & Publish Live Meeting', 'لائیو اجتماع شیڈول اور شائع کریں')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select value={form.application_id} onChange={(e) => setForm({ ...form, application_id: e.target.value })} className="tnm-input" required>
            {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <input required placeholder={L('Meeting Title', 'اجتماع کا عنوان')} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="tnm-input" />
        </div>
        <input required type="url" placeholder={L('Meeting Join URL (https://meeting.zoho.com/... or https://zoom.us/j/...)', 'اجتماع میں شمولیت کا لنک (https://meeting.zoho.com/... یا https://zoom.us/j/...)')} value={form.join_url} onChange={(e) => setForm({ ...form, join_url: e.target.value })} className="tnm-input" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="date" required value={form.meeting_date} onChange={(e) => setForm({ ...form, meeting_date: e.target.value })} className="tnm-input" />
          <input type="time" required value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} className="tnm-input" />
          <select value={form.audience_type} onChange={(e) => setForm({ ...form, audience_type: e.target.value as any })} className="tnm-input">
            <option value="all">{L('All Approved Members', 'تمام منظور شدہ اراکین')}</option>
            <option value="stage">{L('Specific Stage', 'مخصوص درجہ')}</option>
            <option value="selected">{L('Selected Members', 'منتخب اراکین')}</option>
          </select>
        </div>
        <textarea rows={2} placeholder={L('Description...', 'تفصیل...')} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="tnm-input" />
        <button type="submit" className="tnm-btn-primary">
          <Plus className="h-4 w-4" /> {L('Publish Meeting', 'اجتماع شائع کریں')}
        </button>
      </form>

      <div className="tnm-card divide-y divide-[#DCE5DD]">
        {meetings.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#68756C]">{L('No meetings scheduled yet.', 'ابھی تک کوئی اجتماع شیڈول نہیں کیا گیا۔')}</div>
        ) : (
          meetings.map((m) => (
            <div key={m.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Video className="h-4 w-4 text-[#005522]" />
                  <span className="font-semibold text-[#18251D]">{m.title}</span>
                  <span className="text-xs rounded-full bg-[#E8F4E9] text-[#005522] px-2 py-0.5 capitalize">
                    {m.audience_type === 'all' ? L('all', 'سب') : m.audience_type === 'stage' ? L('stage', 'درجہ') : m.audience_type === 'selected' ? L('selected', 'منتخب') : m.audience_type}
                  </span>
                </div>
                <div className="text-xs text-[#68756C] mt-1">{m.meeting_date} · {new Date(m.start_time).toUTCString()}</div>
              </div>
              <div className="flex items-center gap-2">
                <a href={m.join_url} target="_blank" rel="noreferrer" className="tnm-btn-outline text-xs py-1.5 px-3">
                  <ExternalLink className="h-3.5 w-3.5" /> {L('Open Link', 'لنک کھولیں')}
                </a>
                <button onClick={() => removeMeeting(m.id)} className="rounded-xl bg-red-50 p-2 text-red-700 hover:bg-red-100">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
