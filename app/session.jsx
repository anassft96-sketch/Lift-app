import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Animated,
  Modal,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Svg, { Circle } from 'react-native-svg';
import { loadData, saveData, getToday } from '../utils/storage';
import { getLevelInfo } from '../utils/xp';
import { PROGRAM } from '../constants/program';
import XPBar from '../components/XPBar';

const TIMER_DEFAULT = 90;
const CIRCUMFERENCE = 2 * Math.PI * 80;

export default function SessionScreen() {
  const { day } = useLocalSearchParams();
  const router = useRouter();
  const program = PROGRAM[day] || PROGRAM['Jour 1'];
  const exercises = program.exercises;

  // Session data
  const [sets, setSets] = useState({});
  const [xp, setXp] = useState(0);
  const [prevSets, setPrevSets] = useState({});

  // UI state
  const [focusMode, setFocusMode] = useState(false);
  const [focusIdx, setFocusIdx] = useState(0);
  const [showTimer, setShowTimer] = useState(false);
  const [timerTime, setTimerTime] = useState(TIMER_DEFAULT);
  const timerTotalRef = useRef(TIMER_DEFAULT);
  const timerRef = useRef(null);

  // Level up
  const [levelUpInfo, setLevelUpInfo] = useState(null);

  // Animations
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const flashOpacity = useRef(new Animated.Value(0)).current;
  const flashScale = useRef(new Animated.Value(0.7)).current;

  // Load initial data
  useEffect(() => {
    (async () => {
      const data = await loadData();
      setXp(data.xp);
      const today = getToday();

      // Resume today's session if it exists
      const todaySession = data.history?.[today]?.[day];
      if (todaySession?.sets) {
        setSets(todaySession.sets);
      }

      // Find last session of same day (not today) for pre-fill
      const pastSessions = Object.entries(data.history || {})
        .filter(([date, days]) => days[day] && date !== today)
        .map(([date, days]) => ({ date, ...days[day] }))
        .sort((a, b) => new Date(b.date) - new Date(a.date));
      if (pastSessions.length > 0) {
        setPrevSets(pastSessions[0].sets || {});
      }
    })();

    // Pulse animation for "next" exercise
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.65, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [day]);

  // Timer logic
  useEffect(() => {
    if (showTimer) {
      timerRef.current = setInterval(() => {
        setTimerTime((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setTimeout(() => setShowTimer(false), 800);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
      setTimerTime(TIMER_DEFAULT);
      timerTotalRef.current = TIMER_DEFAULT;
    }
    return () => clearInterval(timerRef.current);
  }, [showTimer]);

  // ── Computed ──────────────────────────────────────────────────────────────
  const totalSets = exercises.reduce((acc, ex) => acc + ex.sets, 0);
  const doneSets = Object.values(sets).filter((s) => s.done).length;

  function getExerciseStatus(ei) {
    const ex = exercises[ei];
    const exKeys = Array.from({ length: ex.sets }, (_, si) => `${ei}-${si}`);
    const allDone = exKeys.every((k) => sets[k]?.done);
    if (allDone) return 'done';

    for (let p = 0; p < ei; p++) {
      const pex = exercises[p];
      const prevAllDone = Array.from({ length: pex.sets }, (_, si) => `${p}-${si}`).every(
        (k) => sets[k]?.done
      );
      if (!prevAllDone) return 'waiting';
    }
    return 'next';
  }

  // ── Actions ───────────────────────────────────────────────────────────────
  function triggerFlash() {
    flashOpacity.setValue(1);
    flashScale.setValue(0.6);
    Animated.parallel([
      Animated.spring(flashScale, { toValue: 1, tension: 200, friction: 7, useNativeDriver: true }),
      Animated.sequence([
        Animated.delay(350),
        Animated.timing(flashOpacity, { toValue: 0, duration: 350, useNativeDriver: true }),
      ]),
    ]).start();
  }

  async function persistSets(newSets, newXp) {
    const data = await loadData();
    const today = getToday();
    await saveData({
      ...data,
      xp: newXp,
      history: {
        ...data.history,
        [today]: {
          ...(data.history[today] || {}),
          [day]: { date: today, day, sets: newSets },
        },
      },
    });
  }

  async function toggleSet(ei, si) {
    const key = `${ei}-${si}`;
    const cur = sets[key];
    const wasDone = cur?.done || false;
    const newDone = !wasDone;

    // Auto-fill from previous session if user didn't type anything
    const weight = cur?.weight ?? prevSets[key]?.weight ?? '';
    const reps = cur?.reps ?? prevSets[key]?.reps ?? '';

    const newSets = { ...sets, [key]: { weight, reps, done: newDone } };
    setSets(newSets);

    const oldLevel = getLevelInfo(xp).current.level;
    const newXp = Math.max(0, xp + (newDone ? 10 : -10));
    const newLevel = getLevelInfo(newXp).current.level;
    setXp(newXp);

    if (newLevel > oldLevel) setLevelUpInfo(getLevelInfo(newXp).current);

    if (newDone) {
      triggerFlash();
      setShowTimer(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    await persistSets(newSets, newXp);
  }

  async function updateSetField(ei, si, field, value) {
    const key = `${ei}-${si}`;
    const newSets = {
      ...sets,
      [key]: { done: false, ...(sets[key] || {}), [field]: value },
    };
    setSets(newSets);
    await persistSets(newSets, xp);
  }

  async function handleTerminate() {
    const data = await loadData();
    const newXp = xp + 50;
    await saveData({ ...data, xp: newXp });
    router.replace({ pathname: '/done', params: { day } });
  }

  // ── Render helpers ────────────────────────────────────────────────────────
  function renderSetRow(ei, si, compact = false) {
    const key = `${ei}-${si}`;
    const setData = sets[key];
    const prev = prevSets[key];
    const isDone = setData?.done || false;
    const hasWeight = !!(setData?.weight);
    const hasReps = !!(setData?.reps);
    const showPrevBorder = !hasWeight && !hasReps && (prev?.weight || prev?.reps);

    return (
      <View key={si} style={styles.setRow}>
        <Text style={[styles.setLabel, isDone && { color: '#4ade80' }]}>S{si + 1}</Text>

        <TextInput
          style={[styles.setInput, showPrevBorder && styles.setInputPrev, isDone && styles.setInputDone]}
          value={setData?.weight || ''}
          onChangeText={(v) => updateSetField(ei, si, 'weight', v)}
          placeholder={prev?.weight ? String(prev.weight) : 'kg'}
          placeholderTextColor="#2a2a2a"
          keyboardType="numeric"
          returnKeyType="next"
          editable={!isDone}
        />

        <TextInput
          style={[styles.setInput, showPrevBorder && styles.setInputPrev, isDone && styles.setInputDone]}
          value={setData?.reps || ''}
          onChangeText={(v) => updateSetField(ei, si, 'reps', v)}
          placeholder={prev?.reps ? String(prev.reps) : 'reps'}
          placeholderTextColor="#2a2a2a"
          keyboardType="numeric"
          returnKeyType="done"
          editable={!isDone}
        />

        <TouchableOpacity
          style={[styles.checkBtn, isDone && { backgroundColor: '#4ade80' }]}
          onPress={() => toggleSet(ei, si)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={[styles.checkBtnText, isDone && { color: '#000' }]}>
            {isDone ? '✓' : '○'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  function renderExerciseCard(ex, ei) {
    const status = getExerciseStatus(ei);

    return (
      <Animated.View
        key={ei}
        style={[
          styles.exCard,
          status === 'done' && { borderColor: '#4ade8033', borderWidth: 1, opacity: 0.55 },
          status === 'next' && { borderColor: program.color, borderWidth: 2 },
          status === 'next' && { opacity: pulseAnim },
        ]}
      >
        {status === 'next' && (
          <Text style={[styles.nowLabel, { color: program.color }]}>→ MAINTENANT</Text>
        )}

        <View style={styles.exHeader}>
          <Text style={[styles.exName, status === 'done' && styles.exNameDone]}>
            {ex.name}
          </Text>
          {status === 'done' && <Text style={styles.exDoneEmoji}>💪</Text>}
        </View>

        <Text style={styles.exMeta}>
          {ex.sets} séries × {ex.reps}
        </Text>

        <View style={styles.setsContainer}>
          {Array.from({ length: ex.sets }, (_, si) => renderSetRow(ei, si))}
        </View>
      </Animated.View>
    );
  }

  // ── Focus mode current exercise ───────────────────────────────────────────
  const focusEx = exercises[focusIdx];
  const focusStatus = getExerciseStatus(focusIdx);
  const timerProgress = timerTime / timerTotalRef.current;
  const timerOffset = CIRCUMFERENCE * (1 - timerProgress);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* Sticky header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={styles.backBtn}
        >
          <Text style={styles.backBtnText}>←</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>
            {program.emoji} {program.label}
          </Text>
          <Text style={styles.headerSub}>
            {doneSets}/{totalSets} séries
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.focusToggle, focusMode && { backgroundColor: program.color }]}
          onPress={() => setFocusMode((f) => !f)}
        >
          <Text style={[styles.focusToggleText, focusMode && { color: '#000' }]}>
            FOCUS
          </Text>
        </TouchableOpacity>
      </View>

      {/* Global progress bar */}
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${(doneSets / totalSets) * 100}%`,
              backgroundColor: program.color,
            },
          ]}
        />
      </View>

      {/* XP Bar */}
      <XPBar xp={xp} />

      {/* ── FOCUS MODE ── */}
      {focusMode ? (
        <View style={styles.focusWrap}>
          {/* Segment progress */}
          <View style={styles.segments}>
            {exercises.map((_, i) => {
              const st = getExerciseStatus(i);
              return (
                <View
                  key={i}
                  style={[
                    styles.segment,
                    st === 'done' && { backgroundColor: '#4ade80' },
                    i === focusIdx && st !== 'done' && { backgroundColor: program.color },
                    st === 'waiting' && i !== focusIdx && { backgroundColor: '#1e1e1e' },
                  ]}
                />
              );
            })}
          </View>

          <Text style={styles.focusCounter}>
            EXERCICE {focusIdx + 1}/{exercises.length}
          </Text>

          <ScrollView
            style={styles.focusScroll}
            contentContainerStyle={styles.focusContent}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.focusExName}>{focusEx.name}</Text>
            <Text style={styles.focusExMeta}>
              {focusEx.sets} séries × {focusEx.reps}
            </Text>

            <View style={styles.setsContainer}>
              {Array.from({ length: focusEx.sets }, (_, si) =>
                renderSetRow(focusIdx, si)
              )}
            </View>

            {focusStatus === 'done' && (
              <View style={styles.focusDoneBlock}>
                <Text style={styles.focusDoneText}>EXERCICE TERMINÉ 💪</Text>
              </View>
            )}
          </ScrollView>

          {/* Focus mode bottom button */}
          {focusIdx < exercises.length - 1 ? (
            <TouchableOpacity
              style={[styles.bottomBtn, { backgroundColor: program.color }]}
              onPress={() => setFocusIdx((i) => Math.min(i + 1, exercises.length - 1))}
            >
              <Text style={styles.bottomBtnText}>EXERCICE SUIVANT →</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.bottomBtn, { backgroundColor: '#4ade80' }]}
              onPress={handleTerminate}
            >
              <Text style={[styles.bottomBtnText, { color: '#000' }]}>
                TERMINER · +50 XP BONUS
              </Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        /* ── LIST MODE ── */
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={0}
        >
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {exercises.map((ex, ei) => renderExerciseCard(ex, ei))}
          </ScrollView>

          <TouchableOpacity
            style={styles.terminateBtn}
            onPress={handleTerminate}
          >
            <Text style={styles.terminateBtnText}>TERMINER · +50 XP BONUS</Text>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      )}

      {/* ── REST TIMER MODAL ── */}
      <Modal
        visible={showTimer}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowTimer(false)}
      >
        <View style={styles.timerOverlay}>
          <View style={styles.timerBox}>
            <Text style={styles.timerTitle}>RÉCUPÉRATION</Text>

            <View style={styles.timerCircleWrap}>
              <Svg width={200} height={200}>
                <Circle
                  cx={100}
                  cy={100}
                  r={80}
                  stroke="#1e1e1e"
                  strokeWidth={8}
                  fill="transparent"
                />
                <Circle
                  cx={100}
                  cy={100}
                  r={80}
                  stroke={program.color}
                  strokeWidth={8}
                  fill="transparent"
                  strokeDasharray={CIRCUMFERENCE}
                  strokeDashoffset={timerOffset}
                  strokeLinecap="round"
                  transform="rotate(-90, 100, 100)"
                />
              </Svg>

              <TouchableOpacity
                style={styles.timerTimeBtn}
                onPress={() => {
                  timerTotalRef.current += 15;
                  setTimerTime((t) => t + 15);
                }}
              >
                <Text style={styles.timerTimeText}>
                  {String(Math.floor(timerTime / 60)).padStart(2, '0')}:
                  {String(timerTime % 60).padStart(2, '0')}
                </Text>
                <Text style={styles.timerHint}>+15s</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.timerSkipBtn}
              onPress={() => setShowTimer(false)}
            >
              <Text style={styles.timerSkipText}>PASSER →</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ── XP FLASH ── */}
      <Animated.View
        style={[
          styles.xpFlash,
          { opacity: flashOpacity, transform: [{ scale: flashScale }] },
        ]}
        pointerEvents="none"
      >
        <Text style={styles.xpFlashText}>+10 XP ✓</Text>
      </Animated.View>

      {/* ── LEVEL UP MODAL ── */}
      <Modal
        visible={!!levelUpInfo}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setLevelUpInfo(null)}
      >
        <View style={styles.levelUpOverlay}>
          <View style={styles.levelUpBox}>
            <Text style={styles.levelUpLabel}>LEVEL UP !</Text>
            {levelUpInfo && (
              <>
                <Text style={[styles.levelUpName, { color: levelUpInfo.color }]}>
                  {levelUpInfo.name.toUpperCase()}
                </Text>
                <Text style={styles.levelUpSub}>Niveau {levelUpInfo.level}</Text>
                <TouchableOpacity
                  style={[styles.levelUpBtn, { backgroundColor: levelUpInfo.color }]}
                  onPress={() => setLevelUpInfo(null)}
                >
                  <Text style={styles.levelUpBtnText}>LET'S GO 💪</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0d0d0d',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    fontSize: 22,
    color: '#fff',
    fontWeight: '700',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 0.5,
  },
  headerSub: {
    fontSize: 11,
    color: '#555',
    fontWeight: '600',
    marginTop: 1,
  },
  focusToggle: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    minWidth: 60,
    alignItems: 'center',
    minHeight: 36,
    justifyContent: 'center',
  },
  focusToggleText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#555',
    letterSpacing: 1.5,
  },

  // Progress bar
  progressTrack: {
    height: 3,
    backgroundColor: '#0d0d0d',
  },
  progressFill: {
    height: '100%',
  },

  // List mode
  scroll: { flex: 1 },
  listContent: {
    padding: 16,
    paddingBottom: 100,
    gap: 12,
  },

  // Exercise card
  exCard: {
    backgroundColor: '#141414',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e1e1e',
  },
  nowLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 8,
  },
  exHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  exName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  exNameDone: {
    textDecorationLine: 'line-through',
    color: '#444',
  },
  exDoneEmoji: {
    fontSize: 16,
    marginLeft: 8,
  },
  exMeta: {
    fontSize: 11,
    color: '#444',
    fontWeight: '600',
    marginBottom: 12,
  },

  // Sets
  setsContainer: {
    gap: 8,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  setLabel: {
    fontSize: 11,
    color: '#444',
    fontWeight: '700',
    width: 24,
    letterSpacing: 0.5,
  },
  setInput: {
    flex: 1,
    height: 40,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1e1e1e',
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  setInputPrev: {
    borderStyle: 'dashed',
    borderColor: '#252525',
  },
  setInputDone: {
    backgroundColor: '#0f2010',
    borderColor: '#4ade8033',
    color: '#4ade8099',
  },
  checkBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtnText: {
    fontSize: 16,
    color: '#444',
    fontWeight: '800',
  },

  // Terminate button (list mode)
  terminateBtn: {
    margin: 16,
    marginTop: 8,
    paddingVertical: 18,
    borderRadius: 12,
    backgroundColor: '#0f2010',
    borderWidth: 1.5,
    borderColor: '#4ade80',
    alignItems: 'center',
    minHeight: 56,
    justifyContent: 'center',
  },
  terminateBtnText: {
    color: '#4ade80',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1,
  },

  // Focus mode
  focusWrap: {
    flex: 1,
  },
  segments: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
    gap: 4,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#1e1e1e',
  },
  focusCounter: {
    fontSize: 10,
    color: '#444',
    fontWeight: '700',
    letterSpacing: 2,
    textAlign: 'center',
    paddingBottom: 8,
  },
  focusScroll: {
    flex: 1,
  },
  focusContent: {
    padding: 20,
    paddingBottom: 24,
  },
  focusExName: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 8,
    lineHeight: 30,
  },
  focusExMeta: {
    fontSize: 14,
    color: '#555',
    fontWeight: '600',
    marginBottom: 20,
  },
  focusDoneBlock: {
    marginTop: 20,
    backgroundColor: '#0f2010',
    borderRadius: 12,
    paddingVertical: 18,
    borderWidth: 1,
    borderColor: '#4ade8044',
    alignItems: 'center',
  },
  focusDoneText: {
    color: '#4ade80',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  bottomBtn: {
    margin: 16,
    marginTop: 0,
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
    minHeight: 56,
    justifyContent: 'center',
  },
  bottomBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  // Timer
  timerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.88)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  timerBox: {
    backgroundColor: '#141414',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    width: 300,
    borderWidth: 1,
    borderColor: '#1e1e1e',
  },
  timerTitle: {
    color: '#444',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2.5,
    marginBottom: 20,
  },
  timerCircleWrap: {
    width: 200,
    height: 200,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerTimeBtn: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  timerTimeText: {
    color: '#fff',
    fontSize: 44,
    fontWeight: '800',
    letterSpacing: -2,
  },
  timerHint: {
    color: '#333',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1,
    marginTop: 2,
  },
  timerSkipBtn: {
    marginTop: 24,
    paddingVertical: 14,
    paddingHorizontal: 36,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    minHeight: 48,
    justifyContent: 'center',
  },
  timerSkipText: {
    color: '#888',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.5,
  },

  // XP Flash
  xpFlash: {
    position: 'absolute',
    top: '45%',
    alignSelf: 'center',
    backgroundColor: '#0f2010',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderWidth: 1.5,
    borderColor: '#4ade80',
    zIndex: 999,
  },
  xpFlashText: {
    color: '#4ade80',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  // Level Up
  levelUpOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  levelUpBox: {
    backgroundColor: '#141414',
    borderRadius: 24,
    padding: 40,
    alignItems: 'center',
    width: 300,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    gap: 12,
  },
  levelUpLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 3,
  },
  levelUpName: {
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -1,
  },
  levelUpSub: {
    color: '#555',
    fontSize: 13,
    fontWeight: '600',
  },
  levelUpBtn: {
    marginTop: 8,
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 12,
    minHeight: 48,
    justifyContent: 'center',
  },
  levelUpBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
