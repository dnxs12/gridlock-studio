import type {
  BrandTokens,
  ColumnCount,
  ColumnTrack,
  ComputedElement,
  ComputedLayout,
  CtaLayout,
  DividerLayout,
  GridUnit,
  HeadlineLayout,
  ImageLayout,
  LogoLayout,
  PresetConfig,
  PresetId,
  RawJsonTokens,
  StudioState,
  SubheadLayout,
} from "../types/layout";

export const PRESETS: PresetConfig[] = [
  {
    id: "poster-4-5",
    label: "Poster 4:5",
    width: 1080,
    height: 1350,
    baseBody: 27,
    defaultColumns: 8,
    defaultMargin: 64,
  },
  {
    id: "social-16-9",
    label: "Social 16:9",
    width: 1200,
    height: 675,
    baseBody: 21,
    defaultColumns: 12,
    defaultMargin: 48,
  },
  {
    id: "slide-16-9",
    label: "Slide 16:9",
    width: 1920,
    height: 1080,
    baseBody: 30,
    defaultColumns: 12,
    defaultMargin: 80,
  },
  {
    id: "mobile-9-16",
    label: "Mobile 9:16",
    width: 1080,
    height: 1920,
    baseBody: 30,
    defaultColumns: 6,
    defaultMargin: 64,
  },
];

export const GRID_UNITS: GridUnit[] = [8, 12, 16];
export const COLUMN_OPTIONS: ColumnCount[] = [4, 6, 8, 12];

export const DEFAULT_STATE: StudioState = {
  presetId: "poster-4-5",
  copy: {
    headline: "Modular grid systems for modern print",
    subhead:
      "Every element derives its coordinates, measure, and vertical rhythm from a single locked baseline unit.",
    cta: "Open specification",
  },
  tokens: {
    accentColor: "#1646B8",
    backgroundColor: "#FAFAF8",
    gridUnit: 8,
    margin: 64,
    columns: 8,
    typeScale: 1.28,
  },
  layout: {
    alignment: "left",
    baselineSnap: true,
    lockToGrid: true,
  },
  media: {
    logo: null,
    logoCorner: "top-left",
    logoPlate: "none",
    image: null,
    imageSlot: "framed-block",
    scrimOpacity: 0,
  },
};

export const FONT_FAMILY_SANS =
  '"Geist", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Helvetica, Arial, sans-serif';

export function getPreset(presetId: PresetId): PresetConfig {
  return PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
}

export function normalizeHex(input: string): string | null {
  const trimmed = input.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(trimmed)) {
    return `#${trimmed.toUpperCase()}`;
  }
  return null;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = normalizeHex(hex) ?? "#FFFFFF";
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);
  return [r, g, b];
}

export function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function pickContrastText(bgHex: string): string {
  const darkInk = "#141413";
  const lightInk = "#F5F5F3";
  return getContrastRatio(bgHex, darkInk) >= getContrastRatio(bgHex, lightInk)
    ? darkInk
    : lightInk;
}

export function isDarkColor(hex: string): boolean {
  return pickContrastText(hex) === "#F5F5F3";
}

function roundMetric(value: number): number {
  return Math.round(value * 10) / 10;
}

function snapNearest(value: number, unit: number, enabled: boolean): number {
  if (!enabled) return roundMetric(value);
  return Math.round(value / unit) * unit;
}

function snapUp(value: number, unit: number, enabled: boolean): number {
  if (!enabled) return roundMetric(value);
  return Math.ceil((value - 0.0001) / unit) * unit;
}

function snapDown(value: number, unit: number, enabled: boolean): number {
  if (!enabled) return roundMetric(value);
  return Math.floor((value + 0.0001) / unit) * unit;
}

/**
 * Character width estimates tuned to Geist and neo-grotesque fallback metrics (em units).
 */
function charWidthEm(ch: string, weight: 400 | 500 | 600): number {
  let w = 0.56;
  if (ch === " ") w = 0.27;
  else if ("iljI|!.,:;'`".includes(ch)) w = 0.27;
  else if ("frt()-/\\[]{}".includes(ch)) w = 0.39;
  else if ("mw".includes(ch)) w = 0.86;
  else if ("MW".includes(ch)) w = 0.90;
  else if ("QGODC".includes(ch)) w = 0.76;
  else if ("ABCDEFHJKLMNPQRSTUVWXYZ".includes(ch)) w = 0.68;
  else if ("0123456789".includes(ch)) w = 0.60;
  else if ("ksvxyz".includes(ch)) w = 0.52;
  else if ("@%&".includes(ch)) w = 0.86;
  else if (ch.charCodeAt(0) > 0x2e7f) w = 1.04;

  // Weight widening plus conservative fit margin so glyphs stay inside safe column edges.
  if (weight === 600) w *= 1.08;
  else if (weight === 500) w *= 1.05;
  else w *= 1.03;
  return w;
}

export function measureTextWidth(
  text: string,
  fontSize: number,
  weight: 400 | 500 | 600 = 400,
  letterSpacingEm = 0
): number {
  if (!text) return 0;
  let totalEm = 0;
  for (let i = 0; i < text.length; i += 1) {
    totalEm += charWidthEm(text[i], weight);
    if (i < text.length - 1) {
      totalEm += letterSpacingEm;
    }
  }
  return totalEm * fontSize;
}

interface WrapResult {
  lines: string[];
  widestLine: number;
  hadUnbreakableOverflow: boolean;
}

