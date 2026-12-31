import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  SafeAreaView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { TNM_COLORS } from '@tnm/shared';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

export default function MemberLoginScreen() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email || !password) {
      Alert.alert('Missing Fields', 'Please enter your email and password.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setLoading(false);
      Alert.alert('Login Failed', error.message);
      return;
    }
    await refresh();
    setLoading(false);
    router.replace('/');
  }

  async function handleForgotPassword() {
    if (!email) {
      Alert.alert('Enter Email', 'Please enter your email address first to receive a password reset link.');
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      Alert.alert('Reset Link Sent', 'Please check your email inbox for password reset instructions.');
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.inner}>
        <View style={styles.header}>
          <View style={styles.logoRing}>
            <Image source={require('../../assets/images/tnm-logo.png')} style={styles.logo} resizeMode="contain" />
          </View>
          <Text style={styles.title}>Taleemat-e-Naqshbandiya</Text>
          <Text style={styles.subtitle}>Member Sign In</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="member@example.com"
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            secureTextEntry
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin} disabled={loading}>
            <Text style={styles.primaryBtnText}>{loading ? 'Signing In...' : 'Sign In'}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleForgotPassword} style={styles.linkBtn}>
            <Text style={styles.linkText}>Forgot Password?</Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          <Link href="/(auth)/register" asChild>
            <TouchableOpacity style={styles.outlineBtn}>
              <Text style={styles.outlineBtnText}>New Member Registration</Text>
            </TouchableOpacity>
          </Link>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: TNM_COLORS.primaryEmerald },
  inner: { flex: 1, justifyContent: 'center', padding: 20 },
  header: { alignItems: 'center', marginBottom: 24 },
  logoRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: TNM_COLORS.royalGold,
    padding: 4,
    marginBottom: 12,
  },
  logo: { width: '100%', height: '100%' },
  title: { fontSize: 20, fontWeight: '700', color: TNM_COLORS.warmIvory },
  subtitle: { fontSize: 13, color: TNM_COLORS.lightGold, marginTop: 4 },
  card: { backgroundColor: TNM_COLORS.warmIvory, borderRadius: 24, padding: 22 },
  label: { fontSize: 12, fontWeight: '600', color: TNM_COLORS.secondaryText, marginBottom: 6, marginTop: 10 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: TNM_COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: TNM_COLORS.primaryText,
  },
  primaryBtn: {
    backgroundColor: TNM_COLORS.primaryEmerald,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 20,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  linkBtn: { alignItems: 'center', marginTop: 14 },
  linkText: { color: TNM_COLORS.primaryEmerald, fontSize: 13, fontWeight: '600' },
  divider: { height: 1, backgroundColor: TNM_COLORS.border, marginVertical: 16 },
  outlineBtn: {
    borderWidth: 1.5,
    borderColor: TNM_COLORS.royalGold,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  outlineBtnText: { color: TNM_COLORS.primaryText, fontWeight: '700', fontSize: 14 },
});
