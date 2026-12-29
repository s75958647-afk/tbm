'use client';

import { useEffect, useState } from 'react';
import { AppWindow, Plus, Palette, Upload, RotateCcw, Check, ShieldAlert } from 'lucide-react';

interface ThemeConfig {
  primary: string;
  deepForest: string;
  royalGold: string;
  lightGold: string;
  warmIvory: string;
  softMint: string;
  textPrimary: string;
  textSecondary: string;
  background: string;
}

const DEFAULT_TNM_THEME: ThemeConfig = {
  primary: '#005522',
  deepForest: '#003B1B',
  royalGold: '#D6A326',
  lightGold: '#F4D77A',
  warmIvory: '#FFFDF5',
  softMint: '#E8F4E9',
  textPrimary: '#18251D',
  textSecondary: '#68756C',
  background: '#F7F8F4',
};

const THEME_PRESETS: Array<{ name: string; theme: ThemeConfig }> = [
  { name: 'Official TNM Emerald & Gold', theme: DEFAULT_TNM_THEME },
  {
    name: 'Sapphire & Gold',
    theme: {
      primary: '#0F3D6E',
      deepForest: '#082547',
      royalGold: '#D4A024',
      lightGold: '#F3D684',
      warmIvory: '#FCFDFE',
      softMint: '#E6EFF8',
      textPrimary: '#132234',
      textSecondary: '#5B6C7F',
      background: '#F4F7FA',
    },
  },
  {
    name: 'Desert Teal & Amber',
    theme: {
      primary: '#0E5E56',
      deepForest: '#083E39',
      royalGold: '#C98A2E',
      lightGold: '#F0CF95',
      warmIvory: '#FFFDF8',
      softMint: '#E5F3F1',
      textPrimary: '#172927',
      textSecondary: '#5C7270',
      background: '#F5F8F7',
    },
  },
  {
    name: 'Burgundy Heritage & Gold',
    theme: {
      primary: '#6B1D2F',
      deepForest: '#48111F',
      royalGold: '#D6A326',
      lightGold: '#F5DBA0',
      warmIvory: '#FFFDF9',
      softMint: '#F7EBEF',
      textPrimary: '#261419',
      textSecondary: '#735B61',
      background: '#FAF6F7',
    },
  },
];

