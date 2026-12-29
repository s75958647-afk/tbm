import { View, Text, Image, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { TNM_COLORS, t } from '@tnm/shared';
import { useAuth } from '@/context/AuthContext';

export default function AccountStatusScreen() {
  const router = useRouter();
  const { membership, language, refresh, signOut } = useAuth();

  const status = membership?.status ?? 'pending';

  const heading =
    status === 'rejected'
      ? t(language, 'rejectedTitle')
      : status === 'suspended'
      ? t(language, 'suspendedTitle')
      : t(language, 'pendingApprovalTitle');

  const body =
    status === 'rejected'
      ? 'Your registration request was not approved at this time.'
      : status === 'suspended'
      ? 'Your account has been suspended by an administrator. Please contact support.'
      : t(language, 'pendingApprovalMessage');

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Image source={require('../assets/images/tnm-logo.png')} style={styles.logo} resizeMode="contain" />
        <Text style={styles.badge}>{status.toUpperCase()}</Text>
        <Text style={styles.title}>{heading}</Text>
        <Text style={styles.body}>{body}</Text>

        {membership?.admin_remarks ? (
          <View style={styles.remarksBox}>
            <Text style={styles.remarksLabel}>Administrator Remarks</Text>
            <Text style={styles.remarksText}>{membership.admin_remarks}</Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={async () => {
            await refresh();
            router.replace('/');
          }}
        >
          <Text style={styles.primaryBtnText}>Check Approval Status</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={async () => {
            await signOut();
            router.replace('/(auth)/login');
          }}
        >
          <Text style={styles.secondaryBtnText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: TNM_COLORS.primaryEmerald, justifyContent: 'center', padding: 20 },
  card: { backgroundColor: TNM_COLORS.warmIvory, borderRadius: 24, padding: 28, alignItems: 'center' },
  logo: { width: 96, height: 96, marginBottom: 16 },
  badge: {
    backgroundColor: TNM_COLORS.softMint,
    color: TNM_COLORS.primaryEmerald,
    fontWeight: '700',
    fontSize: 12,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 12,
  },
  title: { fontSize: 21, fontWeight: '700', color: TNM_COLORS.primaryText, textAlign: 'center', marginBottom: 10 },
  body: { fontSize: 15, color: TNM_COLORS.secondaryText, textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  remarksBox: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: TNM_COLORS.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
  },
  remarksLabel: { fontSize: 11, fontWeight: '700', color: TNM_COLORS.secondaryText, marginBottom: 4 },
  remarksText: { fontSize: 14, color: TNM_COLORS.primaryText },
  primaryBtn: {
    width: '100%',
    backgroundColor: TNM_COLORS.primaryEmerald,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  secondaryBtn: { paddingVertical: 10 },
  secondaryBtnText: { color: TNM_COLORS.primaryEmerald, fontWeight: '600', fontSize: 14 },
});
