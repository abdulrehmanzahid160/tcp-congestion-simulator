"""TCP congestion control simulation (simplified teaching model).

Each row describes one transmission round (RTT): the cwnd used to send in
that round, the ssthresh at that time, the phase, and how many segments were
sent, lost and delivered. If a congestion event happens in a round, the
reaction (new cwnd and ssthresh) shows up in the next round.

Rules used (TCP Reno style):
- Slow Start (cwnd < ssthresh): cwnd doubles each round, capped at ssthresh.
- Congestion Avoidance (cwnd >= ssthresh): cwnd grows by 1 each round.
- Timeout: ssthresh = max(cwnd // 2, 2), cwnd = 1, back to Slow Start.
- Triple duplicate ACK (fast recovery): ssthresh = max(cwnd // 2, 2),
  cwnd = ssthresh, continue in Congestion Avoidance.

Congestion happens when the scheduled loss round is reached (1 segment lost)
or when cwnd is larger than the network capacity (the excess is lost).
"""

LOSS_TYPES = ("timeout", "triple_duplicate_ack")

EVENT_NAMES = {
    "timeout": "Timeout",
    "triple_duplicate_ack": "Triple Duplicate ACK",
}


def run_simulation(rounds=15, initial_cwnd=1, initial_ssthresh=16,
                   loss_round=10, loss_type="timeout", capacity=None):
    """Run the simulation.

    loss_round: round with a scheduled congestion event (0 or None = none).
    capacity:   segments the network carries per round (0 or None = no limit).
    """
    if loss_type not in LOSS_TYPES:
        raise ValueError(f"loss_type must be one of {LOSS_TYPES}")

    cwnd = initial_cwnd
    ssthresh = initial_ssthresh

    results = []
    events = []

    for round_no in range(1, rounds + 1):
        phase = "Slow Start" if cwnd < ssthresh else "Congestion Avoidance"
        sent = cwnd

        # How many segments are lost in this round
        lost = 0
        if loss_round and round_no == loss_round:
            lost = 1
        if capacity and cwnd > capacity:
            lost = max(lost, cwnd - capacity)

        event = None
        if lost:
            # React to congestion: the new values apply from the next round
            new_ssthresh = max(cwnd // 2, 2)
            new_cwnd = 1 if loss_type == "timeout" else new_ssthresh
            event = EVENT_NAMES[loss_type]
            if loss_type == "timeout":
                message = (f"{event}: ssthresh set to {new_ssthresh}, "
                           f"cwnd reset to 1. Slow Start restarts.")
            else:
                message = (f"{event}: fast recovery. ssthresh and cwnd set to "
                           f"{new_ssthresh}. Congestion Avoidance continues.")
            events.append({
                "round": round_no,
                "event": event,
                "lost": lost,
                "new_cwnd": new_cwnd,
                "new_ssthresh": new_ssthresh,
                "message": message,
            })
        elif cwnd < ssthresh:
            new_ssthresh = ssthresh
            new_cwnd = min(cwnd * 2, ssthresh)
        else:
            new_ssthresh = ssthresh
            new_cwnd = cwnd + 1

        results.append({
            "round": round_no,
            "cwnd": cwnd,
            "ssthresh": ssthresh,
            "phase": phase,
            "sent": sent,
            "lost": lost,
            "delivered": sent - lost,
            "event": event,
        })

        cwnd, ssthresh = new_cwnd, new_ssthresh

    return {
        "results": results,
        "events": events,
    }
