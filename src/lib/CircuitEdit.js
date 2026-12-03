// lib/CircuitEdit.js
//
// Pure functions that return an edited copy of a circuit.
// Circuit shape: { numQubits, gates: [{ gate, wire, angle, controls: [[wire, bool]] }] }
// Nothing here mutates its input, so the results are safe to put in React state.

import { computeGateColumns } from "./CircuitLayout.js";

/** Lowest and highest wire a gate occupies, including the connector line. */
export function gateSpan(gate) {
    const wires = [gate.wire, ...gate.controls.map(([w]) => w)];
    return [Math.min(...wires), Math.max(...wires)];
}

/**
 * Returns a new circuit with `newGate` inserted so that the layout scheduler
 * places it at (or as close as possible to) `column`.
 *
 * The scheduler packs gates left, in array order, so the new gate goes in
 * front of the first gate that (a) sits at or after `column` and (b) shares
 * a wire with it. If there is no such gate, it is appended.
 */
export function insertGate(circuit, newGate, column) {
    const [newLo, newHi] = gateSpan(newGate);
    if (newLo < 0 || newHi >= circuit.numQubits) {
        throw new Error(
            `Gate touches wire ${newLo < 0 ? newLo : newHi}, ` +
            `but the circuit has ${circuit.numQubits} qubits`
        );
    }

    const columns = computeGateColumns(circuit); // columns[i] = column of gates[i]

    let index = circuit.gates.findIndex((gate, i) => {
        const [lo, hi] = gateSpan(gate);
        return columns[i] >= column && newLo <= hi && newHi >= lo;
    });
    if (index === -1) index = circuit.gates.length;

    const gates = [
        ...circuit.gates.slice(0, index),
        newGate,
        ...circuit.gates.slice(index),
    ];
    return { ...circuit, gates };
}