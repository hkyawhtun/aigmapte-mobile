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
  serif: 'DMSerifDisplay_400Regular',
  serifItalic: 'DMSerifDisplay_400Regular_Italic',
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
};
