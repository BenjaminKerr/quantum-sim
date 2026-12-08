import { runCircuit } from "../lib/Circuit.js";
import { parseCircuit } from "../lib/QasmParser.js";
import { useState } from "react";
import { circuitToQasm } from "../lib/QasmWriter.js";
import { MAX_QUBITS } from "../lib/limits.js";
import { insertGate, moveGate } from "../lib/CircuitEdit.js";

function moveGateTo(index, wire, column) {
    if (!circuit || parseError) return;
    let base = circuit;
    if (wire >= base.numQubits) {
        if (wire >= MAX_QUBITS) return;
        base = { ...base, numQubits: wire + 1 };
    }
    try {
        setQasmText(circuitToQasm(moveGate(base, index, wire, column)));
    } catch (e) {
        setError(e.message);
    }
}

// Like parseCircuit, but returns null instead of throwing. Used where a
// parse error is expected and harmless (initial state, mid-typing updates).
function tryParse(qasmText) {
    try {
        return parseCircuit(qasmText);
    } catch {
        return null;
    }
}

export function useCircuit(initialQasm) {
    // The QASM text now lives here (it used to live in CircuitTestPanel), so
    // that anything in the app can change it, e.g. the examples menu.
    const [qasmText, setQasmTextState] = useState(initialQasm);
    const [result, setResult] = useState(false);
    // Passing a function to useState means React calls it only on the first
    // render, instead of re-parsing on every render.
    const [circuit, setCircuit] = useState(() => tryParse(initialQasm));
    const [error, setError] = useState(null);
    const [parseError, setParseError] = useState(null); // { message, line } | null

    // Every change to the text goes through here, whether it was typed or
    // loaded from an example. If the new text parses, the diagram follows it;
    // if not (e.g. mid-typing), the diagram keeps the last text that parsed.
    function setQasmText(newText) {
        setQasmTextState(newText);
        setResult(null);
        setError(null);
        try {
            setCircuit(parseCircuit(newText));
            setParseError(null);
        }
        catch (e) {
            setParseError({ message: e.message, line: e.line ?? null });
        }
    }

    // Called by the Run button. Parsing is cheap, so it happens on every
    // change, but simulation can get expensive, so it only happens here.
    function runSimulation() {
        try {
            const parsedCircuit = parseCircuit(qasmText);
            setResult(runCircuit(parsedCircuit));
            setError(null);
        } catch (e) {
            setResult(false);
            setError(e.message);
        }
    }

    // Called when a palette gate is dropped on (wire, column) of the diagram.
    function addGate(simName, wire, column) {
        // If the text currently has an error, `circuit` is only the last good
        // version. Rewriting the text from it would erase what the user typed.
        if (!circuit || parseError) return;

        let base = circuit;
        if (wire >= base.numQubits) {
            // Dropped on the spare wire: that adds a qubit (up to the cap).
            if (wire >= MAX_QUBITS) return;
            base = { ...base, numQubits: wire + 1 };
        }

        const newGate = { gate: simName, wire, angle: null, controls: [] };
        setQasmText(circuitToQasm(insertGate(base, newGate, column)));
    }

    return { qasmText, setQasmText, result, circuit, error, parseError, runSimulation, addGate };
}