import type { AlignmentMode, ComputedLayout, LayoutOptions } from "../types/layout";

interface InspectorProps {
  layoutOptions: LayoutOptions;
  computed: ComputedLayout;
  onUpdateLayout: (patch: Partial<LayoutOptions>) => void;
}

const ALIGNMENT_OPTIONS: Array<{ id: AlignmentMode; label: string }> = [
  { id: "left", label: "Left" },
  { id: "center", label: "Center" },
  { id: "grid-edge", label: "Grid-Edge" },
];

function formatCoord(value: number, snapped: boolean): string {
  if (snapped || Number.isInteger(value)) {
    return `${Math.round(value)}`;
  }
  return value.toFixed(1);
}

export function Inspector({
  layoutOptions,
  computed,
  onUpdateLayout,
}: InspectorProps) {
  const hasWarnings = computed.overlapCount > 0 || computed.overflowCount > 0;
  const overlapText =
    computed.overlapCount === 1
      ? "1 overlap"
      : `${computed.overlapCount} overlaps`;

  let statusMessage: string;
  if (hasWarnings) {
    const parts: string[] = [];
    if (computed.overlapCount > 0) parts.push(overlapText);
    if (computed.overflowCount > 0) {
      parts.push(
        computed.overflowCount === 1
          ? "1 bounds warning"
          : `${computed.overflowCount} bounds warnings`
      );
    }
    statusMessage = parts.join(" · ");
  } else {
    statusMessage = computed.snapped
      ? "0 overlaps · snapped to grid"
      : "0 overlaps · unlocked";
  }

  const warningNotes = computed.tableElements
    .filter((el) => el.overflows)
    .map((el) => `${el.label} overflows ${el.overflowReasons.join(", ")}`);

  return (
    <aside className="panel-right" aria-label="Inspector">
      <div className="panel-right-scroll">
        <section className="panel-section">
          <h2 className="section-heading">Alignment</h2>

          <div className="segmented full" role="group" aria-label="Alignment mode">
            {ALIGNMENT_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`segmented-btn ${
                  layoutOptions.alignment === option.id ? "is-active" : ""
                }`}
                aria-pressed={layoutOptions.alignment === option.id}
                onClick={() => onUpdateLayout({ alignment: option.id })}
              >
                {option.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`toggle-row-btn ${layoutOptions.baselineSnap ? "is-on" : ""}`}
            aria-pressed={layoutOptions.baselineSnap}
            onClick={() => onUpdateLayout({ baselineSnap: !layoutOptions.baselineSnap })}
          >
            <span>Baseline snap</span>
            <span className="toggle-switch" aria-hidden="true" />
          </button>
        </section>

        <hr className="panel-divider" />

        <section className="panel-section">
          <h2 className="section-heading">Computed constraints</h2>

          <div className="canvas-metrics">
            <span>
              {computed.preset.width} × {computed.preset.height}
            </span>
            <span>
              Safe {computed.safeW} × {computed.safeH}
            </span>
            <span>Col {computed.columnWidth}</span>
          </div>

          <table className="constraints-table">
            <colgroup>
              <col style={{ width: "26%" }} />
              <col style={{ width: "14%" }} />
              <col style={{ width: "14%" }} />
              <col style={{ width: "15.5%" }} />
              <col style={{ width: "14%" }} />
              <col style={{ width: "16.5%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>Element</th>
                <th>X</th>
                <th>Y</th>
                <th>W</th>
                <th>H</th>
                <th>Col</th>
              </tr>
            </thead>
            <tbody>
              {computed.tableElements.map((el) => {
                const isWarn = el.overflows || el.overlaps;
                return (
                  <tr key={el.id} className={isWarn ? "is-warning" : undefined}>
                    <td>{el.label}</td>
                    <td>{formatCoord(el.x, computed.snapped)}</td>
                    <td>{formatCoord(el.y, computed.snapped)}</td>
                    <td>{formatCoord(el.w, computed.snapped)}</td>
                    <td>{formatCoord(el.h, computed.snapped)}</td>
                    <td>{el.colSpanLabel}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {warningNotes.map((note, idx) => (
            <p key={idx} className="constraints-note">
              {note}
            </p>
          ))}
        </section>
      </div>

      <div
        className={`status-bar ${hasWarnings ? "is-warning" : computed.snapped ? "is-snapped" : ""}`}
        role="status"
        aria-live="polite"
      >
        <span className="status-square" aria-hidden="true" />
        <span>{statusMessage}</span>
      </div>
    </aside>
  );
}
