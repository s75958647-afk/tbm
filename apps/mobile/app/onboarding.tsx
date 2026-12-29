import { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { TNM_COLORS } from '@tnm/shared';

const SLIDES = [
  {
    title: 'Welcome to Taleemat-e-Naqshbandiya',
    subtitle: 'A peaceful sanctuary for daily spiritual discipline, remembrance, and guided Naqshbandi learning.',
  },
  {
    title: 'Daily Zikr & Muraqabah',
    subtitle: 'Develop lasting consistency with your digital Zikr counter, background-safe Muraqabah timer, and scheduled reminders.',
  },
  {
    title: 'Sabaq, Stages & Learning Library',
    subtitle: 'Follow your authorised Sabaq, progress through Stages 1–35, read Shajrah Tayyibah, and join live Zoom gatherings.',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const [index, setIndex] = useState(0);

  async function finish() {
    await AsyncStorage.setItem('tnm_onboarding_done', 'true');
    router.replace('/(auth)/login');
  }

  const slide = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topRow}>
        <TouchableOpacity onPress={finish}>
          <Text style={styles.skip}>Skip</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.center}>
        <View style={styles.logoFrame}>
          <Image
            source={require('../assets/images/tnm-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.subtitle}>{slide.subtitle}</Text>

        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => (isLast ? finish() : setIndex(index + 1))}
        >
          <Text style={styles.primaryBtnText}>{isLast ? 'Get Started' : 'Next'}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: TNM_COLORS.warmIvory, padding: 24, justifyContent: 'space-between' },
  topRow: { alignItems: 'flex-end', paddingTop: 8 },
  skip: { color: TNM_COLORS.primaryEmerald, fontWeight: '600', fontSize: 15 },
  center: { alignItems: 'center', paddingHorizontal: 12 },
  logoFrame: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: TNM_COLORS.royalGold,
    padding: 5,
    marginBottom: 32,
  },
  logo: { width: '100%', height: '100%' },
  title: { fontSize: 24, fontWeight: '700', color: TNM_COLORS.primaryEmerald, textAlign: 'center', marginBottom: 14 },
  subtitle: { fontSize: 15, color: TNM_COLORS.secondaryText, textAlign: 'center', lineHeight: 23 },
  dots: { flexDirection: 'row', gap: 8, marginTop: 32 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: TNM_COLORS.border },
  dotActive: { width: 24, backgroundColor: TNM_COLORS.royalGold },
  footer: { paddingBottom: 12 },
  primaryBtn: {
    backgroundColor: TNM_COLORS.primaryEmerald,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
