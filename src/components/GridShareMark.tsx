import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { gridShareMarkColors } from '@/theme';

// Shared geometry with assets/grid-share-mark.svg.
const strokes =
  'M0 36H11 M26 36H33 M51 36H64 M0 43H8 M23 43H30 M54 43H64 M0 50H6 M17 50H27 M51 50H64 M0 57H64 ' +
  'M11 49L22 27 M19 39C25 39 28 35 31 30 M31 29L20 52 ' +
  'M41 31C54 24 55 42 45 46C36 50 30 44 36 36L43 27 M35 43C33 51 41 56 51 50';

export function GridShareMark({ ink, tile }: { ink: string; tile: boolean }) {
  return (
    <Svg width={32} height={32} viewBox="0 0 64 64" accessible={false}>
      <Defs>
        <ClipPath id="tile">
          <Rect width={64} height={64} rx={12} />
        </ClipPath>
      </Defs>
      <G clipPath="url(#tile)">
        {tile ? <Rect width={64} height={64} fill={gridShareMarkColors.black} /> : null}
        <Path
          d={strokes}
          fill="none"
          stroke={ink}
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
    </Svg>
  );
}
