
let direction = "mealy-to-moore";
let transitions = [];
let convertedMachine = null;

const $ = id => document.getElementById(id);

function getList(value) {
    return value.split(",").map(x => x.trim()).filter(Boolean);
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function updateDirection() {
    const isMealy = direction === "mealy-to-moore";

    $("mooreOutputSection").classList.toggle("hidden", isMealy);
    $("transitionOutput").classList.toggle("hidden", !isMealy);

    $("directionDescription").textContent = isMealy
        ? "Enter transition outputs for a Mealy machine."
        : "Enter one output for every state of a Moore machine.";

    $("transitionHint").textContent = isMealy
        ? "For Mealy machines, enter an output for every transition."
        : "For Moore machines, outputs are assigned to states.";

    document.querySelectorAll(".direction").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.direction === direction
        );
    });

    renderTransitions();
}

document.querySelectorAll(".direction").forEach(button => {
    button.addEventListener("click", () => {
        direction = button.dataset.direction;
        transitions = [];
        convertedMachine = null;

        $("results").classList.add("hidden");
        $("errorMessage").textContent = "";
        $("testResult").innerHTML = "";

        updateDirection();
    });
});

function renderTransitions() {
    const container = $("transitionList");
    container.innerHTML = "";

    if (transitions.length === 0) {
        container.innerHTML = '<p class="muted">No transitions added yet.</p>';
        return;
    }

    transitions.forEach((t, index) => {
        const item = document.createElement("div");
        item.className = "transition-item";

        const label = direction === "mealy-to-moore"
            ? `${t.from} -- ${t.input} / ${t.output} --> ${t.to}`
            : `${t.from} -- ${t.input} --> ${t.to}`;

        const span = document.createElement("span");
        span.textContent = label;

        const remove = document.createElement("button");
        remove.className = "remove-btn";
        remove.textContent = "Remove";

        remove.addEventListener("click", () => {
            transitions.splice(index, 1);
            convertedMachine = null;
            $("results").classList.add("hidden");
            renderTransitions();
        });

        item.append(span, remove);
        container.appendChild(item);
    });
}

$("addTransitionBtn").addEventListener("click", () => {
    const from = $("fromState").value.trim();
    const input = $("inputSymbol").value.trim();
    const to = $("toState").value.trim();
    const output = $("transitionOutput").value.trim();

    $("errorMessage").textContent = "";

    if (!from || !input || !to) {
        $("errorMessage").textContent =
            "Enter the source state, input symbol and destination state.";
        return;
    }

    if (input.length !== 1) {
        $("errorMessage").textContent =
            "Enter only one input character per transition.";
        return;
    }

    if (direction === "mealy-to-moore" && !output) {
        $("errorMessage").textContent =
            "Enter an output for this Mealy transition.";
        return;
    }

    const transition = { from, input, to };

    if (direction === "mealy-to-moore") {
        transition.output = output;
    }

    transitions.push(transition);

    $("fromState").value = "";
    $("inputSymbol").value = "";
    $("toState").value = "";
    $("transitionOutput").value = "";

    convertedMachine = null;
    $("results").classList.add("hidden");

    renderTransitions();
});

$("sampleBtn").addEventListener("click", () => {
    $("states").value = "A, B";
    $("alphabet").value = "0, 1";
    $("startState").value = "A";

    if (direction === "mealy-to-moore") {
        transitions = [
            { from: "A", input: "0", to: "B", output: "1" },
            { from: "A", input: "1", to: "A", output: "0" },
            { from: "B", input: "0", to: "A", output: "0" },
            { from: "B", input: "1", to: "B", output: "1" }
        ];
    } else {
        $("stateOutputs").value = "A=0, B=1";

        transitions = [
            { from: "A", input: "0", to: "B" },
            { from: "A", input: "1", to: "A" },
            { from: "B", input: "0", to: "A" },
            { from: "B", input: "1", to: "B" }
        ];
    }

    convertedMachine = null;
    $("results").classList.add("hidden");
    $("errorMessage").textContent = "";

    renderTransitions();
});

function parseStateOutputs() {
    const result = {};

    $("stateOutputs").value.split(",").forEach(part => {
        const pieces = part.split("=");

        if (pieces.length === 2) {
            const state = pieces[0].trim();
            const output = pieces[1].trim();

            if (state && output) {
                result[state] = output;
            }
        }
    });

    return result;
}

