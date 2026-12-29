# Taleemat-e-Naqshbandiya (TNM)
## Client Training Tutorial & Screen-by-Screen User Manual

**Audience:** Super Administrators, Registrars, Practice Supervisors, Content & Media Managers, and Members  
**Languages Supported:** English (LTR) & اردو / Urdu (RTL)  
**Platforms:** Super Admin Web Portal (PWA-installable) + Mobile Member Application (Android / iOS-ready)

---

## Quick Start: In-App Interactive Guided Tour
Every new administrator and mobile member automatically receives an **interactive step-by-step guided tour** on first login:
- **Super Admin Portal:** Click **Guided Tour** in the top bar anytime to replay the walkthrough across all modules. Switch between **EN** and **اردو** in the top bar for instant Urdu RTL layout.
- **Mobile Member App:** New members see a 5-step guided tour on first entry (in English or Urdu), and can replay it anytime from **Profile → Replay Interactive Guided Tour**.

---

## Part 1: Super Admin Web Portal — Screen-by-Screen Guide

### Screen 1: Secure Super Admin Login (`/login`)
![Super Admin Login](./screenshots/01-login.png)

**Purpose:** Dedicated administrator sign-in isolated from member accounts. Regular members are automatically blocked.
**Step-by-step:**
1. Enter your authorised administrator email and password (use the eye icon to verify your password).
2. Click **Sign In to Admin Portal**. Every login is recorded automatically in **Audit Logs**.
3. If you forget your password, click **Forgot administrator password?** to receive a secure reset link.
4. **PWA Install:** Click **Install TNM App** (or the browser's install icon) to install the portal as a standalone desktop or mobile app.

---

### Screen 2: Super Admin Dashboard Overview (`/dashboard`)
![Dashboard Overview](./screenshots/02-dashboard.png)

**Purpose:** Live operational command center showing real-time database metrics.
**What you see:**
- **KPI Cards:** Total Members, Pending Approvals, Approved Members, Rejected/Suspended, Today's Submissions, Pending Sabaq Requests, Pending Stage Requests, and Late Zikr Submissions.
- **Interactive Charts:** *Members by Stage (Stages 1–35)* bar chart and *Membership Status Breakdown* ring chart.
- **Upcoming Zoom Meetings:** Next published gatherings with quick link to **Manage Meetings**.
- **Active Application Switcher (Sidebar):** Switch seamlessly between **Taleemat-e-Naqshbandiya (TNM)** and any future provisioned spiritual programme (e.g., Meditation 1–4).

---

### Screen 3: Registration Approval Queue (`/dashboard/registrations`)
![Registration Approval Queue](./screenshots/03-registrations.png)

**Purpose:** Gatekeep all new member registrations. New registrants cannot access practice or library modules until approved.
**Step-by-step:**
1. Filter by **Pending**, **Approved**, **Rejected**, **Suspended**, or **All**.
2. Review the applicant's full name, Member Code, email, mobile number, country, and requested programme.
3. Enter optional **Admin remarks** (visible to the member if rejected).
4. Click **Approve** (automatically assigns **Stage 1**, sends an in-app notification, and writes an audit log) or **Reject**.

---

### Screen 4: Member Management (`/dashboard/members`)
![Member Management](./screenshots/04-members.png)

**Purpose:** Searchable directory for managing active member profiles, stages, Sabaq, and account status.
**Step-by-step:**
1. Search by name, email, member code (`TNM-XX-XXXXXX`), or mobile number, and filter by account status.
2. Change a member's **Current Stage (1–35)** or **Current Sabaq** directly using the inline dropdowns (audited automatically).
3. Click **Suspend** to temporarily revoke app access, or **Activate** to restore access.

---

### Screen 5: Zikr & Muraqabah Practice Management (`/dashboard/practice`)
![Zikr and Muraqabah Management](./screenshots/05-practice.png)

**Purpose:** Configure immutable daily practice targets and review late submission exceptions.
**Step-by-step:**
1. **Add Assigned Zikr Activity:** Select the application, enter English and optional Urdu titles, set the locked **Target Quantity** and **Target Duration (min)**, and click **Create Zikr Activity**. Members cannot modify targets.
2. **Add Assigned Muraqabah Activity:** Set target session count and required duration in minutes.
3. **Late Submission Exception Requests:** Review member requests for missed dates and click **Approve (48h)** or **Reject**.

---

### Screen 6: Sabaq & Stages (1–35) Progression (`/dashboard/progression`)
![Sabaq and Stages Progression](./screenshots/06-progression.png)

**Purpose:** Manage Sabaq curricula, Stages 1–35, and progression approvals.
**Step-by-step:**
1. **Stage Upgrade Requests:** Review pending requests from members. Active Stage never changes until you click **Approve**.
2. **Sabaq Change Requests:** Approve or reject member Sabaq requests; approving atomically closes the previous Sabaq and activates the new one.
3. **Create Authorised Sabaq Record:** Author new Sabaq codes, titles, and authorised instructions.
4. **Configured Stages (1–35):** View all 35 stages provisioned for the programme.

---

### Screen 7: Spiritual Learning Library CMS & Live Preview (`/dashboard/cms`)
![Spiritual CMS with Live Preview](./screenshots/07-cms-live-preview.png)

**Purpose:** Publish authorised spiritual content without developer assistance.
**Step-by-step:**
1. Choose a tab: **Shajrah Tayyibah**, **Bayans & Lectures** (YouTube URLs), **Books (PDF)**, **Daily Wisdom**, or **Announcements**.
2. Toggle **Show Live Preview** in the top right to see exactly how English and Urdu RTL content will render on members' phones.
3. Choose **Publish Immediately** or **Save as Draft**, enter authorised English and Urdu content, and click **Save & Publish**.

---

### Screen 8: Zoom Meeting Management (`/dashboard/meetings`)
![Zoom Meeting Management](./screenshots/08-meetings.png)

**Purpose:** Publish administrator-provided Zoom links to targeted member groups.
**Step-by-step:**
1. Select the application, enter Meeting Title, Zoom Join URL (`https://zoom.us/j/...`), date, start time, and description.
2. Choose Audience: **All Approved Members**, **Specific Stage**, or **Selected Members**.
3. Click **Publish Zoom Meeting**. Members immediately see it on their Home Dashboard and Meetings tab with a one-tap **Join Meeting** button.

---

### Screen 9: Schedules, Holidays & Independent Admin Hours (`/dashboard/schedules`)
![Schedules Configuration](./screenshots/09-schedules.png)

**Purpose:** Enforce server-validated practice windows and manage holidays separately from admin hours.
**Step-by-step:**
1. **Fixed Member Activity Schedule:** Set daily start/end time, IANA timezone, and late submission window (hours). Validated against the PostgreSQL server clock so device-time tampering is blocked.
2. **Independent Admin Working Hours:** Configure administrator availability and notification hours—strictly isolated from member schedules.
3. **Holidays & Rest Days:** Add official holidays or rest days by date.

---

### Screen 10: Reports & PDF / Excel Exports (`/dashboard/reports`)
![Reports and Exports](./screenshots/10-reports.png)

**Purpose:** Generate period, Zikr, Muraqabah, and Late Submission reports for leadership review.
**Step-by-step:**
1. Choose **From Date**, **To Date**, and optionally check **Late submissions only**, then click **Generate Report**.
2. Click **Export PDF** for a branded printable report or **Export Excel** for a multi-sheet `.xlsx` workbook (Zikr + Muraqabah sheets).

---

### Screen 11: Multiple Super Admins & Granular RBAC (`/dashboard/admins`)
![Admins and RBAC](./screenshots/11-admins-rbac.png)

**Purpose:** Delegate administration safely with 16 module-level permissions.
**Step-by-step:**
1. **Create Custom Admin Role:** Name the role (e.g., *Regional Supervisor*), tick only the permitted modules from the 16 permissions, and click **Create Role**.
2. **Assign Admin Account to Role:** Enter a registered user's email, pick a role, and click **Assign Role**. Sidebar menus and backend APIs automatically restrict access to only permitted modules.

---

### Screen 12: Multi-Application Platform (`/dashboard/applications`)
![Multi-Application Management](./screenshots/12-applications.png)

**Purpose:** Launch future spiritual programmes (Meditation 1–4+) on the same core backend with strict data isolation.
**Step-by-step:**
1. Under **Provision New Spiritual Programme**, enter a unique slug (e.g., `meditation-1`), name, short name, Android package ID, and iOS bundle ID.
2. Click **Provision Isolated Application**—the platform automatically creates isolated Stages 1–35 and a default schedule for the new programme.

---

### Screen 13: Immutable Security & Audit Logs (`/dashboard/audit`)
![Audit Logs](./screenshots/13-audit-logs.png)

**Purpose:** Full accountability trail of every login, approval, role change, content publication, and schedule update. Audit logs are append-only and cannot be edited or deleted.

---

## Part 2: Mobile Member Application — Quick Walkthrough

1. **Splash Screen & 3-Screen Onboarding:** Displays the untouched official TNM logo on `#005522` emerald green with fade-in animation, followed by 3 intro screens (**Skip / Next / Get Started**).
2. **Registration & Account Status Gate:** Members register with Full Name, Email, Mobile, Country, Preferred Language (EN/UR), and Programme. Pending accounts see *"Your registration has been submitted and is awaiting approval."* Rejected accounts see administrator remarks.
3. **Home Tab:** Personalized greeting, Current Sabaq & Stage, Today's Zikr & Muraqabah progress bar, Weekly Consistency, Daily Spiritual Wisdom, Upcoming Zoom Meetings, and Latest Announcements.
4. **My Practice Tab:**
   - **Zikr:** Large accessible `+1` counter with haptic feedback, Reset confirmation, auto-save/resume, and server-validated submission.
   - **Muraqabah:** Timestamp-based timer that survives screen lock and backgrounding accurately.
   - **History & Progress:** Immutable record of completed, partial, and late activities.
5. **Learning Tab:** Offline-ready Shajrah Tayyibah with text zoom (`A-` / `A+`), Bayans & YouTube lectures, PDF Books, Daily Wisdom with Share button, and Announcements.
6. **Meetings Tab:** Upcoming Zoom gatherings with one-tap **Join Meeting**.
7. **Profile Tab:** View Member ID, request Sabaq change or Stage 1–35 upgrade, switch between **English** and **اردو (Urdu)**, replay the **Interactive Guided Tour**, or sign out securely.
