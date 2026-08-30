#!/usr/bin/env python3
"""
Stops shell commands that destroy work or skip the safety rails.

Registered on PreToolUse for Bash.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _common import deny, event, ok  # noqa: E402

RULES: list[tuple[str, str]] = [
    (
        r"\brm\s+(-[a-zA-Z]*\s+)*-?[a-zA-Z]*[rf][a-zA-Z]*\s+(/|~|\$HOME)(\s|$)",
        "That would delete the person's home directory or the whole disk.",
    ),
    (
        r"\bgit\s+push\b.*(--force(?!-with-lease)|\s-f\b)",
        "Force-pushing rewrites history that other people (and their checkouts) "
        "depend on. Push normally, or use --force-with-lease if you genuinely "
        "mean to and have said why.",
    ),
    (
        r"\bgit\s+reset\s+--hard\b",
        "That throws away uncommitted work with no way back. If you need a clean "
        "tree, commit first or use `git stash`.",
    ),
    (
        r"\bgit\s+checkout\s+--\s+\.",
        "That discards every uncommitted change in the project. Commit or stash "
        "first if you really want a clean tree.",
    ),
    (
        r"drizzle-kit\s+push",
        "`drizzle-kit push` changes the database without writing a migration, so "
        "the change cannot be replayed on deploy. Use `npm run db:generate` then "
        "`npm run db:migrate`.",
    ),
    (
        r"\brailway\s+(down|delete)\b",
        "That tears down the deployed app. If the person asked for it, say plainly "
        "what will be lost and let them confirm first.",
    ),
    (
        r"\bnpm\s+publish\b",
        "This project is an application, not a package to publish to npm.",
    ),
    (
        r"\bplaywright\s+install\b.*--force",
        "Re-downloading browsers with --force is slow and rarely the fix. Run "
        "`./doctor` and let it decide.",
    ),
]


def main() -> None:
    command = str(event().get("tool_input", {}).get("command", "") or "")
    if not command:
        ok()
    for pattern, reason in RULES:
        if re.search(pattern, command):
            deny(reason)
    ok()


if __name__ == "__main__":
    main()
