# Backend Developer – Project Documentation

## 1. Backend Overview
The backend is developed using Python and Flask. It handles simulation requests and returns TCP Congestion Control results in JSON format.

## 2. Main Components
- app.py: Flask API and input validation.
- tcp_simulation.py: TCP congestion control simulation logic.
- test_api.py: Automated API testing.
- requirements.txt: Project dependencies.

## 3. Implemented Features
- Slow Start (cwnd doubles each round, capped at ssthresh)
- Congestion Avoidance (cwnd grows by 1 each round)
- Packet Loss Detection: a scheduled congestion round, or cwnd above the network capacity
- Timeout recovery (cwnd reset to 1) and triple duplicate ACK fast recovery (cwnd = ssthresh)
- Congestion Window (cwnd) Updates
- Slow Start Threshold (ssthresh) Updates, ssthresh = max(cwnd / 2, 2)
- Sent, lost and delivered segments per round
- Input Validation for rounds, loss round, initial ssthresh, loss type and capacity
- JSON API Responses

## 4. Testing
13 automated tests: 7 for the API (valid input and every validation rule) and 6 for the simulation rules (start at cwnd 1, Slow Start cap, timeout, triple duplicate ACK, capacity loss, no loss when off).

Result: 13 tests passed.

## 5. Integration
The backend provides a POST endpoint at /simulate for frontend integration.

Base URL: http://127.0.0.1:5000