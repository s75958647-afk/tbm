'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  UserCheck,
  Users,
  Activity,
  Layers,
  BookOpen,
  Video,
  Clock,
  BarChart3,
  Shield,
  AppWindow,
  FileSearch,
  LogOut,
  Menu,
  X,
  Compass,
  Bell,
} from 'lucide-react';
import { hasPermission, PERMISSIONS, type PermissionCode, type ApplicationRecord } from '@tnm/shared';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { AdminContext } from '@/lib/auth/admin-guard';
import { AdminGuidedTour, shouldAutoStartAdminTour } from '@/components/AdminGuidedTour';
import { AdminLanguageProvider, useAdminLang } from '@/components/LanguageContext';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: PermissionCode | PermissionCode[];
}

const NAV_ITEMS: NavItem[] = [
  { label: 'navOverview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'navRegistrations', href: '/dashboard/registrations', icon: UserCheck, permission: PERMISSIONS.REGISTRATION_APPROVAL },
  { label: 'navMembers', href: '/dashboard/members', icon: Users, permission: PERMISSIONS.MEMBER_MANAGEMENT },
  {
    label: 'navPractice',
    href: '/dashboard/practice',
    icon: Activity,
    permission: [PERMISSIONS.ZIKR_MANAGEMENT, PERMISSIONS.MURAQABAH_MANAGEMENT, PERMISSIONS.ACTIVITY_MONITORING],
  },
  {
    label: 'navProgression',
    href: '/dashboard/progression',
    icon: Layers,
    permission: [PERMISSIONS.SABAQ_MANAGEMENT, PERMISSIONS.STAGE_MANAGEMENT],
  },
  {
    label: 'navCms',
    href: '/dashboard/cms',
    icon: BookOpen,
    permission: [PERMISSIONS.CONTENT_MANAGEMENT, PERMISSIONS.VIDEO_MANAGEMENT, PERMISSIONS.DOCUMENT_MANAGEMENT],
  },
  { label: 'navMeetings', href: '/dashboard/meetings', icon: Video, permission: PERMISSIONS.ZOOM_MANAGEMENT },
  { label: 'navNotifications', href: '/dashboard/notifications', icon: Bell, permission: [PERMISSIONS.CONTENT_MANAGEMENT, PERMISSIONS.MEMBER_MANAGEMENT] },
  { label: 'navSchedules', href: '/dashboard/schedules', icon: Clock, permission: PERMISSIONS.SCHEDULE_CONFIGURATION },
  { label: 'navReports', href: '/dashboard/reports', icon: BarChart3, permission: PERMISSIONS.REPORT_ACCESS },
  { label: 'navAdmins', href: '/dashboard/admins', icon: Shield, permission: PERMISSIONS.ADMIN_MANAGEMENT },
  { label: 'navApplications', href: '/dashboard/applications', icon: AppWindow, permission: PERMISSIONS.APPLICATION_CONFIGURATION },
  { label: 'navAudit', href: '/dashboard/audit', icon: FileSearch, permission: [PERMISSIONS.AUDIT_ACCESS, PERMISSIONS.ADMIN_MANAGEMENT] },
];

export function AdminShell({
  admin,
  applications,
  children,
}: {
  admin: AdminContext;
  applications: ApplicationRecord[];
  children: React.ReactNode;
}) {
  return (
    <AdminLanguageProvider>
      <AdminShellInner admin={admin} applications={applications}>
        {children}
      </AdminShellInner>
    </AdminLanguageProvider>
  );
}

function AdminShellInner({
  admin,
  applications,
  children,
}: {
  admin: AdminContext;
  applications: ApplicationRecord[];
  children: React.ReactNode;
}) {
  const { lang, isRtl, setLang, tr, L } = useAdminLang();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedAppId, setSelectedAppId] = useState(applications[0]?.id ?? '');
  const [tourOpen, setTourOpen] = useState(false);

  const activeApp = applications.find((a) => a.id === selectedAppId) ?? applications[0];
  const activeTheme = activeApp?.theme_config ?? {};
  const sidebarBg = activeTheme.deepForest || '#003B1B';
  const primaryBg = activeTheme.primary || '#005522';
  const accentGold = activeTheme.royalGold || '#D6A326';
  const activeLogo = activeApp?.logo_url || '/brand/tnm-logo-64.png';

  useEffect(() => {
    if (shouldAutoStartAdminTour()) {
      setTourOpen(true);
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined' || !activeApp?.theme_config) return;
    const root = document.documentElement;
    if (activeTheme.primary) root.style.setProperty('--tnm-emerald', activeTheme.primary);
    if (activeTheme.deepForest) root.style.setProperty('--tnm-deep-forest', activeTheme.deepForest);
    if (activeTheme.royalGold) root.style.setProperty('--tnm-royal-gold', activeTheme.royalGold);
    if (activeTheme.warmIvory) root.style.setProperty('--tnm-warm-ivory', activeTheme.warmIvory);
    if (activeTheme.background) root.style.setProperty('--tnm-bg', activeTheme.background);
  }, [activeApp, activeTheme]);

  const visibleNav = NAV_ITEMS.filter((item) => {
    if (!item.permission) return true;
    return hasPermission(admin.permissions, item.permission, admin.isMainSuperAdmin);
  });

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="min-h-screen flex bg-[#F7F8F4]">
      {/* Mobile Sidebar Backdrop (above bottom nav) */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        style={{ backgroundColor: sidebarBg }}
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] text-white flex flex-col transition-transform lg:static lg:z-auto lg:w-68 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="h-11 w-11 rounded-full bg-white p-0.5 ring-2 shrink-0 overflow-hidden"
              style={{ borderColor: accentGold }}
            >
              <img
                src={activeLogo}
                alt={activeApp?.name ?? 'TNM Logo'}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="font-serif text-sm font-bold leading-tight text-[#FFFDF5] truncate">
                {activeApp?.name ?? 'Taleemat-e-Naqshbandiya'}
              </div>
              <div className="text-[11px] font-medium truncate" style={{ color: activeTheme.lightGold || '#F4D77A' }}>
                {tr('portalSubtitle')}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className="lg:hidden shrink-0 rounded-lg p-1 text-white/80 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Multi-App Selector */}
        {applications.length > 0 && (
          <div className="px-4 py-3 border-b border-white/10">
            <label className="block text-[10px] uppercase tracking-wider text-white/60 mb-1">
              {tr('activeApp')}
            </label>
            <select
              value={selectedAppId}
              onChange={(e) => setSelectedAppId(e.target.value)}
              style={{ backgroundColor: primaryBg }}
              className="w-full rounded-lg border border-[#D6A326]/30 px-2.5 py-1.5 text-xs font-medium text-white focus:outline-none"
            >
              {applications.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.name} ({app.short_name})
                </option>
              ))}
            </select>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleNav.map((item) => {
            const active =
              item.href === '/dashboard'
                ? pathname === '/dashboard'
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-[#005522] text-[#FFFDF5] ring-1 ring-[#D6A326]/40'
                    : 'text-white/75 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#D6A326]' : 'text-white/60'}`} />
                <span>{tr(item.label)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="mb-3 px-1">
            <div className="text-xs font-semibold text-white truncate">{admin.fullName}</div>
            <div className="text-[11px] text-[#F4D77A] truncate">
              {admin.isMainSuperAdmin ? L('Main Super Admin', 'مین سپر ایڈمن') : admin.roleNames.join(', ')}
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15 transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            {tr('signOut')}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[#DCE5DD] bg-white/90 backdrop-blur px-4 sm:px-5 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden shrink-0 rounded-lg p-1.5 text-[#18251D] hover:bg-[#E8F4E9]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="md:hidden font-serif font-bold text-sm text-[#005522] truncate">
              {activeApp?.short_name ?? 'TNM'}
            </span>
            <span className="hidden md:inline-block text-xs font-semibold uppercase tracking-wider text-[#68756C] truncate">
              {tr('headerTag')}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex rounded-full border border-[#DCE5DD] bg-[#F7F8F4] p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded-full px-2.5 py-1 transition whitespace-nowrap ${
                  lang === 'en' ? 'bg-[#005522] text-white' : 'text-[#68756C] hover:text-[#18251D]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('ur')}
                className={`rounded-full px-2.5 py-1 transition whitespace-nowrap ${
                  lang === 'ur' ? 'bg-[#005522] text-white' : 'text-[#68756C] hover:text-[#18251D]'
                }`}
              >
                اردو
              </button>
            </div>
            <button
              type="button"
              onClick={() => setTourOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D6A326]/50 bg-[#FFFDF5] px-3 py-1.5 text-xs font-semibold text-[#005522] hover:bg-[#E8F4E9] transition whitespace-nowrap shrink-0"
            >
              <Compass className="h-3.5 w-3.5 text-[#D6A326] shrink-0" />
              <span>{tr('guidedTour')}</span>
            </button>
            <span className="hidden sm:inline-flex items-center rounded-full bg-[#E8F4E9] px-3 py-1 text-xs font-semibold text-[#005522]">
              {admin.email}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-5 lg:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Native-Style Mobile Bottom Tab Bar (< lg) with iOS/Android Safe Area */}
        <nav
          aria-label="Mobile navigation"
          style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#DCE5DD] bg-white/95 backdrop-blur px-2 pt-1.5 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]"
        >
          <div className="grid grid-cols-5 gap-1">
            {visibleNav.slice(0, 4).map((item) => {
              const active =
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              const shortMobileLabel: Record<string, string> = {
                navOverview: lang === 'ur' ? 'ہوم' : 'Home',
                navRegistrations: lang === 'ur' ? 'منظوری' : 'Approvals',
                navMembers: lang === 'ur' ? 'اراکین' : 'Members',
                navPractice: lang === 'ur' ? 'معمولات' : 'Practice',
              };
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex flex-col items-center justify-center rounded-xl min-h-[48px] py-1 text-[10px] font-semibold transition active:scale-95"
                  style={{
                    color: active ? primaryBg : '#68756C',
                    backgroundColor: active ? (activeTheme.softMint || '#E8F4E9') : 'transparent',
                  }}
                >
                  <Icon className="h-5 w-5 mb-0.5" />
                  <span className="whitespace-nowrap">{shortMobileLabel[item.label] ?? tr(item.label)}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex flex-col items-center justify-center rounded-xl min-h-[48px] py-1 text-[10px] font-semibold text-[#68756C] active:scale-95"
            >
              <Menu className="h-5 w-5 mb-0.5" />
              <span>{L('More', 'مزید')}</span>
            </button>
          </div>
        </nav>
      </div>
      <AdminGuidedTour open={tourOpen} onClose={() => setTourOpen(false)} />
    </div>
  );
}
