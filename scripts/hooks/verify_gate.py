#!/usr/bin/env python3
"""
The gate: you do not get to finish a turn on code that does not pass.

Registered on Stop. `npm run verify` is typecheck, lint and unit tests. If it
fails, the turn is not allowed to end and the failure is handed back.

This exists because the person on the other end may have no way of checking
your work themselves, so "it works" cannot be an opinion.

Safety valves, so this can never trap a session in a loop:
  * a turn that was already continued by this hook is let through
  * after MAX_ATTEMPTS consecutive failures it steps aside and asks Claude to
    explain the problem instead
  * SKIP_VERIFY_GATE=1 disables it entirely
  * an unchanged working tree is not re-verified
"""

from __future__ import annotations

import hashlib
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _common import ROOT, STATE, event, keep_going, ok, run  # noqa: E402

MAX_ATTEMPTS = 2
PASSED = STATE / "verified"
ATTEMPTS = STATE / "verify-attempts"


def fingerprint() -> str:
    """Identifies the current state of the working tree."""
    _, tracked = run(["git", "diff", "HEAD"], timeout=60)
    _, untracked = run(["git", "status", "--porcelain"], timeout=60)
    return hashlib.sha256((tracked + untracked).encode()).hexdigest()


def read(path: Path, fallback: str = "") -> str:
    try:
        return path.read_text().strip()
    except OSError:
        return fallback


def write(path: Path, value: str) -> None:
    STATE.mkdir(parents=True, exist_ok=True)
    path.write_text(value)


def main() -> None:
    data = event()

    # Already continued once by this hook: let the turn end.
    if data.get("stop_hook_active"):
        ok()

    if os.environ.get("SKIP_VERIFY_GATE") == "1":
        ok()

    if not (ROOT / "node_modules").is_dir():
        ok()

    current = fingerprint()
    if current == read(PASSED):
        ok()

    code, out = run(["npm", "run", "verify"], timeout=900)

    if code == 0:
        write(PASSED, current)
        write(ATTEMPTS, "0")
        ok()

    attempts = int(read(ATTEMPTS, "0") or 0) + 1
    write(ATTEMPTS, str(attempts))

    if attempts > MAX_ATTEMPTS:
        write(ATTEMPTS, "0")
        print(
            "`npm run verify` is still failing after several attempts. Stop editing "
            "and tell the person plainly what is broken and what you need from them.",
            file=sys.stderr,
        )
        sys.exit(0)

    tail = "\n".join(line for line in out.splitlines() if line.strip())[-3000:]
    keep_going(
        "`npm run verify` does not pass, so this work is not finished.\n\n"
        f"{tail}\n\n"
        "Fix it and try again. Do not describe this to the person as working."
    )


if __name__ == "__main__":
    main()
