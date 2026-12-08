// Run with: node --test src/lib/CircuitEdit.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { insertGate } from "./CircuitEdit.js";

const H0 = { gate: "H", wire: 0, angle: null, controls: [] };
const CX01 = { gate: "X", wire: 1, angle: null, controls: [[0, true]] };
const CX02 = { gate: "X", wire: 2, angle: null, controls: [[0, true]] };
const X1 = { gate: "X", wire: 1, angle: null, controls: [] };

const bell = { numQubits: 2, gates: [H0, CX01] };

test("drops in front of the gate that would otherwise push it right", () => {
    const out = insertGate(bell, X1, 0);
    assert.deepEqual(out.gates, [H0, X1, CX01]);
});

test("drop past the last gate appends", () => {
    const out = insertGate(bell, X1, 5);
    assert.deepEqual(out.gates, [H0, CX01, X1]);
});

test("a connector passing through the wire counts as occupying it", () => {
    const circuit = { numQubits: 3, gates: [CX02] };
    const out = insertGate(circuit, X1, 0);
    assert.deepEqual(out.gates, [X1, CX02]);
});

test("a gate on an unrelated wire does not block insertion earlier", () => {
    const circuit = { numQubits: 2, gates: [H0] };
    // X on wire 1 never conflicts with H on wire 0, so it is simply appended
    const out = insertGate(circuit, X1, 0);
    assert.deepEqual(out.gates, [H0, X1]);
});

test("inserting into an empty circuit works", () => {
    const out = insertGate({ numQubits: 2, gates: [] }, X1, 0);
    assert.deepEqual(out.gates, [X1]);
});

test("does not mutate its input", () => {
    const before = JSON.stringify(bell);
    const out = insertGate(bell, X1, 0);
    assert.equal(JSON.stringify(bell), before);
    assert.notEqual(out, bell);
    assert.notEqual(out.gates, bell.gates);
});

test("throws for a wire that does not exist", () => {
    assert.throws(
        () => insertGate(bell, { ...X1, wire: 2 }, 0),
        /circuit has 2 qubits/
    );
    assert.throws(() => insertGate(bell, { ...X1, wire: -1 }, 0));
});

test("a multi-wire new gate claims the column it is dropped on", () => {
    const H2 = { gate: "H", wire: 2, angle: null, controls: [] };
    const circuit = { numQubits: 3, gates: [H0, H2] };
    // CX 0 -> 2 spans wires 0..2: dropped at column 0 it goes first,
    // dropped at column 1 it goes after both H gates
    assert.deepEqual(insertGate(circuit, CX02, 0).gates, [CX02, H0, H2]);
    assert.deepEqual(insertGate(circuit, CX02, 1).gates, [H0, H2, CX02]);
});

test("moveGate moves a single-qubit gate to another wire", () => {
    const out = moveGate(bell, 0, 1, 0); // H from wire 0 to wire 1
    assert.deepEqual(out.gates, [{ ...H0, wire: 1 }, CX01]);
});

test("moveGate onto its own cell changes nothing", () => {
    const circuit = { numQubits: 2, gates: [H0, X1] };
    assert.deepEqual(moveGate(circuit, 1, 1, 0).gates, circuit.gates);
});

test("moveGate refuses controlled gates", () => {
    assert.throws(() => moveGate(bell, 1, 0, 0), /controlled gates/);
});

test("moveGate refuses a bad index and does not mutate", () => {
    const before = JSON.stringify(bell);
    assert.throws(() => moveGate(bell, 7, 0, 0), /No gate at index 7/);
    moveGate(bell, 0, 1, 0);
    assert.equal(JSON.stringify(bell), before);
});