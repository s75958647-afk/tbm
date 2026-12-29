# Phase 1: Repository Audit & System Architecture Proposal
## Taleemat-e-Naqshbandiya (TNM) Platform

**Date:** 2026-12-26  
**Workspace:** `/Users/ravitejmathurthi/Desktop/Madetation`  
**Supabase Project:** `https://nwgxekksyrblnrlqlkml.supabase.co`

---

## 1. Repository Audit Findings

| Area | Finding |
| :--- | :--- |
| **Repository State** | Greenfield workspace. No existing source code, package manifests, git history, or database migrations. |
| **Existing Assets** | Official TNM circular emblem (`WhatsApp Image 2026-12-19 at 11.34.57 AM (1).jpeg`, 1254×1254 JPEG). Preserved untouched and resized via lossless aspect-preserving PNG exports in `assets/brand/`. |
| **Local Toolchain** | Node `v24.11.1`, pnpm `10.23.0`, npm `11.8.0`, git `2.50.1`, Supabase CLI installed, macOS `sips` available. Docker is not installed locally; remote Supabase project is configured directly. |
| **Security & Debt** | No legacy vulnerabilities. Credentials must be strictly isolated in `.env.local` (gitignored); `SUPABASE_SECRET_KEY` is restricted exclusively to Next.js server-side route handlers / server actions and Supabase Edge Functions. |

---

## 2. Multi-Application Platform Architecture

The platform is structured as a **pnpm monorepo** designed from Day 1 to power **Taleemat-e-Naqshbandiya (TNM)** and future spiritual programmes (Meditation 1–4+) on a single shared backend with strict tenant/application-level data isolation.

```
Madetation/
├── assets/brand/                  # Untouched official TNM logo & exact square exports
├── packages/
│   └── shared/                    # Shared TypeScript domain types, Zod schemas, i18n (EN/UR), theme tokens, RBAC constants
├── supabase/
│   ├── migrations/                # Ordered PostgreSQL migrations (30 tables, indexes, triggers, RLS, RPCs)
│   └── seed.sql                   # Default TNM application, 35 Stages structure, RBAC permissions catalog
├── apps/
│   ├── admin/                     # Next.js 15 (App Router) + Tailwind CSS + Recharts Super Admin Web Portal
│   └── mobile/                    # React Native (Expo SDK 52+) + Expo Router + TypeScript Member App (Android + iOS-ready)
├── docs/                          # Architecture, API, Deployment, Backup/Restore, User & Admin Guides
└── DEVELOPMENT_STATUS.md          # Phase-by-phase progress, DB changes, test results
```

### Core Architectural Guarantees
1. **Strict Multi-Application Isolation**: Every domain table carries `application_id` (UUID FK → `applications.id`). PostgreSQL Row Level Security (RLS) enforces that a member can only read/write rows belonging to their own `user_id` AND their approved `application_memberships`.
2. **Server-Side Time & Schedule Enforcement**: Activity submissions (`submit_zikr_record`, `submit_muraqabah_record`) are executed via PostgreSQL `SECURITY DEFINER` RPCs using `now()` on the database server and the member's configured timezone/schedule (`member_schedules` + `holidays` + `activity_exceptions`). Device clock manipulation cannot bypass activity windows or late submission rules.
3. **Immutable Historical Records**: `zikr_records` and `muraqabah_records` block silent overwrites via RLS and database constraints. Corrections or late exceptions are recorded as separate audited actions.
4. **Approval-Gated Progression**:
   - New registrations start as `pending` in `application_memberships` and cannot access member practice/library APIs until `approved`.
   - `sabaq_change_requests` and `stage_upgrade_requests` never mutate active assignments until an authorised admin approves them (verified via `admin_assignments` → `admin_roles` → `role_permissions` → `permissions`).
5. **Granular RBAC**: Both Next.js server routes/middleware and PostgreSQL RLS functions (`has_admin_permission(uid, app_id, perm_code)`) enforce all 16 administrative permissions independently.
6. **Zero Fabricated Religious Content**: Database seeds only structural metadata (e.g., Stage 1–35 placeholders marked "Awaiting authorised content from Super Admin") and never invents religious teachings, Sabaq text, Shajrah, or Zikr instructions.

---

## 3. Cost Management Summary

| Service | Purpose | Free Tier Limits | Exceeding Limits | Estimated Monthly Cost |
| :--- | :--- | :--- | :--- | :--- |
| **Supabase** | PostgreSQL DB, Auth, Storage, Edge Functions | 500 MB DB, 1 GB file storage, 50,000 MAU, 5 GB egress | Pauses on free tier or upgrades to Pro (\$25/mo) | \$0 initially (Pro \$25/mo when scaling) |
| **Vercel** | Hosting Next.js Super Admin Portal | 100 GB bandwidth, Hobby tier (non-commercial) / Pro | Pro plan \$20/mo per seat for commercial teams | \$0–\$20/mo |
| **Expo EAS** | Android APK/AAB cloud builds & Push Notifications | 30 free builds/mo (Android+iOS), free Expo Push | Production plan starts at \$99/mo if high build volume | \$0 initially |
| **Google Play Console** | Android distribution | One-time \$25 developer registration fee | N/A | \$25 one-time |

*(No paid third-party services or paid Zoom API plans are added without explicit project-owner approval.)*
