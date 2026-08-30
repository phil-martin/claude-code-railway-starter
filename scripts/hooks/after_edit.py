#!/usr/bin/env python3
"""
Formats what was just edited and typechecks the project, immediately.

Registered on PostToolUse for the editing tools. Catching a mistake here --
one tool call after it was made -- is far cheaper than catching it at the end
of a long turn.
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _common import ROOT, event, feedback, ok, run  # noqa: E402

CODE = {".ts", ".tsx", ".js", ".jsx", ".json", ".css"}
MAX_LINES = 25


def main() -> None:
    target = str(event().get("tool_input", {}).get("file_path", "") or "")
    if not target or Path(target).suffix not in CODE:
        ok()

    try:
        relative = Path(target).resolve().relative_to(ROOT).as_posix()
    except (ValueError, OSError):
        ok()

    # Tidy the one file. Silent when there is nothing to do.
    run(["npx", "biome", "check", "--write", relative], timeout=90)

    if Path(target).suffix not in {".ts", ".tsx"}:
        ok()

    code, out = run(["npx", "tsc", "--noEmit"], timeout=180)
    if code == 0:
        ok()

    lines = [line for line in out.splitlines() if line.strip()]
    mine = [line for line in lines if line.startswith(relative)]
    shown = (mine or lines)[:MAX_LINES]
    hidden = len(lines) - len(shown)

    feedback(
        "The project does not typecheck after that edit:\n\n"
        + "\n".join(shown)
        + (f"\n…and {hidden} more." if hidden > 0 else "")
        + "\n\nFix this before moving on."
    )


if __name__ == "__main__":
    main()
