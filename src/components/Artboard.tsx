import { useEffect, useRef, useState } from "react";
import { FONT_FAMILY_SANS, normalizeHex } from "../engine/layout";
import type { ComputedLayout, OverlayState, StudioState } from "../types/layout";

interface ArtboardProps {
  state: StudioState;
  computed: ComputedLayout;
  overlays: OverlayState;
}

export function Artboard({ state, computed, overlays }: ArtboardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [boxSize, setBoxSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setBoxSize({
        width: Math.max(0, rect.width),
        height: Math.max(0, rect.height),
      });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const {
    preset,
    safeX,
    safeY,
    safeW,
    safeH,
    headline,
    divider,
    subhead,
    cta,
    logo,
    image,
    darkSurface,
  } = computed;
  const bgHex = normalizeHex(state.tokens.backgroundColor) ?? "#FAFAF8";
  const accentHex = normalizeHex(state.tokens.accentColor) ?? "#1646B8";
  const guideInk = darkSurface ? "#F5F5F3" : "#141413";
  const constraintColor = "#E04F26";
  const clipId = "preview-image-clip";

  // Fit artboard cleanly inside the measured center container without clipping.
  let displayW = preset.width;
  let displayH = preset.height;
  if (boxSize.width > 0 && boxSize.height > 0) {
    const scale = Math.min(boxSize.width / preset.width, boxSize.height / preset.height);
    displayW = Math.max(1, Math.floor(preset.width * scale));
    displayH = Math.max(1, Math.floor(preset.height * scale));
  }

  const unitScale = preset.width / Math.max(1, displayW);
  const crosshairHalf = 7 * unitScale;
  const tickLen = 8 * unitScale;

  // Compute baseline horizontal grid lines at a crisp visual density.
  const baselineLines: Array<{ y: number; major: boolean }> = [];
  if (overlays.grid) {
    const step = state.tokens.gridUnit;
    const drawStep = preset.height > 1400 && step === 8 ? step * 2 : step;
    const majorStep = step * 4;
    for (let y = drawStep; y < preset.height; y += drawStep) {
      baselineLines.push({ y, major: y % majorStep === 0 });
    }
  }

  // Determine vertical anchor guides for crosshair overlay.
  const verticalGuides: number[] = [];
  if (overlays.crosshairs) {
    if (state.layout.alignment === "center" && image?.slot !== "right-split") {
      verticalGuides.push(headline.x + headline.w / 2);
      verticalGuides.push(subhead.x, subhead.x + subhead.w);
    } else if (state.layout.alignment === "grid-edge") {
      verticalGuides.push(headline.x, subhead.x, headline.x + headline.w);
    } else {
      verticalGuides.push(headline.x, subhead.x + subhead.w);
    }
    if (logo) {
      verticalGuides.push(logo.corner === "top-left" ? logo.x : logo.x + logo.w);
    }
    if (image && image.slot === "right-split") {
      verticalGuides.push(image.x);
    } else if (image && image.slot === "framed-block") {
      verticalGuides.push(image.x, image.x + image.w);
    }
  }
  const uniqueVerticalGuides = Array.from(
    new Set(verticalGuides.map((v) => Math.round(v * 10) / 10))
  );

  const horizontalGuides = overlays.crosshairs
    ? Array.from(
        new Set(
          [
            ...(logo ? [logo.y, logo.y + logo.h] : []),
            ...(image && image.slot === "framed-block" ? [image.y, image.y + image.h] : []),
            headline.y,
            divider.y,
            subhead.y,
            cta.y,
            cta.y + cta.h,
          ].map((v) => Math.round(v * 10) / 10)
        )
      )
    : [];

  const warningElements = computed.tableElements.filter((el) => el.overflows || el.overlaps);

  return (
    <div ref={containerRef} className="artboard-measure">
      <div
        className="artboard-frame"
        style={{
          width: `${displayW}px`,
          height: `${displayH}px`,
          visibility: boxSize.width > 0 ? "visible" : "hidden",
        }}
      >
        <svg
          className="artboard-svg"
          xmlns="http://www.w3.org/2000/svg"
          width={preset.width}
          height={preset.height}
          viewBox={`0 0 ${preset.width} ${preset.height}`}
          role="img"
          aria-label={`${preset.label} layout preview`}
        >
          {image && (
            <defs>
              <clipPath id={clipId}>
                <rect x={image.x} y={image.y} width={image.w} height={image.h} />
              </clipPath>
            </defs>
          )}

          <rect x={0} y={0} width={preset.width} height={preset.height} fill={bgHex} />

          {/* Clean media image layer (matches exported SVG) */}
          {image && (
            <g data-layer="image">
              <image
                x={image.x}
                y={image.y}
                width={image.w}
                height={image.h}
                href={image.dataUrl}
                preserveAspectRatio="xMidYMid slice"
                clipPath={`url(#${clipId})`}
              />
              {image.scrimOpacity > 0 && (
                <rect
                  x={image.x}
                  y={image.y}
                  width={image.w}
                  height={image.h}
                  fill={image.scrimColor}
                  fillOpacity={image.scrimOpacity}
                />
              )}
              {image.showFrame && (
                <rect
                  x={image.x}
                  y={image.y}
                  width={image.w}
                  height={image.h}
                  fill="none"
                  stroke={computed.foregroundColor}
                  strokeOpacity={0.22}
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              )}
            </g>
          )}

          {/* Preview-only grid layer */}
          {overlays.grid && (
            <g data-layer="overlays" pointerEvents="none">
              {baselineLines.map((line) => (
                <line
                  key={`h-${line.y}`}
                  x1={0}
                  y1={line.y}
                  x2={preset.width}
                  y2={line.y}
                  stroke={guideInk}
                  strokeOpacity={line.major ? 0.12 : 0.055}
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {computed.columns.map((col) => (
                <g key={`col-${col.index}`}>
                  <rect
                    x={col.x}
                    y={safeY}
                    width={col.width}
                    height={safeH}
                    fill={guideInk}
                    fillOpacity={darkSurface ? 0.05 : 0.032}
                  />
                  <line
                    x1={col.x}
                    y1={0}
                    x2={col.x}
                    y2={preset.height}
                    stroke={guideInk}
                    strokeOpacity={0.14}
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                  />
                  <line
                    x1={col.x + col.width}
                    y1={0}
                    x2={col.x + col.width}
                    y2={preset.height}
                    stroke={guideInk}
                    strokeOpacity={0.14}
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              ))}
            </g>
          )}

          {/* Clean design content layer (matches exported SVG) */}
          <g data-layer="content">
            {logo && (
              <g>
                {logo.plateFill && (
                  <rect
                    x={logo.x}
                    y={logo.y}
                    width={logo.w}
                    height={logo.h}
                    rx={3}
                    ry={3}
                    fill={logo.plateFill}
                    stroke={logo.plateStroke ?? logo.plateFill}
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                  />
                )}
                <image
                  x={logo.innerX}
                  y={logo.innerY}
                  width={logo.innerW}
                  height={logo.innerH}
                  href={logo.dataUrl}
                  preserveAspectRatio={logo.preserveAspectRatio}
                />
              </g>
            )}

            <text
              fontFamily={FONT_FAMILY_SANS}
              fontSize={headline.fontSize}
              fontWeight={600}
              letterSpacing="-0.025em"
              fill={computed.foregroundColor}
              textAnchor={headline.textAnchor}
            >
              {headline.lines.map((line, index) => (
                <tspan
                  key={`hl-${index}`}
                  x={headline.textX}
                  y={Math.round((headline.firstBaselineY + index * headline.lineHeight) * 10) / 10}
                >
                  {line || " "}
                </tspan>
              ))}
            </text>

            <rect
              x={divider.x}
              y={divider.y}
              width={divider.w}
              height={divider.h}
              fill={computed.dividerColor}
            />

            <text
              fontFamily={FONT_FAMILY_SANS}
              fontSize={subhead.fontSize}
              fontWeight={400}
              fill={computed.mutedForegroundColor}
              fillOpacity={0.82}
              textAnchor={subhead.textAnchor}
            >
              {subhead.lines.map((line, index) => (
                <tspan
                  key={`sh-${index}`}
                  x={subhead.textX}
                  y={Math.round((subhead.firstBaselineY + index * subhead.lineHeight) * 10) / 10}
                >
                  {line || " "}
                </tspan>
              ))}
            </text>

            <rect
              x={cta.x}
              y={cta.y}
              width={cta.w}
              height={cta.h}
              rx={cta.radius}
              ry={cta.radius}
              fill={accentHex}
            />
            <text
              x={cta.textX}
              y={cta.textY}
              fontFamily={FONT_FAMILY_SANS}
              fontSize={cta.fontSize}
              fontWeight={500}
              letterSpacing="-0.005em"
              fill={computed.ctaTextColor}
              textAnchor="middle"
            >
              {cta.text}
            </text>
          </g>

          {/* Preview-only margins, crosshairs, and bounds warnings */}
          {(overlays.margins || overlays.crosshairs || warningElements.length > 0) && (
            <g data-layer="overlays" pointerEvents="none">
              {overlays.margins && (
                <g>
                  <rect
                    x={safeX}
                    y={safeY}
                    width={safeW}
                    height={safeH}
                    fill="none"
                    stroke={guideInk}
                    strokeOpacity={0.42}
                    strokeWidth={1}
                    strokeDasharray={`${4 * unitScale} ${3 * unitScale}`}
                    vectorEffect="non-scaling-stroke"
                  />
                  {/* Corner registration marks */}
                  <path
                    d={[
                      `M ${safeX} ${safeY + tickLen} V ${safeY} H ${safeX + tickLen}`,
                      `M ${safeX + safeW - tickLen} ${safeY} H ${safeX + safeW} V ${safeY + tickLen}`,
                      `M ${safeX} ${safeY + safeH - tickLen} V ${safeY + safeH} H ${safeX + tickLen}`,
                      `M ${safeX + safeW - tickLen} ${safeY + safeH} H ${safeX + safeW} V ${safeY + safeH - tickLen}`,
                    ].join(" ")}
                    fill="none"
                    stroke={guideInk}
                    strokeOpacity={0.7}
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              )}

              {overlays.crosshairs && (
                <g>
                  {uniqueVerticalGuides.map((x) => (
                    <line
                      key={`vx-${x}`}
                      x1={x}
                      y1={0}
                      x2={x}
                      y2={preset.height}
                      stroke={constraintColor}
                      strokeOpacity={0.45}
                      strokeWidth={1}
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                  {horizontalGuides.map((y) => (
                    <line
                      key={`hy-${y}`}
                      x1={0}
                      y1={y}
                      x2={preset.width}
                      y2={y}
                      stroke={constraintColor}
                      strokeOpacity={0.35}
                      strokeWidth={1}
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                  {computed.guideElements.map((el) => {
                    const anchorX =
                      el.id !== "divider" &&
                      el.id !== "logo" &&
                      el.id !== "image" &&
                      state.layout.alignment === "center"
                        ? el.x + el.w / 2
                        : (el.id === "cta" && state.layout.alignment === "grid-edge") ||
                            (el.id === "logo" && state.media.logoCorner === "top-right")
                          ? el.x + el.w
                          : el.x;
                    const anchorY = el.y;
                    return (
                      <g key={`ch-${el.id}`}>
                        <line
                          x1={anchorX - crosshairHalf}
                          y1={anchorY}
                          x2={anchorX + crosshairHalf}
                          y2={anchorY}
                          stroke={constraintColor}
                          strokeWidth={1}
                          vectorEffect="non-scaling-stroke"
                        />
                        <line
                          x1={anchorX}
                          y1={anchorY - crosshairHalf}
                          x2={anchorX}
                          y2={anchorY + crosshairHalf}
                          stroke={constraintColor}
                          strokeWidth={1}
                          vectorEffect="non-scaling-stroke"
                        />
                        {state.layout.lockToGrid && el.id !== "divider" && (
                          <path
                            d={[
                              `M ${el.x} ${el.y + tickLen * 0.7} V ${el.y} H ${el.x + tickLen * 0.7}`,
                              `M ${el.x + el.w - tickLen * 0.7} ${el.y + el.h} H ${el.x + el.w} V ${el.y + el.h - tickLen * 0.7}`,
                            ].join(" ")}
                            fill="none"
                            stroke={constraintColor}
                            strokeOpacity={0.9}
                            strokeWidth={1}
                            vectorEffect="non-scaling-stroke"
                          />
                        )}
                      </g>
                    );
                  })}
                </g>
              )}

              {warningElements.map((el) => (
                <rect
                  key={`warn-${el.id}`}
                  x={el.x}
                  y={el.y}
                  width={el.w}
                  height={Math.max(el.h, 2)}
                  fill={constraintColor}
                  fillOpacity={0.08}
                  stroke={constraintColor}
                  strokeWidth={1.5}
                  strokeDasharray={`${5 * unitScale} ${3 * unitScale}`}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
