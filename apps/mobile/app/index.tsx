import { useEffect, useRef } from 'react';
import { View, Text, Image, Animated, ActivityIndicator, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { TNM_COLORS } from '@tnm/shared';
import { useAuth } from '@/context/AuthContext';

export default function SplashScreenView() {
  const router = useRouter();
  const { session, membership, loading } = useAuth();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 850,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(async () => {
      const seenOnboarding = await AsyncStorage.getItem('tnm_onboarding_done');
      if (!seenOnboarding && !session) {
        router.replace('/onboarding');
        return;
      }
      if (!session) {
        router.replace('/(auth)/login');
        return;
      }
      if (!membership || membership.status !== 'approved') {
        router.replace('/status');
        return;
      }
      router.replace('/(tabs)');
    }, 900);
    return () => clearTimeout(timer);
  }, [loading, session, membership, router]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <View style={styles.logoRing}>
          <Image
            source={require('../assets/images/tnm-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.title}>Taleemat-e-Naqshbandiya</Text>
        <Text style={styles.subtitle}>تعلیماتِ نقشبندیہ مجددیہ</Text>
        <ActivityIndicator size="small" color={TNM_COLORS.royalGold} style={{ marginTop: 28 }} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: TNM_COLORS.primaryEmerald,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  content: { alignItems: 'center' },
  logoRing: {
    width: 156,
    height: 156,
    borderRadius: 78,
    backgroundColor: '#FFFFFF',
    padding: 6,
    borderWidth: 3,
    borderColor: TNM_COLORS.royalGold,
    marginBottom: 24,
    overflow: 'hidden',
  },
  logo: { width: '100%', height: '100%' },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: TNM_COLORS.warmIvory,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: TNM_COLORS.lightGold,
    marginTop: 8,
    textAlign: 'center',
  },
});
