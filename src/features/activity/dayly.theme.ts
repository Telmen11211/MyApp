const shared = {
    ink: '#101828',
    nav: '#151721',
    logo: ['#D5EFFF', '#9ACBFF', '#619FF0'] as const,
  };
  export const light = {
    ...shared,
    bg: '#F8F9FC',
    surface: '#FFFFFF',
    line: '#E1E6EF',
    text: '#101828',
    muted: '#606979',
    primary: '#A6CAFF',
    pressed: '#85B5FA',
    date: '#91BFFF',
    accent: '#245FAA',
    progress: '#21599E',
    lavender: '#C3AEFF',
    orange: '#FFBF70',
    blue: '#ACCFFF',
    pink: '#F5AFE2',
    mint: '#AFE8D4',
    yellow: '#FFE598',
    heatmap: ['#E9EFF7', '#D5E6FC', '#B8D7FF', '#8ABCFB', '#438BE5'],
  };
  export type DaylyTheme = typeof light;
  export const darkTheme: DaylyTheme = {
    ...shared,
    bg: '#101118',
    surface: '#1B1D27',
    line: '#303443',
    text: '#F5F7FC',
    muted: '#AAB4C5',
    primary: '#91BFFF',
    pressed: '#76A9EB',
    date: '#91BFFF',
  accent: '#91BFFF',
  progress: '#194B92',
  lavender: '#B8A1FF',
  orange: '#FFB765',
  blue: '#A6CAFF',
  pink: '#ECA4DA',
  mint: '#A8E6CF',
  yellow: '#F5DA88',
  heatmap: ['#252E3D', '#354D69', '#4D7098', '#709FD2', '#A6CAFF'],
};
export function habitColor(id: string, t: DaylyTheme) {
  const known: Record<string, string> = {
    walk: t.orange,
    breathe: t.blue,
    breathing: t.blue,
    water: t.pink,
    stretch: t.mint,
    read: t.lavender,
    gratitude: t.yellow,
  };
  const palette = [t.orange, t.blue, t.pink, t.mint, t.lavender, t.yellow];
  const hash = Array.from(id).reduce(
    (n, c) => (n * 31 + c.charCodeAt(0)) >>> 0,
    0,
  );
  return Object.prototype.hasOwnProperty.call(known, id)
    ? known[id]
    : palette[hash % palette.length];
}

   