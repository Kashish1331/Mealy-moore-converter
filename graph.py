
from graphviz import Digraph


def create_graph(data, machine_type):
    graph = Digraph(format="svg")

    graph.attr(
        rankdir="LR",
        bgcolor="#111827",
        pad="0.4",
        nodesep="0.65",
        ranksep="0.8"
    )

    graph.attr(
        "node",
        shape="circle",
        style="filled",
        fillcolor="#1e293b",
        color="#60a5fa",
        fontcolor="white",
        penwidth="2",
        fontname="Arial"
    )

    graph.attr(
        "edge",
        color="#cbd5e1",
        fontcolor="white",
        fontname="Arial",
        arrowsize="0.8"
    )

    state_ids = {
        state: f"state_{index}"
        for index, state in enumerate(data["states"])
    }

    graph.node("__start", label="", shape="none", width="0")
    graph.edge("__start", state_ids[data["start_state"]], color="#22c55e")

    if machine_type == "Moore":
        for state in data["states"]:
            label = data.get("state_labels", {}).get(
                state,
                f"{state} / {data['outputs'][state]}"
            )

            graph.node(state_ids[state], label=label)

        for t in data["transitions"]:
            graph.edge(
                state_ids[t["from"]],
                state_ids[t["to"]],
                label=str(t["input"])
            )

    else:
        for state in data["states"]:
            graph.node(state_ids[state], label=str(state))

        for t in data["transitions"]:
            label = f"{t['input']} / {t['output']}"

            graph.edge(
                state_ids[t["from"]],
                state_ids[t["to"]],
                label=label
            )

    return graph.pipe().decode("utf-8")
