
import unittest
from app import app
from tcp_simulation import run_simulation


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

    def test_invalid_loss_type(self):
        response = self.client.post(
            "/simulate",
            json={"rounds": 10, "loss_round": 5, "loss_type": "magic"}
        )
        self.assertEqual(response.status_code, 400)

    def test_invalid_ssthresh(self):
        response = self.client.post(
            "/simulate",
            json={"rounds": 10, "initial_ssthresh": 0}
        )
        self.assertEqual(response.status_code, 400)

    def test_all_settings_accepted(self):
        response = self.client.post("/simulate", json={
            "rounds": 20, "loss_round": 0, "initial_ssthresh": 8,
            "loss_type": "triple_duplicate_ack", "capacity": 12
        })
        self.assertEqual(response.status_code, 200)


class TestTCPSimulation(unittest.TestCase):

    def cwnds(self, **kwargs):
        return [r["cwnd"] for r in run_simulation(**kwargs)["results"]]

    def test_starts_at_one(self):
        self.assertEqual(self.cwnds(rounds=3, loss_round=0), [1, 2, 4])

    def test_slow_start_stops_at_ssthresh(self):
        self.assertEqual(self.cwnds(rounds=8, loss_round=0, initial_ssthresh=10),
                         [1, 2, 4, 8, 10, 11, 12, 13])

    def test_timeout(self):
        # Loss in round 7 at cwnd 18: ssthresh 9, cwnd back to 1, capped at 9
        result = run_simulation(rounds=12, loss_round=7)["results"]
        self.assertEqual([r["cwnd"] for r in result],
                         [1, 2, 4, 8, 16, 17, 18, 1, 2, 4, 8, 9])
        self.assertEqual(result[7]["ssthresh"], 9)
        self.assertEqual(result[6]["lost"], 1)
        self.assertEqual(result[6]["event"], "Timeout")

    def test_triple_duplicate_ack(self):
        # Fast recovery: cwnd drops to half and grows linearly
        result = run_simulation(rounds=10, loss_round=7,
                                loss_type="triple_duplicate_ack")["results"]
        self.assertEqual([r["cwnd"] for r in result],
                         [1, 2, 4, 8, 16, 17, 18, 9, 10, 11])
        self.assertEqual(result[7]["phase"], "Congestion Avoidance")

    def test_capacity_causes_loss(self):
        result = run_simulation(rounds=8, loss_round=0, initial_ssthresh=64,
                                capacity=10)["results"]
        self.assertEqual([r["cwnd"] for r in result], [1, 2, 4, 8, 16, 1, 2, 4])
        self.assertEqual(result[4]["lost"], 6)
        self.assertEqual(result[4]["delivered"], 10)

    def test_no_loss_when_off(self):
        events = run_simulation(rounds=20, loss_round=0)["events"]
        self.assertEqual(events, [])


if __name__ == "__main__":
    unittest.main()
