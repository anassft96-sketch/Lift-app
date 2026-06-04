import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Circle, Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { formatDateShort } from '../utils/storage';

const { width: SCREEN_W } = Dimensions.get('window');
const CHART_W = SCREEN_W - 48;
const CHART_H = 160;
const PAD = { top: 16, right: 12, bottom: 28, left: 36 };

export default function ProgressChart({ data, color, exerciseName }) {
  if (!data || data.length < 2) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyIcon}>📊</Text>
        <Text style={styles.emptyText}>
          {data && data.length === 1
            ? 'Fais encore une séance pour voir ta progression'
            : 'Fais au moins 2 séances pour voir ta progression'}
        </Text>
      </View>
    );
  }

  const weights = data.map((d) => d.weight);
  const minW = Math.min(...weights);
  const maxW = Math.max(...weights);
  const range = maxW - minW || 1;

  const innerW = CHART_W - PAD.left - PAD.right;
  const innerH = CHART_H - PAD.top - PAD.bottom;

  const getX = (i) => PAD.left + (i / (data.length - 1)) * innerW;
  const getY = (w) => PAD.top + (1 - (w - minW) / range) * innerH;

  const points = data.map((d, i) => ({ x: getX(i), y: getY(d.weight) }));

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(PAD.top + innerH).toFixed(1)} L ${PAD.left.toFixed(1)} ${(PAD.top + innerH).toFixed(1)} Z`;

  const startLabel = formatDateShort(data[0].date);
  const endLabel = formatDateShort(data[data.length - 1].date);

  return (
    <View>
      <Svg width={CHART_W} height={CHART_H}>
        <Defs>
          <LinearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity="0.35" />
            <Stop offset="1" stopColor={color} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>

        {/* Area fill */}
        <Path d={areaPath} fill="url(#grad)" />

        {/* Line */}
        <Path
          d={linePath}
          stroke={color}
          strokeWidth={2.5}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Points */}
        {points.map((p, i) => (
          <Circle key={i} cx={p.x} cy={p.y} r={4} fill={color} />
        ))}

        {/* Date labels */}
        <SvgText
          x={PAD.left}
          y={CHART_H - 4}
          fill="#444"
          fontSize={9}
          textAnchor="middle"
        >
          {startLabel}
        </SvgText>
        {data.length > 1 && (
          <SvgText
            x={PAD.left + innerW}
            y={CHART_H - 4}
            fill="#444"
            fontSize={9}
            textAnchor="middle"
          >
            {endLabel}
          </SvgText>
        )}

        {/* Max label */}
        <SvgText
          x={PAD.left - 4}
          y={PAD.top + 4}
          fill="#444"
          fontSize={9}
          textAnchor="end"
        >
          {maxW}
        </SvgText>
        <SvgText
          x={PAD.left - 4}
          y={PAD.top + innerH}
          fill="#444"
          fontSize={9}
          textAnchor="end"
        >
          {minW}
        </SvgText>
      </Svg>

      {/* Stats row */}
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statVal}>{data[0].weight} kg</Text>
          <Text style={styles.statLbl}>DÉBUT</Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statVal, { color }]}>{maxW} kg</Text>
          <Text style={styles.statLbl}>MAX</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statVal}>{data.length}</Text>
          <Text style={styles.statLbl}>SÉANCES</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  emptyIcon: {
    fontSize: 32,
    marginBottom: 12,
  },
  emptyText: {
    color: '#444',
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 20,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
    paddingHorizontal: 8,
  },
  stat: {
    alignItems: 'center',
  },
  statVal: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
  statLbl: {
    color: '#444',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginTop: 2,
  },
});
