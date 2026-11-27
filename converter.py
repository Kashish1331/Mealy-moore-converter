
from collections import deque


def validate_machine(data, machine_type):
    states = [str(s).strip() for s in data["states"]]
    alphabet = [str(a).strip() for a in data["alphabet"]]
    start = str(data["start_state"]).strip()
    transitions = data["transitions"]

    if not states or not alphabet:
        raise ValueError("States and alphabet cannot be empty.")

    if len(states) != len(set(states)):
        raise ValueError("Duplicate states are not allowed.")

    if len(alphabet) != len(set(alphabet)):
        raise ValueError("Duplicate input symbols are not allowed.")

    if start not in states:
        raise ValueError("Start state must be a declared state.")

    if any(len(symbol) != 1 for symbol in alphabet):
        raise ValueError("Use single-character input symbols for string testing.")

    seen = set()

    for t in transitions:
        source = str(t["from"])
        symbol = str(t["input"])
        target = str(t["to"])

        if source not in states or target not in states:
            raise ValueError("A transition contains an unknown state.")

        if symbol not in alphabet:
            raise ValueError(f"Unknown input symbol: {symbol}")

        key = (source, symbol)

        if key in seen:
            raise ValueError(f"Multiple transitions found from {source} on {symbol}.")

        seen.add(key)

        if machine_type == "Mealy" and not str(t.get("output", "")).strip():
            raise ValueError("Every Mealy transition must have an output.")

    for state in states:
        for symbol in alphabet:
            if (state, symbol) not in seen:
                raise ValueError(f"Missing transition from {state} on {symbol}.")

    if machine_type == "Moore":
        outputs = data.get("outputs", {})

        for state in states:
            if state not in outputs or str(outputs[state]).strip() == "":
                raise ValueError(f"Missing output for state {state}.")


def mealy_to_moore(data):
    validate_machine(data, "Mealy")

    states = [str(s).strip() for s in data["states"]]
    alphabet = [str(a).strip() for a in data["alphabet"]]
    start = str(data["start_state"]).strip()
    transitions = data["transitions"]

    transition_map = {}

    for t in transitions:
        transition_map[(str(t["from"]), str(t["input"]))] = (
            str(t["to"]),
            str(t["output"])
        )

    initial_key = (start, "__INITIAL__")
    queue = deque([initial_key])
    names = {initial_key: "M0"}
    discovered = {initial_key}
    moore_transitions = []
    outputs = {"M0": "-"}
    steps = []

    while queue:
        current_key = queue.popleft()
        original_state, incoming_output = current_key
        current_name = names[current_key]

        for symbol in alphabet:
            target, output = transition_map[(original_state, symbol)]
            target_key = (target, output)

            if target_key not in discovered:
                discovered.add(target_key)
                names[target_key] = f"M{len(names)}"
                queue.append(target_key)

            target_name = names[target_key]
            outputs[target_name] = output

            moore_transitions.append({
                "from": current_name,
                "input": symbol,
                "to": target_name
            })

    moore_states = list(names.values())

    state_labels = {}

    for key, name in names.items():
        if key[1] == "__INITIAL__":
            state_labels[name] = f"{key[0]} / -"
        else:
            state_labels[name] = f"{key[0]} / {key[1]}"

    steps.append("Started with the original Mealy start state as a special Moore initial state.")
    steps.append("Examined the output of every outgoing Mealy transition.")
    steps.append("Created Moore states based on the original destination state and incoming output.")
    steps.append("Created separate Moore states when a destination state had different incoming outputs.")
    steps.append("Assigned each Moore state the output associated with its incoming Mealy transition.")
    steps.append("Generated transitions for all reachable Moore states.")

    return {
        "type": "Moore",
        "states": moore_states,
        "alphabet": alphabet,
        "start_state": "M0",
        "outputs": outputs,
        "transitions": moore_transitions,
        "state_labels": state_labels,
        "steps": steps
    }


def moore_to_mealy(data):
    validate_machine(data, "Moore")

    states = [str(s).strip() for s in data["states"]]
    alphabet = [str(a).strip() for a in data["alphabet"]]
    start = str(data["start_state"]).strip()
    outputs = data["outputs"]
    transitions = data["transitions"]

    mealy_transitions = []

    for t in transitions:
        target = str(t["to"])

        mealy_transitions.append({
            "from": str(t["from"]),
            "input": str(t["input"]),
            "to": target,
            "output": str(outputs[target])
        })

    steps = [
        "Read the output associated with each Moore state.",
        "Examined every transition in the Moore machine.",
        "Copied the source state, input symbol and destination state.",
        "Assigned the destination state's output to the corresponding Mealy transition.",
        "Generated the equivalent Mealy machine."
    ]

    return {
        "type": "Mealy",
        "states": states,
        "alphabet": alphabet,
        "start_state": start,
        "transitions": mealy_transitions,
        "steps": steps
    }
