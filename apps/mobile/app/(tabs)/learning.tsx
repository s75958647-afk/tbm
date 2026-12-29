import { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Linking,
  Share,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TNM_COLORS, t } from '@tnm/shared';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';

type LibrarySection = 'shajrah' | 'lectures' | 'books' | 'wisdom' | 'announcements';

export default function LearningLibraryScreen() {
  const { application, language } = useAuth();
  const [section, setSection] = useState<LibrarySection>('shajrah');
  const [search, setSearch] = useState('');
  const [fontSize, setFontSize] = useState(15);
  const [shajrah, setShajrah] = useState<any[]>([]);
  const [lectures, setLectures] = useState<any[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [wisdomList, setWisdomList] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [bookmarks, setBookmarks] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem('tnm_library_bookmarks').then((raw) => {
      if (raw) {
        try {
          setBookmarks(JSON.parse(raw));
        } catch {}
      }
    });
  }, []);

  async function toggleBookmark(id: string) {
    const next = bookmarks.includes(id) ? bookmarks.filter((b) => b !== id) : [...bookmarks, id];
    setBookmarks(next);
    await AsyncStorage.setItem('tnm_library_bookmarks', JSON.stringify(next));
  }

  const loadLibrary = useCallback(async () => {
    if (!application) return;
    try {
      const [shRes, lecRes, bkRes, wisRes, annRes] = await Promise.all([
        supabase.from('learning_materials').select('*').eq('application_id', application.id).eq('status', 'published').order('sort_order'),
        supabase.from('lectures').select('*').eq('application_id', application.id).eq('status', 'published').order('published_at', { ascending: false }),
        supabase.from('books').select('*').eq('application_id', application.id).eq('status', 'published').order('created_at', { ascending: false }),
        supabase.from('daily_wisdom').select('*').eq('application_id', application.id).eq('status', 'published').order('wisdom_date', { ascending: false }),
        supabase.from('announcements').select('*').eq('application_id', application.id).eq('status', 'published').order('publish_at', { ascending: false }),
      ]);

      const shData = shRes.data ?? [];
      setShajrah(shData);
      setLectures(lecRes.data ?? []);
      setBooks(bkRes.data ?? []);
      setWisdomList(wisRes.data ?? []);
      setAnnouncements(annRes.data ?? []);
      await AsyncStorage.setItem('tnm_shajrah_offline', JSON.stringify(shData));
    } catch {
      // Offline fallback for Shajrah Tayyibah
      const cached = await AsyncStorage.getItem('tnm_shajrah_offline');
      if (cached) setShajrah(JSON.parse(cached));
    }
  }, [application]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const q = search.trim().toLowerCase();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
        {([
          ['shajrah', t(language, 'shajrah')],
          ['lectures', t(language, 'lectures')],
          ['books', t(language, 'books')],
          ['wisdom', t(language, 'dailyWisdom')],
          ['announcements', t(language, 'announcements')],
        ] as [LibrarySection, string][]).map(([key, label]) => (
          <TouchableOpacity
            key={key}
            onPress={() => setSection(key)}
            style={[styles.tabPill, section === key && styles.tabPillActive]}
          >
            <Text style={[styles.tabText, section === key && styles.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TextInput
        style={styles.searchInput}
        placeholder="Search learning library..."
        value={search}
        onChangeText={setSearch}
      />

      {section === 'shajrah' && (
        <View style={styles.card}>
          <View style={styles.zoomRow}>
            <Text style={styles.cardTitle}>Shajrah Tayyibah (Offline Ready)</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity style={styles.zoomBtn} onPress={() => setFontSize((f) => Math.max(12, f - 2))}>
                <Text style={styles.zoomBtnText}>A-</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.zoomBtn} onPress={() => setFontSize((f) => Math.min(26, f + 2))}>
                <Text style={styles.zoomBtnText}>A+</Text>
              </TouchableOpacity>
            </View>
          </View>
          {shajrah.filter((s) => !q || s.title?.toLowerCase().includes(q)).length === 0 ? (
            <Text style={styles.empty}>Authorised Shajrah content will appear once published by Super Admin.</Text>
          ) : (
            shajrah
              .filter((s) => !q || s.title?.toLowerCase().includes(q))
              .map((item) => (
                <View key={item.id} style={styles.entry}>
                  <Text style={styles.entryTitle}>{language === 'ur' && item.title_ur ? item.title_ur : item.title}</Text>
                  <Text style={[styles.entryBody, { fontSize, lineHeight: fontSize * 1.6 }]}>
                    {item.content_markdown}
                  </Text>
                </View>
              ))
          )}
        </View>
      )}

      {section === 'lectures' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Bayans & Lectures</Text>
          {lectures.filter((l) => !q || l.title?.toLowerCase().includes(q)).length === 0 ? (
            <Text style={styles.empty}>No lectures published yet.</Text>
          ) : (
            lectures
              .filter((l) => !q || l.title?.toLowerCase().includes(q))
              .map((lec) => (
                <View key={lec.id} style={styles.entry}>
                  <Text style={styles.entryTitle}>{lec.title}</Text>
                  <Text style={styles.entryMeta}>
                    {lec.speaker} · {lec.category}{lec.is_class_recording ? ' · Recorded Class' : ''}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                    {lec.video_url ? (
                      <TouchableOpacity style={styles.actionBtn} onPress={() => Linking.openURL(lec.video_url)}>
                        <Text style={styles.actionBtnText}>Watch Video</Text>
                      </TouchableOpacity>
                    ) : null}
                    {lec.audio_url ? (
                      <TouchableOpacity style={styles.outlineBtn} onPress={() => Linking.openURL(lec.audio_url)}>
                        <Text style={styles.outlineBtnText}>Listen / Download Audio</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              ))
          )}
        </View>
      )}

      {section === 'books' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Books (PDF)</Text>
          {books.filter((b) => !q || b.title?.toLowerCase().includes(q)).length === 0 ? (
            <Text style={styles.empty}>No books published yet.</Text>
          ) : (
            books
              .filter((b) => !q || b.title?.toLowerCase().includes(q))
              .map((bk) => (
                <View key={bk.id} style={styles.entry}>
                  <Text style={styles.entryTitle}>{bk.title}</Text>
                  <Text style={styles.entryMeta}>{bk.author || 'Authorised Publication'} · {bk.category}</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity style={styles.actionBtn} onPress={() => Linking.openURL(bk.pdf_url)}>
                      <Text style={styles.actionBtnText}>Open / Download PDF</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.outlineBtn} onPress={() => toggleBookmark(bk.id)}>
                      <Text style={styles.outlineBtnText}>
                        {bookmarks.includes(bk.id) ? 'Bookmarked' : 'Bookmark'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
          )}
        </View>
      )}

      {section === 'wisdom' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Daily Spiritual Wisdom</Text>
          {wisdomList.length === 0 ? (
            <Text style={styles.empty}>No daily wisdom entries published yet.</Text>
          ) : (
            wisdomList.map((w) => (
              <View key={w.id} style={styles.entry}>
                <Text style={styles.entryMeta}>{w.wisdom_date}</Text>
                <Text style={styles.entryBody}>{language === 'ur' && w.body_ur ? w.body_ur : w.body_en}</Text>
                <TouchableOpacity
                  style={styles.outlineBtn}
                  onPress={() => Share.share({ message: `${w.body_en}\n— Taleemat-e-Naqshbandiya` })}
                >
                  <Text style={styles.outlineBtnText}>Share Reminder</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      )}

      {section === 'announcements' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Announcements</Text>
          {announcements.length === 0 ? (
            <Text style={styles.empty}>No announcements published yet.</Text>
          ) : (
            announcements.map((a) => (
              <View key={a.id} style={styles.entry}>
                <Text style={styles.entryTitle}>{language === 'ur' && a.title_ur ? a.title_ur : a.title}</Text>
                <Text style={styles.entryBody}>{language === 'ur' && a.body_ur ? a.body_ur : a.body}</Text>
              </View>
            ))
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: TNM_COLORS.background },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  tabRow: { gap: 8, paddingBottom: 4 },
  tabPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: TNM_COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  tabPillActive: { backgroundColor: TNM_COLORS.primaryEmerald, borderColor: TNM_COLORS.primaryEmerald },
  tabText: { fontSize: 12, fontWeight: '700', color: TNM_COLORS.primaryText },
  tabTextActive: { color: '#FFFFFF' },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: TNM_COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: TNM_COLORS.border },
  cardTitle: { fontSize: 16, fontWeight: '700', color: TNM_COLORS.primaryEmerald, marginBottom: 8 },
  zoomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  zoomBtn: { backgroundColor: TNM_COLORS.softMint, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  zoomBtnText: { fontWeight: '700', color: TNM_COLORS.primaryEmerald },
  entry: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: TNM_COLORS.border },
  entryTitle: { fontSize: 15, fontWeight: '700', color: TNM_COLORS.primaryText },
  entryMeta: { fontSize: 12, color: TNM_COLORS.secondaryText, marginTop: 2, marginBottom: 6 },
  entryBody: { fontSize: 14, color: TNM_COLORS.primaryText, lineHeight: 22, marginTop: 4 },
  actionBtn: { alignSelf: 'flex-start', backgroundColor: TNM_COLORS.primaryEmerald, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, marginTop: 8 },
  actionBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  outlineBtn: { alignSelf: 'flex-start', borderWidth: 1, borderColor: TNM_COLORS.royalGold, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, marginTop: 8 },
  outlineBtnText: { color: TNM_COLORS.primaryText, fontWeight: '600', fontSize: 12 },
  empty: { fontSize: 13, color: TNM_COLORS.secondaryText, paddingVertical: 12 },
});
