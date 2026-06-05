import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { loadData } from '../utils/storage';
import { PROGRAM } from '../constants/program';
import XPBar from '../components/XPBar';

export default function DoneScreen() {
  const { day } = useLocalSearchParams();
  const router = useRouter();
  const program = PROGRAM[day] || PROGRAM['Jour 1'];

  const [xp, setXp] = useState(0);
  const emojiScale = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const subOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadData().then((d) => setXp(d.xp));

    Animated.sequence([
      Animated.spring(emojiScale, {
        toValue: 1,
        tension: 80,
        friction: 6,
        useNativeDriver: true,
      }),
      Animated.timing(titleOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(subOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.container}>
        <Animated.Text
          style={[styles.emoji, { transform: [{ scale: emojiScale }] }]}
        >
          💪
        </Animated.Text>

        <Animated.Text style={[styles.title, { opacity: titleOpacity }]}>
          SÉANCE OK
        </Animated.Text>

        <Animated.View style={[styles.bonusBox, { opacity: subOpacity }]}>
          <Text style={[styles.bonusXP, { color: program.color }]}>+50 XP</Text>
          <Text style={styles.bonusSub}>bonus · Récupère bien 🛌</Text>
        </Animated.View>

        <View style={styles.xpWrap}>
          <XPBar xp={xp} />
        </View>

        <TouchableOpacity
          style={[styles.backBtn, { borderColor: program.color }]}
          onPress={() => router.replace('/')}
        >
          <Text style={[styles.backBtnText, { color: program.color }]}>
            RETOUR HOME
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0d0d0d',
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 20,
  },
  emoji: {
    fontSize: 80,
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -1,
    textAlign: 'center',
  },
  bonusBox: {
    alignItems: 'center',
    backgroundColor: '#141414',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
    gap: 4,
  },
  bonusXP: {
    fontSize: 28,
    fontWeight: '900',
  },
  bonusSub: {
    fontSize: 13,
    color: '#555',
    fontWeight: '600',
  },
  xpWrap: {
    alignSelf: 'stretch',
    marginTop: 8,
  },
  backBtn: {
    marginTop: 8,
    paddingVertical: 16,
    paddingHorizontal: 40,
    borderRadius: 12,
    borderWidth: 1.5,
    minWidth: 180,
    alignItems: 'center',
    minHeight: 52,
    justifyContent: 'center',
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
});
