import { Platform } from 'react-native';

/**
 * Black, gold and crimson. Gold is the puzzle (the numbers you're given),
 * ivory is you (the tiles you place), and crimson is reserved for the one
 * action that matters (Submit) and for mistakes.
 */
export const colors = {
  bg: '#08080A',
  surface: '#101014',
  surfaceRaised: '#17171C',
  edge: '#25252C',
  edgeSoft: '#1B1B21',
  well: '#050506',

  goldTop: '#F0D68C',
  gold: '#D8AE55',
  goldBottom: '#9A7425',
  goldEdge: '#6E5218',

  ivoryTop: '#FBF8F0',
  ivory: '#EDE6D6',
  ivoryBottom: '#B7AE98',

  crimsonTop: '#E23A4E',
  crimson: '#B3202F',
  crimsonBottom: '#6E111C',

  ink: '#F3EEE3',
  inkSoft: '#8E8C96',
  inkFaint: '#4A4A53',
  onGold: '#17120A',

  scrim: 'rgba(3,3,5,0.82)',
};

export const fonts = {
  display: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }) as string,
};
