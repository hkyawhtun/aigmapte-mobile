export const colors = {
  navy: '#123A70',
  navyDeep: '#09254A',
  blue: '#176BCE',
  sky: '#39A9F4',
  ice: '#EAF4FF',
  mint: '#12B886',
  lime: '#85C51F',
  amber: '#F6B83C',
  coral: '#F36B5B',
  ink: '#182235',
  muted: '#68758B',
  line: '#E1E8F2',
  canvas: '#F4F7FC',
  white: '#FFFFFF',
};

export const shadow = {
  shadowColor: '#0A2C59', shadowOffset: { width: 0, height: 5 },
  shadowOpacity: 0.09, shadowRadius: 12, elevation: 4,
};

/** Brand tokens from the approved prototype (design/prototype/styles.css). */
export const brand = {
  primary: '#3D6BBA', primary600: '#3360AD', primary700: '#284E92', primary50: '#EEF3FB', primary100: '#DCE6F6',
  navy: '#1B3566',
  red: '#D60D0D', red600: '#B80B0B', red50: '#FDECEC',
  green: '#0E7F57', green50: '#E3F4EC',
  amber: '#9A5300', amber50: '#FFF1DE',
  ink: '#131B2E', ink2: '#445068', muted: '#5F6982',
  line: '#E3E8F0', line2: '#D3DBE7', bg: '#F5F7FB', white: '#FFFFFF',
  speaking: '#3D6BBA', speaking50: '#EEF3FB',
  writing: '#6A4FC4', writing50: '#F0ECFB',
  reading: '#0E7F6A', reading50: '#E2F3EF',
  listening: '#A65A00', listening50: '#FFF1DE',
};

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };

/**
 * Approved design: Concept 01 — Premium Professional
 * (deliverables/AIGMA_PTE_Mobile_Design_Concept_01_Premium.pdf, source design/concepts/c1-premium.js).
 * Gold is an achievement accent only — never the only carrier of meaning.
 */
export const premium = {
  navy: '#0B1A33', navy2: '#13284F', navyGlow: '#1E3A6E',
  blue: '#3D6BBA',
  gold: '#B8924A', gold2: '#D9BF86', goldSoft: '#F3EBDA',
  paper: '#F7F5F0', ink: '#0E1626', ink2: '#3A4357', mute: '#6B7385', onNavy: '#B9C4DA',
  line: '#E5E0D5', track: '#ECE8DF',
  red: '#C8102E', red50: '#FBEDEF', green: '#2F7A57', green50: '#E6F1EB',
  white: '#FFFFFF',
};

/** Font families loaded in App.tsx. With custom fonts set the family per weight — don't use fontWeight. */
export const font = {
  /** Headings and large numbers. */
  display: 'PlusJakartaSans_700Bold',
  /** Highlighted words inside headlines (shown in gold). */
  displayAccent: 'PlusJakartaSans_800ExtraBold',
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
};

/**
 * Semantic colour sets for light and dark mode. UI reads these through `useTheme()`
 * (src/lib/theme.tsx) — never hard-code hex values in screens.
 * Light mode is exactly the approved Concept 01 palette; dark mode keeps the same
 * navy/gold identity on a deep navy canvas.
 */
export type Palette = {
  scheme: 'light' | 'dark';
  bg: string; surface: string; surface2: string;
  hero: string; hero2: string; heroGlow: string; onHero: string; onHeroMute: string;
  /** Progress-bar track on hero (navy) surfaces. */
  heroTrack: string;
  text: string; text2: string; mute: string; placeholder: string;
  line: string; line2: string; track: string;
  primary: string; onPrimary: string; accent: string; link: string;
  gold: string; gold2: string; goldSoft: string; goldBorder: string; goldText: string;
  red: string; redSoft: string; redBorder: string; green: string; greenSoft: string;
  scrim: string; shadow: string; shadowOpacity: number;
};

export const lightPalette: Palette = {
  scheme: 'light',
  bg: premium.paper, surface: premium.white, surface2: premium.paper,
  hero: premium.navy, hero2: premium.navy2, heroGlow: premium.navyGlow, onHero: premium.white, onHeroMute: premium.onNavy, heroTrack: 'rgba(255,255,255,0.14)',
  text: premium.ink, text2: premium.ink2, mute: premium.mute, placeholder: '#A3A9B6',
  line: premium.line, line2: '#CFC8B8', track: premium.track,
  primary: premium.navy, onPrimary: premium.white, accent: premium.navy, link: premium.blue,
  gold: premium.gold, gold2: premium.gold2, goldSoft: premium.goldSoft, goldBorder: '#E7D9B8', goldText: '#6E5422',
  red: premium.red, redSoft: premium.red50, redBorder: '#F1C9D0', green: premium.green, greenSoft: premium.green50,
  scrim: 'rgba(11,26,51,0.5)', shadow: premium.navy, shadowOpacity: 0.07,
};

export const darkPalette: Palette = {
  scheme: 'dark',
  bg: '#070E1B', surface: '#0F1A2D', surface2: '#16233A',
  hero: '#0E2040', hero2: '#18315F', heroGlow: '#22427A', onHero: premium.white, onHeroMute: premium.onNavy, heroTrack: 'rgba(255,255,255,0.14)',
  text: '#EEF1F6', text2: '#C3CAD6', mute: '#8E97A9', placeholder: '#5E687C',
  line: '#22304A', line2: '#33445F', track: '#22304A',
  primary: premium.blue, onPrimary: premium.white, accent: '#AFC3EA', link: '#8FB0EA',
  gold: premium.gold, gold2: premium.gold2, goldSoft: '#261F12', goldBorder: '#4A3D20', goldText: '#E3CC97',
  red: '#FF6B7D', redSoft: '#3A1720', redBorder: '#5C2430', green: '#5CC497', greenSoft: '#13301F',
  scrim: 'rgba(0,0,0,0.6)', shadow: '#000000', shadowOpacity: 0.3,
};
