import { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  Linking,
} from 'react-native';
import { TNM_COLORS, t } from '@tnm/shared';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { MemberGuidedTour } from '@/components/MemberGuidedTour';

export default function MemberHomeDashboard() {
  const { profile, application, language } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [stageName, setStageName] = useState('Not assigned');
  const [sabaqTitle, setSabaqTitle] = useState('Not assigned');
  const [zikrCompleted, setZikrCompleted] = useState(0);
  const [zikrTarget, setZikrTarget] = useState(0);
  const [muraqabahMinutes, setMuraqabahMinutes] = useState(0);
  const [muraqabahTarget, setMuraqabahTarget] = useState(0);
  const [weeklyDays, setWeeklyDays] = useState(0);
  const [wisdom, setWisdom] = useState<any>(null);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [meetings, setMeetings] = useState<any[]>([]);

  const loadDashboard = useCallback(async () => {
    if (!profile || !application) return;
    setRefreshing(true);
    const today = new Date().toISOString().slice(0, 10);
    const weekAgo = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);

    const [
      stageRes,
      sabaqRes,
      zikrActsRes,
      zikrRecsRes,
      murActsRes,
      murRecsRes,
      weekZikrRes,
      wisdomRes,
      annRes,
      meetRes,
    ] = await Promise.all([
      supabase
        .from('stage_assignments')
        .select('stages(stage_number, name)')
        .eq('application_id', application.id)
        .eq('member_id', profile.id)
        .eq('is_current', true)
        .maybeSingle(),
      supabase
        .from('sabaq_assignments')
        .select('sabaq(code, title)')
        .eq('application_id', application.id)
        .eq('member_id', profile.id)
        .eq('is_current', true)
        .maybeSingle(),
      supabase
        .from('zikr_activities')
        .select('target_quantity')
        .eq('application_id', application.id)
        .eq('is_active', true),
      supabase
        .from('zikr_records')
        .select('completed_quantity')
        .eq('application_id', application.id)
        .eq('member_id', profile.id)
        .eq('activity_date', today),
      supabase
        .from('muraqabah_activities')
        .select('target_duration_minutes, target_sessions')
        .eq('application_id', application.id)
        .eq('is_active', true),
      supabase
        .from('muraqabah_records')
        .select('actual_duration_seconds')
        .eq('application_id', application.id)
        .eq('member_id', profile.id)
        .eq('activity_date', today),
      supabase
        .from('zikr_records')
        .select('activity_date')
        .eq('application_id', application.id)
        .eq('member_id', profile.id)
        .gte('activity_date', weekAgo),
      supabase
        .from('daily_wisdom')
        .select('*')
        .eq('application_id', application.id)
        .eq('status', 'published')
        .order('wisdom_date', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('announcements')
        .select('*')
        .eq('application_id', application.id)
        .eq('status', 'published')
        .order('publish_at', { ascending: false })
        .limit(3),
      supabase
        .from('zoom_meetings')
        .select('*')
        .eq('application_id', application.id)
        .eq('status', 'published')
        .gte('meeting_date', today)
        .order('start_time', { ascending: true })
        .limit(3),
    ]);

    const st = (stageRes.data as any)?.stages;
    setStageName(st ? `Stage ${st.stage_number} — ${st.name}` : 'Awaiting assignment');
    const sb = (sabaqRes.data as any)?.sabaq;
    setSabaqTitle(sb ? `${sb.code}: ${sb.title}` : 'Awaiting assignment');

    setZikrTarget((zikrActsRes.data ?? []).reduce((acc, a) => acc + (a.target_quantity ?? 0), 0));
    setZikrCompleted((zikrRecsRes.data ?? []).reduce((acc, r) => acc + (r.completed_quantity ?? 0), 0));

    setMuraqabahTarget(
      (murActsRes.data ?? []).reduce((acc, a) => acc + (a.target_duration_minutes ?? 0) * (a.target_sessions ?? 1), 0)
    );
    setMuraqabahMinutes(
      Math.round((murRecsRes.data ?? []).reduce((acc, r) => acc + (r.actual_duration_seconds ?? 0), 0) / 60)
    );

    const uniqueDays = new Set((weekZikrRes.data ?? []).map((r) => r.activity_date));
    setWeeklyDays(uniqueDays.size);

    setWisdom(wisdomRes.data ?? null);
    setAnnouncements(annRes.data ?? []);
    setMeetings(meetRes.data ?? []);
    setRefreshing(false);
  }, [profile, application]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const zikrPct = zikrTarget > 0 ? Math.min(100, Math.round((zikrCompleted / zikrTarget) * 100)) : 0;
  const murPct = muraqabahTarget > 0 ? Math.min(100, Math.round((muraqabahMinutes / muraqabahTarget) * 100)) : 0;
  const dailyPct =
    zikrTarget > 0 && muraqabahTarget > 0
      ? Math.round((zikrPct + murPct) / 2)
      : zikrTarget > 0
      ? zikrPct
      : murPct;

  return (
    <>
    <MemberGuidedTour language={language} />
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadDashboard} />}
    >
      {/* Greeting Header */}
      <View style={styles.heroCard}>
        <Text style={styles.greeting}>
          {t(language, 'greeting')}, {profile?.full_name ?? 'Member'}
        </Text>
        <Text style={styles.dateText}>{new Date().toDateString()}</Text>
        <View style={styles.metaRow}>
          <View style={styles.metaPill}>
            <Text style={styles.metaLabel}>{t(language, 'currentStage')}</Text>
            <Text style={styles.metaValue}>{stageName}</Text>
          </View>
          <View style={styles.metaPill}>
            <Text style={styles.metaLabel}>{t(language, 'currentSabaq')}</Text>
            <Text style={styles.metaValue}>{sabaqTitle}</Text>
          </View>
        </View>
      </View>

      {/* Today's Spiritual Progress */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>{t(language, 'todaysProgress')}</Text>
          <Text style={styles.pctBadge}>{dailyPct}%</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${dailyPct}%` }]} />
        </View>
        <View style={styles.statGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Zikr</Text>
            <Text style={styles.statValue}>
              {zikrCompleted.toLocaleString()} / {zikrTarget.toLocaleString()}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Muraqabah</Text>
            <Text style={styles.statValue}>
              {muraqabahMinutes} / {muraqabahTarget} min
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Weekly Consistency</Text>
            <Text style={styles.statValue}>{weeklyDays} / 7 days</Text>
          </View>
        </View>
      </View>

      {/* Daily Spiritual Wisdom */}
      {wisdom ? (
        <View style={[styles.card, styles.wisdomCard]}>
          <Text style={styles.wisdomLabel}>{t(language, 'dailyWisdom')}</Text>
          <Text style={styles.wisdomBody}>
            {language === 'ur' && wisdom.body_ur ? wisdom.body_ur : wisdom.body_en}
          </Text>
          {wisdom.source_reference ? (
            <Text style={styles.wisdomSource}>— {wisdom.source_reference}</Text>
          ) : null}
        </View>
      ) : null}

      {/* Upcoming Zoom Meetings */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t(language, 'upcomingMeetings')}</Text>
        {meetings.length === 0 ? (
          <Text style={styles.emptyText}>No upcoming Zoom meetings scheduled.</Text>
        ) : (
          meetings.map((m) => (
            <View key={m.id} style={styles.meetingRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{m.title}</Text>
                <Text style={styles.itemSub}>
                  {m.meeting_date} · {new Date(m.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
              <TouchableOpacity style={styles.joinBtn} onPress={() => Linking.openURL(m.join_url)}>
                <Text style={styles.joinBtnText}>{t(language, 'joinMeeting')}</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>

      {/* Latest Announcements */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t(language, 'announcements')}</Text>
        {announcements.length === 0 ? (
          <Text style={styles.emptyText}>No announcements published yet.</Text>
        ) : (
          announcements.map((a) => (
            <View key={a.id} style={styles.annItem}>
              <Text style={styles.itemTitle}>{language === 'ur' && a.title_ur ? a.title_ur : a.title}</Text>
              <Text style={styles.itemSub}>{language === 'ur' && a.body_ur ? a.body_ur : a.body}</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: TNM_COLORS.background },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  heroCard: {
    backgroundColor: TNM_COLORS.primaryEmerald,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: TNM_COLORS.royalGold,
  },
  greeting: { fontSize: 20, fontWeight: '700', color: TNM_COLORS.warmIvory },
  dateText: { fontSize: 12, color: TNM_COLORS.lightGold, marginTop: 4, marginBottom: 14 },
  metaRow: { flexDirection: 'row', gap: 10 },
  metaPill: { flex: 1, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 14, padding: 10 },
  metaLabel: { fontSize: 10, color: TNM_COLORS.lightGold, textTransform: 'uppercase' },
  metaValue: { fontSize: 13, fontWeight: '700', color: '#FFFFFF', marginTop: 2 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: TNM_COLORS.border,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: TNM_COLORS.primaryText, marginBottom: 10 },
  pctBadge: { fontSize: 16, fontWeight: '800', color: TNM_COLORS.primaryEmerald },
  progressTrack: { height: 10, backgroundColor: TNM_COLORS.softMint, borderRadius: 999, overflow: 'hidden', marginBottom: 14 },
  progressFill: { height: '100%', backgroundColor: TNM_COLORS.primaryEmerald, borderRadius: 999 },
  statGrid: { flexDirection: 'row', gap: 8 },
  statBox: { flex: 1, backgroundColor: TNM_COLORS.warmIvory, borderRadius: 12, padding: 10, borderWidth: 1, borderColor: TNM_COLORS.border },
  statLabel: { fontSize: 11, color: TNM_COLORS.secondaryText },
  statValue: { fontSize: 13, fontWeight: '700', color: TNM_COLORS.primaryText, marginTop: 4 },
  wisdomCard: { backgroundColor: TNM_COLORS.warmIvory, borderColor: TNM_COLORS.royalGold },
  wisdomLabel: { fontSize: 11, fontWeight: '700', color: TNM_COLORS.royalGold, textTransform: 'uppercase', marginBottom: 6 },
  wisdomBody: { fontSize: 15, color: TNM_COLORS.primaryText, lineHeight: 23 },
  wisdomSource: { fontSize: 12, color: TNM_COLORS.secondaryText, marginTop: 8, fontStyle: 'italic' },
  meetingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: TNM_COLORS.border },
  itemTitle: { fontSize: 14, fontWeight: '700', color: TNM_COLORS.primaryText },
  itemSub: { fontSize: 12, color: TNM_COLORS.secondaryText, marginTop: 2 },
  joinBtn: { backgroundColor: TNM_COLORS.royalGold, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  joinBtnText: { color: TNM_COLORS.primaryText, fontWeight: '700', fontSize: 12 },
  annItem: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: TNM_COLORS.border },
  emptyText: { fontSize: 13, color: TNM_COLORS.secondaryText },
});
