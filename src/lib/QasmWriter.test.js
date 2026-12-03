// Run with: node --test src/lib/QasmWriter.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { gateToQasm, circuitToQasm } from "./QasmWriter.js";
import { parseCircuit } from "./QasmParser.js";

test("plain single-qubit gate", () => {
    assert.equal(
        gateToQasm({ gate: "H", wire: 0, angle: null, controls: [] }, "q"),
        "h q[0];"
    );
});

test("controlled gates use controls first, target last", () => {
    assert.equal(
        gateToQasm({ gate: "X", wire: 1, angle: null, controls: [[0, true]] }, "q"),
        "cx q[0],q[1];"
    );
    assert.equal(
        gateToQasm({ gate: "X", wire: 2, angle: null, controls: [[0, true], [1, true]] }, "q"),
        "ccx q[0],q[1],q[2];"
    );
});

test("rotation angle is written in radians, inside the parentheses", () => {
    assert.equal(
        gateToQasm({ gate: "RX", wire: 0, angle: 90, controls: [] }, "q"),
        `rx(${Math.PI / 2}) q[0];`
    );
});

test("phase gates map back to s and t", () => {
    assert.equal(gateToQasm({ gate: "SZ", wire: 0, angle: null, controls: [] }), "s q[0];");
    assert.equal(gateToQasm({ gate: "SSZ", wire: 0, angle: null, controls: [] }), "t q[0];");
});

test("unknown gate / control count throws", () => {
    assert.throws(() => gateToQasm({ gate: "Q", wire: 0, angle: null, controls: [] }), /Unsupported gate/);
    assert.throws(() => gateToQasm({ gate: "H", wire: 1, angle: null, controls: [[0, true]] }), /Unsupported gate/);
});

test("open (negative) control throws", () => {
    assert.throws(
        () => gateToQasm({ gate: "X", wire: 1, angle: null, controls: [[0, false]] }),
        /open \(negative\) control/
    );
});

test("custom register name is used everywhere", () => {
    const text = circuitToQasm(
        { numQubits: 2, gates: [{ gate: "H", wire: 0, angle: null, controls: [] }] },
        "r"
    );
    assert.equal(text, 'OPENQASM 2.0;\ninclude "qelib1.inc";\nqreg r[2];\nh r[0];\n');
});

test("Bell circuit text", () => {
    const bell = parseCircuit("OPENQASM 2.0; qreg q[2]; h q[0]; cx q[0],q[1];");
    assert.equal(
        circuitToQasm(bell),
        'OPENQASM 2.0;\ninclude "qelib1.inc";\nqreg q[2];\nh q[0];\ncx q[0],q[1];\n'
    );
});

test("round trip: parse -> write -> parse gives the same circuit", () => {
    const sources = [
        "OPENQASM 2.0; qreg q[2]; h q[0]; cx q[0],q[1];",
        "OPENQASM 2.0; qreg q[3]; h q[0]; ccx q[0],q[1],q[2]; t q[2]; s q[1];",
        "OPENQASM 2.0; qreg q[1]; rx(pi/2) q[0]; ry(pi/4) q[0]; rz(-pi) q[0];",
    ];
    for (const src of sources) {
        const circuit = parseCircuit(src);
        const again = parseCircuit(circuitToQasm(circuit));
        assert.equal(again.numQubits, circuit.numQubits);
        assert.equal(again.gates.length, circuit.gates.length);
        again.gates.forEach((g, i) => {
            const o = circuit.gates[i];
            assert.equal(g.gate, o.gate);
            assert.equal(g.wire, o.wire);
            assert.deepEqual(g.controls, o.controls);
            if (o.angle === null) assert.equal(g.angle, null);
            else assert.ok(Math.abs(g.angle - o.angle) < 1e-9, `angle ${g.angle} vs ${o.angle}`);
        });
    }
});