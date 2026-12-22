"""Starts the Flask backend and serves the frontend folder.

Run  python run.py  and open  http://127.0.0.1:5000/ui/
"""
from pathlib import Path

from flask import send_from_directory

from app import app

FRONTEND = Path(__file__).resolve().parent / "frontend"


@app.route("/ui/")
@app.route("/ui/<path:filename>")
def ui(filename="index.html"):
    return send_from_directory(FRONTEND, filename)


if __name__ == "__main__":
    app.run(debug=True)
