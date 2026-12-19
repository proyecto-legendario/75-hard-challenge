import Svg, { Path } from 'react-native-svg';

import { sharePosters, type PosterSet } from '@/theme/sharePosters';

export function SharePosterArt({
  set,
  width,
  height,
}: {
  set: PosterSet;
  width: number;
  height: number;
}) {
  if (set !== 'doomed' && set !== 'editorial') return null;
  const { accent, detail } = sharePosters[set];

  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 400 500"
      preserveAspectRatio="xMaxYMin slice"
      style={{ position: 'absolute', top: 0, left: 0 }}
      pointerEvents="none"
      accessibilityElementsHidden
    >
      {set === 'doomed' ? (
        <>
          <Path d="M270 0H400V146L355 118 362 84 308 57Z" fill={detail} />
          <Path
            d="M271 0L308 57 362 84 355 118 400 146"
            fill="none"
            stroke={accent}
            strokeWidth={2}
          />
          <Path d="M327 0L371 46 400 50M362 84L400 93" fill="none" stroke={accent} opacity={0.35} />
        </>
      ) : (
        <Path d="M22 10H378M22 15H378" stroke={detail} fill="none" />
      )}
    </Svg>
  );
}
