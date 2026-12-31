'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Clock,
  Layers,
  Video,
  Globe,
  Smartphone,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  CalendarClock,
  HeartHandshake,
} from 'lucide-react';

type Lang = 'en' | 'ur';

const COPY = {
  en: {
    brandName: 'Taleemat-e-Naqshbandiya',
    brandShort: 'Spiritual Learning & Practice',
    navFeatures: 'Features',
    navApp: 'Mobile App',
    navAdmin: 'Admin Login',
    badge: 'Official Spiritual Learning & Practice Platform',
    heroTitle: 'Structured Spiritual Guidance, Zikr & Muraqabah',
    heroSubtitle:
      'A serene, distraction-free companion for seekers of Taleemat-e-Naqshbandiya — supporting daily Zikr and Muraqabah, 35-stage spiritual progression, authorised literature, and live gatherings.',
    ctaPrimary: 'Explore the Mobile App',
    ctaSecondary: 'Learn More',
    stats: [
      { value: '35', label: 'Spiritual Stages' },
      { value: 'EN / اردو', label: 'English & Urdu (RTL)' },
      { value: 'Offline', label: 'Shajrah & Library' },
      { value: 'Live', label: 'Zoom Gatherings' },
    ],
    featuresEyebrow: 'What You Will Experience',
    featuresTitle: 'Designed with Reverence, Clarity & Discipline',
    featuresSubtitle:
      'Every feature is thoughtfully crafted to support authentic spiritual learning, safeguard privacy, and encourage consistent daily remembrance.',
    features: [
      {
        icon: Clock,
        title: 'Daily Zikr & Muraqabah',
        desc: 'Dedicated digital Zikr counter with automatic saving and a calm, background-safe Muraqabah timer for daily remembrance.',
      },
      {
        icon: Layers,
        title: '35-Stage Progression & Sabaq',
        desc: 'Guided milestone progression across Stages 1 to 35 with structured Sabaq instructions and personal stage upgrade requests.',
      },
      {
        icon: BookOpen,
        title: 'Authorised Spiritual Library',
        desc: 'Offline-capable Shajrah Tayyibah, curated Bayans, PDF Books, Daily Wisdom, and official announcements in one peaceful place.',
      },
      {
        icon: Video,
        title: 'Live Zoom Gatherings',
        desc: 'One-tap access to scheduled live sessions tailored for approved seekers, specific stages, and spiritual circles.',
      },
      {
        icon: CalendarClock,
        title: 'Fixed Practice Timings',
        desc: 'Clear daily practice schedules, gentle reminders, and observed rest days to help cultivate a steady spiritual routine.',
      },
      {
        icon: Globe,
        title: 'English & Urdu (RTL)',
        desc: 'Switch effortlessly between English and right-to-left Urdu across your practice, library, and profile.',
      },
    ],
    appEyebrow: 'Member Mobile Application',
    appTitle: 'Begin Your Daily Practice on Mobile',
    appSubtitle:
      'The Taleemat-e-Naqshbandiya Member App brings your daily Zikr, Muraqabah, Spiritual Library, and live gatherings together in a focused mobile experience.',
    steps: [
      {
        num: '01',
        title: 'Register & Apply',
        desc: 'Create your member profile inside the TNM Mobile App and submit your registration for review.',
      },
      {
        num: '02',
        title: 'Receive Stage 1 Assignment',
        desc: 'Once approved, your account is activated and you are assigned Stage 1 along with your Sabaq guidance.',
      },
      {
        num: '03',
        title: 'Maintain Daily Practice',
        desc: 'Record daily Zikr and Muraqabah, read authorised Shajrah and Books, and join scheduled Zoom gatherings.',
      },
    ],
    appCardTag: 'For Seekers & Members',
    appCardTitle: 'Inside the TNM Member App',
    appCardPoints: [
      'Digital Zikr counter with haptics & auto-save',
      'Background-safe Muraqabah timer & practice history',
      'Offline Shajrah Tayyibah with zoom, Bayans & PDF Books',
      'Daily Wisdom, Announcements & one-tap Zoom joining',
      'Sabaq & Stage 1–35 progression requests from Profile',
    ],
    appCardNote: 'Available for approved Taleemat-e-Naqshbandiya members on Android and iOS.',
    footerTagline: 'Taleemat-e-Naqshbandiya (TNM) — Spiritual Learning, Zikr & Muraqabah',
    footerRights: 'All rights reserved.',
  },
  ur: {
    brandName: 'تعلیماتِ نقشبندیہ',
    brandShort: 'روحانی تعلیم و مشق',
    navFeatures: 'خصوصیات',
    navApp: 'موبائل ایپ',
    navAdmin: 'ایڈمن لاگ اِن',
    badge: 'باضابطہ روحانی تعلیم و مشق کا پلیٹ فارم',
    heroTitle: 'منظم روحانی رہنمائی، ذکر اور مراقبہ',
    heroSubtitle:
      'تعلیماتِ نقشبندیہ کے سالکین کے لیے ایک پُرسکون اور یکسو رفیق — جو روزانہ ذکر و مراقبہ، 35 منازل کی ترتیب، مستند روحانی کتب خانے اور براہِ راست نشستوں میں معاونت کرتا ہے۔',
    ctaPrimary: 'موبائل ایپ دیکھیں',
    ctaSecondary: 'مزید جانیں',
    stats: [
      { value: '35', label: 'روحانی منازل' },
      { value: 'EN / اردو', label: 'انگریزی اور اردو' },
      { value: 'آف لائن', label: 'شجرہ اور کتب خانہ' },
      { value: 'براہِ راست', label: 'زوم نشستیں' },
    ],
    featuresEyebrow: 'پلیٹ فارم کی خصوصیات',
    featuresTitle: 'ادب، وضاحت اور نظم و ضبط کے ساتھ تیار کردہ',
    featuresSubtitle:
      'ہر سہولت مستند روحانی تعلیم کے تحفظ، رازداری اور روزانہ ذکر و مراقبہ کی پابندی کے لیے ترتیب دی گئی ہے۔',
    features: [
      {
        icon: Clock,
        title: 'روزانہ ذکر اور مراقبہ',
        desc: 'خودکار محفوظ ہونے والا ڈیجیٹل ذکر کاؤنٹر اور روزانہ مشق کے لیے پُرسکون مراقبہ ٹائمر۔',
      },
      {
        icon: Layers,
        title: '35 منازل اور سبق کی ترتیب',
        desc: 'منزل 1 سے 35 تک منظم رہنمائی، سبق کی ہدایات اور منزل کی تبدیلی کی درخواستوں کی سہولت۔',
      },
      {
        icon: BookOpen,
        title: 'مستند روحانی کتب خانہ',
        desc: 'آف لائن شجرہ طیبہ، منتخب بیانات، پی ڈی ایف کتب، روزانہ کی حکمت اور باضابطہ اعلانات۔',
      },
      {
        icon: Video,
        title: 'براہِ راست زوم نشستیں',
        desc: 'منظور شدہ سالکین، مخصوص منازل اور روحانی حلقوں کے لیے مقررہ زوم نشستوں تک فوری رسائی۔',
      },
      {
        icon: CalendarClock,
        title: 'مقررہ اوقاتِ مشق',
        desc: 'روزانہ مشق کے واضح اوقات، یاد دہانیاں اور تعطیلات کی ترتیب تاکہ باقاعدگی برقرار رہے۔',
      },
      {
        icon: Globe,
        title: 'انگریزی اور اردو (RTL)',
        desc: 'مشق، کتب خانے اور پروفائل میں انگریزی اور اردو کے درمیان فوری تبدیلی کی سہولت۔',
      },
    ],
    appEyebrow: 'ممبر موبائل ایپلیکیشن',
    appTitle: 'موبائل پر اپنی روزانہ مشق کا آغاز کریں',
    appSubtitle:
      'تعلیماتِ نقشبندیہ ممبر ایپ آپ کے روزانہ ذکر، مراقبہ، روحانی کتب خانے اور براہِ راست نشستوں کو ایک یکسو موبائل تجربے میں یکجا کرتی ہے۔',
    steps: [
      {
        num: '01',
        title: 'رجسٹریشن اور درخواست',
        desc: 'ٹی این ایم موبائل ایپ میں اپنا پروفائل بنائیں اور منظوری کے لیے درخواست جمع کرائیں۔',
      },
      {
        num: '02',
        title: 'منزل 1 کی تفویض',
        desc: 'منظوری کے بعد آپ کا اکاؤنٹ فعال ہو جاتا ہے اور آپ کو منزل 1 اور سبق کی رہنمائی فراہم کی جاتی ہے۔',
      },
      {
        num: '03',
        title: 'روزانہ مشق کی پابندی',
        desc: 'روزانہ ذکر و مراقبہ درج کریں، مستند شجرہ اور کتب کا مطالعہ کریں اور زوم نشستوں میں شریک ہوں۔',
      },
    ],
    appCardTag: 'سالکین اور اراکین کے لیے',
    appCardTitle: 'ٹی این ایم ممبر ایپ میں شامل سہولیات',
    appCardPoints: [
      'خودکار محفوظ ہونے والا ڈیجیٹل ذکر کاؤنٹر',
      'بیک گراؤنڈ سیف مراقبہ ٹائمر اور مشق کی تاریخ',
      'آف لائن شجرہ طیبہ، بیانات اور پی ڈی ایف کتب',
      'روزانہ کی حکمت، اعلانات اور فوری زوم شمولیت',
      'پروفائل سے سبق اور منزل 1 تا 35 کی درخواستیں',
    ],
    appCardNote: 'تعلیماتِ نقشبندیہ کے منظور شدہ اراکین کے لیے اینڈرائیڈ اور آئی او ایس پر دستیاب۔',
    footerTagline: 'تعلیماتِ نقشبندیہ (TNM) — روحانی تعلیم، ذکر اور مراقبہ',
    footerRights: 'جملہ حقوق محفوظ ہیں۔',
  },
} as const;

