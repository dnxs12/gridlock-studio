import { useEffect, useRef, useState } from "react";
import {
  COLUMN_OPTIONS,
  GRID_UNITS,
  normalizeHex,
  parseRawJsonTokens,
  stateToRawJson,
} from "../engine/layout";
import { readUploadedAsset } from "../engine/media";
import type {
  BrandTokens,
  ImageSlot,
  LogoCorner,
  LogoPlate,
  MediaState,
  StudioCopy,
  StudioState,
} from "../types/layout";

interface ControlsProps {
  state: StudioState;
  onUpdateCopy: (patch: Partial<StudioCopy>) => void;
  onUpdateTokens: (patch: Partial<BrandTokens>) => void;
  onUpdateMedia: (patch: Partial<MediaState>) => void;
  onReplaceState: (next: StudioState) => void;
}

const LOGO_CORNERS: Array<{ id: LogoCorner; label: string }> = [
  { id: "top-left", label: "Top-left" },
  { id: "top-right", label: "Top-right" },
];

const LOGO_PLATES: Array<{ id: LogoPlate; label: string }> = [
  { id: "none", label: "None" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

const IMAGE_SLOTS: Array<{ id: ImageSlot; label: string }> = [
  { id: "full-bleed", label: "Full-bleed" },
  { id: "right-split", label: "Right split" },
  { id: "framed-block", label: "Column" },
];

export function Controls({
  state,
  onUpdateCopy,
  onUpdateTokens,
  onUpdateMedia,
  onReplaceState,
}: ControlsProps) {
  const [accentDraft, setAccentDraft] = useState(state.tokens.accentColor);
  const [bgDraft, setBgDraft] = useState(state.tokens.backgroundColor);
  const [jsonOpen, setJsonOpen] = useState(false);
  const [jsonDraft, setJsonDraft] = useState(() => stateToRawJson(state));
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [jsonFocused, setJsonFocused] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [dragTarget, setDragTarget] = useState<"logo" | "image" | null>(null);

  const jsonSectionRef = useRef<HTMLElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (jsonOpen) {
      jsonSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [jsonOpen]);

  // Sync hex text drafts when state updates externally (e.g. color picker or JSON edit).
  useEffect(() => {
    setAccentDraft(state.tokens.accentColor);
  }, [state.tokens.accentColor]);

  useEffect(() => {
    setBgDraft(state.tokens.backgroundColor);
  }, [state.tokens.backgroundColor]);

  // Keep Raw JSON synchronized with UI controls when user is not mid-edit.
  useEffect(() => {
    if (!jsonFocused) {
      setJsonDraft(stateToRawJson(state));
      setJsonError(null);
    }
  }, [state, jsonFocused]);

  const handleHexChange = (field: "accentColor" | "backgroundColor", value: string) => {
    if (field === "accentColor") setAccentDraft(value);
    else setBgDraft(value);

    const normalized = normalizeHex(value);
    if (normalized) {
      onUpdateTokens({ [field]: normalized });
    }
  };

  const handleHexBlur = (field: "accentColor" | "backgroundColor") => {
    const draft = field === "accentColor" ? accentDraft : bgDraft;
    const normalized = normalizeHex(draft);
    if (normalized) {
      onUpdateTokens({ [field]: normalized });
      if (field === "accentColor") setAccentDraft(normalized);
      else setBgDraft(normalized);
    } else {
      if (field === "accentColor") setAccentDraft(state.tokens.accentColor);
      else setBgDraft(state.tokens.backgroundColor);
    }
  };

  const ingestFile = async (kind: "logo" | "image", file: File) => {
    try {
      const asset = await readUploadedAsset(file, kind);
      setMediaError(null);
      if (kind === "logo") {
        onUpdateMedia({ logo: asset });
      } else {
        // Default full-bleed photos to a legible 40% scrim; keep split/column photos undimmed.
        const nextScrim =
          state.media.imageSlot === "full-bleed" && state.media.scrimOpacity === 0
            ? 0.4
            : state.media.scrimOpacity;
        onUpdateMedia({ image: asset, scrimOpacity: nextScrim });
      }
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : "Could not load file");
    }
  };

  const handleFileChange = async (
    kind: "logo" | "image",
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    await ingestFile(kind, file);
  };

  const handleDrop = async (
    kind: "logo" | "image",
    event: React.DragEvent<HTMLButtonElement>
  ) => {
    event.preventDefault();
    setDragTarget(null);
    const file = event.dataTransfer.files?.[0];
    if (!file) return;
    await ingestFile(kind, file);
  };

  const handleSelectImageSlot = (slot: ImageSlot) => {
    if (slot === "full-bleed" && state.media.scrimOpacity === 0) {
      onUpdateMedia({ imageSlot: slot, scrimOpacity: 0.4 });
    } else if (slot !== "full-bleed" && state.media.imageSlot === "full-bleed") {
      onUpdateMedia({ imageSlot: slot, scrimOpacity: 0 });
    } else {
      onUpdateMedia({ imageSlot: slot });
    }
  };

  const handleClearLogo = () => {
    setMediaError(null);
    if (logoInputRef.current) logoInputRef.current.value = "";
    onUpdateMedia({ logo: null });
  };

  const handleClearImage = () => {
    setMediaError(null);
    if (imageInputRef.current) imageInputRef.current.value = "";
    onUpdateMedia({ image: null });
  };

  const handleJsonChange = (nextRaw: string) => {
    setJsonDraft(nextRaw);
    const result = parseRawJsonTokens(nextRaw, state);
    if (result.ok) {
      setJsonError(null);
      onReplaceState(result.state);
    } else {
      setJsonError(result.error);
    }
  };

  const handleJsonBlur = () => {
    setJsonFocused(false);
    const result = parseRawJsonTokens(jsonDraft, state);
    if (result.ok) {
      setJsonError(null);
      setJsonDraft(stateToRawJson(result.state));
    }
  };

  return (
    <aside className="panel-left" aria-label="Controls">
      <section className="panel-section">
        <h2 className="section-heading">Copy</h2>

        <label className="field">
          <span className="field-label">Headline</span>
          <input
            type="text"
            className="text-input"
            value={state.copy.headline}
            onChange={(e) => onUpdateCopy({ headline: e.target.value })}
            placeholder="Headline text"
          />
        </label>

        <label className="field">
          <span className="field-label">Subhead</span>
          <textarea
            className="text-area"
            rows={3}
            value={state.copy.subhead}
            onChange={(e) => onUpdateCopy({ subhead: e.target.value })}
            placeholder="Supporting subhead"
          />
        </label>

        <label className="field">
          <span className="field-label">CTA button label</span>
          <input
            type="text"
            className="text-input"
            value={state.copy.cta}
            onChange={(e) => onUpdateCopy({ cta: e.target.value })}
            placeholder="Button label"
          />
        </label>
      </section>

      <hr className="panel-divider" />

      <section className="panel-section">
        <h2 className="section-heading">Brand tokens</h2>

        <div className="field">
          <label htmlFor="accent-hex" className="field-label">
            Brand accent color
          </label>
          <div className="color-field-row">
            <div className="color-swatch-wrap" style={{ backgroundColor: state.tokens.accentColor }}>
              <input
                type="color"
                aria-label="Brand accent color picker"
                className="color-picker-native"
                value={state.tokens.accentColor}
                onChange={(e) => onUpdateTokens({ accentColor: e.target.value.toUpperCase() })}
              />
            </div>
            <input
              id="accent-hex"
              type="text"
              className="text-input mono-input"
              value={accentDraft}
              maxLength={7}
              spellCheck={false}
              onChange={(e) => handleHexChange("accentColor", e.target.value)}
              onBlur={() => handleHexBlur("accentColor")}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="bg-hex" className="field-label">
            Artboard background color
          </label>
          <div className="color-field-row">
            <div
              className="color-swatch-wrap"
              style={{ backgroundColor: state.tokens.backgroundColor }}
            >
              <input
                type="color"
                aria-label="Artboard background color picker"
                className="color-picker-native"
                value={state.tokens.backgroundColor}
                onChange={(e) =>
                  onUpdateTokens({ backgroundColor: e.target.value.toUpperCase() })
                }
              />
            </div>
            <input
              id="bg-hex"
              type="text"
              className="text-input mono-input"
              value={bgDraft}
              maxLength={7}
              spellCheck={false}
              onChange={(e) => handleHexChange("backgroundColor", e.target.value)}
              onBlur={() => handleHexBlur("backgroundColor")}
            />
          </div>
        </div>

        <div className="field">
          <span className="field-label">Base grid unit</span>
          <div className="segmented full" role="group" aria-label="Base grid unit">
            {GRID_UNITS.map((unit) => (
              <button
                key={unit}
                type="button"
                className={`segmented-btn ${state.tokens.gridUnit === unit ? "is-active" : ""}`}
                aria-pressed={state.tokens.gridUnit === unit}
                onClick={() => onUpdateTokens({ gridUnit: unit })}
              >
                {unit} px
              </button>
            ))}
          </div>
        </div>

        <label className="field">
          <div className="field-row-header">
            <span className="field-label">Margin</span>
            <span className="metric-value">{state.tokens.margin} px</span>
          </div>
          <input
            type="range"
            className="slider-input"
            min={16}
            max={96}
            step={1}
            value={state.tokens.margin}
            onChange={(e) => onUpdateTokens({ margin: Number(e.target.value) })}
          />
        </label>

        <div className="field">
          <span className="field-label">Columns</span>
          <div className="segmented full" role="group" aria-label="Columns">
            {COLUMN_OPTIONS.map((cols) => (
              <button
                key={cols}
                type="button"
                className={`segmented-btn ${state.tokens.columns === cols ? "is-active" : ""}`}
                aria-pressed={state.tokens.columns === cols}
                onClick={() => onUpdateTokens({ columns: cols })}
              >
                {cols}
              </button>
            ))}
          </div>
        </div>

        <label className="field">
          <div className="field-row-header">
            <span className="field-label">Type scale ratio</span>
            <span className="metric-value">{state.tokens.typeScale.toFixed(2)}</span>
          </div>
          <input
            type="range"
            className="slider-input"
            min={1.15}
            max={1.5}
            step={0.01}
            value={state.tokens.typeScale}
            onChange={(e) => onUpdateTokens({ typeScale: Number(e.target.value) })}
          />
        </label>
      </section>

      <hr className="panel-divider" />

      <section className="panel-section">
        <h2 className="section-heading">Media</h2>

        <div className="field">
          <label htmlFor="logo-upload-input" className="field-label">
            Upload logo (SVG/PNG)
          </label>
          <input
            ref={logoInputRef}
            id="logo-upload-input"
            type="file"
            className="upload-input-hidden"
            accept=".svg,.png,image/svg+xml,image/png"
            onChange={(e) => void handleFileChange("logo", e)}
          />
          <div className="upload-row">
            <button
              type="button"
              className={`upload-trigger ${dragTarget === "logo" ? "is-drag-over" : ""}`}
              onClick={() => logoInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragTarget("logo");
              }}
              onDragLeave={() => setDragTarget((prev) => (prev === "logo" ? null : prev))}
              onDrop={(e) => void handleDrop("logo", e)}
            >
              {state.media.logo ? (
                <span className="upload-filename">{state.media.logo.name}</span>
              ) : (
                <span className="upload-placeholder">Choose or drop SVG/PNG</span>
              )}
            </button>
            {state.media.logo && (
              <button
                type="button"
                className="upload-clear-btn"
                aria-label="Remove logo"
                onClick={handleClearLogo}
              >
                Remove
              </button>
            )}
          </div>
        </div>

        {state.media.logo && (
          <>
            <div className="field">
              <span className="field-label">Logo corner</span>
              <div className="segmented full" role="group" aria-label="Logo corner">
                {LOGO_CORNERS.map((corner) => (
                  <button
                    key={corner.id}
                    type="button"
                    className={`segmented-btn ${
                      state.media.logoCorner === corner.id ? "is-active" : ""
                    }`}
                    aria-pressed={state.media.logoCorner === corner.id}
                    onClick={() => onUpdateMedia({ logoCorner: corner.id })}
                  >
                    {corner.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field-label">Logo plate</span>
              <div className="segmented full" role="group" aria-label="Logo plate">
                {LOGO_PLATES.map((plate) => (
                  <button
                    key={plate.id}
                    type="button"
                    className={`segmented-btn ${
                      state.media.logoPlate === plate.id ? "is-active" : ""
                    }`}
                    aria-pressed={state.media.logoPlate === plate.id}
                    onClick={() => onUpdateMedia({ logoPlate: plate.id })}
                  >
                    {plate.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        <div className="field">
          <label htmlFor="image-upload-input" className="field-label">
            Upload image
          </label>
          <input
            ref={imageInputRef}
            id="image-upload-input"
            type="file"
            className="upload-input-hidden"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.png,.jpg,.jpeg,.webp,.gif,.svg"
            onChange={(e) => void handleFileChange("image", e)}
          />
          <div className="upload-row">
            <button
              type="button"
              className={`upload-trigger ${dragTarget === "image" ? "is-drag-over" : ""}`}
              onClick={() => imageInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragTarget("image");
              }}
              onDragLeave={() => setDragTarget((prev) => (prev === "image" ? null : prev))}
              onDrop={(e) => void handleDrop("image", e)}
            >
              {state.media.image ? (
                <span className="upload-filename">{state.media.image.name}</span>
              ) : (
                <span className="upload-placeholder">Choose or drop image</span>
              )}
            </button>
            {state.media.image && (
              <button
                type="button"
                className="upload-clear-btn"
                aria-label="Remove image"
                onClick={handleClearImage}
              >
                Remove
              </button>
            )}
          </div>
        </div>

        {state.media.image && (
          <>
            <div className="field">
              <span className="field-label">Image slot</span>
              <div className="segmented full" role="group" aria-label="Image slot">
                {IMAGE_SLOTS.map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    className={`segmented-btn ${
                      state.media.imageSlot === slot.id ? "is-active" : ""
                    }`}
                    aria-pressed={state.media.imageSlot === slot.id}
                    onClick={() => handleSelectImageSlot(slot.id)}
                  >
                    {slot.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="field">
              <div className="field-row-header">
                <span className="field-label">Image scrim</span>
                <span className="metric-value">
                  {Math.round(state.media.scrimOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                className="slider-input"
                min={0}
                max={85}
                step={1}
                value={Math.round(state.media.scrimOpacity * 100)}
                onChange={(e) =>
                  onUpdateMedia({ scrimOpacity: Number(e.target.value) / 100 })
                }
              />
            </label>
          </>
        )}

        {mediaError && <p className="json-error">{mediaError}</p>}
      </section>

      <hr className="panel-divider" />

      <section ref={jsonSectionRef} className="panel-section">
        <button
          type="button"
          className="collapse-trigger"
          aria-expanded={jsonOpen}
          onClick={() => setJsonOpen((open) => !open)}
        >
          <span>Raw JSON tokens</span>
          <span className="collapse-chevron">{jsonOpen ? "Hide" : "Show"}</span>
        </button>

        {jsonOpen && (
          <div className="field">
            {jsonError && <p className="json-error">{jsonError}</p>}
            <textarea
              className={`text-area json-textarea ${jsonError ? "has-error" : ""}`}
              aria-label="Raw JSON tokens"
              spellCheck={false}
              value={jsonDraft}
              onFocus={() => setJsonFocused(true)}
              onBlur={handleJsonBlur}
              onChange={(e) => handleJsonChange(e.target.value)}
            />
          </div>
        )}
      </section>
    </aside>
  );
}
