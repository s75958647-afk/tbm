import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { createClient } = require('../apps/admin/node_modules/@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://nwgxekksyrblnrlqlkml.supabase.co';
const SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

if (!SECRET_KEY) {
  console.error('Missing SUPABASE_SECRET_KEY environment variable.');
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function cleanup() {
  const { data: list } = await admin.auth.admin.listUsers();
  const qaUsers = (list?.users ?? []).filter((u) => u.email?.endsWith('@qa.tnm.test'));

  for (const u of qaUsers) {
    await admin.auth.admin.deleteUser(u.id);
    console.log('Deleted QA user:', u.email);
  }

  await admin.from('zikr_activities').delete().like('title', 'QA %');
  await admin.from('muraqabah_activities').delete().like('title', 'QA %');
  await admin.from('announcements').delete().like('title', 'QA %');
  await admin.from('applications').delete().eq('slug', 'qa-agency-1');
  console.log('QA cleanup complete.');
}

cleanup().catch((err) => {
  console.error(err);
  process.exit(1);
});
