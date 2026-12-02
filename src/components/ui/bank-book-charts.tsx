import React, { useState } from 'react';
import { View, Text, LayoutChangeEvent, StyleSheet } from 'react-native';
import Svg, { Rect, Circle, G, Line } from 'react-native-svg';
import { Theme } from '../../theme';

export interface DualBarSeriesItem {
  label: string;
  dr: number;
  cr: number;
}

export interface DualBarChartProps {
  data: DualBarSeriesItem[];
  height?: number;
  drLabel?: string;
  crLabel?: string;
}

/**
 * Dual-series bar chart comparing Debit (Inflow) vs Credit (Outflow) across periods or days.
 */
export const DualBarChart: React.FC<DualBarChartProps> = ({
  data,
  height = 170,
  drLabel = 'Debit (Inflow)',
  crLabel = 'Credit (Outflow)',
}) => {
  const [width, setWidth] = useState(340);

  const handleLayout = (e: LayoutChangeEvent) => {
    if (e.nativeEvent.layout.width > 0) {
      setWidth(e.nativeEvent.layout.width);
    }
  };

  if (!data || data.length === 0) {
    return (
      <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 11, color: Theme.colors.text.muted }}>No movement data for chart</Text>
      </View>
    );
  }

  const padLeft = 42;
  const padRight = 10;
  const padTop = 10;
  const padBottom = 26;
  const plotW = Math.max(40, width - padLeft - padRight);
  const plotH = Math.max(40, height - padTop - padBottom);

  const maxVal = Math.max(...data.flatMap(d => [d.dr, d.cr]), 1);
  const step = plotW / data.length;
  const barW = Math.max(3, Math.min(14, (step * 0.72) / 2));

  const formatAxis = (v: number) => {
    if (v >= 10000000) return `${(v / 10000000).toFixed(1)}Cr`;
    if (v >= 100000) return `${(v / 100000).toFixed(0)}L`;
    if (v >= 1000) return `${(v / 1000).toFixed(0)}k`;
    return `${Math.round(v)}`;
  };

  return (
    <View style={{ width: '100%' }} onLayout={handleLayout}>
      {/* Legend */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
          <Text style={styles.legendText}>{drLabel}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
          <Text style={styles.legendText}>{crLabel}</Text>
        </View>
      </View>

      <View style={{ height, width: '100%', position: 'relative' }}>
        <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
          {/* Horizontal gridlines */}
          {[0, 0.5, 1].map((frac, idx) => {
            const y = padTop + plotH * (1 - frac);
            return (
              <Line
                key={idx}
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={Theme.colors.border}
                strokeWidth={1}
                strokeDasharray={frac > 0 ? '3,3' : undefined}
              />
            );
          })}

          {/* Grouped bars */}
          {data.map((d, i) => {
            const centerX = padLeft + (i + 0.5) * step;
            const drH = d.dr > 0 ? Math.max(2, (d.dr / maxVal) * plotH) : 0;
            const crH = d.cr > 0 ? Math.max(2, (d.cr / maxVal) * plotH) : 0;
            return (
              <G key={i}>
                {drH > 0 && (
                  <Rect
                    x={centerX - barW - 1}
                    y={padTop + plotH - drH}
                    width={barW}
                    height={drH}
                    rx={2}
                    fill="#10B981"
                  />
                )}
                {crH > 0 && (
                  <Rect
                    x={centerX + 1}
                    y={padTop + plotH - crH}
                    width={barW}
                    height={crH}
                    rx={2}
                    fill="#EF4444"
                  />
                )}
              </G>
            );
          })}
        </Svg>

        {/* Y-Axis labels */}
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: padTop - 5, bottom: padBottom - 5, justifyContent: 'space-between', width: padLeft - 4 }}>
          <Text style={styles.axisLabel}>{formatAxis(maxVal)}</Text>
          <Text style={styles.axisLabel}>{formatAxis(maxVal / 2)}</Text>
          <Text style={styles.axisLabel}>0</Text>
        </View>

        {/* X-Axis labels (auto-thinned for dense daily charts) */}
        <View pointerEvents="none" style={{ position: 'absolute', left: padLeft, right: padRight, bottom: 2, flexDirection: 'row', justifyContent: 'space-between' }}>
          {data.map((d, i) => {
            const showEvery = data.length > 14 ? Math.ceil(data.length / 8) : 1;
            const visible = i % showEvery === 0 || i === data.length - 1;
            return (
              <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                {visible && (
                  <Text numberOfLines={1} style={styles.axisLabel}>
                    {d.label}
                  </Text>
                )}
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
};

export interface DonutSlice {
  label: string;
  value: number;
  color?: string;
}

const DONUT_PALETTE = ['#F43F5E', '#6366F1', '#10B981', '#F59E0B', '#06B6D4', '#8B5CF6', '#EC4899', '#64748B'];

/**
 * Expense category donut chart using react-native-svg stroke segments.
 */
export const CategoryDonutChart: React.FC<{
  data: DonutSlice[];
  size?: number;
  formatValue?: (val: number) => string;
}> = ({
  data,
  size = 136,
  formatValue = (v) => `₹${v.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
}) => {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (total <= 0) {
    return (
      <View style={{ paddingVertical: 24, alignItems: 'center' }}>
        <Text style={{ fontSize: 11, color: Theme.colors.text.muted }}>No expenses in this period</Text>
      </View>
    );
  }

  const radius = (size - 24) / 2;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  let cumulativePct = 0;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size}>
          <G rotation="-90" origin={`${center}, ${center}`}>
            {data.map((slice, idx) => {
              const pct = slice.value / total;
              const dash = pct * circumference;
              const offset = -cumulativePct * circumference;
              cumulativePct += pct;
              return (
                <Circle
                  key={slice.label}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="transparent"
                  stroke={slice.color || DONUT_PALETTE[idx % DONUT_PALETTE.length]}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={offset}
                />
              );
            })}
          </G>
        </Svg>
        <View pointerEvents="none" style={{ position: 'absolute', alignItems: 'center' }}>
          <Text style={{ fontSize: 8, fontWeight: '700', color: Theme.colors.text.muted, textTransform: 'uppercase' }}>Total</Text>
          <Text style={{ fontSize: 11, fontWeight: '900', color: Theme.colors.text.primary }}>
            {total >= 100000 ? `₹${(total / 100000).toFixed(1)}L` : formatValue(total)}
          </Text>
        </View>
      </View>

      <View style={{ flex: 1, minWidth: 150, gap: 6 }}>
        {data.map((slice, idx) => {
          const pct = ((slice.value / total) * 100).toFixed(1);
          const color = slice.color || DONUT_PALETTE[idx % DONUT_PALETTE.length];
          return (
            <View key={slice.label} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
                <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '600', color: Theme.colors.text.secondary, flex: 1 }}>
                  {slice.label}
                </Text>
              </View>
              <Text style={{ fontSize: 11, fontWeight: '800', color: Theme.colors.text.primary }}>
                {formatValue(slice.value)} ({pct}%)
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 14,
    marginBottom: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  legendText: {
    fontSize: 10,
    fontWeight: '700',
    color: Theme.colors.text.secondary,
  },
  axisLabel: {
    fontSize: 8,
    fontWeight: '600',
    color: Theme.colors.text.muted,
    textAlign: 'right',
  },
});
