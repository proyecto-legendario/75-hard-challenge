import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/theme';
import { sharePosters } from '@/theme/sharePosters';

const lanes = [0, 1, 2, 3, 4, 5];
const decoration = {
  accessible: false,
  accessibilityElementsHidden: true,
  pointerEvents: 'none',
} as const;

export function TrackLines() {
  const theme = useTheme();
  const { accent } = sharePosters.track;
  return (
    <Svg
      {...decoration}
      width={theme.sizes.shareCardWidth}
      height={94}
      viewBox="0 0 360 94"
      style={{ marginHorizontal: -(theme.space.lg + theme.space.xs) }}
    >
      {lanes.map((i) => {
        const radius = 22 + 10 * i;
        const tangent = radius * Math.SQRT1_2;
        const y = 12 + tangent;
        return (
          <Path
            key={i}
            fill="none"
            stroke={accent}
            strokeWidth={6}
            d={`M-10 ${y - 88 + tangent} L${78 - tangent} ${y} A${radius} ${radius} 0 0 0 78 ${12 + radius} H208 A${radius} ${radius} 0 0 0 ${208 + tangent} ${y} L${208 + 2 * tangent + 22} -10`}
          />
        );
      })}
    </Svg>
  );
}

export function EchoLines() {
  const { accent } = sharePosters.echo;
  return (
    <Svg
      {...decoration}
      width={114}
      height={114}
      style={{ position: 'absolute', right: -12, top: 0 }}
    >
      <Circle cx={94} cy={57} r={4} fill={accent} />
      {lanes.map((i) => {
        const r = 14 + i * 14;
        return (
          <Path
            key={i}
            d={`M${94 - r * 0.5} ${57 - r * 0.866} A${r} ${r} 0 0 0 ${94 - r * 0.5} ${57 + r * 0.866}`}
            fill="none"
            stroke={accent}
            strokeWidth={5 - i * 0.6}
            opacity={1 - i * 0.1}
            strokeLinecap="round"
          />
        );
      })}
    </Svg>
  );
}

export function FoldLines() {
  const theme = useTheme();
  const { accent, ink } = sharePosters.fold;
  return (
    <Svg
      {...decoration}
      width={theme.sizes.shareCardWidth}
      height={72}
      viewBox="0 0 360 72"
      style={{ marginHorizontal: -(theme.space.lg + theme.space.xs) }}
    >
      {lanes.map((i) => (
        <Path
          key={i}
          d={`M-2 ${5 + i * 6} h80 l34 32 34 -32 h86 l34 32 34 -32 H362`}
          fill="none"
          stroke={i === 5 ? ink : accent}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
