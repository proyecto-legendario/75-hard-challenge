import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

interface TaskProgressLinesProps {
  completed: number;
  total: number;
  label: string;
  children: ReactNode;
}

export function TaskProgressLines({ completed, total, label, children }: TaskProgressLinesProps) {
  const theme = useTheme();
  // hoy-oscuro.svg uses a 402-point canvas. Keep both ends beyond the screen
  // and fan the six paths from 12 points apart on the left to 24 on the right.
  const spacing = Math.min(12, 60 / Math.max(1, total - 1));
  const height = 174 + spacing * Math.max(0, total - 1);
  return (
    <View style={{ marginHorizontal: -theme.space.lg, minHeight: height - theme.space.md }}>
      <View
        style={{
          paddingLeft: theme.space.xl,
          width: '57%',
          paddingBottom: height - 155,
          gap: theme.space.xs,
        }}
      >
        {children}
      </View>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={label}
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}
      >
        <Svg
          width="100%"
          height={height}
          viewBox={`0 50 402 ${height}`}
          preserveAspectRatio="none"
          accessible={false}
        >
          {Array.from({ length: total }, (_, index) => {
            const start = 220 + index * spacing;
            const end = 59 + index * spacing * 2;
            return (
              <Path
                key={index}
                d={`M-10 ${start} H116 C265 ${start} 268 ${end} 425 ${end}`}
                fill="none"
                stroke={index < completed ? theme.colors.accent : theme.colors.ringTrack}
                strokeLinecap="round"
                strokeWidth={Math.min(8, (spacing * 2) / 3)}
              />
            );
          })}
        </Svg>
      </View>
    </View>
  );
}
