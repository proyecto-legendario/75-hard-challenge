import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, G, LinearGradient, Mask, Path, Rect, Stop } from 'react-native-svg';

import type { GridLineTreatment } from '@/theme/gridLineTreatments';

const lineCount = 6;

export function hardlineGridPaths(width: number, height: number, treatment: GridLineTreatment) {
  const scale = width / 360;
  const centerX = width * treatment.anchorX;
  const centerY = height * treatment.anchorY - 20 * scale;
  const run = 2 * (width + height);

  return Array.from({ length: lineCount }, (_, index) => {
    const radius = (20 + index * treatment.spacing) * scale;
    const tangent = radius * Math.SQRT1_2;
    const left = centerX - tangent;
    const right = centerX + tangent;
    const y = centerY + tangent;
    const weight = treatment.sketch ? [1, 0.85, 1.1, 0.9, 1.05, 0.95][index] : 1;
    const drift = treatment.sketch ? (index % 2 === 0 ? 1 : -1) * scale : 0;

    // The tangent points join each concentric arc to its two 45-degree diagonals.
    return {
      d: `M ${left - run} ${y - run + drift} L ${left} ${y} A ${radius} ${radius} 0 0 0 ${right} ${y} L ${right + run} ${y - run - drift}`,
      strokeWidth: treatment.strokeWidth * scale * weight,
    };
  });
}

export function HardlineGridLines({
  width,
  height,
  treatment,
}: {
  width: number;
  height: number;
  treatment: GridLineTreatment;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradientId = `hardlineGridGradient-${id}`;
  const maskId = `hardlineGridMask-${id}`;
  const maskCenter = treatment.maskCenter !== false;

  if (width <= 0 || height <= 0) return null;

  return (
    <Svg
      width={width}
      height={height}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
    >
      {maskCenter && (
        <Defs>
          <LinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="white" />
            <Stop offset="25%" stopColor="white" stopOpacity={0.18} />
            <Stop offset="75%" stopColor="white" stopOpacity={0.18} />
            <Stop offset="100%" stopColor="white" />
          </LinearGradient>
          <Mask
            id={maskId}
            x={0}
            y={0}
            width={width}
            height={height}
            maskUnits="userSpaceOnUse"
            maskType="alpha"
          >
            <Rect width={width} height={height} fill={`url(#${gradientId})`} />
          </Mask>
        </Defs>
      )}
      <G mask={maskCenter ? `url(#${maskId})` : undefined}>
        {hardlineGridPaths(width, height, treatment).map(({ d, strokeWidth }, index) => (
          <Path
            key={index}
            d={d}
            fill="none"
            stroke={index === lineCount - 1 ? (treatment.accent ?? treatment.ink) : treatment.ink}
            strokeWidth={strokeWidth}
            strokeLinecap={treatment.sketch ? 'round' : 'butt'}
            opacity={treatment.opacity}
          />
        ))}
      </G>
    </Svg>
  );
}
