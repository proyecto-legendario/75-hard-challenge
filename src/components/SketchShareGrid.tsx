import Svg, { G, Path } from 'react-native-svg';

import type { DayStatus, HeatmapCell } from '@/engine/types';

const pencilMarks: Record<DayStatus, string> = {
  complete: 'M2 5L5 2 M2 8L8 2 M3 10L10 3 M6 10L10 6 M9 10L10 9',
  partial: 'M2 8L5 5 M3 10L8 5 M6 10L10 6 M9 10L10 9',
  missed: 'M3 3L9 9 M9 3L3 9',
  today: 'M5.6 6.5L6.4 5.5',
  upcoming: '',
};

const outlines = [
  'M1.2 1.3L10.5 0.9L11 10.6L1 11Z',
  'M1 0.9L10.7 1.4L10.5 11L0.8 10.4Z',
  'M1.4 1.2L11 0.8L10.7 10.7L0.9 11.1Z',
];

export function SketchShareGrid({
  cells,
  columns,
  size,
  gap,
  ink,
  accent = ink,
}: {
  cells: readonly HeatmapCell[];
  columns: number;
  size: number;
  gap: number;
  ink: string;
  accent?: string;
}) {
  const pitch = size + gap;
  const width = columns * pitch - gap;
  const height = Math.ceil(cells.length / columns) * pitch - gap;

  if (cells.length === 0 || size <= 0) return null;

  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} accessible={false}>
      {cells.map(({ dayKey, status }, index) => (
        <G
          key={dayKey}
          x={(index % columns) * pitch}
          y={Math.floor(index / columns) * pitch}
          scale={size / 12}
          stroke={ink}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d={outlines[index % outlines.length]} strokeWidth={0.9} />
          {pencilMarks[status] ? (
            <Path
              d={pencilMarks[status]}
              stroke={status === 'missed' ? ink : accent}
              strokeWidth={status === 'complete' ? 1.45 : status === 'today' ? 2.4 : 1.2}
            />
          ) : null}
        </G>
      ))}
    </Svg>
  );
}
