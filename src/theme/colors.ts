export type ThemeId = 'graphite' | 'light' | 'neon' | 'oled' | 'steam';

export interface AppTheme {
  id: ThemeId;
  name: string;
  description: string;
  statusBarStyle: 'light' | 'dark';
  bg: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderSubtle: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textSubtle: string;
  actionPrimaryBg: string;
  actionPrimaryText: string;
  green: string;
  greenMuted: string;
  greenBorder: string;
  amber: string;
  red: string;
  steamBlue: string;
  steamBg: string;
  metacriticYellow: string;
  metacriticGreen: string;
}

export const THEMES: Record<ThemeId, AppTheme> = {
  graphite: {
    id: 'graphite',
    name: 'Grafite',
    description: 'Escuro fosco de alto contraste',
    statusBarStyle: 'light',
    bg: '#101113',
    surface: '#18191D',
    surfaceElevated: '#222429',
    border: '#24262C',
    borderSubtle: '#1C1E23',
    borderStrong: '#34373F',
    textPrimary: '#F4F4F5',
    textSecondary: '#A1A1AA',
    textMuted: '#71717A',
    textSubtle: '#52565E',
    actionPrimaryBg: '#F4F4F5',
    actionPrimaryText: '#101113',
    green: '#22C55E',
    greenMuted: 'rgba(34, 197, 94, 0.14)',
    greenBorder: 'rgba(34, 197, 94, 0.35)',
    amber: '#EAB308',
    red: '#EF4444',
    steamBlue: '#66C0F4',
    steamBg: '#1B2838',
    metacriticYellow: '#FFCC33',
    metacriticGreen: '#66CC33',
  },
  light: {
    id: 'light',
    name: 'Branco',
    description: 'Claro e limpo para leitura diurna',
    statusBarStyle: 'dark',
    bg: '#F5F6F8',
    surface: '#FFFFFF',
    surfaceElevated: '#ECEEF2',
    border: '#E2E5EB',
    borderSubtle: '#ECEEF2',
    borderStrong: '#CBD1DC',
    textPrimary: '#111318',
    textSecondary: '#4B5563',
    textMuted: '#6B7280',
    textSubtle: '#9CA3AF',
    actionPrimaryBg: '#111318',
    actionPrimaryText: '#FFFFFF',
    green: '#16A34A',
    greenMuted: 'rgba(22, 163, 74, 0.12)',
    greenBorder: 'rgba(22, 163, 74, 0.35)',
    amber: '#CA8A04',
    red: '#DC2626',
    steamBlue: '#1A73B8',
    steamBg: '#E6F1FA',
    metacriticYellow: '#EAB308',
    metacriticGreen: '#16A34A',
  },
  neon: {
    id: 'neon',
    name: 'Neon',
    description: 'Fundo noturno com acentos ciano e lima',
    statusBarStyle: 'light',
    bg: '#07080F',
    surface: '#101322',
    surfaceElevated: '#181C32',
    border: '#232948',
    borderSubtle: '#171B30',
    borderStrong: '#00F5D4',
    textPrimary: '#F0F6FF',
    textSecondary: '#A5B4D4',
    textMuted: '#6E7DA2',
    textSubtle: '#4A5678',
    actionPrimaryBg: '#00F5D4',
    actionPrimaryText: '#041214',
    green: '#39FF14',
    greenMuted: 'rgba(57, 255, 20, 0.13)',
    greenBorder: 'rgba(57, 255, 20, 0.42)',
    amber: '#FFD60A',
    red: '#FF2A6D',
    steamBlue: '#00D9FF',
    steamBg: '#0E1F33',
    metacriticYellow: '#FFD60A',
    metacriticGreen: '#39FF14',
  },
  oled: {
    id: 'oled',
    name: 'OLED Puro',
    description: 'Preto absoluto para telas AMOLED',
    statusBarStyle: 'light',
    bg: '#000000',
    surface: '#0C0D10',
    surfaceElevated: '#16181D',
    border: '#1F2229',
    borderSubtle: '#14161B',
    borderStrong: '#2E323D',
    textPrimary: '#FFFFFF',
    textSecondary: '#A1A1AA',
    textMuted: '#71717A',
    textSubtle: '#4B4F58',
    actionPrimaryBg: '#FFFFFF',
    actionPrimaryText: '#000000',
    green: '#22C55E',
    greenMuted: 'rgba(34, 197, 94, 0.15)',
    greenBorder: 'rgba(34, 197, 94, 0.4)',
    amber: '#FACC15',
    red: '#EF4444',
    steamBlue: '#66C0F4',
    steamBg: '#121E2B',
    metacriticYellow: '#FFCC33',
    metacriticGreen: '#66CC33',
  },
  steam: {
    id: 'steam',
    name: 'Steam Clássico',
    description: 'Azul ardósia inspirado na loja da Valve',
    statusBarStyle: 'light',
    bg: '#171A21',
    surface: '#1B2838',
    surfaceElevated: '#2A475E',
    border: '#2B3F54',
    borderSubtle: '#213144',
    borderStrong: '#4A6E8C',
    textPrimary: '#E5F0FA',
    textSecondary: '#A9C1D6',
    textMuted: '#7A96AD',
    textSubtle: '#587288',
    actionPrimaryBg: '#66C0F4',
    actionPrimaryText: '#0F1B26',
    green: '#A4D007',
    greenMuted: 'rgba(164, 208, 7, 0.16)',
    greenBorder: 'rgba(164, 208, 7, 0.45)',
    amber: '#F59E0B',
    red: '#F87171',
    steamBlue: '#66C0F4',
    steamBg: '#14202D',
    metacriticYellow: '#FFCC33',
    metacriticGreen: '#A4D007',
  },
};

export const THEME_LIST: AppTheme[] = [
  THEMES.graphite,
  THEMES.light,
  THEMES.neon,
  THEMES.oled,
  THEMES.steam,
];

// Default export kept for backwards reference if needed
export const Colors = THEMES.graphite;
