import { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { TNM_COLORS, t } from '@tnm/shared';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { MemberGuidedTour } from '@/components/MemberGuidedTour';

export default function ProfileScreen() {
  const router = useRouter();
  const { profile, membership, application, language, setLanguage, signOut } = useAuth();
  const [currentStage, setCurrentStage] = useState<any>(null);
  const [nextStage, setNextStage] = useState<any>(null);
  const [currentSabaq, setCurrentSabaq] = useState<any>(null);
  const [replayTour, setReplayTour] = useState(false);

  const loadProgression = useCallback(async () => {
    if (!profile || !application) return;
    const [stRes, sbRes] = await Promise.all([
      supabase
        .from('stage_assignments')
        .select('stages(*)')
        .eq('application_id', application.id)
        .eq('member_id', profile.id)
        .eq('is_current', true)
        .maybeSingle(),
      supabase
        .from('sabaq_assignments')
        .select('sabaq(*)')
        .eq('application_id', application.id)
        .eq('member_id', profile.id)
        .eq('is_current', true)
        .maybeSingle(),
    ]);

    const st = (stRes.data as any)?.stages ?? null;
    setCurrentStage(st);
    setCurrentSabaq((sbRes.data as any)?.sabaq ?? null);

    if (st && st.stage_number < 35) {
      const { data: nxt } = await supabase
        .from('stages')
        .select('*')
        .eq('application_id', application.id)
        .eq('stage_number', st.stage_number + 1)
        .maybeSingle();
      setNextStage(nxt ?? null);
    }
  }, [profile, application]);

  useEffect(() => {
    loadProgression();
  }, [loadProgression]);

  async function requestStageUpgrade() {
    if (!profile || !application || !nextStage) {
      Alert.alert('Unavailable', 'No next stage is available to request.');
      return;
    }
    const { error } = await supabase.from('stage_upgrade_requests').insert({
      application_id: application.id,
      member_id: profile.id,
      current_stage_id: currentStage?.id ?? null,
      requested_stage_id: nextStage.id,
      member_note: `Requesting upgrade to Stage ${nextStage.stage_number}`,
      status: 'pending',
    });
    if (error) Alert.alert('Request Failed', error.message);
    else Alert.alert('Submitted', `Your request for Stage ${nextStage.stage_number} is awaiting Super Admin approval.`);
  }

  async function requestSabaqChange() {
    if (!profile || !application) return;
    const { error } = await supabase.from('sabaq_change_requests').insert({
      application_id: application.id,
      member_id: profile.id,
      current_sabaq_id: currentSabaq?.id ?? null,
      member_note: 'Member requested Sabaq review / update.',
      status: 'pending',
    });
    if (error) Alert.alert('Request Failed', error.message);
    else Alert.alert('Submitted', 'Your Sabaq change request has been sent to an authorised administrator.');
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.name}>{profile?.full_name}</Text>
        <Text style={styles.sub}>{profile?.member_code} · {profile?.email}</Text>
        <Text style={styles.sub}>{profile?.mobile || 'No mobile'} · {application?.name}</Text>
        <Text style={styles.statusBadge}>Status: {membership?.status?.toUpperCase()}</Text>
      </View>

      {/* Sabaq & Stage Progression */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Sabaq & Stage Progression (1–35)</Text>
        <Text style={styles.rowText}>
          Current Stage: {currentStage ? `Stage ${currentStage.stage_number} (${currentStage.name})` : 'Unassigned'}
        </Text>
        <Text style={styles.rowText}>
          Current Sabaq: {currentSabaq ? `${currentSabaq.code} — ${currentSabaq.title}` : 'Unassigned'}
        </Text>

        <View style={{ gap: 10, marginTop: 14 }}>
          <TouchableOpacity style={styles.primaryBtn} onPress={requestStageUpgrade}>
            <Text style={styles.primaryBtnText}>{t(language, 'requestStageUpgrade')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.outlineBtn} onPress={requestSabaqChange}>
            <Text style={styles.outlineBtnText}>{t(language, 'requestSabaqChange')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Language Selector */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Interface Language</Text>
        <View style={styles.langRow}>
          {(['en', 'ur'] as const).map((lang) => (
            <TouchableOpacity
              key={lang}
              onPress={() => setLanguage(lang)}
              style={[styles.langBtn, language === lang && styles.langBtnActive]}
            >
              <Text style={[styles.langText, language === lang && styles.langTextActive]}>
                {lang === 'en' ? 'English' : 'اردو (Urdu)'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TouchableOpacity
        style={styles.outlineBtn}
        onPress={() => setReplayTour(true)}
      >
        <Text style={styles.outlineBtnText}>Replay Interactive Guided Tour</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.outlineBtn}
        onPress={() => router.push('/privacy')}
      >
        <Text style={styles.outlineBtnText}>Privacy Policy & Terms of Use</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.logoutBtn}
        onPress={() =>
          Alert.alert(
            'Delete Account?',
            'This will deactivate your profile and schedule permanent account deletion. Are you sure?',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete Account',
                style: 'destructive',
                onPress: async () => {
                  if (profile) {
                    await supabase
                      .from('profiles')
                      .update({ is_deleted: true, deleted_at: new Date().toISOString() })
                      .eq('id', profile.id);
                  }
                  await signOut();
                  router.replace('/(auth)/login');
                },
              },
            ]
          )
        }
      >
        <Text style={styles.logoutText}>Delete My Account</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.logoutBtn}
        onPress={async () => {
          await signOut();
          router.replace('/(auth)/login');
        }}
      >
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
      <MemberGuidedTour language={language} forceOpen={replayTour} onClose={() => setReplayTour(false)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: TNM_COLORS.background },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: TNM_COLORS.border },
  name: { fontSize: 20, fontWeight: '700', color: TNM_COLORS.primaryEmerald },
  sub: { fontSize: 13, color: TNM_COLORS.secondaryText, marginTop: 3 },
  statusBadge: {
    alignSelf: 'flex-start',
    marginTop: 10,
    backgroundColor: TNM_COLORS.softMint,
    color: TNM_COLORS.primaryEmerald,
    fontWeight: '700',
    fontSize: 11,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: TNM_COLORS.primaryText, marginBottom: 8 },
  rowText: { fontSize: 14, color: TNM_COLORS.primaryText, marginTop: 4 },
  primaryBtn: { backgroundColor: TNM_COLORS.primaryEmerald, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  outlineBtn: { borderWidth: 1, borderColor: TNM_COLORS.royalGold, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  outlineBtnText: { color: TNM_COLORS.primaryText, fontWeight: '700', fontSize: 14 },
  langRow: { flexDirection: 'row', gap: 10 },
  langBtn: { flex: 1, borderWidth: 1, borderColor: TNM_COLORS.border, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  langBtnActive: { backgroundColor: TNM_COLORS.primaryEmerald, borderColor: TNM_COLORS.primaryEmerald },
  langText: { fontWeight: '700', color: TNM_COLORS.primaryText },
  langTextActive: { color: '#FFFFFF' },
  logoutBtn: { backgroundColor: '#FEF3F2', borderRadius: 14, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: '#FECDCA' },
  logoutText: { color: '#B42318', fontWeight: '700', fontSize: 14 },
});