export function LandingPage() {
  const [lang, setLang] = useState<Lang>('en');
  const t = COPY[lang];
  const isRtl = lang === 'ur';

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`min-h-screen flex flex-col bg-[#F7F8F4] text-[#18251D] ${isRtl ? 'font-urdu' : ''}`}
    >
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#DCE5DD]/80 bg-[#FFFDF5]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-full bg-white p-0.5 shadow-sm ring-2 ring-[#D6A326]/60 overflow-hidden shrink-0">
              <img
                src="/brand/tnm-logo-192.png"
                alt="Taleemat-e-Naqshbandiya Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="leading-tight">
              <div className="font-serif text-base sm:text-lg font-bold text-[#003B1B] tracking-tight">
                {t.brandName}
              </div>
              <div className="text-[11px] font-medium text-[#68756C]">{t.brandShort}</div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#18251D]/80">
            <a href="#features" className="hover:text-[#005522] transition">
              {t.navFeatures}
            </a>
            <a href="#mobile-app" className="hover:text-[#005522] transition">
              {t.navApp}
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'en' ? 'ur' : 'en'))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5DD] bg-white px-3 py-2 text-xs font-semibold text-[#005522] hover:bg-[#E8F4E9] transition"
              aria-label="Switch language"
            >
              <Globe className="h-3.5 w-3.5 text-[#D6A326]" />
              {lang === 'en' ? 'اردو' : 'EN'}
            </button>
            <Link
              href="/login"
              className="text-xs font-medium text-[#68756C] hover:text-[#005522] transition px-2 py-1.5"
            >
              {t.navAdmin}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#003B1B] text-[#FFFDF5] islamic-pattern">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#003B1B]/40 via-transparent to-[#002812]/80"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mx-auto mb-6 h-28 w-28 sm:h-32 sm:w-32 rounded-full bg-white p-1.5 shadow-2xl ring-4 ring-[#D6A326]/70 overflow-hidden">
              <img
                src="/brand/tnm-logo-512.png"
                alt="Taleemat-e-Naqshbandiya Official Emblem"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D6A326]/40 bg-[#005522]/70 px-4 py-1.5 text-xs font-semibold text-[#F4D77A] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t.badge}</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
              {t.heroTitle}
            </h1>

            <p className="mt-5 text-base sm:text-lg text-[#E8F4E9]/85 leading-relaxed">
              {t.heroSubtitle}
            </p>

            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <a
                href="#mobile-app"
                className="tnm-btn-gold w-full sm:w-auto px-6 py-3.5 text-sm font-bold shadow-lg"
              >
                <span>{t.ctaPrimary}</span>
                <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
              </a>
              <a
                href="#features"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#F4D77A]/40 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                {t.ctaSecondary}
              </a>
            </div>
          </div>

          {/* Highlight Strip */}
          <div className="mt-14 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
            {t.stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#D6A326]/25 bg-[#002B13]/65 px-4 py-4 text-center backdrop-blur-sm"
              >
                <div className="font-serif text-xl sm:text-2xl font-bold text-[#F4D77A]">
                  {stat.value}
                </div>
                <div className="mt-1 text-xs text-[#E8F4E9]/80">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-[#E8F4E9] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#005522]">
            {t.featuresEyebrow}
          </span>
          <h2 className="mt-3 font-serif text-2xl sm:text-4xl font-bold text-[#18251D]">
            {t.featuresTitle}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#68756C] leading-relaxed">
            {t.featuresSubtitle}
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {t.features.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="tnm-card group p-6 transition hover:border-[#D6A326]/60 hover:shadow-md"
              >
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F4E9] text-[#005522] ring-1 ring-[#005522]/10 group-hover:bg-[#005522] group-hover:text-[#F4D77A] transition">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-serif text-lg font-bold text-[#18251D]">{item.title}</h3>
                <p className="mt-2 text-sm text-[#68756C] leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mobile Member App Section */}
      <section
        id="mobile-app"
        className="border-t border-[#DCE5DD] bg-[#FFFDF5] py-16 sm:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-[#E8F4E9] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#005522]">
              {t.appEyebrow}
            </span>
            <h2 className="mt-3 font-serif text-2xl sm:text-4xl font-bold text-[#18251D]">
              {t.appTitle}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#68756C] leading-relaxed">
              {t.appSubtitle}
            </p>
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-12 items-start">
            {/* 3-Step Seeker Journey */}
            <div className="lg:col-span-7 space-y-4">
              {t.steps.map((step) => (
                <div
                  key={step.num}
                  className="flex items-start gap-4 rounded-2xl border border-[#DCE5DD] bg-white p-5 sm:p-6 shadow-sm"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#003B1B] font-serif text-sm font-bold text-[#F4D77A]">
                    {step.num}
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-bold text-[#18251D]">{step.title}</h3>
                    <p className="mt-1 text-sm text-[#68756C] leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Member App Highlights Card */}
            <div className="lg:col-span-5 rounded-3xl border border-[#D6A326]/50 bg-[#003B1B] p-7 sm:p-8 text-white shadow-xl islamic-pattern">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#005522] border border-[#D6A326]/40 px-3 py-1 text-xs font-semibold text-[#F4D77A]">
                  <Smartphone className="h-3.5 w-3.5" />
                  {t.appCardTag}
                </span>
                <HeartHandshake className="h-5 w-5 text-[#F4D77A]" />
              </div>

              <h3 className="mt-4 font-serif text-2xl font-bold text-white">
                {t.appCardTitle}
              </h3>

              <ul className="mt-6 space-y-3.5">
                {t.appCardPoints.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-[#E8F4E9]">
                    <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-[#F4D77A]" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-7 rounded-xl border border-white/15 bg-[#002812]/65 p-3.5 text-xs text-[#E8F4E9]/85 leading-relaxed">
                {t.appCardNote}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#DCE5DD] bg-[#F7F8F4]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/brand/tnm-logo-64.png"
              alt="TNM Emblem"
              className="h-9 w-9 rounded-full bg-white p-0.5 ring-1 ring-[#D6A326]/50 object-contain"
            />
            <div className="text-xs text-[#68756C]">
              <div className="font-semibold text-[#18251D]">{t.footerTagline}</div>
              <div className="mt-0.5">
                © {new Date().getFullYear()} {t.brandName}. {t.footerRights}
              </div>
            </div>
          </div>

          <Link
            href="/login"
            className="text-xs font-medium text-[#68756C] hover:text-[#005522] transition"
          >
            {t.navAdmin}
          </Link>
        </div>
      </footer>
    </div>
  );
}
