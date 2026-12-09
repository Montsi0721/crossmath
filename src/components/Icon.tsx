import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

export type IconName =
  | 'back'
  | 'restart'
  | 'hint'
  | 'sliders'
  | 'trash'
  | 'check'
  | 'play'
  | 'pause'
  | 'clock'
  | 'close'
  | 'lock'
  | 'grid';

const PATHS: Record<IconName, string[]> = {
  back: ['M19 12H5', 'M12 19l-7-7 7-7'],
  restart: ['M21 4v6h-6', 'M20 15a8 8 0 1 1-1.9-8.3L21 10'],
  hint: [
    'M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5',
    'M9 18h6',
    'M10 21.5h4',
  ],
  sliders: ['M4 21v-7', 'M4 10V3', 'M12 21v-9', 'M12 8V3', 'M20 21v-5', 'M20 12V3', 'M1 14h6', 'M9 8h6', 'M17 16h6'],
  trash: [
    'M3 6h18',
    'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6',
    'M10 11v6',
    'M14 11v6',
    'M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2',
  ],
  check: ['M20 6L9 17l-5-5'],
  play: ['M7 4l13 8-13 8z'],
  pause: ['M7 4v16', 'M17 4v16'],
  clock: ['M12 7v5l3 2'],
  close: ['M18 6L6 18', 'M6 6l12 12'],
  lock: ['M5 11h14v10H5z', 'M8 11V7a4 4 0 0 1 8 0v4'],
  grid: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'],
};

interface Props {
  name: IconName;
  size?: number;
  color: string;
  strokeWidth?: number;
}

export function Icon({ name, size = 22, color, strokeWidth = 2 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden>
      {name === 'clock' && <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={strokeWidth} />}
      {PATHS[name].map((d, i) => (
        <Path
          key={i}
          d={d}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill={name === 'play' ? color : 'none'}
        />
      ))}
    </Svg>
  );
}
