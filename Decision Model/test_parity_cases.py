"""The shared parity cases (parity/*.json) must match what the Python rules give today.
If this fails, run `python "Decision Model/make_parity_cases.py"`, then the app tests
(`npx vitest run` in apps/web) to see whether the phone's offline copy needs the same change."""
import unittest

import make_parity_cases as mpc


class ParityCasesAreCurrent(unittest.TestCase):
    def test_files_match_the_python_rules(self):
        for name, data in mpc.build().items():
            with self.subTest(file=name):
                current = (mpc.OUT / name).read_text(encoding="utf-8")
                self.assertEqual(current, mpc.dump(data), f"{name} is out of date")


if __name__ == "__main__":
    unittest.main()
