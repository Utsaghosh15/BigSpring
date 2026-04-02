"""Run DeepEval in a child Python (3.10+) when the agent process is older."""

from __future__ import annotations

import json
import sys


def main() -> None:
    if len(sys.argv) < 2:
        print(
            "usage: python -m evaluation.subprocess_runner <state.json>",
            file=sys.stderr,
        )
        sys.exit(2)
    path = sys.argv[1]
    with open(path, encoding="utf-8") as f:
        state = json.load(f)
    from evaluation.runner import _execute_evaluation

    _execute_evaluation(state)


if __name__ == "__main__":
    main()
