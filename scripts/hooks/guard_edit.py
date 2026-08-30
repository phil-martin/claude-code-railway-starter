#!/usr/bin/env python3
"""
Stops edits that are always a mistake, and says what to do instead.

Registered on PreToolUse for the editing tools.
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _common import ROOT, deny, event, ok  # noqa: E402

RULES: list[tuple[str, str]] = [
    (
        "drizzle/",
        "That is a migration that may already have run against a real database; "
        "editing it silently corrupts anything built from it. Change "
        "src/db/schema.ts instead and run `npm run db:generate` to create a new one.",
    ),
    (
        ".claude/personas/",
        "That file defines how Claude works with this person and is not yours to "
        "rewrite mid-session. If they want to change how you behave, run "
        "`./doctor --reconfigure`.",
    ),
    (
        "scripts/doctor/",
        "The doctor is what tells someone whether their machine works. Changing it "
        "to make a check pass hides the problem instead of fixing it. Fix the "
        "underlying issue.",
    ),
    (
        "scripts/hooks/",
        "These hooks enforce this project's rules, including the one that stops you "
        "claiming something works before it does. Do not edit them to get past a "
        "failing check.",
    ),
    (
        "package-lock.json",
        "Do not hand-edit the lockfile. Use `npm install <package>` and let npm "
        "write it.",
    ),
    (
        ".env",
        "`.env` holds this machine's secrets. Use `./doctor` to set it up, or tell "
        "the person which value they need to paste in.",
    ),
]


def main() -> None:
    data = event()
    target = str(data.get("tool_input", {}).get("file_path", "") or "")
    if not target:
        ok()

    try:
        relative = Path(target).resolve().relative_to(ROOT).as_posix()
    except (ValueError, OSError):
        ok()

    for prefix, reason in RULES:
        if relative == prefix or relative.startswith(prefix):
            deny(reason)

    ok()


if __name__ == "__main__":
    main()
