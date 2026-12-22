# TCP Congestion Control Simulator (PBL)

## Run
1. `pip install -r requirements.txt`
2. `python run.py`
3. Open http://127.0.0.1:5000/ui/

## Test
`python test_api.py`

## Work division
| Member | Work | Files |
|---|---|---|
| 1 | Slow Start, Congestion Avoidance | `tcp_simulation.py`, `notebook/` |
| 2 | Flask API, congestion events, validation | `app.py`, `test_api.py` |
| 3 | Dashboard, forms, styling | `frontend/index.html`, `frontend/assets/css/` |
| 4 | JavaScript, SVG graph, integration | `frontend/assets/js/main.js`, `run.py` |

## Current limitations
- Network capacity, initial ssthresh and congestion type are disabled in the page.
- Sent, delivered and lost are estimated in the browser (1 segment lost per event).
- Slow Start can grow past ssthresh after a loss.
