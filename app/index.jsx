import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { loadData, getToday, formatDate } from '../utils/storage';
import { PROGRAM, DAYS } from '../constants/program';
import XPBar from '../components/XPBar';

export default function HomeScreen() {
  const router = useRouter();
  const [data, setData] = useState({ xp: 0, history: {} });

  useFocusEffect(
    useCallback(() => {
      loadData().then(setData);
    }, [])
  );

  const today = getToday();
  const todaySessions = data.history[today] || {};
  const activeDay = Object.keys(todaySessions)[0] || null;

  function getLastSession(dayKey) {
    const entries = Object.entries(data.history)
      .filter(([date, days]) => days[dayKey] && date !== today)
      .map(([date, days]) => ({ date, ...days[dayKey] }))
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    return entries[0] || null;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.logo}>LIFT.</Text>
        <TouchableOpacity
          onPress={() => router.push('/history')}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text style={styles.histBtn}>HISTORIQUE</Text>
        </TouchableOpacity>
      </View>

      {/* XP Bar */}
      <XPBar xp={data.xp} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Active session banner */}
        {activeDay && (
          <TouchableOpacity
            style={[
              styles.banner,
              {
                borderColor: PROGRAM[activeDay].color,
                backgroundColor: PROGRAM[activeDay].color + '18',
              },
            ]}
            onPress={() =>
              router.push({ pathname: '/session', params: { day: activeDay } })
            }
            activeOpacity={0.85}
          >
            <View>
              <Text style={styles.bannerLabel}>EN COURS AUJOURD'HUI</Text>
              <Text style={[styles.bannerDay, { color: PROGRAM[activeDay].color }]}>
                {PROGRAM[activeDay].emoji} {activeDay} — {PROGRAM[activeDay].label}
              </Text>
            </View>
            <Text style={[styles.bannerCta, { color: PROGRAM[activeDay].color }]}>
              REPRENDRE →
            </Text>
          </TouchableOpacity>
        )}

        {/* Program cards */}
        {DAYS.map((dayKey) => {
          const day = PROGRAM[dayKey];
          const last = getLastSession(dayKey);
          const isActive = dayKey === activeDay;

          return (
            <TouchableOpacity
              key={dayKey}
              style={[styles.card, isActive && { opacity: 0.5 }]}
              onPress={() =>
                router.push({ pathname: '/session', params: { day: dayKey } })
              }
              activeOpacity={0.85}
            >
              <View style={[styles.cardBar, { backgroundColor: day.color }]} />
              <View style={styles.cardBody}>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardDayKey}>{dayKey}</Text>
                  <Text style={[styles.cardLabel, { color: day.color }]}>
                    {day.emoji} {day.label}
                  </Text>
                  <Text style={styles.cardSub}>{day.subtitle}</Text>
                  {last ? (
                    <Text style={styles.cardLast}>
                      Dernière séance : {formatDate(last.date)}
                    </Text>
                  ) : (
                    <Text style={styles.cardLast}>Jamais effectué</Text>
                  )}
                </View>
                <View style={[styles.startBtn, { backgroundColor: day.color }]}>
                  <Text style={styles.startBtnText}>
                    {isActive ? 'REPRENDRE' : 'DÉMARRER'}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  logo: {
    fontSize: 30,
    fontWeight: '900',
    color: '#FF6B35',
    letterSpacing: -1,
  },
  histBtn: {
    fontSize: 11,
    fontWeight: '700',
    color: '#555',
    letterSpacing: 1.5,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 100,
    gap: 12,
  },
  banner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  bannerLabel: {
    fontSize: 9,
    color: '#666',
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  bannerDay: {
    fontSize: 15,
    fontWeight: '800',
  },
  bannerCta: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  card: {
    backgroundColor: '#141414',
    borderRadius: 12,
    overflow: 'hidden',
  },
  cardBar: {
    height: 4,
  },
  cardBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  cardInfo: {
    flex: 1,
  },
  cardDayKey: {
    fontSize: 10,
    color: '#444',
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  cardLabel: {
    fontSize: 19,
    fontWeight: '900',
    marginBottom: 2,
  },
  cardSub: {
    fontSize: 12,
    color: '#666',
    marginBottom: 6,
  },
  cardLast: {
    fontSize: 11,
    color: '#3a3a3a',
  },
  startBtn: {
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 10,
    minWidth: 96,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  startBtnText: {
    color: '#000',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