function renderMachineDetails(machine) {
    let html = `
        <p><b>Machine Type:</b> ${escapeHTML(machine.type)}</p>
        <p><b>Start State:</b> ${escapeHTML(machine.start_state)}</p>
        <p><b>States:</b> ${machine.states.map(escapeHTML).join(", ")}</p>
        <p><b>Alphabet:</b> ${machine.alphabet.map(escapeHTML).join(", ")}</p>
    `;

    if (machine.type === "Moore") {
        html += `
            <h3>State Outputs</h3>
            <table class="details-table">
                <tr><th>State</th><th>Output</th></tr>
        `;

        machine.states.forEach(state => {
            html += `
                <tr>
                    <td>${escapeHTML(state)}</td>
                    <td>${escapeHTML(machine.outputs[state])}</td>
                </tr>
            `;
        });

        html += "</table>";
    }

    html += `
        <h3>Transition Table</h3>
        <table class="details-table">
            <tr>
                <th>From</th>
                <th>Input</th>
                <th>To</th>
                ${machine.type === "Mealy" ? "<th>Output</th>" : ""}
            </tr>
    `;

    machine.transitions.forEach(t => {
        html += `
            <tr>
                <td>${escapeHTML(t.from)}</td>
                <td>${escapeHTML(t.input)}</td>
                <td>${escapeHTML(t.to)}</td>
                ${machine.type === "Mealy"
                    ? `<td>${escapeHTML(t.output)}</td>`
                    : ""}
            </tr>
        `;
    });

    html += "</table>";

    $("machineDetails").innerHTML = html;
}

$("convertBtn").addEventListener("click", async () => {
    $("errorMessage").textContent = "";

    const states = getList($("states").value);
    const alphabet = getList($("alphabet").value);
    const start_state = $("startState").value.trim();

    if (!states.length || !alphabet.length || !start_state) {
        $("errorMessage").textContent =
            "Enter states, alphabet and start state.";
        return;
    }

    if (new Set(states).size !== states.length ||
        new Set(alphabet).size !== alphabet.length) {
        $("errorMessage").textContent =
            "Duplicate states or alphabet symbols are not allowed.";
        return;
    }

    if (!states.includes(start_state)) {
        $("errorMessage").textContent =
            "Start state must be included in the states list.";
        return;
    }

    if (alphabet.some(symbol => symbol.length !== 1)) {
        $("errorMessage").textContent =
            "Use single-character input symbols.";
        return;
    }

    if (!transitions.length) {
        $("errorMessage").textContent =
            "Add at least one transition.";
        return;
    }

    const seen = new Set();

    for (const t of transitions) {
        if (!states.includes(t.from) || !states.includes(t.to)) {
            $("errorMessage").textContent =
                "A transition contains a state not in the states list.";
            return;
        }

        if (!alphabet.includes(t.input)) {
            $("errorMessage").textContent =
                `Input ${t.input} is not in the alphabet.`;
            return;
        }

        const key = `${t.from}|||${t.input}`;

        if (seen.has(key)) {
            $("errorMessage").textContent =
                `Duplicate transition from ${t.from} on ${t.input}.`;
            return;
        }

        seen.add(key);
    }

    let data = {
        states,
        alphabet,
        start_state,
        transitions,
        direction
    };

    if (direction === "moore-to-mealy") {
        const outputs = parseStateOutputs();

        for (const state of states) {
            if (!(state in outputs)) {
                $("errorMessage").textContent =
                    `Enter an output for state ${state}.`;
                return;
            }
        }

        data.outputs = outputs;
    }

    const button = $("convertBtn");
    button.disabled = true;
    button.textContent = "Converting...";

    try {
        const response = await fetch("/convert", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Conversion failed.");
        }

        convertedMachine = result;

        $("originalGraph").innerHTML = result.original_graph;
        $("convertedGraph").innerHTML = result.converted_graph;

        renderMachineDetails(result);

        $("stepsList").innerHTML = "";

        result.steps.forEach(step => {
            const li = document.createElement("li");
            li.textContent = step;
            $("stepsList").appendChild(li);
        });

        $("testResult").innerHTML = "";
        $("results").classList.remove("hidden");

        $("results").scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {
        $("errorMessage").textContent = error.message;
    } finally {
        button.disabled = false;
        button.textContent = "Convert Machine";
    }
});

$("testBtn").addEventListener("click", async () => {
    if (!convertedMachine) {
        $("testResult").textContent = "Convert a machine first.";
        return;
    }

    const input_string = $("testString").value.trim();

    try {
        const response = await fetch("/test-string", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                machine: convertedMachine,
                input_string
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "String testing failed.");
        }

        $("testResult").innerHTML = `
            <p class="${result.accepted ? "success" : "failure"}">
                ${escapeHTML(result.message)}
            </p>
            <p><b>Input:</b> ${escapeHTML(input_string || "(empty string)")}</p>
            <p><b>Output sequence:</b> ${escapeHTML(result.output || "(empty)")}</p>
            <p><b>Final state:</b> ${escapeHTML(result.final_state)}</p>
        `;

    } catch (error) {
        $("testResult").textContent = error.message;
    }
});

updateDirection();
