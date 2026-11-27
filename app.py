
from flask import Flask, render_template, request, jsonify
from converter import mealy_to_moore, moore_to_mealy
from graph import create_graph

app = Flask(__name__)


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/convert", methods=["POST"])
def convert():
    try:
        data = request.get_json()

        if not data:
            raise ValueError("No machine data received.")

        direction = data.get("direction")

        if direction == "mealy-to-moore":
            result = mealy_to_moore(data)
            original_type = "Mealy"
            converted_type = "Moore"

        elif direction == "moore-to-mealy":
            result = moore_to_mealy(data)
            original_type = "Moore"
            converted_type = "Mealy"

        else:
            raise ValueError("Invalid conversion direction.")

        result["original_graph"] = create_graph(data, original_type)
        result["converted_graph"] = create_graph(result, converted_type)

        return jsonify(result)

    except Exception as error:
        return jsonify({"error": str(error)}), 400


@app.route("/test-string", methods=["POST"])
def test_string():
    try:
        data = request.get_json()
        machine = data["machine"]
        input_string = data.get("input_string", "")

        current_state = machine["start_state"]
        output_sequence = []

        for symbol in input_string:
            matches = [
                t for t in machine["transitions"]
                if t["from"] == current_state and t["input"] == symbol
            ]

            if not matches:
                return jsonify({
                    "accepted": False,
                    "message": f"No transition from {current_state} on {symbol}.",
                    "output": "".join(output_sequence),
                    "final_state": current_state
                })

            transition = matches[0]

            if machine["type"] == "Mealy":
                output_sequence.append(str(transition["output"]))
            else:
                output_sequence.append(
                    str(machine["outputs"][transition["to"]])
                )

            current_state = transition["to"]

        return jsonify({
            "accepted": True,
            "message": "Input processed successfully.",
            "output": "".join(output_sequence),
            "final_state": current_state
        })

    except Exception as error:
        return jsonify({"error": str(error)}), 400


if __name__ == "__main__":
    app.run(debug=True)
