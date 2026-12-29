# Deployment, Operations & Handover Guide
## Taleemat-e-Naqshbandiya (TNM) Platform

---

## 1. Database Setup (Supabase)

1. Open your Supabase Dashboard for project `nwgxekksyrblnrlqlkml` (`https://nwgxekksyrblnrlqlkml.supabase.co`).
2. Navigate to **SQL Editor → New Query**.
3. Run the combined migration file [`supabase/full_setup.sql`](../supabase/full_setup.sql) (or execute `0001_core_schema.sql` through `0004_storage_buckets.sql` in order).
4. Verify all **30 tables**, **RLS policies**, **5 server-side RPCs**, **3 storage buckets**, **16 permissions**, **TNM application**, and **Stages 1–35** are created.

### Bootstrap the First Main Super Admin
After creating your first admin account in **Supabase Auth → Users**, run this one-time SQL (replacing `<ADMIN_USER_UUID>` and email):

```sql
INSERT INTO public.profiles (id, full_name, email)
VALUES ('<ADMIN_USER_UUID>', 'Main Super Admin', 'admin@taleematenaqshbandiya.org')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.admin_assignments (user_id, role_id, application_id, is_active)
SELECT '<ADMIN_USER_UUID>', id, NULL, TRUE
FROM public.admin_roles
WHERE slug = 'main-super-admin';
```

---

## 2. Super Admin Web Portal (Next.js → Vercel)

### Local Run
```bash
pnpm install
pnpm dev:admin
# Opens at http://localhost:3001
```

### Production Deployment (Vercel)
1. Import this repository into Vercel with Root Directory set to `apps/admin`.
2. Configure environment variables in Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY` *(Server-only — never prefix with `NEXT_PUBLIC_`)*
   - `NEXT_PUBLIC_DEFAULT_APP_SLUG=tnm`
3. Bind your custom admin subdomain (e.g., `admin.yourdomain.com`).

---

## 3. Mobile Application (Expo React Native → Android Play Store & iOS)

### Local Run
```bash
cd apps/mobile
pnpm install
npx expo start
```

### Android APK (Internal Testing) & AAB (Google Play Submission)
`apps/mobile/eas.json` is pre-configured for both builds:
```bash
npm install -g eas-cli
eas login
cd apps/mobile
eas build --platform android --profile preview     # Generates testable .apk
eas build --platform android --profile production  # Generates Play Store .aab
```
- Official untouched TNM logo is pre-configured for App Icon (`1024×1024`), Android Adaptive Icon (`512×512`), and Splash Screen (`512×512` on `#005522`).
- Package ID: `org.taleematenaqshbandiya.tnm` (configurable per future Meditation app).

---

## 4. Backup & Restore Procedures

- **Automated Backups**: Enable Supabase Daily Backups (and Point-in-Time Recovery when scaling to Pro).
- **Manual Logical Backup**:
  ```bash
  pg_dump "$SUPABASE_DB_URL" --format=custom --file="tnm_backup_$(date +%Y%m%d).dump"
  ```
- **Restore**:
  ```bash
  pg_restore --clean --if-exists --dbname="$SUPABASE_DB_URL" tnm_backup_YYYYMMDD.dump
  ```

---

## 5. Multi-Application Expansion (Meditation 1–4+)

To launch a new spiritual programme without rebuilding the platform:
1. Open **Super Admin Portal → Applications → Provision New Spiritual Programme**.
2. Enter slug (e.g., `meditation-1`), name, short name, and Android package ID.
3. The backend automatically provisions isolated **Stages 1–35**, default **Member Schedule**, and strict `application_id` RLS separation.
4. Set `EXPO_PUBLIC_APP_SLUG=meditation-1` in the new mobile app build configuration.
