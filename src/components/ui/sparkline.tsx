import React, { useState, useId, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, LayoutChangeEvent, TouchableOpacity, GestureResponderEvent, Platform } from 'react-native';
import Svg, { Path, Rect, Circle, Defs, LinearGradient, Stop, Line } from 'react-native-svg';
import { Theme } from '../../theme';

export interface SparkLineChartProps {
  /** Array of numerical values to plot */
  data: number[];
  /** Optional labels corresponding to each data point */
  labels?: string[];
  /** Visual chart mode: smooth line curve or bar columns */
  plotType?: 'line' | 'bar';
  /** Fill the gradient area below the curve (line mode only) */
  area?: boolean;
  /** Interpolation curve mode: 'natural' (smooth bezier) or 'linear' */
  curve?: 'natural' | 'linear';
  /** Base stroke / fill color (defaults to Theme primary or status color) */
  color?: string;
  /** Detailed color overrides */
  colors?: {
    stroke?: string;
    fill?: string;
    highlight?: string;
    bar?: string;
  };
  /** Fixed height in pixels (defaults to 60) */
  height?: number;
  /** Optional fixed width in pixels (otherwise auto-measures container) */
  width?: number;
  /** Show indicator dots on points (e.g. peak or hover) */
  showHighlight?: boolean;
  /** Show interactive tooltip bubble on hover/tap */
  showTooltip?: boolean;
  /** Custom formatter for the tooltip or value labels */
  valueFormatter?: (val: number, index: number) => string;
  /** Externally controlled selected index */
  selectedIndex?: number | null;
  /** Callback when user taps or hovers over a data point */
  onSelectIndex?: (index: number) => void;
  /** Additional container styling */
  style?: any;
}

/**
 * Catmull-Rom to Cubic Bézier spline generator for silky smooth natural curves
 */
function generateNaturalSpline(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;

  let path = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = i > 0 ? points[i - 1] : points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = i < points.length - 2 ? points[i + 2] : p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  return path;
}

