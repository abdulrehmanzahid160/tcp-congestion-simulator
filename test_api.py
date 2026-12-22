
import unittest
import json
from app import app


class TestTCPBackend(unittest.TestCase):

    def setUp(self):
        self.client = app.test_client()

    def test_home(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)

    def test_valid_simulation(self):
        response = self.client.post(
            "/simulate",
            json={"rounds": 15, "loss_round": 10}
        )
        self.assertEqual(response.status_code, 200)

    def test_invalid_rounds(self):
        response = self.client.post(
            "/simulate",
            json={"rounds": -5}
        )
        self.assertEqual(response.status_code, 400)

    def test_invalid_loss_round(self):
        response = self.client.post(
            "/simulate",
            json={"rounds": 10, "loss_round": 20}
        )
        self.assertEqual(response.status_code, 400)


if __name__ == "__main__":
    unittest.main()