function wrapTextLines(
  rawText: string,
  maxWidth: number,
  fontSize: number,
  weight: 400 | 500 | 600,
  letterSpacingEm: number
): WrapResult {
  const safeText = rawText.replace(/\r\n/g, "\n").trim();
  if (!safeText) {
    return { lines: [""], widestLine: 0, hadUnbreakableOverflow: false };
  }

  const paragraphs = safeText.split("\n");
  const lines: string[] = [];
  let widestLine = 0;
  let hadUnbreakableOverflow = false;

  for (const para of paragraphs) {
    const trimmedPara = para.trim();
    if (!trimmedPara) {
      lines.push("");
      continue;
    }

    const words = trimmedPara.split(/\s+/);
    let currentLine = "";

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      const candidateWidth = measureTextWidth(
        candidate,
        fontSize,
        weight,
        letterSpacingEm
      );

      if (candidateWidth <= maxWidth) {
        currentLine = candidate;
        continue;
      }

      if (currentLine) {
        const lineW = measureTextWidth(
          currentLine,
          fontSize,
          weight,
          letterSpacingEm
        );
        widestLine = Math.max(widestLine, lineW);
        lines.push(currentLine);
      }

      const wordWidth = measureTextWidth(word, fontSize, weight, letterSpacingEm);
      if (wordWidth <= maxWidth) {
        currentLine = word;
      } else {
        // Hard-break words wider than the container width so text stays deterministic.
        let chunk = "";
        for (const ch of word) {
          const nextChunk = chunk + ch;
          const nextW = measureTextWidth(
            nextChunk,
            fontSize,
            weight,
            letterSpacingEm
          );
          if (chunk && nextW > maxWidth) {
            const cw = measureTextWidth(chunk, fontSize, weight, letterSpacingEm);
            widestLine = Math.max(widestLine, cw);
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk = nextChunk;
          }
        }
        if (chunk) {
          const cw = measureTextWidth(chunk, fontSize, weight, letterSpacingEm);
          if (cw > maxWidth + 0.5) {
            hadUnbreakableOverflow = true;
          }
          currentLine = chunk;
        } else {
          currentLine = "";
        }
      }
    }

    if (currentLine) {
      const lineW = measureTextWidth(
        currentLine,
        fontSize,
        weight,
        letterSpacingEm
      );
      widestLine = Math.max(widestLine, lineW);
      lines.push(currentLine);
    }
  }

  return {
    lines: lines.length > 0 ? lines : [""],
    widestLine,
    hadUnbreakableOverflow,
  };
}

function spanCols(
  columns: ColumnTrack[],
  startIndex: number,
  endIndex: number
): { x: number; width: number; colStart: number; colEnd: number } {
  const clampedStart = Math.max(0, Math.min(columns.length - 1, startIndex));
  const clampedEnd = Math.max(clampedStart, Math.min(columns.length - 1, endIndex));
  const first = columns[clampedStart];
  const last = columns[clampedEnd];
  return {
    x: first.x,
    width: last.x + last.width - first.x,
    colStart: clampedStart + 1,
    colEnd: clampedEnd + 1,
  };
}

function formatColSpan(colStart: number, colEnd: number): string {
  return colStart === colEnd ? `${colStart}` : `${colStart}-${colEnd}`;
}

function findColumnSpanForRect(
  columns: ColumnTrack[],
  x: number,
  w: number
): { colStart: number; colEnd: number } {
  const right = x + w;
  let start = 1;
  let end = columns.length;
  let minStartDist = Infinity;
  let minEndDist = Infinity;

  for (const col of columns) {
    const startDist = Math.abs(col.x - x);
    if (startDist < minStartDist) {
      minStartDist = startDist;
      start = col.index + 1;
    }
    const endDist = Math.abs(col.x + col.width - right);
    if (endDist < minEndDist) {
      minEndDist = endDist;
      end = col.index + 1;
    }
  }

  if (end < start) {
    end = start;
  }
  return { colStart: start, colEnd: end };
}

function rectOverlaps(a: ComputedElement, b: ComputedElement): boolean {
  const eps = 0.25;
  return (
    a.x < b.x + b.w - eps &&
    a.x + a.w > b.x + eps &&
    a.y < b.y + b.h - eps &&
    a.y + a.h > b.y + eps
  );
}

