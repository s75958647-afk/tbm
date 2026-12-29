export const TNM_COLORS = {
  primaryEmerald: '#005522',
  deepForest: '#003B1B',
  royalGold: '#D6A326',
  lightGold: '#F4D77A',
  warmIvory: '#FFFDF5',
  softMint: '#E8F4E9',
  primaryText: '#18251D',
  secondaryText: '#68756C',
  background: '#F7F8F4',
  white: '#FFFFFF',
  border: '#DCE5DD',
  danger: '#B42318',
  dangerBg: '#FEF3F2',
  warning: '#B54708',
  warningBg: '#FFFAEB',
  success: '#067647',
  successBg: '#ECFDF3',
} as const;

export type TnmColorKey = keyof typeof TNM_COLORS;

export interface WhiteLabelThemeConfig {
  primary: string;
  deepForest: string;
  royalGold: string;
  lightGold: string;
  warmIvory: string;
  softMint: string;
  textPrimary: string;
  textSecondary: string;
  background: string;
}

export const DEFAULT_WHITE_LABEL_THEME: WhiteLabelThemeConfig = {
  primary: TNM_COLORS.primaryEmerald,
  deepForest: TNM_COLORS.deepForest,
  royalGold: TNM_COLORS.royalGold,
  lightGold: TNM_COLORS.lightGold,
  warmIvory: TNM_COLORS.warmIvory,
  softMint: TNM_COLORS.softMint,
  textPrimary: TNM_COLORS.primaryText,
  textSecondary: TNM_COLORS.secondaryText,
  background: TNM_COLORS.background,
};

export function resolveAppTheme(config?: Record<string, string> | null): WhiteLabelThemeConfig {
  return {
    ...DEFAULT_WHITE_LABEL_THEME,
    ...(config ?? {}),
  };
}
