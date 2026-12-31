'use client';

import { useEffect, useState } from 'react';
import { Shield, Plus } from 'lucide-react';
import { useAdminLang } from '@/components/LanguageContext';

export default function AdminsRbacPage() {
  const { L } = useAdminLang();
  const [data, setData] = useState<any>({ roles: [], permissions: [], assignments: [] });
  const [roleName, setRoleName] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [assignEmail, setAssignEmail] = useState('');
  const [assignRoleId, setAssignRoleId] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const res = await fetch('/api/admin/rbac');
    const json = await res.json();
    setData(json);
    if (json.roles?.[0]?.id) setAssignRoleId((prev) => prev || json.roles[0].id);
  }

  useEffect(() => {
    load();
  }, []);

  function togglePerm(id: string) {
    setSelectedPerms((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  }

  async function createRole(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/rbac', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'create_role',
        name: roleName,
        slug: roleName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        permissionIds: selectedPerms,
      }),
    });
    if (res.ok) {
      setMsg(L('Custom Super Admin role created and logged.', 'حسبِ ضرورت سپر ایڈمن کردار بنایا اور لاگ کر دیا گیا۔'));
      setRoleName('');
      setSelectedPerms([]);
      load();
    }
  }

  async function assignAdmin(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/rbac', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'assign_admin', email: assignEmail, roleId: assignRoleId }),
    });
    const json = await res.json();
    if (res.ok) {
      setMsg(L('Administrator role assigned and audited.', 'ایڈمنسٹریٹر کا کردار تفویض اور آڈٹ کر دیا گیا۔'));
      setAssignEmail('');
      load();
    } else {
      setMsg(json.error ?? L('Failed to assign role', 'کردار تفویض کرنے میں ناکامی'));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#18251D]">{L('Multiple Super Admins & Granular RBAC', 'متعدد سپر ایڈمنز اور تفصیلی اختیارات (RBAC)')}</h1>
        <p className="text-sm text-[#68756C]">
          {L('Create custom administrative roles with module-level permissions and audit every assignment', 'ماڈیول کی سطح کے اختیارات کے ساتھ حسبِ ضرورت انتظامی کردار بنائیں اور ہر تفویض کا آڈٹ کریں')}
        </p>
      </div>

      {msg && <div className="rounded-xl bg-[#E8F4E9] px-4 py-3 text-sm text-[#005522]">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={createRole} className="tnm-card p-5 space-y-4">
          <h2 className="font-semibold text-[#18251D] flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#005522]" /> {L('Create Custom Admin Role', 'حسبِ ضرورت ایڈمن کردار بنائیں')}
          </h2>
          <input required placeholder={L('Role Name (e.g. Regional Supervisor)', 'کردار کا نام (مثلاً علاقائی نگران)')} value={roleName} onChange={(e) => setRoleName(e.target.value)} className="tnm-input" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-1">
            {(data.permissions ?? []).map((p: any) => (
              <label key={p.id} className="flex items-center gap-2 text-xs rounded-lg border border-[#DCE5DD] p-2 cursor-pointer hover:bg-[#E8F4E9]">
                <input type="checkbox" checked={selectedPerms.includes(p.id)} onChange={() => togglePerm(p.id)} />
                <span>{p.name}</span>
              </label>
            ))}
          </div>
          <button type="submit" className="tnm-btn-primary">
            <Plus className="h-4 w-4" /> {L('Create Role', 'کردار بنائیں')}
          </button>
        </form>

        <form onSubmit={assignAdmin} className="tnm-card p-5 space-y-4">
          <h2 className="font-semibold text-[#18251D]">{L('Assign Admin Account to Role', 'ایڈمن اکاؤنٹ کو کردار تفویض کریں')}</h2>
          <input required type="email" placeholder={L('Registered User Email', 'رجسٹرڈ صارف کا ای میل')} value={assignEmail} onChange={(e) => setAssignEmail(e.target.value)} className="tnm-input" />
          <select value={assignRoleId} onChange={(e) => setAssignRoleId(e.target.value)} className="tnm-input">
            {(data.roles ?? []).map((r: any) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
          <button type="submit" className="tnm-btn-gold">{L('Assign Role', 'کردار تفویض کریں')}</button>

          <div className="pt-4 border-t border-[#DCE5DD] space-y-2">
            <div className="text-xs font-semibold uppercase text-[#68756C]">{L('Active Administrators', 'فعال ایڈمنسٹریٹرز')}</div>
            {(data.assignments ?? []).map((a: any) => (
              <div key={a.id} className="text-xs flex justify-between py-1.5 border-b border-[#DCE5DD]/60">
                <span>{a.profiles?.full_name} ({a.profiles?.email})</span>
                <span className="font-semibold text-[#005522]">{a.admin_roles?.name}</span>
              </div>
            ))}
          </div>
        </form>
      </div>
    </div>
  );
}