export function computeLayout(state: StudioState): ComputedLayout {
  const preset = getPreset(state.presetId);
  const { copy, tokens, layout, media } = state;
  const gridUnit = tokens.gridUnit;
  const lock = layout.lockToGrid;
  const baselineSnap = layout.baselineSnap;

  const margin = Math.max(16, Math.min(96, tokens.margin));
  const safeX = margin;
  const safeY = margin;
  const safeW = preset.width - margin * 2;
  const safeH = preset.height - margin * 2;

  const gutter = lock ? gridUnit * 2 : roundMetric(gridUnit * 1.5);
  const totalGutter = gutter * (tokens.columns - 1);
  const columnWidth = Math.max(16, (safeW - totalGutter) / tokens.columns);

  const columns: ColumnTrack[] = Array.from({ length: tokens.columns }, (_, i) => ({
    index: i,
    x: safeX + i * (columnWidth + gutter),
    width: columnWidth,
  }));

  const bgHex = normalizeHex(tokens.backgroundColor) ?? "#FAFAF8";
  const accentHex = normalizeHex(tokens.accentColor) ?? "#1646B8";
  const scrimOpacity = Math.max(0, Math.min(0.85, media.scrimOpacity));
  const scrimColor = "#141413";
  const isFullBleedImage = Boolean(media.image && media.imageSlot === "full-bleed");
  const isRightSplitImage = Boolean(media.image && media.imageSlot === "right-split");
  const isLandscape = preset.width >= preset.height;
  const isSideFramedImage = Boolean(
    media.image && media.imageSlot === "framed-block" && isLandscape
  );
  const isStackedFramedImage = Boolean(
    media.image && media.imageSlot === "framed-block" && !isLandscape
  );
  const hasSideImage = isRightSplitImage || isSideFramedImage;

  const darkSurface =
    isDarkColor(bgHex) || (isFullBleedImage && scrimOpacity >= 0.22);
  const foregroundColor = darkSurface ? "#F5F5F3" : "#141413";
  const mutedForegroundColor = foregroundColor;
  const dividerColor = isFullBleedImage && scrimOpacity >= 0.22
    ? getContrastRatio(scrimColor, accentHex) >= 2.8
      ? accentHex
      : foregroundColor
    : getContrastRatio(bgHex, accentHex) >= 2.6
      ? accentHex
      : foregroundColor;
  const ctaTextColor = pickContrastText(accentHex);

  const colCount = tokens.columns;
  const splitColCount = colCount / 2;
  const isCompactLandscape = preset.height < 800;

  // Compute safe-bounds checks per element.
  const boundsEps = 0.5;
  const checkBounds = (
    x: number,
    y: number,
    w: number,
    h: number,
    extraReason?: string
  ): string[] => {
    const reasons: string[] = [];
    if (x < safeX - boundsEps) reasons.push("left");
    if (y < safeY - boundsEps) reasons.push("top");
    if (x + w > safeX + safeW + boundsEps) reasons.push("right");
    if (y + h > safeY + safeH + boundsEps) reasons.push("bottom");
    if (extraReason) reasons.push(extraReason);
    return reasons;
  };

  // Optional logo locked to a top-left or top-right corner column cell inside safe margins.
  let logoLayout: LogoLayout | null = null;
  let contentTopY = safeY;
  if (media.logo) {
    const logoColSpan =
      colCount === 4 ? 1 : colCount === 6 ? 2 : colCount === 8 ? 2 : 3;
    const clampedLogoSpan = hasSideImage
      ? Math.min(logoColSpan, splitColCount)
      : logoColSpan;
    const logoSpan =
      media.logoCorner === "top-left"
        ? spanCols(columns, 0, clampedLogoSpan - 1)
        : spanCols(columns, colCount - clampedLogoSpan, colCount - 1);

    const maxCellW = roundMetric(Math.max(48, logoSpan.width));
    const maxCellH = isCompactLandscape
      ? snapUp(40, gridUnit, lock)
      : snapUp(preset.width >= 1920 ? 56 : 48, gridUnit, lock);
    const hasPlate = media.logoPlate !== "none";
    const platePadX = hasPlate ? (lock ? gridUnit : 8) : 0;
    const platePadY = hasPlate ? (lock ? Math.max(4, gridUnit * 0.5) : 6) : 0;
    const innerMaxW = roundMetric(Math.max(24, maxCellW - platePadX * 2));
    const innerMaxH = roundMetric(Math.max(16, maxCellH - platePadY * 2));

    const natW = Math.max(1, media.logo.naturalWidth || 1);
    const natH = Math.max(1, media.logo.naturalHeight || 1);
    const aspect = natW / natH;

    let innerW = innerMaxW;
    let innerH = innerW / aspect;
    if (innerH > innerMaxH) {
      innerH = innerMaxH;
      innerW = innerH * aspect;
    }

    const snappedInnerW = roundMetric(Math.max(16, Math.min(innerMaxW, innerW)));
    const snappedInnerH = roundMetric(Math.max(12, Math.min(innerMaxH, innerH)));
    const boxW = roundMetric(snappedInnerW + platePadX * 2);
    const boxH = roundMetric(snappedInnerH + platePadY * 2);

    const logoX =
      media.logoCorner === "top-left"
        ? safeX
        : roundMetric(safeX + safeW - boxW);
    const logoY = safeY;
    const logoOverflowReasons = checkBounds(logoX, logoY, boxW, boxH);

    const plateFill =
      media.logoPlate === "light"
        ? "#FAFAF8"
        : media.logoPlate === "dark"
          ? "#141413"
          : null;
    const plateStroke =
      media.logoPlate === "light"
        ? "#D6D6D0"
        : media.logoPlate === "dark"
          ? "#2E2E2B"
          : null;

    logoLayout = {
      id: "logo",
      label: "Logo",
      x: roundMetric(logoX),
      y: roundMetric(logoY),
      w: boxW,
      h: boxH,
      colStart: logoSpan.colStart,
      colEnd: logoSpan.colEnd,
      colSpanLabel: formatColSpan(logoSpan.colStart, logoSpan.colEnd),
      overflows: logoOverflowReasons.length > 0,
      overlaps: false,
      overflowReasons: logoOverflowReasons,
      dataUrl: media.logo.dataUrl,
      corner: media.logoCorner,
      plate: media.logoPlate,
      plateFill,
      plateStroke,
      innerX: roundMetric(logoX + platePadX),
      innerY: roundMetric(logoY + platePadY),
      innerW: snappedInnerW,
      innerH: snappedInnerH,
      preserveAspectRatio:
        hasPlate
          ? "xMidYMid meet"
          : media.logoCorner === "top-left"
            ? "xMinYMid meet"
            : "xMaxYMid meet",
    };

    const gapAfterLogo = lock
      ? gridUnit * (isCompactLandscape ? 2 : 3)
      : roundMetric(gridUnit * (isCompactLandscape ? 2 : 2.8));
    contentTopY = baselineSnap
      ? snapUp(logoY + Math.max(maxCellH, boxH) + gapAfterLogo, gridUnit, true)
      : roundMetric(logoY + Math.max(maxCellH, boxH) + gapAfterLogo);
  }

  // Determine the horizontal column budget available to typography and CTA.
  const textColStartBound = 0;
  const textColEndBound = hasSideImage ? splitColCount - 1 : colCount - 1;
  const textColCount = textColEndBound - textColStartBound + 1;
  const textRegionSpan = spanCols(columns, textColStartBound, textColEndBound);
  const textRegionLeft = textRegionSpan.x;
  const textRegionRight = textRegionSpan.x + textRegionSpan.width;
  const textRegionWidth = textRegionSpan.width;

  // Slightly tighten headline scale in side-split layouts so copy fits its half gracefully.
  const scale = Math.max(1.15, Math.min(1.5, tokens.typeScale));
  const splitBodyFactor = hasSideImage ? (isCompactLandscape ? 0.88 : 0.86) : 1;
  const rawHeadlineSize =
    preset.baseBody * splitBodyFactor * Math.pow(scale, hasSideImage ? 3.2 : 3.7);
  const rawSubheadSize =
    preset.baseBody * (hasSideImage ? 0.92 : 1) * Math.pow(scale, 0.25);
  const rawCtaSize = Math.max(14, preset.baseBody * (hasSideImage ? 0.8 : 0.84));

  const headlineFontSize = lock ? Math.round(rawHeadlineSize) : roundMetric(rawHeadlineSize);
  const subheadFontSize = lock ? Math.round(rawSubheadSize) : roundMetric(rawSubheadSize);
  const ctaFontSize = lock ? Math.round(rawCtaSize) : roundMetric(rawCtaSize);

  const headlineLineHeight = baselineSnap
    ? snapUp(headlineFontSize * 1.06, gridUnit, true)
    : roundMetric(headlineFontSize * 1.06);

  const subheadLineHeight = baselineSnap
    ? snapUp(subheadFontSize * 1.4, gridUnit, true)
    : roundMetric(subheadFontSize * 1.4);

  // Determine horizontal column spans for headline, divider, and subhead.
  let headlineStartIdx = textColStartBound;
  let headlineEndIdx = textColEndBound;
  let dividerStartIdx = textColStartBound;
  let dividerEndIdx = textColEndBound;
  let subheadStartIdx = textColStartBound;
  let subheadEndIdx = textColEndBound;

  if (hasSideImage) {
    // Inside a half-width text region, keep clean balanced measures with zero collision.
    headlineStartIdx = textColStartBound;
    headlineEndIdx = textColEndBound;
    dividerStartIdx =
      layout.alignment === "center" && textColCount >= 4
        ? textColStartBound + 1
        : textColStartBound;
    dividerEndIdx =
      layout.alignment === "center" && textColCount >= 4
        ? textColEndBound - 1
        : textColEndBound;
    subheadStartIdx = textColStartBound;
    subheadEndIdx = textColEndBound;
  } else if (layout.alignment === "left") {
    headlineStartIdx = 0;
    headlineEndIdx = colCount - 1;
    dividerStartIdx = 0;
    dividerEndIdx = colCount - 1;
    subheadStartIdx = 0;
    const subSpan =
      colCount === 4 ? 3 : colCount === 6 ? 4 : colCount === 8 ? 5 : 7;
    subheadEndIdx = Math.min(colCount - 1, subSpan - 1);
  } else if (layout.alignment === "center") {
    if (colCount === 12) {
      headlineStartIdx = 1;
      headlineEndIdx = 10;
      subheadStartIdx = 2;
      subheadEndIdx = 9;
      dividerStartIdx = 4;
      dividerEndIdx = 7;
    } else if (colCount === 8) {
      headlineStartIdx = 0;
      headlineEndIdx = 7;
      subheadStartIdx = 1;
      subheadEndIdx = 6;
      dividerStartIdx = 2;
      dividerEndIdx = 5;
    } else if (colCount === 6) {
      headlineStartIdx = 0;
      headlineEndIdx = 5;
      subheadStartIdx = 1;
      subheadEndIdx = 4;
      dividerStartIdx = 2;
      dividerEndIdx = 3;
    } else {
      headlineStartIdx = 0;
      headlineEndIdx = 3;
      subheadStartIdx = 0;
      subheadEndIdx = 3;
      dividerStartIdx = 1;
      dividerEndIdx = 2;
    }
  } else {
    headlineStartIdx = 0;
    headlineEndIdx = colCount - 1;
    dividerStartIdx = 0;
    dividerEndIdx = colCount - 1;
    if (colCount === 12) {
      subheadStartIdx = 7;
      subheadEndIdx = 11;
    } else if (colCount === 8) {
      subheadStartIdx = 4;
      subheadEndIdx = 7;
    } else if (colCount === 6) {
      subheadStartIdx = 3;
      subheadEndIdx = 5;
    } else {
      subheadStartIdx = 2;
      subheadEndIdx = 3;
    }
  }

  const headlineSpan = spanCols(columns, headlineStartIdx, headlineEndIdx);
  const dividerSpan = spanCols(columns, dividerStartIdx, dividerEndIdx);
  const subheadSpan = spanCols(columns, subheadStartIdx, subheadEndIdx);

  const headlineX = snapUp(
    headlineSpan.x,
    gridUnit,
    lock && headlineStartIdx > textColStartBound
  );
  const headlineRight =
    headlineEndIdx === textColEndBound
      ? headlineSpan.x + headlineSpan.width
      : snapDown(headlineSpan.x + headlineSpan.width, gridUnit, lock);
  const headlineW = roundMetric(Math.max(40, headlineRight - headlineX));

  const dividerX =
    dividerStartIdx === textColStartBound
      ? dividerSpan.x
      : snapNearest(dividerSpan.x, gridUnit, lock);
  const dividerRight =
    dividerEndIdx === textColEndBound
      ? dividerSpan.x + dividerSpan.width
      : snapNearest(dividerSpan.x + dividerSpan.width, gridUnit, lock);
  const dividerW = roundMetric(Math.max(40, dividerRight - dividerX));

  const subheadX =
    subheadStartIdx === textColStartBound
      ? subheadSpan.x
      : snapNearest(subheadSpan.x, gridUnit, lock);
  const subheadRight =
    subheadEndIdx === textColEndBound
      ? subheadSpan.x + subheadSpan.width
      : snapNearest(subheadSpan.x + subheadSpan.width, gridUnit, lock);
  const subheadW = roundMetric(Math.max(40, subheadRight - subheadX));

  const headlineLetterSpacing = -0.025;
  const subheadLetterSpacing = 0;
  const ctaLetterSpacing = -0.005;

  const headlineWrap = wrapTextLines(
    copy.headline || "Untitled layout",
    headlineW,
    headlineFontSize,
    600,
    headlineLetterSpacing
  );
  const subheadWrap = wrapTextLines(
    copy.subhead || "",
    subheadW,
    subheadFontSize,
    400,
    subheadLetterSpacing
  );

  const headlineH = roundMetric(headlineWrap.lines.length * headlineLineHeight);
  const dividerStroke = preset.width >= 1920 ? 3 : 2;
  const dividerH = dividerStroke;
  const subheadH = roundMetric(subheadWrap.lines.length * subheadLineHeight);

  const ctaLabel = (copy.cta || "Action").trim() || "Action";
  const ctaTextW = measureTextWidth(ctaLabel, ctaFontSize, 500, ctaLetterSpacing);
  const ctaPadX = lock
    ? Math.min(gridUnit * 3, Math.max(gridUnit * 2, snapUp(ctaFontSize * 1.1, gridUnit, true)))
    : roundMetric(ctaFontSize * 1.1);
  const ctaPadY = lock ? gridUnit * 1.5 : roundMetric(ctaFontSize * 0.65);
  const rawCtaW = ctaTextW + ctaPadX * 2;
  const rawCtaH = ctaFontSize + ctaPadY * 2;

  const ctaW = lock ? snapUp(rawCtaW, gridUnit, true) : roundMetric(rawCtaW);
  const ctaH = lock ? snapUp(rawCtaH, gridUnit, true) : roundMetric(rawCtaH);

  let ctaX = textRegionLeft;
  if (layout.alignment === "center") {
    ctaX = snapNearest(textRegionLeft + (textRegionWidth - ctaW) / 2, gridUnit, lock);
  } else if (layout.alignment === "grid-edge") {
    ctaX = snapDown(textRegionRight - ctaW, gridUnit, lock);
  } else {
    ctaX = textRegionLeft;
  }

  // Vertical spacing rhythm derived from the base grid unit.
  const gapAfterHeadline = lock
    ? gridUnit * (isCompactLandscape ? 2 : 3)
    : roundMetric(gridUnit * (isCompactLandscape ? 2 : 3.2));
  const gapAfterDivider = lock
    ? gridUnit * (isCompactLandscape ? 2 : 2)
    : roundMetric(gridUnit * (isCompactLandscape ? 2 : 2.5));
  const minGapBeforeCta = lock
    ? gridUnit * (isCompactLandscape ? 2 : 3)
    : roundMetric(gridUnit * (isCompactLandscape ? 2.2 : 3));

  const availSafeH = Math.max(0, safeY + safeH - contentTopY);
  const stackHeight =
    headlineH + gapAfterHeadline + dividerH + gapAfterDivider + subheadH + minGapBeforeCta + ctaH;

  let headlineY = contentTopY;
  let dividerY = 0;
  let subheadY = 0;
  let ctaY = 0;
  let imageLayout: ImageLayout | null = null;

  if (isStackedFramedImage && media.image) {
    // Portrait framed block: image occupies the grid-locked central band between subhead and CTA.
    const bandGap = lock ? gridUnit * 3 : roundMetric(gridUnit * 2.8);
    headlineY = contentTopY;
    dividerY = baselineSnap
      ? snapUp(headlineY + headlineH + gapAfterHeadline, gridUnit, true)
      : roundMetric(headlineY + headlineH + gapAfterHeadline);
    subheadY = baselineSnap
      ? snapUp(dividerY + dividerH + gapAfterDivider, gridUnit, true)
      : roundMetric(dividerY + dividerH + gapAfterDivider);

    const imgTop = baselineSnap
      ? snapUp(subheadY + subheadH + bandGap, gridUnit, true)
      : roundMetric(subheadY + subheadH + bandGap);
    const bottomCtaY = snapDown(safeY + safeH - ctaH, gridUnit, lock);
    const maxImgH = bottomCtaY - bandGap - imgTop;
    const minImgH = lock ? gridUnit * 12 : 120;
    const imgH =
      maxImgH >= minImgH
        ? snapDown(maxImgH, gridUnit, lock)
        : roundMetric(minImgH);

    const minCtaY = baselineSnap
      ? snapUp(imgTop + imgH + bandGap, gridUnit, true)
      : roundMetric(imgTop + imgH + bandGap);
    ctaY = Math.max(minCtaY, bottomCtaY);

    const imgOverflowReasons = checkBounds(safeX, imgTop, safeW, imgH);
    imageLayout = {
      id: "image",
      label: "Image",
      x: roundMetric(safeX),
      y: roundMetric(imgTop),
      w: roundMetric(safeW),
      h: roundMetric(imgH),
      colStart: 1,
      colEnd: colCount,
      colSpanLabel: formatColSpan(1, colCount),
      overflows: imgOverflowReasons.length > 0,
      overlaps: false,
      overflowReasons: imgOverflowReasons,
      dataUrl: media.image.dataUrl,
      slot: "framed-block",
      scrimOpacity,
      scrimColor,
      showFrame: true,
    };
  } else if (layout.alignment === "center") {
    const centeredTop = contentTopY + (availSafeH - stackHeight) / 2;
    headlineY =
      stackHeight <= availSafeH
        ? Math.max(contentTopY, snapNearest(centeredTop, gridUnit, lock))
        : contentTopY;
    dividerY = baselineSnap
      ? snapUp(headlineY + headlineH + gapAfterHeadline, gridUnit, true)
      : roundMetric(headlineY + headlineH + gapAfterHeadline);
    subheadY = baselineSnap
      ? snapUp(dividerY + dividerH + gapAfterDivider, gridUnit, true)
      : roundMetric(dividerY + dividerH + gapAfterDivider);
    ctaY = baselineSnap
      ? snapUp(subheadY + subheadH + minGapBeforeCta, gridUnit, true)
      : roundMetric(subheadY + subheadH + minGapBeforeCta);
  } else {
    headlineY = contentTopY;
    dividerY = baselineSnap
      ? snapUp(headlineY + headlineH + gapAfterHeadline, gridUnit, true)
      : roundMetric(headlineY + headlineH + gapAfterHeadline);
    subheadY = baselineSnap
      ? snapUp(dividerY + dividerH + gapAfterDivider, gridUnit, true)
      : roundMetric(dividerY + dividerH + gapAfterDivider);

    const minCtaY = baselineSnap
      ? snapUp(subheadY + subheadH + minGapBeforeCta, gridUnit, true)
      : roundMetric(subheadY + subheadH + minGapBeforeCta);
    const anchoredBottomCtaY = snapDown(safeY + safeH - ctaH, gridUnit, lock);
    ctaY = Math.max(minCtaY, anchoredBottomCtaY);
  }

  // Dedicated background or side-column image slots.
  if (media.image && !imageLayout) {
    if (media.imageSlot === "full-bleed") {
      imageLayout = {
        id: "image",
        label: "Image",
        x: 0,
        y: 0,
        w: preset.width,
        h: preset.height,
        colStart: 1,
        colEnd: colCount,
        colSpanLabel: "Full",
        overflows: false,
        overlaps: false,
        overflowReasons: [],
        dataUrl: media.image.dataUrl,
        slot: "full-bleed",
        scrimOpacity,
        scrimColor,
        showFrame: false,
      };
    } else if (media.imageSlot === "right-split") {
      const splitX = roundMetric(preset.width / 2);
      imageLayout = {
        id: "image",
        label: "Image",
        x: splitX,
        y: 0,
        w: roundMetric(preset.width - splitX),
        h: preset.height,
        colStart: splitColCount + 1,
        colEnd: colCount,
        colSpanLabel: formatColSpan(splitColCount + 1, colCount),
        overflows: false,
        overlaps: false,
        overflowReasons: [],
        dataUrl: media.image.dataUrl,
        slot: "right-split",
        scrimOpacity,
        scrimColor,
        showFrame: false,
      };
    } else {
      // Landscape framed block sits cleanly inside right safe columns below any top-right logo.
      const imgSpan = spanCols(columns, splitColCount, colCount - 1);
      const imgX = snapNearest(imgSpan.x, gridUnit, lock);
      const imgRight = safeX + safeW;
      const imgW = roundMetric(Math.max(48, imgRight - imgX));
      const imgTop = logoLayout && media.logoCorner === "top-right" ? contentTopY : safeY;
      const imgBottom = snapDown(safeY + safeH, gridUnit, lock);
      const imgH = roundMetric(Math.max(48, imgBottom - imgTop));
      const imgOverflowReasons = checkBounds(imgX, imgTop, imgW, imgH);

      imageLayout = {
        id: "image",
        label: "Image",
        x: roundMetric(imgX),
        y: roundMetric(imgTop),
        w: imgW,
        h: imgH,
        colStart: imgSpan.colStart,
        colEnd: imgSpan.colEnd,
        colSpanLabel: formatColSpan(imgSpan.colStart, imgSpan.colEnd),
        overflows: imgOverflowReasons.length > 0,
        overlaps: false,
        overflowReasons: imgOverflowReasons,
        dataUrl: media.image.dataUrl,
        slot: "framed-block",
        scrimOpacity,
        scrimColor,
        showFrame: true,
      };
    }
  }

  const headlineAnchor: "start" | "middle" | "end" =
    layout.alignment === "center" ? "middle" : "start";
  const headlineTextX =
    headlineAnchor === "middle" ? roundMetric(headlineX + headlineW / 2) : headlineX;

  const subheadAnchor: "start" | "middle" | "end" =
    layout.alignment === "center" ? "middle" : "start";
  const subheadTextX =
    subheadAnchor === "middle" ? roundMetric(subheadX + subheadW / 2) : subheadX;

  const ctaSpan = findColumnSpanForRect(columns, ctaX, ctaW);

  const headlineOverflowReasons = checkBounds(
    headlineX,
    headlineY,
    headlineW,
    headlineH,
    headlineWrap.hadUnbreakableOverflow ? "word width" : undefined
  );
  const subheadOverflowReasons = checkBounds(
    subheadX,
    subheadY,
    subheadW,
    subheadH,
    subheadWrap.hadUnbreakableOverflow ? "word width" : undefined
  );
  const dividerOverflowReasons = checkBounds(dividerX, dividerY, dividerW, dividerH);
  const ctaOverflowReasons = checkBounds(
    ctaX,
    ctaY,
    ctaW,
    ctaH,
    ctaTextW > textRegionWidth + boundsEps ? "label width" : undefined
  );

  const headline: HeadlineLayout = {
    id: "headline",
    label: "Headline",
    x: roundMetric(headlineX),
    y: roundMetric(headlineY),
    w: roundMetric(headlineW),
    h: roundMetric(headlineH),
    colStart: headlineSpan.colStart,
    colEnd: headlineSpan.colEnd,
    colSpanLabel: formatColSpan(headlineSpan.colStart, headlineSpan.colEnd),
    overflows: headlineOverflowReasons.length > 0,
    overlaps: false,
    overflowReasons: headlineOverflowReasons,
    lines: headlineWrap.lines,
    fontSize: headlineFontSize,
    lineHeight: headlineLineHeight,
    textAnchor: headlineAnchor,
    textX: headlineTextX,
    firstBaselineY: roundMetric(headlineY + headlineFontSize * 0.84),
  };

  const divider: DividerLayout = {
    id: "divider",
    label: "Divider",
    x: roundMetric(dividerX),
    y: roundMetric(dividerY),
    w: roundMetric(dividerW),
    h: roundMetric(dividerH),
    colStart: dividerSpan.colStart,
    colEnd: dividerSpan.colEnd,
    colSpanLabel: formatColSpan(dividerSpan.colStart, dividerSpan.colEnd),
    overflows: dividerOverflowReasons.length > 0,
    overlaps: false,
    overflowReasons: dividerOverflowReasons,
    strokeWidth: dividerStroke,
  };

  const subhead: SubheadLayout = {
    id: "subhead",
    label: "Subhead",
    x: roundMetric(subheadX),
    y: roundMetric(subheadY),
    w: roundMetric(subheadW),
    h: roundMetric(subheadH),
    colStart: subheadSpan.colStart,
    colEnd: subheadSpan.colEnd,
    colSpanLabel: formatColSpan(subheadSpan.colStart, subheadSpan.colEnd),
    overflows: subheadOverflowReasons.length > 0,
    overlaps: false,
    overflowReasons: subheadOverflowReasons,
    lines: subheadWrap.lines,
    fontSize: subheadFontSize,
    lineHeight: subheadLineHeight,
    textAnchor: subheadAnchor,
    textX: subheadTextX,
    firstBaselineY: roundMetric(subheadY + (subheadLineHeight + subheadFontSize * 0.7) / 2),
  };

  const cta: CtaLayout = {
    id: "cta",
    label: "CTA",
    x: roundMetric(ctaX),
    y: roundMetric(ctaY),
    w: roundMetric(ctaW),
    h: roundMetric(ctaH),
    colStart: ctaSpan.colStart,
    colEnd: ctaSpan.colEnd,
    colSpanLabel: formatColSpan(ctaSpan.colStart, ctaSpan.colEnd),
    overflows: ctaOverflowReasons.length > 0,
    overlaps: false,
    overflowReasons: ctaOverflowReasons,
    text: ctaLabel,
    fontSize: ctaFontSize,
    paddingX: ctaPadX,
    paddingY: ctaPadY,
    textX: roundMetric(ctaX + ctaW / 2),
    textY: roundMetric(ctaY + (ctaH + ctaFontSize * 0.7) / 2),
    radius: 3,
  };

  const elements: [HeadlineLayout, SubheadLayout, DividerLayout, CtaLayout] = [
    headline,
    subhead,
    divider,
    cta,
  ];

  // Include foreground elements plus framed image blocks in collision checks.
  const collisionSet: ComputedElement[] = [...elements];
  if (logoLayout) collisionSet.push(logoLayout);
  if (imageLayout && imageLayout.slot === "framed-block") {
    collisionSet.push(imageLayout);
  }

  let overlapCount = 0;
  for (let i = 0; i < collisionSet.length; i += 1) {
    for (let j = i + 1; j < collisionSet.length; j += 1) {
      if (rectOverlaps(collisionSet[i], collisionSet[j])) {
        overlapCount += 1;
        collisionSet[i].overlaps = true;
        collisionSet[j].overlaps = true;
      }
    }
  }

  const tableElements: ComputedElement[] = [...elements];
  if (logoLayout) tableElements.push(logoLayout);
  if (imageLayout) tableElements.push(imageLayout);

  const guideElements: ComputedElement[] = [...elements];
  if (logoLayout) guideElements.push(logoLayout);
  if (imageLayout && imageLayout.slot === "framed-block") {
    guideElements.push(imageLayout);
  }

  const overflowCount = tableElements.filter((el) => el.overflows).length;

  return {
    preset,
    safeX,
    safeY,
    safeW,
    safeH,
    gutter,
    columnWidth: roundMetric(columnWidth),
    columns,
    foregroundColor,
    mutedForegroundColor,
    dividerColor,
    ctaTextColor,
    darkSurface,
    headline,
    subhead,
    divider,
    cta,
    logo: logoLayout,
    image: imageLayout,
    elements,
    tableElements,
    guideElements,
    overlapCount,
    overflowCount,
    snapped: lock,
    baselineGridStep: gridUnit,
  };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Generates a standalone SVG string with embedded base64 media and zero studio overlay guides.
 */
export function renderStandaloneSvg(
  state: StudioState,
  computed: ComputedLayout
): string {
  const { width, height, label } = computed.preset;
  const bgHex = normalizeHex(state.tokens.backgroundColor) ?? "#FAFAF8";
  const accentHex = normalizeHex(state.tokens.accentColor) ?? "#1646B8";
  const { headline, divider, subhead, cta, logo, image } = computed;
  const hasMedia = Boolean(logo || image);
  const clipId = "export-image-clip";

  const headlineTspans = headline.lines
    .map((line, index) => {
      const y = roundMetric(headline.firstBaselineY + index * headline.lineHeight);
      return `      <tspan x="${headline.textX}" y="${y}">${escapeXml(line || " ")}</tspan>`;
    })
    .join("\n");

  const subheadTspans = subhead.lines
    .map((line, index) => {
      const y = roundMetric(subhead.firstBaselineY + index * subhead.lineHeight);
      return `      <tspan x="${subhead.textX}" y="${y}">${escapeXml(line || " ")}</tspan>`;
    })
    .join("\n");

  const lines: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg"${hasMedia ? ' xmlns:xlink="http://www.w3.org/1999/xlink"' : ""} width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `  <title>${escapeXml(label)} - ${escapeXml(state.copy.headline)}</title>`,
  ];

  if (image) {
    lines.push(
      `  <defs>`,
      `    <clipPath id="${clipId}">`,
      `      <rect x="${image.x}" y="${image.y}" width="${image.w}" height="${image.h}" />`,
      `    </clipPath>`,
      `  </defs>`
    );
  }

  lines.push(`  <rect x="0" y="0" width="${width}" height="${height}" fill="${bgHex}" />`);

  if (image) {
    const safeHref = escapeXml(image.dataUrl);
    lines.push(
      `  <g data-layer="image">`,
      `    <image x="${image.x}" y="${image.y}" width="${image.w}" height="${image.h}" href="${safeHref}" xlink:href="${safeHref}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})" />`
    );
    if (image.scrimOpacity > 0) {
      lines.push(
        `    <rect x="${image.x}" y="${image.y}" width="${image.w}" height="${image.h}" fill="${image.scrimColor}" fill-opacity="${image.scrimOpacity.toFixed(2)}" />`
      );
    }
    if (image.showFrame) {
      lines.push(
        `    <rect x="${image.x}" y="${image.y}" width="${image.w}" height="${image.h}" fill="none" stroke="${computed.foregroundColor}" stroke-opacity="0.22" stroke-width="1" />`
      );
    }
    lines.push(`  </g>`);
  }

  lines.push(`  <g data-layer="content">`);

  if (logo) {
    if (logo.plateFill) {
      lines.push(
        `    <rect x="${logo.x}" y="${logo.y}" width="${logo.w}" height="${logo.h}" rx="3" ry="3" fill="${logo.plateFill}" stroke="${logo.plateStroke ?? logo.plateFill}" stroke-width="1" />`
      );
    }
    const safeLogoHref = escapeXml(logo.dataUrl);
    lines.push(
      `    <image x="${logo.innerX}" y="${logo.innerY}" width="${logo.innerW}" height="${logo.innerH}" href="${safeLogoHref}" xlink:href="${safeLogoHref}" preserveAspectRatio="${logo.preserveAspectRatio}" />`
    );
  }

  lines.push(
    `    <text font-family='${FONT_FAMILY_SANS}' font-size="${headline.fontSize}" font-weight="600" letter-spacing="-0.025em" fill="${computed.foregroundColor}" text-anchor="${headline.textAnchor}">`,
    headlineTspans,
    `    </text>`,
    `    <rect x="${divider.x}" y="${divider.y}" width="${divider.w}" height="${divider.h}" fill="${computed.dividerColor}" />`,
    `    <text font-family='${FONT_FAMILY_SANS}' font-size="${subhead.fontSize}" font-weight="400" fill="${computed.mutedForegroundColor}" fill-opacity="0.82" text-anchor="${subhead.textAnchor}">`,
    subheadTspans,
    `    </text>`,
    `    <rect x="${cta.x}" y="${cta.y}" width="${cta.w}" height="${cta.h}" rx="${cta.radius}" ry="${cta.radius}" fill="${accentHex}" />`,
    `    <text x="${cta.textX}" y="${cta.textY}" font-family='${FONT_FAMILY_SANS}' font-size="${cta.fontSize}" font-weight="500" letter-spacing="-0.005em" fill="${computed.ctaTextColor}" text-anchor="middle">${escapeXml(cta.text)}</text>`,
    `  </g>`,
    `</svg>`
  );

  return lines.join("\n");
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSvg(state: StudioState, computed: ComputedLayout): void {
  const svgString = renderStandaloneSvg(state, computed);
  const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
  triggerDownload(blob, `brand-layout-${computed.preset.id}.svg`);
}

export async function downloadPng2x(
  state: StudioState,
  computed: ComputedLayout
): Promise<void> {
  const svgString = renderStandaloneSvg(state, computed);
  const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = new Image();
    img.decoding = "sync";

    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Failed to rasterize SVG"));
      img.src = svgUrl;
    });

    const scale = 2;
    const canvas = document.createElement("canvas");
    canvas.width = computed.preset.width * scale;
    canvas.height = computed.preset.height * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context unavailable");
    }

    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, computed.preset.width, computed.preset.height);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Failed to encode PNG"));
        },
        "image/png",
        1
      );
    });

    triggerDownload(pngBlob, `brand-layout-${computed.preset.id}-2x.png`);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

