import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  AppState,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import {
  TNM_COLORS,
  t,
  type ZikrActivity,
  type MuraqabahActivity,
  type MemberScheduleRecord,
} from '@tnm/shared';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';

type PracticeTab = 'zikr' | 'muraqabah' | 'history' | 'progress';

const ZIKR_DRAFT_KEY = 'tnm_zikr_draft_v1';
const MURAQABAH_TIMER_KEY = 'tnm_muraqabah_timer_v1';

export default function PracticeScreen() {
  const { profile, application, language } = useAuth();
  const [subTab, setSubTab] = useState<PracticeTab>('zikr');

  // Assigned activities & fixed schedule
  const [zikrActivities, setZikrActivities] = useState<ZikrActivity[]>([]);
  const [selectedZikr, setSelectedZikr] = useState<ZikrActivity | null>(null);
  const [muraqabahActivities, setMuraqabahActivities] = useState<MuraqabahActivity[]>([]);
  const [selectedMuraqabah, setSelectedMuraqabah] = useState<MuraqabahActivity | null>(null);
  const [schedule, setSchedule] = useState<MemberScheduleRecord | null>(null);

  // Digital Zikr Counter state (auto-saved)
  const [count, setCount] = useState(0);
  const [zikrStartedAt, setZikrStartedAt] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Background-safe Muraqabah Timer state
  const [murRunning, setMurRunning] = useState(false);
  const [murElapsedSec, setMurElapsedSec] = useState(0);
  const murStartTimestampRef = useRef<number | null>(null);
  const murAccumulatedRef = useRef<number>(0);

  // History & Progress
  const [zikrHistory, setZikrHistory] = useState<any[]>([]);
  const [murHistory, setMurHistory] = useState<any[]>([]);

  const loadPracticeData = useCallback(async () => {
    if (!profile || !application) return;
    const [zActs, mActs, schedRes, zHist, mHist] = await Promise.all([
      supabase.from('zikr_activities').select('*').eq('application_id', application.id).eq('is_active', true).order('sort_order'),
      supabase.from('muraqabah_activities').select('*').eq('application_id', application.id).eq('is_active', true).order('sort_order'),
      supabase
        .from('member_schedules')
        .select('*')
        .eq('application_id', application.id)
        .or(`user_id.eq.${profile.id},user_id.is.null`)
        .limit(1)
        .maybeSingle(),
      supabase
        .from('zikr_records')
        .select('*')
        .eq('application_id', application.id)
        .eq('member_id', profile.id)
        .order('submitted_at', { ascending: false })
        .limit(30),
      supabase
        .from('muraqabah_records')
        .select('*')
        .eq('application_id', application.id)
        .eq('member_id', profile.id)
        .order('submitted_at', { ascending: false })
        .limit(30),
    ]);

    const zList = (zActs.data ?? []) as ZikrActivity[];
    const mList = (mActs.data ?? []) as MuraqabahActivity[];
    setZikrActivities(zList);
    setSelectedZikr((prev) => prev ?? zList[0] ?? null);
    setMuraqabahActivities(mList);
    setSelectedMuraqabah((prev) => prev ?? mList[0] ?? null);
    setSchedule((schedRes.data as MemberScheduleRecord) ?? null);
    setZikrHistory(zHist.data ?? []);
    setMurHistory(mHist.data ?? []);
  }, [profile, application]);

  useEffect(() => {
    loadPracticeData();
  }, [loadPracticeData]);

  // Restore saved Zikr draft & Muraqabah background timer on mount
  useEffect(() => {
    AsyncStorage.getItem(ZIKR_DRAFT_KEY).then((raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (typeof parsed.count === 'number') setCount(parsed.count);
        if (typeof parsed.startedAt === 'number') setZikrStartedAt(parsed.startedAt);
      } catch {}
    });

    AsyncStorage.getItem(MURAQABAH_TIMER_KEY).then((raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        murAccumulatedRef.current = parsed.accumulated ?? 0;
        if (parsed.running && parsed.startedAt) {
          murStartTimestampRef.current = parsed.startedAt;
          setMurRunning(true);
          const diff = Math.floor((Date.now() - parsed.startedAt) / 1000);
          setMurElapsedSec(murAccumulatedRef.current + Math.max(0, diff));
        } else {
          setMurElapsedSec(murAccumulatedRef.current);
        }
      } catch {}
    });
  }, []);

  // Re-sync Muraqabah timer whenever app returns from background
  useEffect(() => {
    const syncElapsed = () => {
      if (murRunning && murStartTimestampRef.current) {
        const diff = Math.floor((Date.now() - murStartTimestampRef.current) / 1000);
        setMurElapsedSec(murAccumulatedRef.current + Math.max(0, diff));
      }
    };
    const interval = setInterval(syncElapsed, 1000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncElapsed();
    });
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [murRunning]);

  async function incrementZikr() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const next = count + 1;
    const start = zikrStartedAt ?? Date.now();
    setCount(next);
    setZikrStartedAt(start);
    await AsyncStorage.setItem(ZIKR_DRAFT_KEY, JSON.stringify({ count: next, startedAt: start }));

    if (selectedZikr && next === selectedZikr.target_quantity) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  }

  function confirmResetZikr() {
    Alert.alert('Reset Zikr Counter?', 'This will clear your current unsaved count.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: async () => {
          setCount(0);
          setZikrStartedAt(null);
          await AsyncStorage.removeItem(ZIKR_DRAFT_KEY);
        },
      },
    ]);
  }

  async function submitZikr() {
    if (!application || !selectedZikr) return;
    setSubmitting(true);
    const durationSec = zikrStartedAt ? Math.max(1, Math.floor((Date.now() - zikrStartedAt) / 1000)) : 0;
    const today = new Date().toISOString().slice(0, 10);

    const { error } = await supabase.rpc('submit_zikr_record', {
      p_application_id: application.id,
      p_activity_id: selectedZikr.id,
      p_completed_quantity: count,
      p_actual_duration_seconds: durationSec,
      p_activity_date: today,
    });

    setSubmitting(false);
    if (error) {
      Alert.alert('Submission Blocked', error.message);
      return;
    }

    await AsyncStorage.removeItem(ZIKR_DRAFT_KEY);
    setCount(0);
    setZikrStartedAt(null);
    Alert.alert('Alhamdulillah', 'Your Zikr record has been saved securely.');
    loadPracticeData();
  }

  async function startOrResumeMuraqabah() {
    const now = Date.now();
    murStartTimestampRef.current = now;
    setMurRunning(true);
    await AsyncStorage.setItem(
      MURAQABAH_TIMER_KEY,
      JSON.stringify({ running: true, startedAt: now, accumulated: murAccumulatedRef.current })
    );
  }

  async function pauseMuraqabah() {
    if (murStartTimestampRef.current) {
      const diff = Math.floor((Date.now() - murStartTimestampRef.current) / 1000);
      murAccumulatedRef.current += Math.max(0, diff);
      murStartTimestampRef.current = null;
    }
    setMurRunning(false);
    setMurElapsedSec(murAccumulatedRef.current);
    await AsyncStorage.setItem(
      MURAQABAH_TIMER_KEY,
      JSON.stringify({ running: false, startedAt: null, accumulated: murAccumulatedRef.current })
    );
  }

  async function submitMuraqabah() {
    if (!application || !selectedMuraqabah) return;
    await pauseMuraqabah();
    const totalSec = murAccumulatedRef.current;
    if (totalSec < 5) {
      Alert.alert('Session Too Short', 'Please complete your Muraqabah session before submitting.');
      return;
    }

    setSubmitting(true);
    const today = new Date().toISOString().slice(0, 10);
    const { error } = await supabase.rpc('submit_muraqabah_record', {
      p_application_id: application.id,
      p_activity_id: selectedMuraqabah.id,
      p_completed_sessions: 1,
      p_actual_duration_seconds: totalSec,
      p_activity_date: today,
    });
    setSubmitting(false);

    if (error) {
      Alert.alert('Submission Blocked', error.message);
      return;
    }

    murAccumulatedRef.current = 0;
    setMurElapsedSec(0);
    await AsyncStorage.removeItem(MURAQABAH_TIMER_KEY);
    Alert.alert('Alhamdulillah', 'Your Muraqabah session has been recorded.');
    loadPracticeData();
  }

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Fixed Activity Timings Banner */}
      {schedule ? (
        <View style={styles.timingBanner}>
          <Text style={styles.timingTitle}>Assigned Fixed Window ({schedule.timezone})</Text>
          <Text style={styles.timingText}>
            {schedule.daily_start_time.slice(0, 5)} – {schedule.daily_end_time.slice(0, 5)} · Late window:{' '}
            {schedule.allow_late_submission ? `${schedule.late_submission_window_hours}h` : 'Disabled'}
          </Text>
        </View>
      ) : null}

      {/* Sub-Tabs */}
      <View style={styles.tabRow}>
        {(['zikr', 'muraqabah', 'history', 'progress'] as PracticeTab[]).map((tab) => (
          <TouchableOpacity
            key={tab}
            onPress={() => setSubTab(tab)}
            style={[styles.tabPill, subTab === tab && styles.tabPillActive]}
          >
            <Text style={[styles.tabText, subTab === tab && styles.tabTextActive]}>
              {tab === 'zikr'
                ? t(language, 'tabZikr')
                : tab === 'muraqabah'
                ? t(language, 'tabMuraqabah')
                : tab === 'history'
                ? t(language, 'tabHistory')
                : t(language, 'tabProgress')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ZIKR TAB */}
      {subTab === 'zikr' && (
        <View style={styles.card}>
          {zikrActivities.length === 0 ? (
            <Text style={styles.empty}>No Zikr activities assigned yet by your Super Admin.</Text>
          ) : (
            <>
              <View style={styles.chipRow}>
                {zikrActivities.map((act) => (
                  <TouchableOpacity
                    key={act.id}
                    onPress={() => setSelectedZikr(act)}
                    style={[styles.chip, selectedZikr?.id === act.id && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, selectedZikr?.id === act.id && styles.chipTextActive]}>
                      {act.title} ({act.target_quantity})
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {selectedZikr && (
                <View style={styles.counterWrap}>
                  <Text style={styles.targetNote}>
                    Assigned Target (Locked): {selectedZikr.target_quantity.toLocaleString()} · {selectedZikr.target_duration_minutes} min
                  </Text>
                  <Text style={styles.bigNumber}>{count.toLocaleString()}</Text>

                  <TouchableOpacity style={styles.plusBtn} onPress={incrementZikr} activeOpacity={0.8}>
                    <Text style={styles.plusBtnText}>+1</Text>
                  </TouchableOpacity>

                  <View style={styles.actionRow}>
                    <TouchableOpacity style={styles.outlineBtn} onPress={confirmResetZikr}>
                      <Text style={styles.outlineBtnText}>{t(language, 'resetCounter')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.primaryBtn} onPress={submitZikr} disabled={submitting}>
                      <Text style={styles.primaryBtnText}>
                        {submitting ? 'Submitting...' : t(language, 'submitActivity')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </>
          )}
        </View>
      )}

      {/* MURAQABAH TAB */}
      {subTab === 'muraqabah' && (
        <View style={styles.card}>
          {muraqabahActivities.length === 0 ? (
            <Text style={styles.empty}>No Muraqabah sessions assigned yet by your Super Admin.</Text>
          ) : (
            <>
              <Text style={styles.targetNote}>
                {selectedMuraqabah?.title} · Required: {selectedMuraqabah?.target_duration_minutes} min
              </Text>
              <Text style={styles.timerDisplay}>{formatTimer(murElapsedSec)}</Text>

              <View style={styles.actionRow}>
                {murRunning ? (
                  <TouchableOpacity style={styles.goldBtn} onPress={pauseMuraqabah}>
                    <Text style={styles.goldBtnText}>{t(language, 'pauseSession')}</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity style={styles.primaryBtn} onPress={startOrResumeMuraqabah}>
                    <Text style={styles.primaryBtnText}>
                      {murElapsedSec > 0 ? t(language, 'resumeSession') : t(language, 'startSession')}
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.outlineBtn} onPress={submitMuraqabah} disabled={submitting}>
                  <Text style={styles.outlineBtnText}>{t(language, 'completeSession')}</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      )}

      {/* HISTORY TAB */}
      {subTab === 'history' && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Recent Zikr Submissions</Text>
          {zikrHistory.length === 0 ? (
            <Text style={styles.empty}>No Zikr records submitted yet.</Text>
          ) : (
            zikrHistory.map((r) => (
              <View key={r.id} style={styles.histRow}>
                <View>
                  <Text style={styles.histTitle}>{r.activity_name_snapshot}</Text>
                  <Text style={styles.histSub}>
                    {r.activity_date} · {r.completed_quantity}/{r.target_quantity_snapshot}
                  </Text>
                </View>
                <Text style={styles.statusTag}>
                  {r.status} {r.is_late ? '(Late)' : ''}
                </Text>
              </View>
            ))
          )}
        </View>
      )}

      {/* PROGRESS TAB */}
      {subTab === 'progress' && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Overall Practice Summary</Text>
          <Text style={styles.histSub}>Total Zikr Submissions: {zikrHistory.length}</Text>
          <Text style={styles.histSub}>
            Total Zikr Count Recorded:{' '}
            {zikrHistory.reduce((acc, r) => acc + (r.completed_quantity ?? 0), 0).toLocaleString()}
          </Text>
          <Text style={styles.histSub}>Total Muraqabah Sessions: {murHistory.length}</Text>
          <Text style={styles.histSub}>
            Total Muraqabah Minutes:{' '}
            {Math.round(murHistory.reduce((acc, r) => acc + (r.actual_duration_seconds ?? 0), 0) / 60)} min
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: TNM_COLORS.background },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  timingBanner: {
    backgroundColor: TNM_COLORS.softMint,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: TNM_COLORS.primaryEmerald,
  },
  timingTitle: { fontSize: 12, fontWeight: '700', color: TNM_COLORS.primaryEmerald },
  timingText: { fontSize: 12, color: TNM_COLORS.primaryText, marginTop: 2 },
  tabRow: { flexDirection: 'row', gap: 6 },
  tabPill: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: TNM_COLORS.border,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tabPillActive: { backgroundColor: TNM_COLORS.primaryEmerald, borderColor: TNM_COLORS.primaryEmerald },
  tabText: { fontSize: 12, fontWeight: '700', color: TNM_COLORS.primaryText },
  tabTextActive: { color: '#FFFFFF' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: TNM_COLORS.border },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: { borderWidth: 1, borderColor: TNM_COLORS.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  chipActive: { backgroundColor: TNM_COLORS.primaryEmerald, borderColor: TNM_COLORS.primaryEmerald },
  chipText: { fontSize: 12, fontWeight: '600', color: TNM_COLORS.primaryText },
  chipTextActive: { color: '#FFFFFF' },
  counterWrap: { alignItems: 'center', paddingVertical: 10 },
  targetNote: { fontSize: 12, fontWeight: '600', color: TNM_COLORS.secondaryText, textAlign: 'center', marginBottom: 10 },
  bigNumber: { fontSize: 64, fontWeight: '800', color: TNM_COLORS.primaryEmerald, marginVertical: 12 },
  plusBtn: {
    width: 148,
    height: 148,
    borderRadius: 74,
    backgroundColor: TNM_COLORS.primaryEmerald,
    borderWidth: 4,
    borderColor: TNM_COLORS.royalGold,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
  },
  plusBtnText: { fontSize: 40, fontWeight: '800', color: TNM_COLORS.warmIvory },
  timerDisplay: { fontSize: 56, fontWeight: '800', color: TNM_COLORS.primaryEmerald, textAlign: 'center', marginVertical: 24 },
  actionRow: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 10 },
  primaryBtn: { flex: 1, backgroundColor: TNM_COLORS.primaryEmerald, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  goldBtn: { flex: 1, backgroundColor: TNM_COLORS.royalGold, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  goldBtnText: { color: TNM_COLORS.primaryText, fontWeight: '700', fontSize: 14 },
  outlineBtn: { flex: 1, borderWidth: 1, borderColor: TNM_COLORS.border, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  outlineBtnText: { color: TNM_COLORS.primaryText, fontWeight: '700', fontSize: 14 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: TNM_COLORS.primaryText, marginBottom: 12 },
  histRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: TNM_COLORS.border },
  histTitle: { fontSize: 14, fontWeight: '600', color: TNM_COLORS.primaryText },
  histSub: { fontSize: 12, color: TNM_COLORS.secondaryText, marginTop: 3 },
  statusTag: { fontSize: 11, fontWeight: '700', color: TNM_COLORS.primaryEmerald, textTransform: 'capitalize' },
  empty: { fontSize: 13, color: TNM_COLORS.secondaryText, textAlign: 'center', paddingVertical: 16 },
});
