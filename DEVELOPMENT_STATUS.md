# TALEEMAT-E-NAQSHBANDIYA (TNM) — Development Status

**Last Updated:** 2026-12-26  
**Overall Status:** Core Platform Implemented & Verified (Ready for SQL Migration Execution & Live E2E Testing)

---

## Completed Phases

### Phase 1 – Discovery & Architecture
- Completed repository audit (greenfield workspace with official TNM logo).
- Preserved official TNM logo untouched in `assets/brand/` and generated exact square PNG exports (`1024`, `512`, `192`, `64`).
- Created monorepo (`apps/admin`, `apps/mobile`, `packages/shared`, `supabase/migrations`, `docs`).
- Documented architecture and cost management in [AUDIT_AND_ARCHITECTURE.md](docs/AUDIT_AND_ARCHITECTURE.md).

### Phase 2 – Database & Security Foundation
- Authored 4 ordered SQL migrations + combined [`supabase/full_setup.sql`](supabase/full_setup.sql):
  - `0001_core_schema.sql`: All 30 relational tables with `application_id` isolation, foreign keys, indexes, and triggers.
  - `0002_rls_and_rpcs.sql`: Row Level Security enabled on all 30 tables + 5 `SECURITY DEFINER` anti-tamper server RPCs (`submit_zikr_record`, `submit_muraqabah_record`, `review_member_registration`, `review_sabaq_change_request`, `review_stage_upgrade_request`).
  - `0003_seed_tnm.sql`: 16 granular permissions, Main Super Admin & template roles, TNM application, default member schedule, and structural Stages 1–35 (zero fabricated religious content).
  - `0004_storage_buckets.sql`: Private/public Supabase Storage buckets (`tnm-books`, `tnm-media`, `tnm-documents`) with RLS.

### Phase 3 & 4 – Member Mobile Application (`apps/mobile`)
- Splash screen with untouched TNM logo & fade-in animation.
- 3-screen onboarding flow (Skip, Next, Get Started).
- Authentication (Login, Forgot Password, Registration with application selection) and Pending/Rejected/Suspended status gate.
- 5-tab Member Navigation: Home Dashboard, My Practice (Digital Zikr counter with haptics/auto-save, background-safe Muraqabah timer, History, Progress, Fixed Timings banner), Learning Library (Shajrah offline cache + zoom, Bayans/YouTube, Books/PDF, Daily Wisdom + Share, Announcements), Zoom Meetings (Join Meeting), and Profile (Sabaq & Stage 1–35 requests, English/Urdu language toggle).

### Phase 5 & 6 – Super Admin Web Portal (`apps/admin`)
- Separate Next.js 15 Super Admin Portal with server-side RBAC guard (`requireAdmin` / `requireApiAdmin`) and audit logging.
- Live Dashboard Overview with Recharts visualizations.
- Registration Approval Queue, Searchable Member Management, Zikr & Muraqabah Target + Exception Management, Sabaq & Stages 1–35 Management, Spiritual Library CMS with Live Preview, Zoom Meeting Management, Member & Independent Admin Schedules + Holidays, Reports with real PDF (`jspdf`) & Excel (`xlsx`) export, Multi-Super Admin RBAC, Multi-Application Provisioning, and Audit Logs.

### Phase 7 & 8 – Automated Tests & Handover Documentation
- Automated Vitest suite in `apps/admin/src/__tests__/platform.test.ts` validating RBAC, brand tokens, EN/UR i18n, Zod schemas, all 30 database tables, RLS coverage, and anti-tamper RPCs.
- Deployment, Backup/Restore, and Play Store handover guide in [DEPLOYMENT_AND_HANDOVER.md](docs/DEPLOYMENT_AND_HANDOVER.md).

---

## Remaining User-Action Items Before Go-Live
1. Execute [`supabase/full_setup.sql`](supabase/full_setup.sql) in the Supabase SQL Editor for `nwgxekksyrblnrlqlkml.supabase.co` and run the one-time Main Super Admin bootstrap SQL.
2. Run `cd apps/mobile && pnpm install` and build Android APK/AAB via Expo EAS (`eas build --platform android --profile preview` / `production`) for physical Android device testing and Google Play submission.
3. Upload authorised spiritual content (Shajrah Tayyibah, Sabaq instructions, Stage 1–35 details, Books, Bayans) via the Super Admin CMS.
