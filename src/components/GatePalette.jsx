import { PALETTE_GATES, GATE_DRAG_TYPE, gateDisplayName } from "../lib/gateLabels.js";

// Same box style as the gate boxes in CircuitDiagram, plus a grab cursor.
const boxStyle = {
  padding: "6px 8px",
  minWidth: 20,
  textAlign: "center",
  border: "2px solid CanvasText",
  background: "Canvas",
  color: "CanvasText",
  fontSize: 14,
  cursor: "grab",
  userSelect: "none",
};

function GatePalette() {
  function handleDragStart(e, simName) {
    // The diagram's drop handler reads this back with getData(GATE_DRAG_TYPE).
    e.dataTransfer.setData(GATE_DRAG_TYPE, simName);
    e.dataTransfer.effectAllowed = "copy"; // a copy: the palette keeps its gate
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {PALETTE_GATES.map((simName) => (
        <div
          key={simName}
          draggable
          onDragStart={(e) => handleDragStart(e, simName)}
          style={boxStyle}
          title={`Drag ${gateDisplayName(simName)} onto a wire`}
        >
          {gateDisplayName(simName)}
        </div>
      ))}
    </div>
  );
}

export default GatePalette;