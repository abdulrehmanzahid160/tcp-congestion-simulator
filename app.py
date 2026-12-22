
from flask import Flask, request, jsonify
from tcp_simulation import run_simulation, LOSS_TYPES

app = Flask(__name__)


def is_int_between(value, low, high):
    # bool is a subclass of int in Python, so reject it explicitly
    return type(value) is int and low <= value <= high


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
    initial_ssthresh = data.get("initial_ssthresh", 16)
    loss_type = data.get("loss_type", "timeout")
    capacity = data.get("capacity", 0)

    if not is_int_between(rounds, 1, 100):
        return jsonify({
            "error": "Rounds must be an integer between 1 and 100"
        }), 400

    if not is_int_between(loss_round, 0, rounds):
        return jsonify({
            "error": "Loss round must be between 0 (off) and total rounds"
        }), 400

    if not is_int_between(initial_ssthresh, 1, 1000):
        return jsonify({
            "error": "Initial ssthresh must be an integer between 1 and 1000"
        }), 400

    if loss_type not in LOSS_TYPES:
        return jsonify({
            "error": "Loss type must be 'timeout' or 'triple_duplicate_ack'"
        }), 400

    if not is_int_between(capacity, 0, 1000):
        return jsonify({
            "error": "Capacity must be an integer between 0 (no limit) and 1000"
        }), 400

    result = run_simulation(
        rounds=rounds,
        initial_ssthresh=initial_ssthresh,
        loss_round=loss_round,
        loss_type=loss_type,
        capacity=capacity
    )

    return jsonify({
        "status": "success",
        "simulation": result
    })


if __name__ == "__main__":
    app.run(debug=True)
