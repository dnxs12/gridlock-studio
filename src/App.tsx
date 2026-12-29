import { useMemo, useState } from "react";
import { Artboard } from "./components/Artboard";
import { Controls } from "./components/Controls";
import { Inspector } from "./components/Inspector";
import {
  DEFAULT_STATE,
  PRESETS,
  computeLayout,
  downloadPng2x,
  downloadSvg,
} from "./engine/layout";
import type {
  BrandTokens,
  LayoutOptions,
  MediaState,
  OverlayState,
  PresetId,
  StudioCopy,
  StudioState,
} from "./types/layout";

export default function App() {
  const [state, setState] = useState<StudioState>(DEFAULT_STATE);
  const [overlays, setOverlays] = useState<OverlayState>({
    grid: true,
    margins: true,
    crosshairs: true,
  });
  const [exportingPng, setExportingPng] = useState(false);

  const computed = useMemo(() => computeLayout(state), [state]);

  const handlePresetChange = (presetId: PresetId) => {
    setState((prev) => ({ ...prev, presetId }));
  };

  const handleUpdateCopy = (patch: Partial<StudioCopy>) => {
    setState((prev) => ({
      ...prev,
      copy: { ...prev.copy, ...patch },
    }));
  };

  const handleUpdateTokens = (patch: Partial<BrandTokens>) => {
    setState((prev) => ({
      ...prev,
      tokens: { ...prev.tokens, ...patch },
    }));
  };

  const handleUpdateLayout = (patch: Partial<LayoutOptions>) => {
    setState((prev) => ({
      ...prev,
      layout: { ...prev.layout, ...patch },
    }));
  };

  const handleUpdateMedia = (patch: Partial<MediaState>) => {
    setState((prev) => ({
      ...prev,
      media: { ...prev.media, ...patch },
    }));
  };

  const handleExportSvg = () => {
    downloadSvg(state, computed);
  };

  const handleExportPng = async () => {
    if (exportingPng) return;
    setExportingPng(true);
    try {
      await downloadPng2x(state, computed);
    } finally {
      setExportingPng(false);
    }
  };

  return (
    <div className="studio-shell">
      <header className="studio-header">
        <h1 className="studio-title">Constraint-Locked Brand Layout Studio</h1>

        <nav className="header-presets" aria-label="Artboard presets">
          <div className="segmented" role="group" aria-label="Preset dimensions">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`segmented-btn ${state.presetId === preset.id ? "is-active" : ""}`}
                aria-pressed={state.presetId === preset.id}
                onClick={() => handlePresetChange(preset.id)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </nav>

        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={handleExportSvg}>
            Export SVG
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={exportingPng}
            onClick={() => void handleExportPng()}
          >
            {exportingPng ? "Exporting..." : "Export PNG"}
          </button>
        </div>
      </header>

      <main className="studio-body">
        <Controls
          state={state}
          onUpdateCopy={handleUpdateCopy}
          onUpdateTokens={handleUpdateTokens}
          onUpdateMedia={handleUpdateMedia}
          onReplaceState={setState}
        />

        <section className="center-stage" aria-label="Artboard preview">
          <Artboard state={state} computed={computed} overlays={overlays} />

          <div className="stage-toolbar" role="toolbar" aria-label="Canvas guides">
            <button
              type="button"
              className={`toolbar-btn ${overlays.grid ? "is-active" : ""}`}
              aria-pressed={overlays.grid}
              onClick={() => setOverlays((prev) => ({ ...prev, grid: !prev.grid }))}
            >
              Grid
            </button>
            <button
              type="button"
              className={`toolbar-btn ${overlays.margins ? "is-active" : ""}`}
              aria-pressed={overlays.margins}
              onClick={() => setOverlays((prev) => ({ ...prev, margins: !prev.margins }))}
            >
              Margins
            </button>
            <button
              type="button"
              className={`toolbar-btn ${overlays.crosshairs ? "is-active" : ""}`}
              aria-pressed={overlays.crosshairs}
              onClick={() =>
                setOverlays((prev) => ({ ...prev, crosshairs: !prev.crosshairs }))
              }
            >
              <span className="constraint-dot" aria-hidden="true" />
              <span>Crosshairs</span>
            </button>
            <button
              type="button"
              className={`toolbar-btn ${state.layout.lockToGrid ? "is-active" : ""}`}
              aria-pressed={state.layout.lockToGrid}
              onClick={() =>
                handleUpdateLayout({ lockToGrid: !state.layout.lockToGrid })
              }
            >
              <span className="constraint-dot" aria-hidden="true" />
              <span>Lock to Grid</span>
            </button>
          </div>
        </section>

        <Inspector
          layoutOptions={state.layout}
          computed={computed}
          onUpdateLayout={handleUpdateLayout}
        />
      </main>
    </div>
  );
}
