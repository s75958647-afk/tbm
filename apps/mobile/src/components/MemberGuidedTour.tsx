import { useEffect, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TNM_COLORS, type LanguageCode } from '@tnm/shared';

const TOUR_KEY = 'tnm_member_tour_completed_v1';

const MEMBER_STEPS_EN = [
  {
    title: 'Welcome to Your Spiritual Home',
    body: 'Your Home Dashboard displays your current Sabaq, Stage (1–35), today’s Zikr and Muraqabah completion, Daily Wisdom, and upcoming Zoom gatherings.',
  },
  {
    title: 'Daily Zikr Counter',
    body: 'Open the "My Practice" tab to use the digital Zikr counter with haptic feedback. Your progress auto-saves if you leave the app and submits securely to the server.',
  },
  {
    title: 'Muraqabah Session Timer',
    body: 'Switch to the Muraqabah sub-tab to start, pause, or resume your timed session. The timer tracks elapsed time accurately even if your screen locks or the app goes into the background.',
  },
  {
    title: 'Spiritual Learning Library',
    body: 'Visit "Learning" to read Shajrah Tayyibah offline with adjustable text size, watch authorised Bayans, open PDF Books, and share Daily Wisdom.',
  },
  {
    title: 'Zoom Gatherings & Stage Progression',
    body: 'Join scheduled Zoom meetings with one tap under "Meetings", and request Sabaq updates or Stage 1–35 upgrades anytime from your "Profile" tab.',
  },
];

const MEMBER_STEPS_UR = [
  {
    title: 'آپ کے روحانی ڈیش بورڈ میں خوش آمدید',
    body: 'ہوم اسکرین پر آپ اپنا موجودہ سبق، درجہ (1 تا 35)، آج کے ذکر و مراقبہ کی کارکردگی، روزانہ کی حکمت اور زوم اجتماعات دیکھ سکتے ہیں۔',
  },
  {
    title: 'ڈیجیٹل ذکر کاؤنٹر',
    body: 'معمولات ٹیب میں جا کر ذکر کاؤنٹر استعمال کریں۔ آپ کی گنتی خودکار محفوظ ہو جاتی ہے اور مکمل ہونے پر سرور پر جمع ہو جاتی ہے۔',
  },
  {
    title: 'مراقبہ ٹائمر',
    body: 'مراقبہ ٹیب میں سیشن شروع کریں، وقفہ کریں یا جاری رکھیں۔ اسکرین بند ہونے پر بھی وقت درست شمار ہوتا رہتا ہے۔',
  },
  {
    title: 'روحانی لائبریری',
    body: 'تعلیمات ٹیب میں شجرہ طیبہ آف لائن پڑھیں، بیانات سنیں، پی ڈی ایف کتب کھولیں اور روزانہ کی حکمت شیئر کریں۔',
  },
  {
    title: 'زوم اجتماعات اور درجہ ترقی',
    body: 'اجتماعات ٹیب سے ایک کلک میں زوم میٹنگ جوائن کریں اور پروفائل سے سبق یا درجہ تبدیلی کی درخواست بھیجیں۔',
  },
];

export function MemberGuidedTour({
  language,
  forceOpen,
  onClose,
}: {
  language: LanguageCode;
  forceOpen?: boolean;
  onClose?: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (forceOpen) {
      setIdx(0);
      setVisible(true);
      return;
    }
    AsyncStorage.getItem(TOUR_KEY).then((done) => {
      if (!done) setVisible(true);
    });
  }, [forceOpen]);

  const steps = language === 'ur' ? MEMBER_STEPS_UR : MEMBER_STEPS_EN;
  const step = steps[idx];
  const isLast = idx === steps.length - 1;

  async function finish() {
    await AsyncStorage.setItem(TOUR_KEY, 'true');
    setVisible(false);
    onClose?.();
  }

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.stepLabel}>
            Step {idx + 1} / {steps.length}
          </Text>
          <Text style={styles.title}>{step.title}</Text>
          <Text style={styles.body}>{step.body}</Text>

          <View style={styles.dots}>
            {steps.map((_, i) => (
              <View key={i} style={[styles.dot, i === idx && styles.dotActive]} />
            ))}
          </View>

          <View style={styles.actions}>
            <TouchableOpacity onPress={finish} style={styles.skipBtn}>
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => (isLast ? finish() : setIdx(idx + 1))}
              style={styles.nextBtn}
            >
              <Text style={styles.nextText}>{isLast ? 'Get Started' : 'Next'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 27, 12, 0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: TNM_COLORS.warmIvory,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1.5,
    borderColor: TNM_COLORS.royalGold,
  },
  stepLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: TNM_COLORS.royalGold,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  title: { fontSize: 20, fontWeight: '700', color: TNM_COLORS.primaryEmerald, marginBottom: 10 },
  body: { fontSize: 14, color: TNM_COLORS.primaryText, lineHeight: 22, marginBottom: 18 },
  dots: { flexDirection: 'row', gap: 6, marginBottom: 20 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: TNM_COLORS.border },
  dotActive: { width: 22, backgroundColor: TNM_COLORS.primaryEmerald },
  actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  skipBtn: { paddingVertical: 10, paddingHorizontal: 12 },
  skipText: { color: TNM_COLORS.secondaryText, fontWeight: '600', fontSize: 14 },
  nextBtn: {
    backgroundColor: TNM_COLORS.primaryEmerald,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 22,
  },
  nextText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
