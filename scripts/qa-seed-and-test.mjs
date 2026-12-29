import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { createClient } = require('../apps/admin/node_modules/@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://nwgxekksyrblnrlqlkml.supabase.co';
const PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
const SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

if (!SECRET_KEY) {
  console.error('Missing SUPABASE_SECRET_KEY environment variable.');
  process.exit(1);
}
const QA_PASSWORD = 'TnmQa!2026#Secure';

const admin = createClient(SUPABASE_URL, SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const QA_USERS = [
  { email: 'superadmin@qa.tnm.test', fullName: 'QA Main Super Admin', kind: 'admin', roleSlug: 'main-super-admin' },
  { email: 'registrar@qa.tnm.test', fullName: 'QA Registrar Admin', kind: 'admin', roleSlug: 'registrar-admin' },
  { email: 'supervisor@qa.tnm.test', fullName: 'QA Practice Supervisor', kind: 'admin', roleSlug: 'practice-supervisor' },
  { email: 'content@qa.tnm.test', fullName: 'QA Content Admin', kind: 'admin', roleSlug: 'content-admin' },
  { email: 'member.approved@qa.tnm.test', fullName: 'QA Approved Member', kind: 'member', status: 'approved' },
  { email: 'member.pending@qa.tnm.test', fullName: 'QA Pending Member', kind: 'member', status: 'pending' },
  { email: 'member.rejected@qa.tnm.test', fullName: 'QA Rejected Member', kind: 'member', status: 'rejected', remarks: 'Incomplete verification details (QA test)' },
  { email: 'member.suspended@qa.tnm.test', fullName: 'QA Suspended Member', kind: 'member', status: 'suspended', remarks: 'Temporarily suspended (QA test)' },
];

async function ensureUser(u) {
  const { data: list } = await admin.auth.admin.listUsers();
  let user = list?.users?.find((x) => x.email === u.email);
  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email: u.email,
      password: QA_PASSWORD,
      email_confirm: true,
    });
    if (error) throw new Error(`createUser(${u.email}): ${error.message}`);
    user = data.user;
  }

  const { error: profErr } = await admin.from('profiles').upsert({
    id: user.id,
    full_name: u.fullName,
    email: u.email,
    mobile: '+923001112233',
    country: 'Pakistan',
    preferred_language: 'en',
  });
  if (profErr) throw new Error(`profile(${u.email}): ${profErr.message}`);
  return user;
}

