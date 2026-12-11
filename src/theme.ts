import { Platform } from 'react-native';

/**
 * Near-black with soft raised surfaces, warm ivory type, muted champagne accents.
 * Depth comes from a faint light rim on top and a soft dark shadow underneath.
 */
export const colors = {
  bg: '#0D0D0E',
  surface: '#151516',
  surfaceRaised: '#1E1E21',
  panelTop: '#1D1D1F',
  panelBottom: '#121213',
  edge: 'rgba(255,255,255,0.08)',
  edgeSoft: 'rgba(255,255,255,0.05)',
  well: '#09090A',

  // Given tiles
  tile: '#232326',
  tileFillTop: '#2D2D32',
  tileFillBottom: '#1C1C1F',
  tileEdge: 'rgba(255,255,255,0.11)',

  champagne: '#D8BF8A',
  champagneTop: '#E9D8B0',
  champagneBottom: '#B49C66',
  champagneDim: 'rgba(216,191,138,0.55)',
  champagneWash: 'rgba(216,191,138,0.10)',

  ivory: '#EEE8D9',
  ivorySoft: '#A39E92',
  ivoryFaint: '#66635C',
  onChampagne: '#1E1A10',

  // Only for mistakes.
  rose: '#C9645E',

  scrim: 'rgba(6,6,7,0.84)',
};

export const gradients = {
  panel: [colors.panelTop, colors.panelBottom] as const,
  tile: [colors.tileFillTop, colors.tileFillBottom] as const,
  champagne: [colors.champagneTop, colors.champagne, colors.champagneBottom] as const,
};

export const fonts = {
  display: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }) as string,
};
