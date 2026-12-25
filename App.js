import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  SafeAreaView,
  Modal,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';

const STORAGE_KEY = '@cleanstreak_data_v1';

const MILESTONES = [
  { hours: 24, title: '24 Hours Clean', desc: 'First full day conquered. Cravings peak and start to fade.' },
  { hours: 72, title: '3 Days Strong', desc: 'Your body and mind begin clearing old habit triggers.' },
  { hours: 168, title: '1 Full Week', desc: '7 days of discipline! Your wallet and focus are already stronger.' },
  { hours: 336, title: '2 Weeks Clean', desc: 'New daily routines are locking into place.' },
  { hours: 720, title: '30 Days Milestone', desc: '1 full month free! Major financial & mental clarity boost.' },
  { hours: 2160, title: '90 Days Rewired', desc: 'Deep habit rewiring complete. You are in full control.' },
  { hours: 8760, title: '1 Year Champion', desc: '365 days of freedom and life-changing savings.' },
];

export default function App() {
  const [loading, setLoading] = useState(true);
  const [habitName, setHabitName] = useState('Sports Betting');
  const [currency, setCurrency] = useState('$');
  const [weeklySpend, setWeeklySpend] = useState('35');
  const [startTime, setStartTime] = useState(null);
  const [now, setNow] = useState(Date.now());

  const [stealthEnabled, setStealthEnabled] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [secretPin, setSecretPin] = useState('1995');
  const [calcDisplay, setCalcDisplay] = useState('0');
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [tempPin, setTempPin] = useState('1995');

  const [panicVisible, setPanicVisible] = useState(false);
  const [panicSeconds, setPanicSeconds] = useState(60);
  const [proModalVisible, setProModalVisible] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [checkIns, setCheckIns] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let panicTimer;
    if (panicVisible && panicSeconds > 0) {
      panicTimer = setInterval(() => setPanicSeconds((s) => s - 1), 1000);
    }
    return () => clearInterval(panicTimer);
  }, [panicVisible, panicSeconds]);

  const loadData = async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setHabitName(parsed.habitName || 'Sports Betting');
        setCurrency(parsed.currency || '$');
        setWeeklySpend(parsed.weeklySpend || '35');
        setStartTime(parsed.startTime || null);
        setStealthEnabled(parsed.stealthEnabled || false);
        setSecretPin(parsed.secretPin || '1995');
        setIsPro(parsed.isPro || false);
        setCheckIns(parsed.checkIns || []);
        if (parsed.stealthEnabled) setIsLocked(true);
      }
    } catch (e) {
      console.log('Load error', e);
    } finally {
      setLoading(false);
    }
  };

  const saveData = async (updates) => {
    try {
      const payload = {
        habitName,
        currency,
        weeklySpend,
        startTime,
        stealthEnabled,
        secretPin,
        isPro,
        checkIns,
        ...updates,
      };
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      console.log('Save error', e);
    }
  };

  const handleStartTracker = () => {
    const cleanSpend = parseFloat(weeklySpend);
    if (!habitName.trim() || isNaN(cleanSpend) || cleanSpend <= 0) {
      Alert.alert('Check Inputs', 'Please enter a habit name and valid weekly spend.');
      return;
    }
    const ts = Date.now();
    setStartTime(ts);
    saveData({ habitName: habitName.trim(), currency, weeklySpend, startTime: ts });
  };

  const handleReset = () => {
    Alert.alert('Reset Timer?', 'Starting fresh is part of the journey. Reset timer to now?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset Now',
        style: 'destructive',
        onPress: () => {
          const ts = Date.now();
          setStartTime(ts);
          saveData({ startTime: ts });
        },
      },
    ]);
  };

  const handleDailyCheckIn = () => {
    const today = new Date().toDateString();
    if (checkIns.includes(today)) {
      Alert.alert('Already Checked In', 'You already logged your win for today!');
      return;
    }
    const updated = [...checkIns, today];
    setCheckIns(updated);
    saveData({ checkIns: updated });
    Alert.alert('Victory Logged!', `Streak: ${updated.length} day(s) strong!`);
  };

  const handleCalcPress = (val) => {
    if (val === 'C') {
      setCalcDisplay('0');
      return;
    }
    if (val === '=') {
      if (calcDisplay === secretPin) {
        setIsLocked(false);
        setCalcDisplay('0');
        return;
      }
      try {
        const sanitized = calcDisplay.replace(/[^0-9+\-*/.]/g, '');
        // eslint-disable-next-line no-eval
        const result = eval(sanitized);
        setCalcDisplay(String(result));
      } catch {
        setCalcDisplay('Error');
      }
      return;
    }
    setCalcDisplay((prev) => (prev === '0' || prev === 'Error' ? val : prev + val));
  };

  const enableStealthMode = () => {
    if (!isPro) {
      setProModalVisible(true);
      return;
    }
    setTempPin(secretPin);
    setPinModalVisible(true);
  };

  const savePinAndLock = () => {
    if (!/^\d{4}$/.test(tempPin)) {
      Alert.alert('4 Digits Required', 'Please enter a 4-digit number PIN (e.g. 1995).');
      return;
    }
    setSecretPin(tempPin);
    setStealthEnabled(true);
    setPinModalVisible(false);
    setIsLocked(true);
    saveData({ secretPin: tempPin, stealthEnabled: true });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.loadingText}>Loading CleanStreak...</Text>
      </SafeAreaView>
    );
  }

  if (isLocked) {
    const buttons = [
      ['7', '8', '9', '/'],
      ['4', '5', '6', '*'],
      ['1', '2', '3', '-'],
      ['C', '0', '=', '+'],
    ];
    return (
      <SafeAreaView style={styles.calcContainer}>
        <StatusBar style="light" />
        <View style={styles.calcDisplayBox}>
          <Text style={styles.calcDisplayText} numberOfLines={1}>
            {calcDisplay}
          </Text>
        </View>
        <View style={styles.calcGrid}>
          {buttons.map((row, rIdx) => (
            <View key={rIdx} style={styles.calcRow}>
              {row.map((btn) => (
                <TouchableOpacity
                  key={btn}
                  style={[styles.calcBtn, btn === '=' && styles.calcEqualsBtn]}
                  onPress={() => handleCalcPress(btn)}
                >
                  <Text style={styles.calcBtnText}>{btn}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>
      </SafeAreaView>
    );
  }

  if (!startTime) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Text style={styles.brandTitle}>CleanStreak</Text>
          <Text style={styles.subtitle}>Private, offline habit &amp; financial recovery tracker.</Text>

          <View style={styles.card}>
            <Text style={styles.label}>What habit are you quitting?</Text>
            <TextInput
              style={styles.input}
              value={habitName}
              onChangeText={setHabitName}
              placeholder="e.g., Sports Betting, Vaping, Alcohol"
              placeholderTextColor="#64748b"
            />

            <Text style={styles.label}>Select Your Currency</Text>
            <View style={styles.currencyRow}>
              {['$', '£', '€', '₦'].map((sym) => (
                <TouchableOpacity
                  key={sym}
                  style={[styles.currencyBtn, currency === sym && styles.currencyBtnActive]}
                  onPress={() => setCurrency(sym)}
                >
                  <Text style={[styles.currencyText, currency === sym && styles.currencyTextActive]}>
                    {sym}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>How much did you spend per week ({currency})?</Text>
            <TextInput
              style={styles.input}
              value={weeklySpend}
              onChangeText={setWeeklySpend}
              keyboardType="numeric"
              placeholder="35"
              placeholderTextColor="#64748b"
            />

            <TouchableOpacity style={styles.primaryBtn} onPress={handleStartTracker}>
              <Text style={styles.primaryBtnText}>Start My Clean Streak</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const elapsedMs = Math.max(0, now - startTime);
  const totalSeconds = Math.floor(elapsedMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const totalHours = elapsedMs / (1000 * 60 * 60);

  const perSecondSpend = (parseFloat(weeklySpend) || 0) / (7 * 24 * 3600);
  const moneySaved = (totalSeconds * perSecondSpend).toFixed(2);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.topBar}>
          <View>
            <Text style={styles.brandTitleSmall}>CleanStreak</Text>
            <Text style={styles.habitBadge}>Quitting: {habitName}</Text>
          </View>
          <TouchableOpacity style={styles.stealthBtn} onPress={enableStealthMode}>
            <Text style={styles.stealthBtnText}>
              {stealthEnabled ? 'Lock Calc' : 'Stealth Mode'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>TIME CLEAN</Text>
          <Text style={styles.heroTimer}>
            {days}d {hours}h {minutes}m {seconds}s
          </Text>
          <View style={styles.divider} />
          <Text style={styles.heroLabel}>MONEY SAVED</Text>
          <Text style={styles.moneySavedText}>
            {currency}
            {moneySaved}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.panicBtn}
          onPress={() => {
            setPanicSeconds(60);
            setPanicVisible(true);
          }}
        >
          <Text style={styles.panicBtnText}>I HAVE A CRAVING (60s Reset)</Text>
        </TouchableOpacity>

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.checkInBtn} onPress={handleDailyCheckIn}>
            <Text style={styles.checkInText}>Daily Win ({checkIns.length})</Text>
          </TouchableOpacity>
          {!isPro && (
            <TouchableOpacity style={styles.proBtn} onPress={() => setProModalVisible(true)}>
              <Text style={styles.proBtnText}>Unlock Pro</Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.sectionTitle}>Recovery Milestones</Text>
        {MILESTONES.map((m, idx) => {
          const unlocked = totalHours >= m.hours;
          const lockedByPro = idx >= 5 && !isPro;
          return (
            <TouchableOpacity
              key={m.title}
              style={[styles.milestoneCard, unlocked && styles.milestoneUnlocked]}
              onPress={() => lockedByPro && setProModalVisible(true)}
            >
              <Text style={styles.milestoneTitle}>
                {lockedByPro ? '[Locked] ' : unlocked ? '[Done] ' : ''}
                {m.title}
              </Text>
              <Text style={styles.milestoneDesc}>
                {lockedByPro ? 'Unlock Pro or watch 1 short ad to view 90-day & 1-year milestones.' : m.desc}
              </Text>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity style={styles.resetLink} onPress={handleReset}>
          <Text style={styles.resetLinkText}>Reset Timer / Change Habit</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={panicVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Breathe. Urges Pass in 60s.</Text>
            <Text style={styles.panicCountdown}>{panicSeconds}s</Text>
            <Text style={styles.modalBody}>
              1. Take a slow 4-second breath in, hold 4s, breathe out 6s.{'\n'}
              2. Drink a full glass of cold water right now.{'\n'}
              3. Remember: You have already saved {currency}
              {moneySaved}!
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setPanicVisible(false)}>
              <Text style={styles.primaryBtnText}>I Feel Stronger Now</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={pinModalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Set 4-Digit Calculator PIN</Text>
            <Text style={styles.modalBody}>
              Your app will disguise itself as a real calculator. Type your 4-digit PIN and press "=" to unlock.
            </Text>
            <TextInput
              style={styles.input}
              value={tempPin}
              onChangeText={setTempPin}
              keyboardType="numeric"
              maxLength={4}
              placeholder="1995"
              placeholderTextColor="#64748b"
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={savePinAndLock}>
              <Text style={styles.primaryBtnText}>Activate Disguise Now</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setPinModalVisible(false)}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={proModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Unlock CleanStreak Pro</Text>
            <Text style={styles.modalBody}>
              • Secret Working Calculator Disguise{'\n'}
              • Full 90-Day &amp; 1-Year Health Milestones{'\n'}
              • Zero Forced Ads Forever
            </Text>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => {
                setIsPro(true);
                saveData({ isPro: true });
                setProModalVisible(false);
                Alert.alert('Pro Unlocked!', 'Connect Google Play Billing before final release.');
              }}
            >
              <Text style={styles.primaryBtnText}>Buy Lifetime Pro — $4.99 Once</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.adBtn}
              onPress={() => {
                setIsPro(true);
                saveData({ isPro: true });
                setProModalVisible(false);
                Alert.alert('Reward Unlocked!', 'Connect AdMob Rewarded Video Unit here.');
              }}
            >
              <Text style={styles.adBtnText}>Watch 15–30s Ad to Unlock Free</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setProModalVisible(false)}>
              <Text style={styles.cancelBtnText}>Maybe Later</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  scrollContent: { padding: 18, paddingBottom: 40 },
  loadingText: { color: '#f8fafc', textAlign: 'center', marginTop: 100, fontSize: 16 },
  brandTitle: { fontSize: 30, fontWeight: 'bold', color: '#38bdf8', marginTop: 20 },
  brandTitleSmall: { fontSize: 22, fontWeight: 'bold', color: '#38bdf8' },
  subtitle: { fontSize: 14, color: '#94a3b8', marginBottom: 20 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, marginTop: 8 },
  habitBadge: { color: '#cbd5e1', fontSize: 13, marginTop: 2 },
  stealthBtn: { backgroundColor: '#1e293b', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: '#334155' },
  stealthBtnText: { color: '#f8fafc', fontSize: 12, fontWeight: '600' },
  card: { backgroundColor: '#1e293b', padding: 18, borderRadius: 12, borderWidth: 1, borderColor: '#334155' },
  label: { color: '#e2e8f0', fontSize: 14, fontWeight: '600', marginBottom: 8, marginTop: 10 },
  input: { backgroundColor: '#0f172a', color: '#f8fafc', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#334155', fontSize: 16, marginBottom: 10 },
  currencyRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  currencyBtn: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#0f172a', alignItems: 'center', borderWidth: 1, borderColor: '#334155' },
  currencyBtnActive: { backgroundColor: '#0284c7', borderColor: '#38bdf8' },
  currencyText: { color: '#94a3b8', fontSize: 18, fontWeight: 'bold' },
  currencyTextActive: { color: '#ffffff' },
  heroCard: { backgroundColor: '#1e293b', padding: 20, borderRadius: 14, alignItems: 'center', borderWidth: 1, borderColor: '#0284c7', marginBottom: 14 },
  heroLabel: { color: '#94a3b8', fontSize: 12, letterSpacing: 1.2, fontWeight: 'bold' },
  heroTimer: { color: '#f8fafc', fontSize: 28, fontWeight: 'bold', marginVertical: 6 },
  divider: { height: 1, backgroundColor: '#334155', width: '100%', marginVertical: 10 },
  moneySavedText: { color: '#4ade80', fontSize: 34, fontWeight: 'bold', marginTop: 4 },
  panicBtn: { backgroundColor: '#dc2626', padding: 15, borderRadius: 12, alignItems: 'center', marginBottom: 12 },
  panicBtnText: { color: '#ffffff', fontSize: 15, fontWeight: 'bold' },
  actionRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  checkInBtn: { flex: 1, backgroundColor: '#059669', padding: 13, borderRadius: 10, alignItems: 'center' },
  checkInText: { color: '#ffffff', fontWeight: 'bold', fontSize: 14 },
  proBtn: { flex: 1, backgroundColor: '#d97706', padding: 13, borderRadius: 10, alignItems: 'center' },
  proBtnText: { color: '#ffffff', fontWeight: 'bold', fontSize: 14 },
  sectionTitle: { color: '#f8fafc', fontSize: 17, fontWeight: 'bold', marginBottom: 10 },
  milestoneCard: { backgroundColor: '#1e293b', padding: 14, borderRadius: 10, marginBottom: 8, borderLeftWidth: 4, borderLeftColor: '#475569' },
  milestoneUnlocked: { borderLeftColor: '#4ade80' },
  milestoneTitle: { color: '#f8fafc', fontSize: 15, fontWeight: 'bold', marginBottom: 3 },
  milestoneDesc: { color: '#94a3b8', fontSize: 13 },
  resetLink: { marginTop: 16, alignItems: 'center' },
  resetLinkText: { color: '#64748b', textDecorationLine: 'underline', fontSize: 13 },
  primaryBtn: { backgroundColor: '#0284c7', padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 8 },
  primaryBtnText: { color: '#ffffff', fontSize: 15, fontWeight: 'bold' },
  adBtn: { backgroundColor: '#1e293b', padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 10, borderWidth: 1, borderColor: '#38bdf8' },
  adBtnText: { color: '#38bdf8', fontSize: 14, fontWeight: 'bold' },
  cancelBtn: { padding: 12, alignItems: 'center', marginTop: 6 },
  cancelBtnText: { color: '#94a3b8', fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#1e293b', padding: 22, borderRadius: 14, borderWidth: 1, borderColor: '#334155' },
  modalTitle: { color: '#f8fafc', fontSize: 20, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
  modalBody: { color: '#cbd5e1', fontSize: 14, lineHeight: 21, marginBottom: 14 },
  panicCountdown: { color: '#38bdf8', fontSize: 48, fontWeight: 'bold', textAlign: 'center', marginVertical: 10 },
  calcContainer: { flex: 1, backgroundColor: '#000000', justifyContent: 'flex-end', padding: 16 },
  calcDisplayBox: { padding: 20, alignItems: 'flex-end', marginBottom: 10 },
  calcDisplayText: { color: '#ffffff', fontSize: 52, fontWeight: '300' },
  calcGrid: { gap: 12, marginBottom: 20 },
  calcRow: { flexDirection: 'row', gap: 12 },
  calcBtn: { flex: 1, height: 72, borderRadius: 36, backgroundColor: '#1e293b', justifyContent: 'center', alignItems: 'center' },
  calcEqualsBtn: { backgroundColor: '#0284c7' },
  calcBtnText: { color: '#ffffff', fontSize: 28, fontWeight: '500' },
});
