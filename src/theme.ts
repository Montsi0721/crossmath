import { Platform } from 'react-native';

/**
 * Deep charcoal, warm ivory, muted champagne.
 * Champagne is reserved for what the player touches: the tiles they place, operators,
 * the selection, and the one primary action. Everything else stays in quiet greys.
 */
export const colors = {
  bg: '#1B1C1F',
  surface: '#232428',
  surfaceRaised: '#2C2E33',
  edge: '#35373D',
  edgeSoft: '#2B2D32',
  well: '#151618',

  // Given tiles: flat raised charcoal.
  tile: '#30323A',
  tileEdge: '#40424B',
  tileBottom: '#111214',

  champagne: '#CDB88A',
  champagneTop: '#E0D0AB',
  champagneBottom: '#9C8858',
  champagneDim: 'rgba(205,184,138,0.42)',
  champagneWash: 'rgba(205,184,138,0.12)',

  ivory: '#F2ECDD',
  ivorySoft: '#A9A497',
  ivoryFaint: '#64625D',
  onChampagne: '#201C12',

  // Only for mistakes.
  rose: '#C9645E',

  scrim: 'rgba(12,12,14,0.82)',
};

export const fonts = {
  display: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }) as string,
};