export const SparkLineChart: React.FC<SparkLineChartProps> = ({
  data,
  labels,
  plotType = 'line',
  area = false,
  curve = 'natural',
  color = Theme.colors.text.primary,
  colors,
  height = 64,
  width: fixedWidth,
  showHighlight = true,
  showTooltip = false,
  valueFormatter = (val) => String(val),
  selectedIndex,
  onSelectIndex,
  style,
}) => {
  const [containerWidth, setContainerWidth] = useState<number | null>(fixedWidth || null);
  const [internalHoverIndex, setInternalHoverIndex] = useState<number | null>(null);
  const containerRef = useRef<any>(null);
  const uniqueId = useId().replace(/[:]/g, '_');
  const gradientId = `sparkline_grad_${uniqueId}`;

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (!fixedWidth && w > 0) {
      setContainerWidth(prev => (prev !== w ? w : prev));
    }
  };

  useEffect(() => {
    if (fixedWidth || Platform.OS !== 'web') return;
    const node = containerRef.current;
    if (!node || typeof node.getBoundingClientRect !== 'function') return;

    const updateWidth = () => {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0) {
        setContainerWidth(prev => (prev !== rect.width ? rect.width : prev));
      }
    };

    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => updateWidth());
      ro.observe(node);
      return () => ro.disconnect();
    }
  }, [fixedWidth, data?.length]);

  if (!data || data.length === 0 || (!fixedWidth && !containerWidth)) {
    return <View ref={containerRef} onLayout={onLayout} style={[{ width: '100%', height }, style]} />;
  }

  const effectiveWidth = fixedWidth || containerWidth || 200;
  const strokeColor = colors?.stroke || color;
  const fillColor = colors?.fill || strokeColor;
  const highlightColor = colors?.highlight || strokeColor;
  const barColor = colors?.bar || strokeColor;

  // Chart padding
  const paddingTop = 8;
  const paddingBottom = 8;
  const paddingLeft = 6;
  const paddingRight = 6;

  const usableWidth = Math.max(10, effectiveWidth - paddingLeft - paddingRight);
  const usableHeight = Math.max(10, height - paddingTop - paddingBottom);

  const minVal = Math.min(...data);
  const maxVal = Math.max(...data);
  const range = maxVal - minVal === 0 ? 1 : maxVal - minVal;

  // Calculate coordinates
  const points = data.map((val, idx) => {
    const x =
      data.length === 1
        ? paddingLeft + usableWidth / 2
        : paddingLeft + (idx / Math.max(1, data.length - 1)) * usableWidth;
    const y = paddingTop + usableHeight - ((val - minVal) / range) * usableHeight;
    return { x, y, val, idx };
  });

  // Active / Highlighted index
  const activeIdx = selectedIndex !== undefined && selectedIndex !== null
    ? selectedIndex
    : internalHoverIndex !== null
      ? internalHoverIndex
      : data.indexOf(maxVal); // default highlight the peak

  const activePoint = points[activeIdx] || points[points.length - 1];

  const selectClosestByX = (xCoord: number) => {
    let closestIdx = 0;
    let minDist = Infinity;
    points.forEach((p, i) => {
      const dist = Math.abs(p.x - xCoord);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = i;
      }
    });

    setInternalHoverIndex(closestIdx);
    if (onSelectIndex) {
      onSelectIndex(closestIdx);
    }
  };

  // Touch / press interaction
  const handlePress = (e: GestureResponderEvent) => {
    selectClosestByX(e.nativeEvent.locationX);
  };

  const handlePointerMove = (e: any) => {
    const native = e?.nativeEvent;
    if (Platform.OS === 'web' && typeof native?.clientX === 'number' && containerRef.current?.getBoundingClientRect) {
      const rect = containerRef.current.getBoundingClientRect();
      selectClosestByX(native.clientX - rect.left);
    } else if (typeof native?.offsetX === 'number') {
      selectClosestByX(native.offsetX);
    } else if (typeof native?.locationX === 'number') {
      selectClosestByX(native.locationX);
    }
  };

  // Line paths
  const linePath = curve === 'natural' 
    ? generateNaturalSpline(points)
    : points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  const areaPath = points.length > 0
    ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height - paddingBottom} L ${points[0].x.toFixed(1)} ${height - paddingBottom} Z`
    : '';

  return (
    <View
      ref={containerRef}
      style={[{ width: '100%', height, position: 'relative' }, style]}
      onLayout={onLayout}
      onResponderMove={handlePointerMove}
      {...({ onMouseMove: handlePointerMove } as any)}
    >
      <TouchableOpacity 
        activeOpacity={0.9} 
        onPress={handlePress}
        style={StyleSheet.absoluteFill}
      >
        <Svg width={effectiveWidth} height={height} viewBox={`0 0 ${effectiveWidth} ${height}`}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={fillColor} stopOpacity="0.45" />
              <Stop offset="65%" stopColor={fillColor} stopOpacity="0.12" />
              <Stop offset="100%" stopColor={fillColor} stopOpacity="0.0" />
            </LinearGradient>
          </Defs>

          {plotType === 'line' ? (
            <>
              {/* Optional Area Gradient Fill */}
              {area && <Path d={areaPath} fill={`url(#${gradientId})`} />}

              {/* Vertical Highlight Guide Line on active point */}
              {showHighlight && activePoint && (
                <Line
                  x1={activePoint.x}
                  y1={paddingTop}
                  x2={activePoint.x}
                  y2={height - paddingBottom}
                  stroke={highlightColor}
                  strokeWidth={1}
                  strokeDasharray="3,3"
                  opacity={0.4}
                />
              )}

              {/* Main Trend Line */}
              <Path
                d={linePath}
                fill="none"
                stroke={strokeColor}
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Data Point Circles or Active Marker */}
              {showHighlight && points.map((p) => {
                const isSelected = p.idx === activeIdx;
                const isPeak = p.val === maxVal;
                if (!isSelected && !isPeak) return null;

                return (
                  <React.Fragment key={`pt_${p.idx}`}>
                    {isSelected && (
                      <Circle
                        cx={p.x}
                        cy={p.y}
                        r={6}
                        fill={highlightColor}
                        opacity={0.25}
                      />
                    )}
                    <Circle
                      cx={p.x}
                      cy={p.y}
                      r={isSelected ? 3.5 : 2.5}
                      fill={Theme.colors.background}
                      stroke={highlightColor}
                      strokeWidth={2}
                    />
                  </React.Fragment>
                );
              })}
            </>
          ) : (
            /* Bar Plot Mode */
            (() => {
              const step = usableWidth / data.length;
              const barWidth = Math.max(4, Math.min(24, step * 0.65));
              const barBase = minVal >= 0 ? 0 : minVal;
              const barRange = maxVal - barBase === 0 ? 1 : maxVal - barBase;

              return (
                <>
                  {points.map((p) => {
                    const isSelected = p.idx === activeIdx;
                    const isPeak = p.val === maxVal;
                    const normalized = (p.val - barBase) / barRange;
                    const barH = p.val === 0 && minVal >= 0 ? 2 : Math.max(3, normalized * usableHeight);
                    const barX = paddingLeft + (p.idx + 0.5) * step - barWidth / 2;
                    const barY = height - paddingBottom - barH;

                    return (
                      <Rect
                        key={`bar_${p.idx}`}
                        x={barX}
                        y={barY}
                        width={barWidth}
                        height={barH}
                        rx={3}
                        ry={3}
                        fill={isSelected ? highlightColor : barColor}
                        opacity={isSelected ? 1 : isPeak ? 0.85 : 0.48}
                      />
                    );
                  })}
                </>
              );
            })()
          )}
        </Svg>
      </TouchableOpacity>

      {/* Floating Tooltip Bubble */}
      {showTooltip && activePoint && (
        <View 
          pointerEvents="none"
          style={[
            styles.tooltip,
            {
              left: Math.max(4, Math.min(effectiveWidth - 96, activePoint.x - 48)),
              top: Math.max(0, activePoint.y - 34),
            }
          ]}
        >
          {labels && labels[activePoint.idx] && (
            <Text style={styles.tooltipLabel}>{labels[activePoint.idx]}</Text>
          )}
          <Text style={styles.tooltipValue}>
            {valueFormatter(activePoint.val, activePoint.idx)}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  tooltip: {
    position: 'absolute',
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  tooltipLabel: {
    fontSize: 8,
    fontWeight: '700',
    color: Theme.colors.text.secondary,
    textTransform: 'uppercase',
  },
  tooltipValue: {
    fontSize: 10,
    fontWeight: '900',
    color: Theme.colors.text.primary,
  },
});

export default SparkLineChart;
