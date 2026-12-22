# Backend Developer – Project Documentation

## 1. Backend Overview
The backend is developed using Python and Flask. It handles simulation requests and returns TCP Congestion Control results in JSON format.

## 2. Main Components
- app.py: Flask API and input validation.
- tcp_simulation.py: TCP congestion control simulation logic.
- test_api.py: Automated API testing.
- requirements.txt: Project dependencies.

## 3. Implemented Features
- Slow Start
- Congestion Avoidance
- Packet Loss Detection
- Congestion Window (cwnd) Updates
- Slow Start Threshold (ssthresh) Updates
- Input Validation
- JSON API Responses

## 4. Testing
Four automated API tests were executed successfully.

Result: 4 tests passed.

## 5. Integration
The backend provides a POST endpoint at /simulate for frontend integration.

Base URL: http://127.0.0.1:5000