
def run_simulation(rounds=15, initial_cwnd=1, initial_ssthresh=16,
                   loss_round=10):

    cwnd = initial_cwnd
    ssthresh = initial_ssthresh

    results = []
    events = []

    for round_no in range(1, rounds + 1):

        if round_no == loss_round:
            ssthresh = max(1, cwnd // 2)
            cwnd = 1

            events.append({
                "round": round_no,
                "event": "Packet Loss",
                "message": "Congestion detected. Threshold reduced."
            })

        elif cwnd < ssthresh:
            cwnd *= 2
            phase = "Slow Start"

        else:
            cwnd += 1
            phase = "Congestion Avoidance"

        if round_no == loss_round:
            phase = "Packet Loss"

        results.append({
            "round": round_no,
            "cwnd": cwnd,
            "ssthresh": ssthresh,
            "phase": phase
        })

    return {
        "results": results,
        "events": events
    }
