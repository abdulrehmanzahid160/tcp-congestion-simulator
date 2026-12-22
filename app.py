
from flask import Flask, request, jsonify
from tcp_simulation import run_simulation

app = Flask(__name__)


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "TCP Congestion Control Backend is running!"
    })


@app.route("/simulate", methods=["POST"])
def simulate():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Please provide valid JSON input"}), 400

    rounds = data.get("rounds", 15)
    loss_round = data.get("loss_round", 10)

    if type(rounds) is not int or not 1 <= rounds <= 100:
        return jsonify({
            "error": "Rounds must be an integer between 1 and 100"
        }), 400

    if type(loss_round) is not int or not 1 <= loss_round <= rounds:
        return jsonify({
            "error": "Loss round must be between 1 and total rounds"
        }), 400

    result = run_simulation(
        rounds=rounds,
        loss_round=loss_round
    )

    return jsonify({
        "status": "success",
        "simulation": result
    })


if __name__ == "__main__":
    app.run(debug=True)
