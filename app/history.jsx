import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { loadData, saveData, formatDate } from '../utils/storage';
import { PROGRAM, DAYS } from '../constants/program';
import ProgressChart from '../components/ProgressChart';

// All exercises with day context
const ALL_EXERCISES = DAYS.flatMap((dayKey) =>
  PROGRAM[dayKey].exercises.map((ex, index) => ({
    dayKey,
    index,
    name: ex.name,
    color: PROGRAM[dayKey].color,
  }))
);

export default function HistoryScreen() {
  const router = useRouter();
  const [tab, setTab] = useState('sessions'); // 'sessions' | 'progress'
  const [data, setData] = useState({ xp: 0, history: {} });
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [selectedExercise, setSelectedExercise] = useState(ALL_EXERCISES[0]);

  useFocusEffect(
    useCallback(() => {
      loadData().then(setData);
    }, [])
  );

  // Build flat sorted session list
  const sessionList = Object.entries(data.history)
    .flatMap(([date, days]) =>
      Object.values(days).map((session) => ({ ...session, date }))
    )
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  function countSets(session) {
    const total = Object.values(session.sets || {}).length;
    const done = Object.values(session.sets || {}).filter((s) => s.done).length;
    return { total, done };
  }

  async function deleteSession(date, day) {
    Alert.alert('Supprimer ?', `Supprimer la séance ${day} du ${formatDate(date)} ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          const newData = { ...data };
          if (newData.history[date]) {
            delete newData.history[date][day];
            if (Object.keys(newData.history[date]).length === 0) {
              delete newData.history[date];
            }
          }
          await saveData(newData);
          setData({ ...newData });
        },
      },
    ]);
  }

  async function clearAll() {
    Alert.alert('Tout effacer ?', 'Supprimer tout l'historique ? XP conservé.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Tout effacer',
        style: 'destructive',
        onPress: async () => {
          const newData = { ...data, history: {} };
          await saveData(newData);
          setData(newData);
        },
      },
    ]);
  }

  // Build chart data for selected exercise
  function getChartData() {
    if (!selectedExercise) return [];
    const { dayKey, index, color } = selectedExercise;

    return Object.entries(data.history)
      .flatMap(([date, days]) => {
        const session = days[dayKey];
        if (!session) return [];
        const weights = Object.entries(session.sets || {})
          .filter(([key]) => key.startsWith(`${index}-`))
          .map(([, v]) => parseFloat(v.weight))
          .filter((w) => !isNaN(w) && w > 0);
        if (weights.length === 0) return [];
        return [{ date, weight: Math.max(...weights) }];
      })
      .sort((a, b) => new Date(a.date) - new Date(b.date));
  }

  const chartData = getChartData();

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={styles.backBtn}
        >
          <Text style={styles.backBtnText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>HISTORIQUE</Text>
        {tab === 'sessions' && sessionList.length > 0 && (
          <TouchableOpacity onPress={clearAll} style={styles.clearBtn}>
            <Text style={styles.clearBtnText}>Tout effacer</Text>
          </TouchableOpacity>
        )}
        {tab !== 'sessions' && <View style={{ width: 80 }} />}
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {['sessions', 'progress'].map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.tabActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'sessions' ? 'SÉANCES' : 'PROGRESSION'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── SESSIONS TAB ── */}
      {tab === 'sessions' && (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {sessionList.length === 0 && (
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>📋</Text>
              <Text style={styles.emptyText}>Aucune séance enregistrée</Text>
            </View>
          )}
          {sessionList.map((session, i) => {
            const prog = PROGRAM[session.day];
            if (!prog) return null;
            const { total, done } = countSets(session);
            return (
              <TouchableOpacity
                key={`${session.date}-${session.day}-${i}`}
                style={[styles.sessionCard, { borderLeftColor: prog.color }]}
                onPress={() => setSelectedDetail(session)}
                activeOpacity={0.85}
              >
                <View style={styles.sessionMain}>
                  <View>
                    <Text style={styles.sessionDate}>{formatDate(session.date)}</Text>
                    <Text style={[styles.sessionDay, { color: prog.color }]}>
                      {prog.emoji} {session.day} — {prog.label}
                    </Text>
                  </View>
                  <View style={styles.sessionRight}>
                    <Text style={styles.sessionSets}>
                      {done}/{total} séries
                    </Text>
                    <TouchableOpacity
                      onPress={() => deleteSession(session.date, session.day)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={styles.deleteBtn}
                    >
                      <Text style={styles.deleteBtnText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* ── PROGRESS TAB ── */}
      {tab === 'progress' && (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Exercise chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipScroll}
            contentContainerStyle={styles.chipContent}
          >
            {ALL_EXERCISES.map((ex, i) => {
              const isSelected = selectedExercise?.name === ex.name;
              return (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.chip,
                    isSelected && { backgroundColor: ex.color + '22', borderColor: ex.color },
                  ]}
                  onPress={() => setSelectedExercise(ex)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && { color: ex.color },
                    ]}
                    numberOfLines={1}
                  >
                    {ex.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Selected exercise info */}
          {selectedExercise && (
            <View style={styles.chartSection}>
              <View style={styles.chartHeader}>
                <View
                  style={[styles.chartDot, { backgroundColor: selectedExercise.color }]}
                />
                <Text style={styles.chartExName}>{selectedExercise.name}</Text>
              </View>
              <Text style={styles.chartDayLabel}>
                {selectedExercise.dayKey} · {PROGRAM[selectedExercise.dayKey].label}
              </Text>

              <ProgressChart
                data={chartData}
                color={selectedExercise.color}
                exerciseName={selectedExercise.name}
              />
            </View>
          )}
        </ScrollView>
      )}

      {/* ── SESSION DETAIL MODAL ── */}
      <Modal
        visible={!!selectedDetail}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedDetail(null)}
      >
        <View style={styles.detailOverlay}>
          <SafeAreaView style={styles.detailSafe} edges={['top', 'bottom']}>
            {selectedDetail && (() => {
              const prog = PROGRAM[selectedDetail.day];
              const exList = prog?.exercises || [];
              return (
                <>
                  <View style={styles.detailHeader}>
                    <View>
                      <Text style={styles.detailDate}>{formatDate(selectedDetail.date)}</Text>
                      <Text style={[styles.detailDay, { color: prog?.color }]}>
                        {prog?.emoji} {selectedDetail.day} — {prog?.label}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => setSelectedDetail(null)}
                      style={styles.closeBtn}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Text style={styles.closeBtnText}>✕</Text>
                    </TouchableOpacity>
                  </View>

                  <ScrollView
                    contentContainerStyle={styles.detailContent}
                    showsVerticalScrollIndicator={false}
                  >
                    {exList.map((ex, ei) => {
                      const exSets = Array.from({ length: ex.sets }, (_, si) => {
                        const key = `${ei}-${si}`;
                        return { key, si, ...(selectedDetail.sets?.[key] || {}) };
                      });
                      const anyLogged = exSets.some((s) => s.weight || s.reps || s.done);
                      if (!anyLogged) return null;

                      return (
                        <View key={ei} style={styles.detailEx}>
                          <Text style={styles.detailExName}>{ex.name}</Text>
                          {exSets.map((s) => (
                            <View key={s.si} style={styles.detailSetRow}>
                              <Text style={styles.detailSetLabel}>S{s.si + 1}</Text>
                              <Text style={styles.detailSetVal}>
                                {s.weight ? `${s.weight} kg` : '— kg'}
                              </Text>
                              <Text style={styles.detailSetVal}>
                                {s.reps ? `${s.reps} reps` : '— reps'}
                              </Text>
                              <Text
                                style={[
                                  styles.detailSetStatus,
                                  s.done && { color: '#4ade80' },
                                ]}
                              >
                                {s.done ? '✓' : '○'}
                              </Text>
                            </View>
                          ))}
                        </View>
                      );
                    })}
                  </ScrollView>
                </>
              );
            })()}
          </SafeAreaView>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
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
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 1.5,
    textAlign: 'center',
  },
  clearBtn: {
    width: 80,
    alignItems: 'flex-end',
    paddingRight: 4,
    height: 44,
    justifyContent: 'center',
  },
  clearBtnText: {
    fontSize: 11,
    color: '#FF6B35',
    fontWeight: '700',
  },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: '#141414',
    borderRadius: 10,
    padding: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: '#2a2a2a',
  },
  tabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#444',
    letterSpacing: 1.5,
  },
  tabTextActive: {
    color: '#fff',
  },
  scroll: { flex: 1 },
  content: {
    padding: 16,
    paddingBottom: 100,
    gap: 10,
  },

  // Session list
  empty: {
    alignItems: 'center',
    paddingTop: 60,
    gap: 12,
  },
  emptyIcon: { fontSize: 40 },
  emptyText: { color: '#444', fontSize: 14 },
  sessionCard: {
    backgroundColor: '#141414',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
  },
  sessionMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sessionDate: {
    fontSize: 11,
    color: '#444',
    fontWeight: '600',
    marginBottom: 4,
  },
  sessionDay: {
    fontSize: 15,
    fontWeight: '800',
  },
  sessionRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  sessionSets: {
    fontSize: 12,
    color: '#555',
    fontWeight: '600',
  },
  deleteBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnText: {
    color: '#FF6B35',
    fontSize: 14,
    fontWeight: '700',
  },

  // Progress tab
  chipScroll: { marginBottom: 16 },
  chipContent: {
    paddingHorizontal: 0,
    gap: 8,
    flexDirection: 'row',
  },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#1e1e1e',
    maxWidth: 180,
  },
  chipText: {
    fontSize: 11,
    color: '#555',
    fontWeight: '700',
  },
  chartSection: {
    gap: 4,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chartDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chartExName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#fff',
    flex: 1,
  },
  chartDayLabel: {
    fontSize: 11,
    color: '#444',
    fontWeight: '600',
    marginBottom: 12,
    marginLeft: 16,
  },

  // Session detail modal
  detailOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  detailSafe: {
    backgroundColor: '#0d0d0d',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    borderTopWidth: 1,
    borderColor: '#1e1e1e',
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  detailDate: {
    fontSize: 11,
    color: '#444',
    fontWeight: '600',
    marginBottom: 4,
  },
  detailDay: {
    fontSize: 17,
    fontWeight: '900',
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 18,
  },
  closeBtnText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '700',
  },
  detailContent: {
    padding: 20,
    paddingBottom: 40,
    gap: 16,
  },
  detailEx: {
    gap: 8,
  },
  detailExName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  detailSetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  detailSetLabel: {
    fontSize: 11,
    color: '#444',
    fontWeight: '700',
    width: 24,
  },
  detailSetVal: {
    flex: 1,
    fontSize: 13,
    color: '#888',
    fontWeight: '600',
  },
  detailSetStatus: {
    fontSize: 14,
    color: '#333',
    fontWeight: '800',
    width: 20,
    textAlign: 'center',
  },
});
