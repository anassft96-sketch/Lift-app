import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { getLevelInfo } from '../utils/xp';

export default function XPBar({ xp }) {
  const { current, next, progress, xpToNext } = getLevelInfo(xp);
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: Math.min(progress, 1),
      duration: 600,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  const widthPercent = widthAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={[styles.level, { color: current.color }]}>
          NIV.{current.level} {current.name.toUpperCase()}
        </Text>
        <Text style={styles.xpText}>
          {next ? `${xpToNext} XP → ${next.name}` : '★ MAX LEVEL'}
        </Text>
      </View>
      <View style={styles.track}>
        <Animated.View
          style={[styles.fill, { width: widthPercent, backgroundColor: current.color }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  level: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  xpText: {
    fontSize: 10,
    color: '#444',
    fontWeight: '600',
  },
  track: {
    height: 3,
    backgroundColor: '#1e1e1e',
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
  },
});
