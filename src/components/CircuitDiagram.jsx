import { computeGateColumns, computeDiagramDimensions } from "../lib/CircuitLayout.js";
import { gateDisplayName } from "../lib/gateLabels.js";
import { useState } from "react";
import { GATE_DRAG_TYPE } from "../lib/gateLabels.js";
import { GATE_MOVE_TYPE } from "../lib/gateLabels.js";

const SLOT_WIDTH = 64;  // px per column
const WIRE_HEIGHT = 56; // px per wire (row)
const LABEL_WIDTH = 48; // px for the wire-label column on the left

// Text shown inside a gate box, e.g. "H" or "RX(90°)"
function gateLabel(gate) {
  const name = gateDisplayName(gate.gate);
  return gate.angle === null ? name : `${name}(${gate.angle}°)`;
}

function CircuitDiagram({ circuit, onDropGate, onMoveGate }) {
  const [hoverCell, setHoverCell] = useState(null); // "r-c" of the cell being dragged ove
  const columns = computeGateColumns(circuit);
  const { numWires, numSlots } = computeDiagramDimensions(circuit, columns);

  // Build every cell of the grid, row by row (wire 0 first, slot 0 first).
  const cells = [];
  for (let r = 0; r < numWires; r++) {
    // The label cell at the start of each row, e.g. "q0". The spare wire's
    // label is drawn at half opacity, like its wire.
    cells.push(
      <div
        key={`label-${r}`}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          paddingRight: 8,
          fontSize: 14,
          color: "CanvasText",
          opacity: r >= circuit.numQubits ? 0.5 : 1,
        }}
      >
        q{r}
      </div>
    );

    for (let c = 0; c < numSlots; c++) {
      // The gate (if any) in this cell, or undefined if none. 
      // A cell can have at most one gate, but it can have multiple controls 
      // (from other gates in the same column).
      const gateIndexHere = circuit.gates.findIndex((gate, i) => gate.wire === r && columns[i] === c);
      const gateHere = circuit.gates[gateIndexHere]; // undefined when the index is -1

      // True if some gate in this column has a control on this wire.
      const hasControlHere = circuit.gates.some((gate, i) =>
        columns[i] === c && gate.controls.some(control => control[0] === r)
      );

      // Connector lines. A gate's connector spans from its topmost to its
      // bottommost touched wire (wire 0 is the top row). In each cell we draw
      // a half-line going up if connector exists above this row, and a
      // half-line going down if connector exists below it. Top end: only down.
      // Bottom end: only up. Middle rows: both. A single-wire gate: neither.
      const drawsUp = circuit.gates.some((gate, i) => {
        const touchedWires = [gate.wire, ...gate.controls.map(control => control[0])];
        return columns[i] === c && r > Math.min(...touchedWires) && r <= Math.max(...touchedWires);
      });
      const drawsDown = circuit.gates.some((gate, i) => {
        const touchedWires = [gate.wire, ...gate.controls.map(control => control[0])];
        return columns[i] === c && r >= Math.min(...touchedWires) && r < Math.max(...touchedWires);
      });

      // Wires past the real qubits are the spare, display-only wire.
      const isSpareWire = r >= circuit.numQubits;

      cells.push(
        <div
          key={`${r}-${c}`}
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData(GATE_MOVE_TYPE, String(gateIndexHere));
            e.dataTransfer.effectAllowed = "move";
          }}
          onDragOver={(e) => {
            const types = e.dataTransfer.types;
            const isMove = types.includes(GATE_MOVE_TYPE);
            if (!isMove && !types.includes(GATE_DRAG_TYPE)) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = isMove ? "move" : "copy"; // must match effectAllowed
            setHoverCell(`${r}-${c}`);
          }}
          onDragLeave={() => setHoverCell(null)}
          onDrop={(e) => {
            e.preventDefault();
            setHoverCell(null);
            const moved = e.dataTransfer.getData(GATE_MOVE_TYPE);
            if (moved !== "") {
              onMoveGate?.(Number(moved), r, c);
            } else {
              const gateName = e.dataTransfer.getData(GATE_DRAG_TYPE);
              if (gateName) onDropGate?.(gateName, r, c);
            }
          }}
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "grab",
            background:
              hoverCell === `${r}-${c}`
                ? "color-mix(in srgb, CanvasText 15%, transparent)"
                : undefined,
          }}
        >
          {/* The wire: a thin line through the middle of the cell */}
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: "50%",
              height: 2,
              background: "CanvasText",
              opacity: isSpareWire ? 0.5 : 1,
            }}
          />

          {/* Connector half-lines: up from the cell's center to its top edge,
              and/or down from the center to its bottom edge */}
          {drawsUp && (
            <div
              style={{
                position: "absolute",
                top: 0,
                height: "50%",
                left: "calc(50% - 1px)",
                width: 2,
                background: "CanvasText",
              }}
            />
          )}
          {drawsDown && (
            <div
              style={{
                position: "absolute",
                top: "50%",
                bottom: 0,
                left: "calc(50% - 1px)",
                width: 2,
                background: "CanvasText",
              }}
            />
          )}

          {/* The gate box, drawn on top of the wire */}
          {gateHere && (
            <div
              style={{
                position: "relative",
                padding: "6px 8px",
                border: "2px solid CanvasText",
                background: "Canvas",
                color: "CanvasText",
                fontSize: 14,
                whiteSpace: "nowrap",
              }}
            >
              {gateLabel(gateHere)}
            </div>
          )}

          {/* A filled dot marks a control on this wire */}
          {hasControlHere && (
            <div
              style={{
                position: "relative",
                width: 12,
                height: 12,
                borderRadius: "50%",
                background: "CanvasText",
              }}
            />
          )}
        </div>
      );
    }

    // Extra cell at the end of the row: just wire, stretching to the right
    // edge so the wire covers the full width of the panel.
    cells.push(
      <div key={`tail-${r}`} style={{ position: "relative" }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "50%",
            height: 2,
            background: "CanvasText",
            opacity: r >= circuit.numQubits ? 0.5 : 1,
          }}
        />
      </div>
    );
  }

  return (
    // overflow-x lets wide circuits scroll sideways instead of squashing
    <div style={{ overflowX: "auto" }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `${LABEL_WIDTH}px repeat(${numSlots}, ${SLOT_WIDTH}px) 0.95fr`,
          gridTemplateRows: `repeat(${numWires}, ${WIRE_HEIGHT}px)`,
          width: "100%",
          minWidth: "max-content",
        }}
      >
        {cells}
      </div>
    </div>
  );
}

export default CircuitDiagram;