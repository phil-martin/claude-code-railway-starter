#!/usr/bin/env python3
"""
Tells Claude what state this machine is in before the first word is typed.

Registered on SessionStart. Plain stdout becomes context.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _common import context, ok, run  # noqa: E402

REMINDERS = {
    "none": (
        "This person has never written code. Do not ask them anything technical, "
        "do not show them errors or code, and show a screenshot after any visible "
        "change. See .claude/profile.md."
    ),
    "beginner": (
        "This person is learning. Make the technical decisions yourself and explain "
        "what changed in a sentence or two. See .claude/profile.md."
    ),
    "engineer": (
        "This person is an engineer. Be terse, surface real trade-offs, ask before "
        "adding dependencies or changing the deploy setup. See .claude/profile.md."
    ),
}


def main() -> None:
    code, out = run(["./doctor", "--check", "--json"], timeout=300)
    try:
        report = json.loads(out)
    except ValueError:
        ok()

    lines = ["<project-status>"]

    if report.get("ready"):
        chips = [c["summary"] for c in report.get("checks", []) if c.get("ok")]
        lines.append(f"Environment is ready: {', '.join(chips)}.")
    else:
        broken = [
            c for c in report.get("checks", []) if not c.get("ok") and c.get("blocking")
        ]
        lines.append(
            "The environment is NOT ready: "
            + "; ".join(c["summary"] for c in broken)
            + ". Run ./doctor before anything else."
        )

    who = report.get("persona")
    if who is None:
        lines.append(
            "Nobody has said how much programming experience they have yet, so how to "
            "talk to them is unknown. Ask them to run ./doctor in a terminal before "
            "going far, and until then explain things plainly and decide technical "
            "questions yourself."
        )
    else:
        lines.append(REMINDERS.get(who, REMINDERS["engineer"]))

    auth = next(
        (c for c in report.get("checks", []) if c.get("id") == "config"), {}
    ).get("extra", {})
    if auth.get("authMode") == "none":
        lines.append(
            "Sign-in is switched off (AUTH_MODE=none): every request runs as the one "
            "built-in account. Identity still exists on every row. Never branch on "
            "AUTH_MODE in feature code."
        )

    lines.append(
        "`npm run verify` must pass before you say anything is done; a Stop hook "
        "enforces it."
    )
    lines.append("</project-status>")

    context("\n".join(lines))


if __name__ == "__main__":
    main()
