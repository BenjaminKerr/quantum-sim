// lib/gateLabels.js
//
// Sim.js names the phase gates SZ and SSZ; users know them as S and T.
// Everything that shows a gate name on screen goes through here.

const DISPLAY_NAMES = { SZ: "S", SSZ: "T" };

export function gateDisplayName(simName) {
    return DISPLAY_NAMES[simName] ?? simName;
}

// Gates offered in the palette (single-qubit only for now), as Sim.js names.
export const PALETTE_GATES = ["X", "Y", "Z", "H", "SZ", "SSZ"];

// The key under which a dragged gate's name travels in dataTransfer.
export const GATE_DRAG_TYPE = "application/x-zoneq-gate";

export const GATE_MOVE_TYPE = "application/x-zoneq-move";