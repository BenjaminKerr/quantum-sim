// accept gates of format { gate: "X", wire: 1, angle: null, controls: [[0, true]] }
// return qasm string for the gate, e.g. "cx q[0], q[1];"
export function gateToQasm(gate, registerName) {
    const entry = Object.entries(GATE_INFO).find(
        ([name, info]) => info.baseGate === gate.gate && info.numControls === gate.controls.length
    );
    if (!entry) {
        throw new Error(`Unsupported gate: ${gate.gate} with ${gate.controls.length} controls`);
    }
    if (gate.controls.some(([, isActive]) => !isActive)) {
        throw new Error(
            `Gate "${gate.gate}" has an open (negative) control, which OpenQASM 2.0 cannot express`
        );
    }
    const [gateName, gateInfo] = entry;
    const { numControls } = gateInfo;
    const { wire } = gate;
    const { angle } = gate;
    const { controls } = gate;
    const { baseGate } = gateInfo;
    const nameText = angle !== null ? `${gateName}(${angle})` : gateName;
    const radians = angle / 180 * Math.PI;
    const wireRefs = [...controls.map(([w]) => w), wire].map(w => `${registerName}[${w}]`);
    // then: `${nameText} ${wireRefs.join(',')};`

    let qasm = `${gateName} `;
    return `${nameText} ${wireRefs.join(',')};`;
}