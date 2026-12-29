import { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking, RefreshControl } from 'react-native';
import { TNM_COLORS, t } from '@tnm/shared';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';

export default function MeetingsScreen() {
  const { application, language } = useAuth();
  const [meetings, setMeetings] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!application) return;
    setRefreshing(true);
    const { data } = await supabase
      .from('zoom_meetings')
      .select('*')
      .eq('application_id', application.id)
      .eq('status', 'published')
      .order('start_time', { ascending: true });
    setMeetings(data ?? []);
    setRefreshing(false);
  }, [application]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
    >
      <Text style={styles.heading}>{t(language, 'upcomingMeetings')}</Text>
      {meetings.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.empty}>No Zoom meetings are currently scheduled for you.</Text>
        </View>
      ) : (
        meetings.map((m) => (
          <View key={m.id} style={styles.card}>
            <Text style={styles.title}>{m.title}</Text>
            {m.description ? <Text style={styles.desc}>{m.description}</Text> : null}
            <Text style={styles.meta}>
              {m.meeting_date} · {new Date(m.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({m.duration_minutes} min)
            </Text>
            <TouchableOpacity style={styles.joinBtn} onPress={() => Linking.openURL(m.join_url)}>
              <Text style={styles.joinBtnText}>{t(language, 'joinMeeting')}</Text>
            </TouchableOpacity>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: TNM_COLORS.background },
  content: { padding: 16, gap: 12 },
  heading: { fontSize: 18, fontWeight: '700', color: TNM_COLORS.primaryEmerald },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: TNM_COLORS.border },
  title: { fontSize: 16, fontWeight: '700', color: TNM_COLORS.primaryText },
  desc: { fontSize: 13, color: TNM_COLORS.secondaryText, marginTop: 4, lineHeight: 20 },
  meta: { fontSize: 12, fontWeight: '600', color: TNM_COLORS.primaryEmerald, marginTop: 10 },
  joinBtn: {
    marginTop: 14,
    backgroundColor: TNM_COLORS.primaryEmerald,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  joinBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  empty: { fontSize: 13, color: TNM_COLORS.secondaryText, textAlign: 'center', paddingVertical: 14 },
});
