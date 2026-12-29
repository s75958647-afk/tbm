'use client';

import { useEffect, useState } from 'react';
import { Clock, Calendar, Shield } from 'lucide-react';

export default function SchedulesPage() {
  const [apps, setApps] = useState<any[]>([]);
  const [holidays, setHolidays] = useState<any[]>([]);
  const [memberForm, setMemberForm] = useState({
    application_id: '',
    timezone: 'UTC',
    daily_start_time: '04:00',
    daily_end_time: '23:00',
    reminder_minutes_before: 15,
    allow_late_submission: true,
    late_submission_window_hours: 24,
  });
  const [adminForm, setAdminForm] = useState({
    timezone: 'UTC',
    start_time: '09:00',
    end_time: '17:00',
    is_available: true,
  });
  const [holidayForm, setHolidayForm] = useState({
    application_id: '',
    holiday_date: new Date().toISOString().slice(0, 10),
    name: '',
    is_rest_day: true,
  });
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const [sRes, aRes] = await Promise.all([fetch('/api/admin/schedules'), fetch('/api/admin/applications')]);
    const sJson = await sRes.json();
    const aJson = await aRes.json();
    setHolidays(sJson.holidays ?? []);
    const list = aJson.applications ?? [];
    setApps(list);
    if (list[0]?.id) {
      setMemberForm((f) => ({ ...f, application_id: f.application_id || list[0].id }));
      setHolidayForm((f) => ({ ...f, application_id: f.application_id || list[0].id }));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function saveMemberSchedule(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/schedules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'member_schedule', ...memberForm }),
    });
    if (res.ok) setMsg('Fixed member activity schedule saved (enforced server-side).');
  }

  async function saveAdminSchedule(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/schedules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'admin_schedule', ...adminForm }),
    });
    if (res.ok) setMsg('Independent Admin working schedule saved (isolated from member timings).');
  }

  async function addHoliday(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/schedules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'holiday', ...holidayForm }),
    });
    if (res.ok) {
      setMsg('Holiday / rest day added.');
      setHolidayForm((f) => ({ ...f, name: '' }));
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#18251D]">Schedule & Timings Configuration</h1>
        <p className="text-sm text-[#68756C]">
          Configure fixed server-validated member timings, holidays, and completely independent admin working hours
        </p>
      </div>

      {msg && <div className="rounded-xl bg-[#E8F4E9] px-4 py-3 text-sm text-[#005522]">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={saveMemberSchedule} className="tnm-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#005522]" />
            <h2 className="font-semibold text-[#18251D]">Fixed Member Activity Schedule</h2>
          </div>
          <select value={memberForm.application_id} onChange={(e) => setMemberForm({ ...memberForm, application_id: e.target.value })} className="tnm-input">
            {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[#68756C]">Daily Start Time</label>
              <input type="time" value={memberForm.daily_start_time} onChange={(e) => setMemberForm({ ...memberForm, daily_start_time: e.target.value })} className="tnm-input mt-1" />
            </div>
            <div>
              <label className="text-xs text-[#68756C]">Daily End Time</label>
              <input type="time" value={memberForm.daily_end_time} onChange={(e) => setMemberForm({ ...memberForm, daily_end_time: e.target.value })} className="tnm-input mt-1" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[#68756C]">Timezone (IANA)</label>
              <input value={memberForm.timezone} onChange={(e) => setMemberForm({ ...memberForm, timezone: e.target.value })} className="tnm-input mt-1" />
            </div>
            <div>
              <label className="text-xs text-[#68756C]">Late Window (hours)</label>
              <input type="number" min={0} max={168} value={memberForm.late_submission_window_hours} onChange={(e) => setMemberForm({ ...memberForm, late_submission_window_hours: Number(e.target.value) })} className="tnm-input mt-1" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-[#18251D]">
            <input type="checkbox" checked={memberForm.allow_late_submission} onChange={(e) => setMemberForm({ ...memberForm, allow_late_submission: e.target.checked })} />
            Allow late submissions within configured window
          </label>
          <button type="submit" className="tnm-btn-primary">Save Member Schedule</button>
        </form>

        <form onSubmit={saveAdminSchedule} className="tnm-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#D6A326]" />
            <h2 className="font-semibold text-[#18251D]">Independent Admin Working Hours</h2>
          </div>
          <p className="text-xs text-[#68756C]">
            Strictly isolated from member schedules; never modifies member practice windows.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[#68756C]">Start Time</label>
              <input type="time" value={adminForm.start_time} onChange={(e) => setAdminForm({ ...adminForm, start_time: e.target.value })} className="tnm-input mt-1" />
            </div>
            <div>
              <label className="text-xs text-[#68756C]">End Time</label>
              <input type="time" value={adminForm.end_time} onChange={(e) => setAdminForm({ ...adminForm, end_time: e.target.value })} className="tnm-input mt-1" />
            </div>
          </div>
          <input value={adminForm.timezone} onChange={(e) => setAdminForm({ ...adminForm, timezone: e.target.value })} placeholder="Timezone (e.g. Asia/Karachi)" className="tnm-input" />
          <label className="flex items-center gap-2 text-sm text-[#18251D]">
            <input type="checkbox" checked={adminForm.is_available} onChange={(e) => setAdminForm({ ...adminForm, is_available: e.target.checked })} />
            Currently available for monitoring & notifications
          </label>
          <button type="submit" className="tnm-btn-gold">Save Admin Schedule</button>
        </form>
      </div>

      <form onSubmit={addHoliday} className="tnm-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-[#005522]" />
          <h2 className="font-semibold text-[#18251D]">Holidays & Rest Days</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="date" required value={holidayForm.holiday_date} onChange={(e) => setHolidayForm({ ...holidayForm, holiday_date: e.target.value })} className="tnm-input" />
          <input required placeholder="Holiday / Rest Day Name" value={holidayForm.name} onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })} className="tnm-input" />
          <button type="submit" className="tnm-btn-primary">Add Holiday</button>
        </div>
        <div className="pt-2 divide-y divide-[#DCE5DD]">
          {holidays.map((h) => (
            <div key={h.id} className="py-2 flex justify-between text-sm">
              <span className="font-medium">{h.name}</span>
              <span className="text-[#68756C]">{h.holiday_date}</span>
            </div>
          ))}
        </div>
      </form>
    </div>
  );
}
