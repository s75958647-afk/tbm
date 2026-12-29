import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { TNM_COLORS, type ApplicationRecord } from '@tnm/shared';
import { supabase } from '@/lib/supabase';

export default function MemberRegisterScreen() {
  const router = useRouter();
  const [apps, setApps] = useState<ApplicationRecord[]>([]);
  const [applicationId, setApplicationId] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mobile, setMobile] = useState('');
  const [country, setCountry] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'ur'>('en');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase
      .from('applications')
      .select('*')
      .eq('is_active', true)
      .then(({ data }) => {
        const list = (data ?? []) as ApplicationRecord[];
        setApps(list);
        if (list[0]) setApplicationId(list[0].id);
      });
  }, []);

  async function handleRegister() {
    if (!fullName || !email || !password || !mobile || !country || !applicationId) {
      Alert.alert('Incomplete Form', 'Please complete all required registration fields.');
      return;
    }

    setLoading(true);
    const { data: authData, error: signUpErr } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    if (signUpErr || !authData.user) {
      setLoading(false);
      Alert.alert('Registration Error', signUpErr?.message ?? 'Unable to create account.');
      return;
    }

    const uid = authData.user.id;
    const { error: profErr } = await supabase.from('profiles').insert({
      id: uid,
      full_name: fullName.trim(),
      email: email.trim(),
      mobile: mobile.trim(),
      country: country.trim(),
      preferred_language: preferredLanguage,
    });

    if (profErr) {
      setLoading(false);
      Alert.alert('Profile Error', profErr.message);
      return;
    }

    const { error: memErr } = await supabase.from('application_memberships').insert({
      application_id: applicationId,
      user_id: uid,
      status: 'pending',
    });

    setLoading(false);
    if (memErr) {
      Alert.alert('Membership Error', memErr.message);
      return;
    }

    Alert.alert(
      'Registration Submitted',
      'Your registration has been submitted and is awaiting approval.',
      [{ text: 'OK', onPress: () => router.replace('/status') }]
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Member Registration</Text>
        <Text style={styles.subtitle}>
          Submit your details to request membership approval from an authorised administrator.
        </Text>

        <View style={styles.card}>
          <Text style={styles.label}>Select Programme *</Text>
          <View style={styles.chipRow}>
            {apps.map((app) => (
              <TouchableOpacity
                key={app.id}
                onPress={() => setApplicationId(app.id)}
                style={[styles.chip, applicationId === app.id && styles.chipActive]}
              >
                <Text style={[styles.chipText, applicationId === app.id && styles.chipTextActive]}>
                  {app.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Full Name *</Text>
          <TextInput style={styles.input} value={fullName} onChangeText={setFullName} placeholder="Your full name" />

          <Text style={styles.label}>Email Address *</Text>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            placeholder="name@example.com"
          />

          <Text style={styles.label}>Password (min 8 chars) *</Text>
          <TextInput style={styles.input} secureTextEntry value={password} onChangeText={setPassword} placeholder="••••••••" />

          <Text style={styles.label}>Mobile Number *</Text>
          <TextInput style={styles.input} keyboardType="phone-pad" value={mobile} onChangeText={setMobile} placeholder="+92 300 0000000" />

          <Text style={styles.label}>Country *</Text>
          <TextInput style={styles.input} value={country} onChangeText={setCountry} placeholder="Country of residence" />

          <Text style={styles.label}>Preferred Language</Text>
          <View style={styles.chipRow}>
            {(['en', 'ur'] as const).map((lang) => (
              <TouchableOpacity
                key={lang}
                onPress={() => setPreferredLanguage(lang)}
                style={[styles.chip, preferredLanguage === lang && styles.chipActive]}
              >
                <Text style={[styles.chipText, preferredLanguage === lang && styles.chipTextActive]}>
                  {lang === 'en' ? 'English' : 'اردو (Urdu)'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={handleRegister} disabled={loading}>
            <Text style={styles.primaryBtnText}>{loading ? 'Submitting...' : 'Submit Registration'}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>Already registered? Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: TNM_COLORS.background },
  scroll: { padding: 20 },
  title: { fontSize: 24, fontWeight: '700', color: TNM_COLORS.primaryEmerald },
  subtitle: { fontSize: 13, color: TNM_COLORS.secondaryText, marginTop: 4, marginBottom: 18 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: TNM_COLORS.border },
  label: { fontSize: 12, fontWeight: '600', color: TNM_COLORS.secondaryText, marginTop: 12, marginBottom: 6 },
  input: {
    backgroundColor: TNM_COLORS.warmIvory,
    borderWidth: 1,
    borderColor: TNM_COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: TNM_COLORS.border, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  chipActive: { backgroundColor: TNM_COLORS.primaryEmerald, borderColor: TNM_COLORS.primaryEmerald },
  chipText: { fontSize: 13, color: TNM_COLORS.primaryText, fontWeight: '600' },
  chipTextActive: { color: '#FFFFFF' },
  primaryBtn: {
    backgroundColor: TNM_COLORS.primaryEmerald,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 22,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  backBtn: { alignItems: 'center', marginTop: 14 },
  backText: { color: TNM_COLORS.primaryEmerald, fontWeight: '600', fontSize: 13 },
});