export function stateToRawJson(state: StudioState): string {
  const payload: RawJsonTokens = {
    preset: state.presetId,
    headline: state.copy.headline,
    subhead: state.copy.subhead,
    cta: state.copy.cta,
    accentColor: state.tokens.accentColor,
    backgroundColor: state.tokens.backgroundColor,
    gridUnit: state.tokens.gridUnit,
    margin: state.tokens.margin,
    columns: state.tokens.columns,
    typeScale: Number(state.tokens.typeScale.toFixed(2)),
    alignment: state.layout.alignment,
    baselineSnap: state.layout.baselineSnap,
  };
  return JSON.stringify(payload, null, 2);
}

export interface JsonParseResult {
  ok: true;
  state: StudioState;
}

export interface JsonParseError {
  ok: false;
  error: string;
}

export function parseRawJsonTokens(
  raw: string,
  current: StudioState
): JsonParseResult | JsonParseError {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Invalid JSON syntax",
    };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "Expected a JSON object" };
  }

  const obj = parsed as Record<string, unknown>;

  const validPresets: PresetId[] = [
    "poster-4-5",
    "social-16-9",
    "slide-16-9",
    "mobile-9-16",
  ];
  let presetId = current.presetId;
  if ("preset" in obj) {
    if (typeof obj.preset === "string" && validPresets.includes(obj.preset as PresetId)) {
      presetId = obj.preset as PresetId;
    } else {
      return { ok: false, error: "Invalid preset value" };
    }
  }

  const nextCopy = { ...current.copy };
  if ("headline" in obj) {
    if (typeof obj.headline !== "string") return { ok: false, error: "headline must be a string" };
    nextCopy.headline = obj.headline;
  }
  if ("subhead" in obj) {
    if (typeof obj.subhead !== "string") return { ok: false, error: "subhead must be a string" };
    nextCopy.subhead = obj.subhead;
  }
  if ("cta" in obj) {
    if (typeof obj.cta !== "string") return { ok: false, error: "cta must be a string" };
    nextCopy.cta = obj.cta;
  }

  const nextTokens: BrandTokens = { ...current.tokens };
  if ("accentColor" in obj) {
    const normalized = typeof obj.accentColor === "string" ? normalizeHex(obj.accentColor) : null;
    if (!normalized) return { ok: false, error: "accentColor must be a valid hex color" };
    nextTokens.accentColor = normalized;
  }
  if ("backgroundColor" in obj) {
    const normalized =
      typeof obj.backgroundColor === "string" ? normalizeHex(obj.backgroundColor) : null;
    if (!normalized) return { ok: false, error: "backgroundColor must be a valid hex color" };
    nextTokens.backgroundColor = normalized;
  }
  if ("gridUnit" in obj) {
    if (obj.gridUnit === 8 || obj.gridUnit === 12 || obj.gridUnit === 16) {
      nextTokens.gridUnit = obj.gridUnit;
    } else {
      return { ok: false, error: "gridUnit must be 8, 12, or 16" };
    }
  }
  if ("margin" in obj) {
    if (typeof obj.margin === "number" && Number.isFinite(obj.margin)) {
      if (obj.margin < 16 || obj.margin > 96) {
        return { ok: false, error: "margin must be between 16 and 96" };
      }
      nextTokens.margin = Math.round(obj.margin);
    } else {
      return { ok: false, error: "margin must be a number" };
    }
  }
  if ("columns" in obj) {
    if (obj.columns === 4 || obj.columns === 6 || obj.columns === 8 || obj.columns === 12) {
      nextTokens.columns = obj.columns;
    } else {
      return { ok: false, error: "columns must be 4, 6, 8, or 12" };
    }
  }
  if ("typeScale" in obj) {
    if (typeof obj.typeScale === "number" && Number.isFinite(obj.typeScale)) {
      if (obj.typeScale < 1.15 || obj.typeScale > 1.5) {
        return { ok: false, error: "typeScale must be between 1.15 and 1.50" };
      }
      nextTokens.typeScale = Number(obj.typeScale.toFixed(2));
    } else {
      return { ok: false, error: "typeScale must be a number" };
    }
  }

  const nextLayout = { ...current.layout };
  if ("alignment" in obj) {
    if (obj.alignment === "left" || obj.alignment === "center" || obj.alignment === "grid-edge") {
      nextLayout.alignment = obj.alignment;
    } else {
      return { ok: false, error: "alignment must be left, center, or grid-edge" };
    }
  }
  if ("baselineSnap" in obj) {
    if (typeof obj.baselineSnap === "boolean") {
      nextLayout.baselineSnap = obj.baselineSnap;
    } else {
      return { ok: false, error: "baselineSnap must be a boolean" };
    }
  }

  return {
    ok: true,
    state: {
      presetId,
      copy: nextCopy,
      tokens: nextTokens,
      layout: nextLayout,
      media: current.media,
    },
  };
}
