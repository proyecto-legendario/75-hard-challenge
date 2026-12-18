import Svg, { Path } from 'react-native-svg';

const silhouette = 'M6 0 H22 L16 32 H0 Z';

export function DayMark({
  size,
  height = size,
  track,
  ink,
  fill = 0,
  outline,
  strike,
  halo,
}: {
  size: number;
  height?: number;
  track: string;
  ink: string;
  fill?: number;
  outline?: string;
  strike?: string;
  halo?: string;
}) {
  const fraction = Math.min(1, fill);
  const fillY = 32 * (1 - fraction);
  return (
    <Svg width={size} height={height} viewBox="-1 -1 24 34" accessible={false}>
      {halo ? <Path d={silhouette} fill="none" stroke={halo} strokeWidth={3} /> : null}
      <Path d={silhouette} fill={track} />
      {fraction > 0 ? (
        <Path d={`M${6 * fraction} ${fillY} H${16 + 6 * fraction} L16 32 H0 Z`} fill={ink} />
      ) : null}
      {outline ? <Path d={silhouette} fill="none" stroke={outline} /> : null}
      {strike ? <Path d="M4 10 L18 22" stroke={strike} strokeWidth={1.5} /> : null}
    </Svg>
  );
}
