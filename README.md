# TCP Congestion Control Simulator (PBL)

## Run
1. `pip install -r requirements.txt`
2. `python run.py`
3. Open http://127.0.0.1:5000/ui/

## Test
`python test_api.py` (13 tests: API validation and the simulation rules)

## What it simulates (TCP Reno style)
- **Slow Start**: cwnd starts at 1 and doubles each round, but never past ssthresh.
- **Congestion Avoidance**: once cwnd reaches ssthresh, it grows by 1 per round.
- **Timeout**: ssthresh = cwnd / 2 (at least 2), cwnd back to 1, Slow Start again.
- **Triple duplicate ACK (fast recovery)**: ssthresh = cwnd / 2, cwnd = ssthresh, Congestion Avoidance continues.
- **Congestion** happens in the chosen congestion round (1 segment lost) or whenever cwnd is above the network capacity (the extra segments are lost). Set either to 0 to turn it off.

Each table row shows the cwnd used to send in that round. The reaction to a loss appears in the next round.

## API
`POST /simulate` with JSON (all optional):

| Field | Default | Range |
|---|---|---|
| `rounds` | 15 | 1 to 100 |
| `loss_round` | 10 | 0 (off) to `rounds` |
| `initial_ssthresh` | 16 | 1 to 1000 |
| `loss_type` | `timeout` | `timeout` or `triple_duplicate_ack` |
| `capacity` | 0 | 0 (no limit) to 1000 |

Each round in the response has `round`, `cwnd`, `ssthresh`, `phase`, `sent`, `lost`, `delivered` and `event`.

## Work division
| Member | Work | Files |
|---|---|---|
| 1 | Slow Start, Congestion Avoidance | `tcp_simulation.py`, `notebook/` |
| 2 | Flask API, congestion events, validation | `app.py`, `test_api.py` |
| 3 | Dashboard, forms, styling | `frontend/index.html`, `frontend/assets/css/` |
| 4 | JavaScript, SVG graph, integration | `frontend/assets/js/main.js`, `run.py` |

## Limitations
- Simplified teaching model: whole rounds (RTTs), no real packets, ACKs or timers.
- Fast recovery skips window inflation during recovery; cwnd goes straight to ssthresh.