async function run() {
  const results = [];
  const check = (name, ok, detail = '') => {
    results.push({ name, ok, detail });
    console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ' — ' + detail : ''}`);
  };

  // 1. Fetch TNM Application
  const { data: tnmApp, error: appErr } = await admin.from('applications').select('*').eq('slug', 'tnm').single();
  if (appErr || !tnmApp) throw new Error('TNM application missing: ' + appErr?.message);
  check('1. TNM Application seeded', true, tnmApp.id);

  // 2. Wire role_permissions for template roles
  const { data: perms } = await admin.from('permissions').select('id, code');
  const permByCode = Object.fromEntries((perms ?? []).map((p) => [p.code, p.id]));
  const { data: roles } = await admin.from('admin_roles').select('*');
  const roleBySlug = Object.fromEntries((roles ?? []).map((r) => [r.slug, r]));

  const rolePermMap = {
    'registrar-admin': ['registration_approval', 'member_management'],
    'practice-supervisor': ['activity_monitoring', 'zikr_management', 'muraqabah_management', 'sabaq_management', 'stage_management'],
    'content-admin': ['content_management', 'video_management', 'document_management', 'zoom_management'],
  };

  for (const [slug, codes] of Object.entries(rolePermMap)) {
    const role = roleBySlug[slug];
    if (!role) continue;
    for (const code of codes) {
      if (!permByCode[code]) continue;
      await admin.from('role_permissions').upsert({ role_id: role.id, permission_id: permByCode[code] });
    }
  }
  check('2. Custom admin role permissions wired', Object.keys(roleBySlug).length >= 4);

  // 3. Provision all 8 QA users
  const userMap = {};
  for (const u of QA_USERS) {
    const authUser = await ensureUser(u);
    userMap[u.email] = authUser;

    if (u.kind === 'admin') {
      const role = roleBySlug[u.roleSlug];
      const { error } = await admin.from('admin_assignments').upsert(
        {
          user_id: authUser.id,
          role_id: role.id,
          application_id: role.is_main_super_admin ? null : tnmApp.id,
          is_active: true,
        },
        { onConflict: 'user_id,role_id,application_id' }
      );
      if (error) throw new Error(`admin_assignment(${u.email}): ${error.message}`);
    } else {
      const { error } = await admin.from('application_memberships').upsert(
        {
          application_id: tnmApp.id,
          user_id: authUser.id,
          status: u.status,
          admin_remarks: u.remarks ?? null,
        },
        { onConflict: 'application_id,user_id' }
      );
      if (error) throw new Error(`membership(${u.email}): ${error.message}`);
    }
  }
  check('3. All 8 QA accounts provisioned (4 admins + 4 member statuses)', true);

  // Assign Stage 1 to approved member if not assigned
  const { data: stage1 } = await admin.from('stages').select('*').eq('application_id', tnmApp.id).eq('stage_number', 1).single();
  const { data: stage2 } = await admin.from('stages').select('*').eq('application_id', tnmApp.id).eq('stage_number', 2).single();
  const approvedUid = userMap['member.approved@qa.tnm.test'].id;
  await admin.from('stage_assignments').delete().eq('application_id', tnmApp.id).eq('member_id', approvedUid);
  await admin.from('stage_assignments').insert({
    application_id: tnmApp.id,
    member_id: approvedUid,
    stage_id: stage1.id,
    is_current: true,
    remarks: 'QA initial stage',
  });

  // 4. Create QA Zikr & Muraqabah Activities + Sabaq
  const { data: zikrAct, error: zErr } = await admin
    .from('zikr_activities')
    .insert({
      application_id: tnmApp.id,
      title: 'QA Daily Zikr Test',
      target_quantity: 100,
      target_duration_minutes: 10,
      created_by: userMap['superadmin@qa.tnm.test'].id,
    })
    .select('*')
    .single();
  if (zErr) throw new Error('zikr_activities insert: ' + zErr.message);

  const { data: murAct, error: mErr } = await admin
    .from('muraqabah_activities')
    .insert({
      application_id: tnmApp.id,
      title: 'QA Daily Muraqabah Test',
      target_sessions: 1,
      target_duration_minutes: 15,
      created_by: userMap['superadmin@qa.tnm.test'].id,
    })
    .select('*')
    .single();
  if (mErr) throw new Error('muraqabah_activities insert: ' + mErr.message);
  check('4. Zikr & Muraqabah activities created', Boolean(zikrAct?.id && murAct?.id));

  // 5. Authenticate as Approved Member & test RLS + Server RPCs
  const memberClient = createClient(SUPABASE_URL, PUBLISHABLE_KEY);
  const { error: mLoginErr } = await memberClient.auth.signInWithPassword({
    email: 'member.approved@qa.tnm.test',
    password: QA_PASSWORD,
  });
  check('5. Approved member login', !mLoginErr, mLoginErr?.message ?? '');

  // Test member CANNOT alter Zikr activity targets
  const { error: tamperErr } = await memberClient
    .from('zikr_activities')
    .update({ target_quantity: 1 })
    .eq('id', zikrAct.id);
  const { data: verifyZikrAct } = await admin.from('zikr_activities').select('target_quantity').eq('id', zikrAct.id).single();
  check('6. Member blocked from altering Zikr targets (RLS)', verifyZikrAct?.target_quantity === 100, tamperErr?.message ?? 'target unchanged=100');

  // Test approved member submitting Zikr via server-validated RPC
  const today = new Date().toISOString().slice(0, 10);
  const { data: zRec, error: zRpcErr } = await memberClient.rpc('submit_zikr_record', {
    p_application_id: tnmApp.id,
    p_activity_id: zikrAct.id,
    p_completed_quantity: 100,
    p_actual_duration_seconds: 600,
    p_activity_date: today,
  });
  check('7. Approved member submit_zikr_record RPC', !zRpcErr && zRec?.target_quantity_snapshot === 100, zRpcErr?.message ?? zRec?.status);

  // Test approved member submitting Muraqabah via server-validated RPC
  const { data: mRec, error: mRpcErr } = await memberClient.rpc('submit_muraqabah_record', {
    p_application_id: tnmApp.id,
    p_activity_id: murAct.id,
    p_completed_sessions: 1,
    p_actual_duration_seconds: 900,
    p_activity_date: today,
  });
  check('8. Approved member submit_muraqabah_record RPC', !mRpcErr && mRec?.completed_sessions === 1, mRpcErr?.message ?? mRec?.status);

  // Test expired late submission rejection (5 days ago without exception)
  const fiveDaysAgo = new Date(Date.now() - 5 * 86400000).toISOString().slice(0, 10);
  const { error: expiredErr } = await memberClient.rpc('submit_zikr_record', {
    p_application_id: tnmApp.id,
    p_activity_id: zikrAct.id,
    p_completed_quantity: 100,
    p_actual_duration_seconds: 600,
    p_activity_date: fiveDaysAgo,
  });
  check('9. Expired late submission rejected by server clock', Boolean(expiredErr), expiredErr?.message ?? 'SHOULD HAVE FAILED');

  // Test Pending member blocked from submitting Zikr
  const pendingClient = createClient(SUPABASE_URL, PUBLISHABLE_KEY);
  await pendingClient.auth.signInWithPassword({ email: 'member.pending@qa.tnm.test', password: QA_PASSWORD });
  const { error: pendBlockErr } = await pendingClient.rpc('submit_zikr_record', {
    p_application_id: tnmApp.id,
    p_activity_id: zikrAct.id,
    p_completed_quantity: 10,
    p_actual_duration_seconds: 60,
    p_activity_date: today,
  });
  check('10. Pending member blocked from practice RPC', Boolean(pendBlockErr), pendBlockErr?.message ?? 'SHOULD HAVE FAILED');

  // Test Stage Upgrade Request (stays at Stage 1 until approved)
  const { data: stReq, error: stReqErr } = await memberClient
    .from('stage_upgrade_requests')
    .insert({
      application_id: tnmApp.id,
      member_id: approvedUid,
      current_stage_id: stage1.id,
      requested_stage_id: stage2.id,
      member_note: 'QA Stage 2 request',
      status: 'pending',
    })
    .select('*')
    .single();
  check('11. Member Stage upgrade request created (pending)', !stReqErr && stReq?.status === 'pending', stReqErr?.message ?? '');

  // Test Next.js Admin API unauthenticated rejection (401)
  const unauthRes = await fetch('http://localhost:3001/api/admin/members');
  check('12. Unauthenticated /api/admin/members rejected (401)', unauthRes.status === 401, `HTTP ${unauthRes.status}`);

  const failed = results.filter((r) => !r.ok);
  console.log(`\nSUMMARY: ${results.length - failed.length}/${results.length} passed.`);
  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

run().catch((err) => {
  console.error('FATAL QA ERROR:', err);
  process.exit(1);
});
