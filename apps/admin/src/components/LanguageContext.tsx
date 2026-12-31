'use client';

import { createContext, useContext, useEffect, useState } from 'react';

export type AdminLang = 'en' | 'ur';

const ADMIN_STRINGS: Record<AdminLang, Record<string, string>> = {
  en: {
    portalSubtitle: 'Super Admin Portal',
    activeApp: 'Active Application',
    navOverview: 'Overview',
    navRegistrations: 'Registrations',
    navMembers: 'Members',
    navPractice: 'Zikr & Muraqabah',
    navProgression: 'Sabaq & Stages',
    navCms: 'Spiritual CMS',
    navMeetings: 'Zoom Meetings',
    navNotifications: 'Notifications',
    navSchedules: 'Schedules',
    navReports: 'Reports',
    navAdmins: 'Admins & RBAC',
    navApplications: 'Applications',
    navAudit: 'Audit Logs',
    signOut: 'Sign Out',
    guidedTour: 'Guided Tour',
    headerTag: 'Multi-Application Spiritual Platform',
  },
  ur: {
    portalSubtitle: 'سپر ایڈمن پورٹل',
    activeApp: 'فعال ایپلیکیشن',
    navOverview: 'ڈیش بورڈ',
    navRegistrations: 'رجسٹریشن منظوری',
    navMembers: 'اراکین',
    navPractice: 'ذکر و مراقبہ',
    navProgression: 'سبق اور درجات (1–35)',
    navCms: 'روحانی لائبریری CMS',
    navMeetings: 'زوم اجتماعات',
    navNotifications: 'نوٹیفیکیشنز',
    navSchedules: 'اوقاتِ کار',
    navReports: 'رپورٹس اور ایکسپورٹ',
    navAdmins: 'ایڈمنز اور اختیارات',
    navApplications: 'ایپلیکیشنز',
    navAudit: 'آڈٹ لاگز',
    signOut: 'لاگ آؤٹ',
    guidedTour: 'رہنمائی ٹور',
    headerTag: 'ملٹی ایپلیکیشن روحانی پلیٹ فارم',
  },
};

const STATUS_UR: Record<string, string> = {
  approved: 'منظور شدہ',
  pending: 'زیرِ التواء',
  rejected: 'مسترد',
  suspended: 'معطل',
  published: 'شائع شدہ',
  draft: 'مسودہ',
  archived: 'محفوظ شدہ',
  active: 'فعال',
  inactive: 'غیر فعال',
  completed: 'مکمل',
  late: 'تاخیر سے',
  on_time: 'بروقت',
};

interface LangContextValue {
  lang: AdminLang;
  isRtl: boolean;
  setLang: (l: AdminLang) => void;
  tr: (key: string) => string;
  L: (en: string, ur: string) => string;
  statusLabel: (status: string) => string;
}

const LangContext = createContext<LangContextValue | null>(null);

export function AdminLanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AdminLang>('en');

  useEffect(() => {
    const saved = localStorage.getItem('tnm_admin_lang') as AdminLang | null;
    if (saved === 'en' || saved === 'ur') {
      setLangState(saved);
      document.documentElement.dir = saved === 'ur' ? 'rtl' : 'ltr';
      document.documentElement.lang = saved;
    }
  }, []);

  function setLang(next: AdminLang) {
    setLangState(next);
    localStorage.setItem('tnm_admin_lang', next);
    document.documentElement.dir = next === 'ur' ? 'rtl' : 'ltr';
    document.documentElement.lang = next;
  }

  const tr = (key: string) => ADMIN_STRINGS[lang][key] ?? ADMIN_STRINGS.en[key] ?? key;
  const L = (en: string, ur: string) => (lang === 'ur' ? ur : en);
  const statusLabel = (status: string) => {
    if (lang !== 'ur') return status;
    return STATUS_UR[status.toLowerCase()] ?? status;
  };

  return (
    <LangContext.Provider value={{ lang, isRtl: lang === 'ur', setLang, tr, L, statusLabel }}>
      {children}
    </LangContext.Provider>
  );
}

export function useAdminLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useAdminLang must be used inside AdminLanguageProvider');
  return ctx;
}
