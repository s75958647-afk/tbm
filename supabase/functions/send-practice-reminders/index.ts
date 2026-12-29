// Supabase Edge Function: Automated Daily Zikr & Muraqabah Push Reminders
// Schedule via Supabase Cron (e.g., every hour: `0 * * * *`)
// Deploy: `supabase functions deploy send-practice-reminders`

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

Deno.serve(async (req) => {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const today = new Date().toISOString().slice(0, 10);

    // 1. Load active applications and skip any app where today is a configured rest-day holiday
    const { data: apps } = await supabase.from('applications').select('id, name').eq('is_active', true);
    const { data: holidays } = await supabase
      .from('holidays')
      .select('application_id')
      .eq('holiday_date', today)
      .eq('is_rest_day', true);

    const holidayAppIds = new Set((holidays ?? []).map((h) => h.application_id));
    let sentCount = 0;

    for (const app of apps ?? []) {
      if (holidayAppIds.has(app.id)) continue;

      // 2. Fetch approved members with Expo push tokens
      const { data: members } = await supabase
        .from('application_memberships')
        .select('user_id, profiles!application_memberships_user_id_fkey(full_name, push_token, notification_preferences, preferred_language)')
        .eq('application_id', app.id)
        .eq('status', 'approved');

      // 3. Find members who already submitted Zikr today
      const { data: doneToday } = await supabase
        .from('zikr_records')
        .select('member_id')
        .eq('application_id', app.id)
        .eq('activity_date', today);

      const completedSet = new Set((doneToday ?? []).map((r) => r.member_id));

      const messages: Array<Record<string, unknown>> = [];
      const notifRows: Array<Record<string, unknown>> = [];

      for (const m of (members ?? []) as any[]) {
        const profile = m.profiles;
        if (!profile?.push_token || completedSet.has(m.user_id)) continue;
        if (profile.notification_preferences?.zikr_reminders === false) continue;

        const isUrdu = profile.preferred_language === 'ur';
        const title = isUrdu ? `${app.name} — یاددہانی` : `${app.name} — Daily Practice Reminder`;
        const body = isUrdu
          ? 'اپنے آج کے ذکر اور مراقبہ کے معمولات مکمل کرنے کی یاددہانی۔'
          : `Assalamu Alaikum ${profile.full_name}, please remember to complete your daily Zikr & Muraqabah within your scheduled window.`;

        messages.push({ to: profile.push_token, sound: 'default', title, body, data: { screen: '/(tabs)/practice' } });
        notifRows.push({
          application_id: app.id,
          recipient_id: m.user_id,
          notification_type: 'daily_practice_reminder',
          title,
          body,
          sent_at: new Date().toISOString(),
        });
      }

      if (messages.length > 0) {
        await fetch(EXPO_PUSH_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(messages),
        });
        await supabase.from('notifications').insert(notifRows);
        sentCount += messages.length;
      }
    }

    return new Response(JSON.stringify({ ok: true, date: today, remindersSent: sentCount }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Unknown error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