export default function ApplicationsPage() {
  const [apps, setApps] = useState<any[]>([]);
  const [editingApp, setEditingApp] = useState<any | null>(null);
  const [editForm, setEditForm] = useState<{
    name: string;
    short_name: string;
    description: string;
    logo_url: string;
    android_package_name: string;
    ios_bundle_id: string;
    theme_config: ThemeConfig;
  } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    slug: '',
    name: '',
    short_name: '',
    description: '',
    android_package_name: '',
    ios_bundle_id: '',
  });
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const res = await fetch('/api/admin/applications');
    const json = await res.json();
    setApps(json.applications ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  function openCustomizer(app: any) {
    setEditingApp(app);
    setEditForm({
      name: app.name ?? '',
      short_name: app.short_name ?? '',
      description: app.description ?? '',
      logo_url: app.logo_url ?? '',
      android_package_name: app.android_package_name ?? '',
      ios_bundle_id: app.ios_bundle_id ?? '',
      theme_config: { ...DEFAULT_TNM_THEME, ...(app.theme_config ?? {}) },
    });
    setMsg(null);
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editingApp || !editForm) return;
    setUploading(true);
    setMsg(null);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('slug', editingApp.slug);
    const res = await fetch('/api/admin/applications/upload-logo', { method: 'POST', body: fd });
    const json = await res.json();
    setUploading(false);
    if (res.ok && json.logoUrl) {
      setEditForm({ ...editForm, logo_url: json.logoUrl });
      setMsg('Logo uploaded to Supabase Storage. Click Save Branding to apply.');
    } else {
      setMsg(json.error ?? 'Failed to upload logo');
    }
  }

  async function saveBranding(e: React.FormEvent) {
    e.preventDefault();
    if (!editingApp || !editForm) return;
    setSaving(true);
    setMsg(null);
    const res = await fetch('/api/admin/applications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: editingApp.id, ...editForm }),
    });
    const json = await res.json();
    setSaving(false);
    if (res.ok) {
      setMsg(`White-label branding & theme saved for ${editForm.name}.`);
      setEditingApp(null);
      setEditForm(null);
      load();
    } else {
      setMsg(json.error ?? 'Failed to save branding');
    }
  }

  async function createApp(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setMsg('New white-label spiritual programme provisioned with isolated Stages 1–35 and schedule.');
      setForm({ slug: '', name: '', short_name: '', description: '', android_package_name: '', ios_bundle_id: '' });
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#18251D]">Multi-Application & White-Label Branding</h1>
        <p className="text-sm text-[#68756C]">
          Manage Taleemat-e-Naqshbandiya (TNM) and white-label isolated apps for partner agencies with custom names, logos, and themes
        </p>
      </div>

      {msg && <div className="rounded-xl bg-[#E8F4E9] border border-[#005522]/30 px-4 py-3 text-sm text-[#005522]">{msg}</div>}

      {/* Application Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {apps.map((app) => {
          const theme = { ...DEFAULT_TNM_THEME, ...(app.theme_config ?? {}) };
          return (
            <div key={app.id} className="tnm-card p-5 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="h-10 w-10 rounded-full bg-white p-0.5 border-2 overflow-hidden shrink-0"
                      style={{ borderColor: theme.royalGold }}
                    >
                      <img
                        src={app.logo_url || '/brand/tnm-logo-64.png'}
                        alt={app.name}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <span
                      className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full text-white"
                      style={{ backgroundColor: theme.primary }}
                    >
                      <AppWindow className="h-3 w-3" /> {app.short_name}
                    </span>
                  </div>
                  <span className="text-xs text-[#68756C] font-mono">{app.slug}</span>
                </div>
                <h3 className="font-serif text-lg font-bold text-[#18251D]">{app.name}</h3>
                <p className="text-xs text-[#68756C]">{app.description || 'Isolated white-label spiritual tenant'}</p>

                {/* Swatch preview */}
                <div className="flex items-center gap-1.5 pt-1">
                  {[theme.primary, theme.deepForest, theme.royalGold, theme.warmIvory, theme.background].map((hex, i) => (
                    <span
                      key={i}
                      title={hex}
                      className="h-4 w-4 rounded-full border border-black/15"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#DCE5DD] flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-[#68756C] truncate">
                  {app.android_package_name || 'Package unconfigured'}
                </span>
                <button
                  type="button"
                  onClick={() => openCustomizer(app)}
                  className="tnm-btn-outline text-xs py-1.5 px-3 shrink-0"
                >
                  <Palette className="h-3.5 w-3.5 text-[#005522]" /> Customize Brand
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* White-Label Branding & Theme Customizer */}
      {editingApp && editForm && (
        <form onSubmit={saveBranding} className="tnm-card p-6 border-2 border-[#D6A326]/60 bg-[#FFFDF5] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-bold text-[#18251D] flex items-center gap-2">
                <Palette className="h-5 w-5 text-[#005522]" />
                White-Label Brand & Theme Studio — {editingApp.name}
              </h2>
              <p className="text-xs text-[#68756C]">
                Customize app name, logo, package IDs, and colour palette dynamically for both Web Portal and Mobile App
              </p>
            </div>
            <button type="button" onClick={() => { setEditingApp(null); setEditForm(null); }} className="tnm-btn-outline text-xs py-1.5">
              Close
            </button>
          </div>

          {editingApp.slug === 'tnm' && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                <strong>Official TNM Brand Protection:</strong> Taleemat-e-Naqshbandiya (TNM) should preserve its official logo and emerald/gold palette. For partner agencies or sister programmes, provision a new application below and customize its branding freely.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Identity & Logo */}
            <div className="space-y-3 lg:col-span-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#68756C]">Application Name</label>
                  <input required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="tnm-input mt-1" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#68756C]">Short Name</label>
                  <input required value={editForm.short_name} onChange={(e) => setEditForm({ ...editForm, short_name: e.target.value })} className="tnm-input mt-1" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#68756C]">Android Package ID</label>
                  <input value={editForm.android_package_name} onChange={(e) => setEditForm({ ...editForm, android_package_name: e.target.value })} className="tnm-input mt-1 font-mono text-xs" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#68756C]">iOS Bundle ID</label>
                  <input value={editForm.ios_bundle_id} onChange={(e) => setEditForm({ ...editForm, ios_bundle_id: e.target.value })} className="tnm-input mt-1 font-mono text-xs" />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#68756C]">Logo Upload (PNG / JPG / WEBP) or URL</label>
                <div className="mt-1 flex flex-col sm:flex-row gap-2">
                  <input
                    placeholder="https://... (leave blank for default TNM logo)"
                    value={editForm.logo_url}
                    onChange={(e) => setEditForm({ ...editForm, logo_url: e.target.value })}
                    className="tnm-input flex-1"
                  />
                  <label className="tnm-btn-outline cursor-pointer shrink-0">
                    <Upload className="h-4 w-4" />
                    {uploading ? 'Uploading...' : 'Upload Logo'}
                    <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleLogoUpload} />
                  </label>
                </div>
              </div>

              {/* Theme Presets */}
              <div>
                <label className="text-xs font-semibold text-[#68756C] block mb-1.5">One-Click Theme Presets</label>
                <div className="flex flex-wrap gap-2">
                  {THEME_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => setEditForm({ ...editForm, theme_config: preset.theme })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5DD] bg-white px-3 py-1 text-xs font-medium hover:bg-[#E8F4E9]"
                    >
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: preset.theme.primary }} />
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Individual Colour Pickers */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                {([
                  ['primary', 'Primary Brand'],
                  ['deepForest', 'Sidebar / Deep'],
                  ['royalGold', 'Accent / Gold'],
                  ['warmIvory', 'Card Ivory'],
                  ['softMint', 'Soft Highlight'],
                  ['background', 'App Background'],
                ] as [keyof ThemeConfig, string][]).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 rounded-xl border border-[#DCE5DD] bg-white p-2.5 text-xs">
                    <input
                      type="color"
                      value={editForm.theme_config[key]}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          theme_config: { ...editForm.theme_config, [key]: e.target.value },
                        })
                      }
                      className="h-7 w-7 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-[#18251D] truncate">{label}</div>
                      <div className="font-mono text-[10px] text-[#68756C]">{editForm.theme_config[key]}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Right: Live White-Label Preview */}
            <div
              className="rounded-2xl border p-4 flex flex-col justify-between shadow-inner"
              style={{
                backgroundColor: editForm.theme_config.background,
                borderColor: editForm.theme_config.royalGold,
              }}
            >
              <div className="space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#68756C]">
                  Live White-Label App Preview
                </div>
                <div
                  className="rounded-2xl p-4 text-white flex items-center gap-3"
                  style={{ backgroundColor: editForm.theme_config.primary }}
                >
                  <div
                    className="h-12 w-12 rounded-full bg-white p-0.5 border-2 overflow-hidden shrink-0"
                    style={{ borderColor: editForm.theme_config.royalGold }}
                  >
                    <img
                      src={editForm.logo_url || '/brand/tnm-logo-64.png'}
                      alt="Preview Logo"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-serif font-bold text-sm truncate">{editForm.name || 'App Name'}</div>
                    <div className="text-[11px] opacity-90">{editForm.short_name || 'SHORT'}</div>
                  </div>
                </div>

                <div
                  className="rounded-xl p-3 border"
                  style={{ backgroundColor: editForm.theme_config.warmIvory, borderColor: editForm.theme_config.softMint }}
                >
                  <div className="text-xs font-bold" style={{ color: editForm.theme_config.primary }}>
                    Today&apos;s Spiritual Progress
                  </div>
                  <div className="h-2 rounded-full mt-2 overflow-hidden" style={{ backgroundColor: editForm.theme_config.softMint }}>
                    <div className="h-full w-3/4 rounded-full" style={{ backgroundColor: editForm.theme_config.primary }} />
                  </div>
                  <div className="mt-3 flex gap-2">
                    <span
                      className="rounded-lg px-3 py-1 text-[11px] font-semibold text-white"
                      style={{ backgroundColor: editForm.theme_config.primary }}
                    >
                      Primary Action
                    </span>
                    <span
                      className="rounded-lg px-3 py-1 text-[11px] font-semibold text-[#18251D]"
                      style={{ backgroundColor: editForm.theme_config.royalGold }}
                    >
                      Highlight
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setEditForm({ ...editForm, logo_url: '', theme_config: DEFAULT_TNM_THEME })}
                  className="tnm-btn-outline text-xs py-2 flex-1"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
                <button type="submit" disabled={saving} className="tnm-btn-primary text-xs py-2 flex-1">
                  <Check className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Branding'}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Provision New White-Label Programme */}
      <form onSubmit={createApp} className="tnm-card p-5 space-y-3">
        <h2 className="font-semibold text-[#18251D]">Provision New White-Label Programme (Agency / Sister App)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input required placeholder="Slug (e.g. meditation-1)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="tnm-input" />
          <input required placeholder="Application Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="tnm-input" />
          <input required placeholder="Short Name (e.g. MED1)" value={form.short_name} onChange={(e) => setForm({ ...form, short_name: e.target.value })} className="tnm-input" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input placeholder="Android Package Name" value={form.android_package_name} onChange={(e) => setForm({ ...form, android_package_name: e.target.value })} className="tnm-input" />
          <input placeholder="iOS Bundle ID" value={form.ios_bundle_id} onChange={(e) => setForm({ ...form, ios_bundle_id: e.target.value })} className="tnm-input" />
        </div>
        <button type="submit" className="tnm-btn-primary">
          <Plus className="h-4 w-4" /> Provision Isolated Application
        </button>
      </form>
    </div>
  );
}
