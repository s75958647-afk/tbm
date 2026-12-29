import { View, Text, ScrollView, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { TNM_COLORS } from '@tnm/shared';

export default function PrivacyPolicyScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Privacy Policy & Terms of Use</Text>
        <Text style={styles.updated}>Taleemat-e-Naqshbandiya (TNM) Platform</Text>

        <View style={styles.card}>
          <Text style={styles.heading}>1. Information We Collect</Text>
          <Text style={styles.body}>
            We collect only the information required to manage your spiritual learning membership: full name, email address, mobile number, country, preferred language, and your submitted Zikr, Muraqabah, Sabaq, and Stage progress records.
          </Text>

          <Text style={styles.heading}>2. Data Isolation & Security</Text>
          <Text style={styles.body}>
            Your personal records are protected by PostgreSQL Row Level Security (RLS) and strict application-level isolation. Only you and authorised administrators of your enrolled programme may review your progress.
          </Text>

          <Text style={styles.heading}>3. Account Deletion</Text>
          <Text style={styles.body}>
            You may request permanent account deletion anytime from your Profile screen under "Delete My Account", or by contacting your programme administrator.
          </Text>
        </View>

        <TouchableOpacity style={styles.btn} onPress={() => router.back()}>
          <Text style={styles.btnText}>Back to Profile</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: TNM_COLORS.background },
  content: { padding: 20, gap: 14 },
  title: { fontSize: 22, fontWeight: '700', color: TNM_COLORS.primaryEmerald },
  updated: { fontSize: 12, color: TNM_COLORS.secondaryText },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: TNM_COLORS.border, gap: 10 },
  heading: { fontSize: 15, fontWeight: '700', color: TNM_COLORS.primaryText, marginTop: 6 },
  body: { fontSize: 14, color: TNM_COLORS.secondaryText, lineHeight: 21 },
  btn: { backgroundColor: TNM_COLORS.primaryEmerald, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
