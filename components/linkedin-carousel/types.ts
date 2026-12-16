export type SlideType = 'cover' | 'bullets' | 'comparison' | 'quote' | 'stat' | 'cta';

export interface Slide {
  id: string;
  type: SlideType;
  tag: string;
  title: string;
  subtitle?: string;
  footerNote?: string;
  step?: string;
  bullets?: string[];

  // For comparison slides
  comparisonLeftTitle?: string;
  comparisonLeftItems?: string[];
  comparisonRightTitle?: string;
  comparisonRightItems?: string[];

  // For stat slides
  statNumber?: string;
  statLabel?: string;

  // For quote slides
  quoteContent?: string;
  quoteAuthor?: string;
}

export interface StudioTheme {
  id: string;
  name: string;
  desc: string;
  bg: string;
  text: string;
  subtext: string;
  border: string;
  pillBg: string;
  isDark: boolean;
  hasGrid?: boolean;
}

export interface FontPairing {
  id: string;
  name: string;
  desc: string;
  headingClass: string;
  bodyClass: string;
  headingFontFamily: string;
  bodyFontFamily: string;
}

export interface AccentSwatch {
  name: string;
  hex: string;
}

export interface BrandProfile {
  name: string;
  companyName: string;
  handle: string;
  avatarUrl: string;
  brandLogo: string;
  accentColor: string;
  aspectRatio: '4:5' | '1:1';
  showCompanyHeader?: boolean;
  showAuthorFooter?: boolean;
}

export interface StudioSnapshot {
  slides: Slide[];
  activeSlideIndex: number;
  themeId: string;
  fontId: string;
  brand: BrandProfile;
}
