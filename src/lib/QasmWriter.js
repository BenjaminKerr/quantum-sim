// lib/QasmWriter.js
//
// The inverse of QasmParser: turns circuit objects back into OpenQASM 2.0 text.
// Uses GATE_INFO from the parser, so the two directions share one gate table.

import { GATE_INFO } from "./QasmParser.js";

// accepts a gate like { gate: "X", wire: 1, angle: null, controls: [[0, true]] }
// returns its QASM line, e.g. "cx q[0],q[1];"
export function gateToQasm(gate, registerName = "q") {
    const entry = Object.entries(GATE_INFO).find(
        ([, info]) =>
            info.baseGate === gate.gate && info.numControls === gate.controls.length
    );
    if (!entry) {
        throw new Error(
            `Unsupported gate: ${gate.gate} with ${gate.controls.length} controls`
        );
    }
    if (gate.controls.some(([, isActive]) => !isActive)) {
        throw new Error(
            `Gate "${gate.gate}" has an open (negative) control, ` +
            `which OpenQASM 2.0 cannot express`
        );
    }

    const [gateName] = entry;
    const nameText =
        gate.angle !== null
            ? `${gateName}(${(gate.angle / 180) * Math.PI})`
            : gateName;
    const wireRefs = [...gate.controls.map(([w]) => w), gate.wire].map(
        (w) => `${registerName}[${w}]`
    );

    return `${nameText} ${wireRefs.join(",")};`;
}

// accepts { numQubits, gates } and returns a complete OpenQASM 2.0 program
export function circuitToQasm(circuit, registerName = "q") {
    const header = [
        "OPENQASM 2.0;",
        'include "qelib1.inc";',
        `qreg ${registerName}[${circuit.numQubits}];`,
    ];
    const gateLines = circuit.gates.map((gate) => gateToQasm(gate, registerName));
    return [...header, ...gateLines].join("\n") + "\n";
}