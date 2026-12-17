export const designTokens = {
    light: {
      background: '#F8F9FC',
      surface: '#FFFFFF',
      border: '#E1E6EF',
  
      text: '#101828',
      secondaryText: '#606979',
  
      primary: '#A6CAFF',
      primaryPressed: '#85B5FA',
      onPrimary: '#101828',
  
      selectedDate: '#91BFFF',
      activeTab: '#A6CAFF',
      navigation: '#151721',
  
      lavender: '#C3AEFF',
      orange: '#FFBF70',
      blue: '#ACCFFF',
      pink: '#F5AFE2',
      mint: '#AFE8D4',
      yellow: '#FFE598',
  
      cardText: '#101828',
  
      heatmap: [
        '#E9EFF7',
        '#D5E6FC',
        '#B8D7FF',
        '#8ABCFB',
        '#438BE5',
      ],
    },
  
    dark: {
      background: '#101118',
      surface: '#1B1D27',
      border: '#303443',
  
      text: '#F5F7FC',
      secondaryText: '#AAB4C5',
  
      primary: '#91BFFF',
      primaryPressed: '#76A9EB',
      onPrimary: '#101828',
  
      selectedDate: '#91BFFF',
      activeTab: '#91BFFF',
      navigation: '#191C26',
  
      lavender: '#B8A1FF',
      orange: '#FFB765',
      blue: '#A6CAFF',
      pink: '#ECA4DA',
      mint: '#A8E6CF',
      yellow: '#F5DA88',
  
      cardText: '#101828',
  
      heatmap: [
        '#252E3D',
        '#354D69',
        '#4D7098',
        '#709FD2',
        '#A6CAFF',
      ],
    },
  } as const;
  
  export const spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
  };
  
  export const radius = {
    small: 12,
    medium: 18,
    card: 24,
    hero: 28,
    button: 26,
    circle: 999,
  };
  
  export const typography = {
    pageTitle: 30,
    sectionTitle: 22,
    cardTitle: 18,
    body: 15,
    caption: 13,
    small: 12,
  };
  
  export function getHeatmapColor(
    percentage: number,
    mode: 'light' | 'dark',
  ) {
    const colors = designTokens[mode].heatmap;
  
    if (percentage <= 0) return colors[0];
    if (percentage <= 25) return colors[1];
    if (percentage <= 50) return colors[2];
    if (percentage <= 75) return colors[3];
  
    return colors[4];
  }