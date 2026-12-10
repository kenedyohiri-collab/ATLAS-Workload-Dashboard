import unittest

from atlas.generator import generate
from atlas.outlook import match_emails
from atlas.scoring import bucket, enrich, queue, score


class AtlasTests(unittest.TestCase):
    def test_generator_is_deterministic(self):
        self.assertEqual(generate(seed=7, n_claims=20), generate(seed=7, n_claims=20))

    def test_every_exposure_and_activity_has_a_claim(self):
        d = generate(n_claims=50)
        ids = {c["claim"] for c in d["claims"]}
        self.assertTrue(all(e["claim"] in ids for e in d["exposures"]))
        self.assertTrue(all(a["claim"] in ids for a in d["activities"]))

    def test_scoring_rules(self):
        base = {"due": "2026-11-13", "priority": "Urgent", "activity": "General Reminder", "detail": None}
        self.assertEqual(score(base, "2026-11-13"), 100)
        demand = {**base, "detail": "Policy limit demand"}
        self.assertEqual(score(demand, "2026-11-13"), 140)
        self.assertEqual(queue(demand), "Demand")
        self.assertEqual(queue({**base, "activity": "ACK LOR"}), "LOR")
        self.assertEqual(bucket(0), "0-7")
        self.assertEqual(bucket(61), "61+")

    def test_enrich_sorted_and_unique_ids(self):
        d = enrich(generate(n_claims=80))
        scores = [a["score"] for a in d["activities"]]
        self.assertEqual(scores, sorted(scores, reverse=True))
        ids = [a["id"] for a in d["activities"]]
        self.assertEqual(len(ids), len(set(ids)))

    def test_outlook_matching(self):
        csv_text = "Subject,Body,From,Received\nDemand on 1234567890123456,,a@x.com,2026-11-01\nHello,,b@x.com,\n"
        rows = match_emails(csv_text, {"1234567890123456"})
        self.assertTrue(rows[0]["matched"])
        self.assertIn("demand", rows[0]["action"].lower())
        self.assertFalse(rows[1]["matched"])


if __name__ == "__main__":
    unittest.main()
