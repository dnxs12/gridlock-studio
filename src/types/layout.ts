export type PresetId = "poster-4-5" | "social-16-9" | "slide-16-9" | "mobile-9-16";

export type GridUnit = 8 | 12 | 16;

export type ColumnCount = 4 | 6 | 8 | 12;

export type AlignmentMode = "left" | "center" | "grid-edge";

export type LogoCorner = "top-left" | "top-right";

export type LogoPlate = "none" | "light" | "dark";

export type ImageSlot = "full-bleed" | "right-split" | "framed-block";

export interface UploadedAsset {
  name: string;
  mimeType: string;
  dataUrl: string;
  naturalWidth: number;
  naturalHeight: number;
}

export interface MediaState {
  logo: UploadedAsset | null;
  logoCorner: LogoCorner;
  logoPlate: LogoPlate;
  image: UploadedAsset | null;
  imageSlot: ImageSlot;
  scrimOpacity: number;
}

export interface PresetConfig {
  id: PresetId;
  label: string;
  width: number;
  height: number;
  baseBody: number;
  defaultColumns: ColumnCount;
  defaultMargin: number;
}

export interface StudioCopy {
  headline: string;
  subhead: string;
  cta: string;
}

export interface BrandTokens {
  accentColor: string;
  backgroundColor: string;
  gridUnit: GridUnit;
  margin: number;
  columns: ColumnCount;
  typeScale: number;
}

export interface LayoutOptions {
  alignment: AlignmentMode;
  baselineSnap: boolean;
  lockToGrid: boolean;
}

export interface OverlayState {
  grid: boolean;
  margins: boolean;
  crosshairs: boolean;
}

export interface StudioState {
  presetId: PresetId;
  copy: StudioCopy;
  tokens: BrandTokens;
  layout: LayoutOptions;
  media: MediaState;
}

export type ElementId = "headline" | "subhead" | "divider" | "cta" | "logo" | "image";

export interface ComputedElement {
  id: ElementId;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  colStart: number;
  colEnd: number;
  colSpanLabel: string;
  overflows: boolean;
  overlaps: boolean;
  overflowReasons: string[];
}

export interface HeadlineLayout extends ComputedElement {
  id: "headline";
  lines: string[];
  fontSize: number;
  lineHeight: number;
  textAnchor: "start" | "middle" | "end";
  textX: number;
  firstBaselineY: number;
}

export interface SubheadLayout extends ComputedElement {
  id: "subhead";
  lines: string[];
  fontSize: number;
  lineHeight: number;
  textAnchor: "start" | "middle" | "end";
  textX: number;
  firstBaselineY: number;
}

export interface DividerLayout extends ComputedElement {
  id: "divider";
  strokeWidth: number;
}

export interface CtaLayout extends ComputedElement {
  id: "cta";
  text: string;
  fontSize: number;
  paddingX: number;
  paddingY: number;
  textX: number;
  textY: number;
  radius: number;
}

export interface LogoLayout extends ComputedElement {
  id: "logo";
  dataUrl: string;
  corner: LogoCorner;
  plate: LogoPlate;
  plateFill: string | null;
  plateStroke: string | null;
  innerX: number;
  innerY: number;
  innerW: number;
  innerH: number;
  preserveAspectRatio: string;
}

export interface ImageLayout extends ComputedElement {
  id: "image";
  dataUrl: string;
  slot: ImageSlot;
  scrimOpacity: number;
  scrimColor: string;
  showFrame: boolean;
}

export interface ColumnTrack {
  index: number;
  x: number;
  width: number;
}

export interface ComputedLayout {
  preset: PresetConfig;
  safeX: number;
  safeY: number;
  safeW: number;
  safeH: number;
  gutter: number;
  columnWidth: number;
  columns: ColumnTrack[];
  foregroundColor: string;
  mutedForegroundColor: string;
  dividerColor: string;
  ctaTextColor: string;
  darkSurface: boolean;
  headline: HeadlineLayout;
  subhead: SubheadLayout;
  divider: DividerLayout;
  cta: CtaLayout;
  logo: LogoLayout | null;
  image: ImageLayout | null;
  elements: [HeadlineLayout, SubheadLayout, DividerLayout, CtaLayout];
  tableElements: ComputedElement[];
  guideElements: ComputedElement[];
  overlapCount: number;
  overflowCount: number;
  snapped: boolean;
  baselineGridStep: number;
}

export interface RawJsonTokens {
  preset: PresetId;
  headline: string;
  subhead: string;
  cta: string;
  accentColor: string;
  backgroundColor: string;
  gridUnit: GridUnit;
  margin: number;
  columns: ColumnCount;
  typeScale: number;
  alignment: AlignmentMode;
  baselineSnap: boolean;
}
