"""Shared plumbing for the Claude Code hooks in this project."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATE = ROOT / ".claude" / "state"


def event() -> dict:
    """The hook payload on stdin. Never raises: a broken hook must not break a session."""
    try:
        return json.loads(sys.stdin.read() or "{}")
    except (ValueError, OSError):
        return {}


def persona() -> str:
    path = ROOT / ".claude" / "persona"
    try:
        name = path.read_text().strip()
        return name if name in ("none", "beginner", "engineer") else "engineer"
    except OSError:
        return "engineer"


def run(args: list[str], timeout: int = 300) -> tuple[int, str]:
    try:
        done = subprocess.run(
            args, cwd=str(ROOT), capture_output=True, text=True, timeout=timeout
        )
        return done.returncode, (done.stdout + done.stderr).strip()
    except FileNotFoundError:
        return 127, f"{args[0]} not found"
    except subprocess.TimeoutExpired:
        return 124, f"{args[0]} timed out"


# --- ways a hook can answer -------------------------------------------------

def ok() -> None:
    """Say nothing, change nothing."""
    sys.exit(0)


def deny(reason: str) -> None:
    """Refuse a tool call and tell Claude what to do instead (PreToolUse only)."""
    print(
        json.dumps(
            {
                "hookSpecificOutput": {
                    "hookEventName": "PreToolUse",
                    "permissionDecision": "deny",
                    "permissionDecisionReason": reason,
                }
            }
        )
    )
    sys.exit(0)


def feedback(text: str) -> None:
    """Hand Claude something to read after a tool ran (PostToolUse only)."""
    print(json.dumps({"additionalContext": text}))
    sys.exit(0)


def context(text: str) -> None:
    """Plain stdout becomes context at session start."""
    print(text)
    sys.exit(0)


def keep_going(reason: str) -> None:
    """Refuse to let the turn end. Exit 2 sends stderr back to Claude."""
    print(reason, file=sys.stderr)
    sys.exit(2)
