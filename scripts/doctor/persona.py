"""
Choosing how Claude should work with you, and installing that choice.

The three profiles differ in more than tone. They change what Claude is
allowed to ask you about, what it decides on its own, and -- through
.claude/settings.local.json -- which actions it needs your permission for.
"""

from __future__ import annotations

import shutil
from pathlib import Path

from . import ui

ROOT = Path(__file__).resolve().parents[2]
CLAUDE_DIR = ROOT / ".claude"
PERSONA_FILE = CLAUDE_DIR / "persona"
PROFILE_FILE = CLAUDE_DIR / "profile.md"
SETTINGS_FILE = CLAUDE_DIR / "settings.local.json"

PERSONAS: dict[str, dict[str, str]] = {
    "none": {
        "title": "I have never written code",
        "blurb": (
            "Claude decides everything technical and never asks you about it. "
            "You describe what the app should do; it shows you the result."
        ),
        "summary": "no experience",
        "confirmation": "You will never be asked a technical question.",
    },
    "beginner": {
        "title": "A little — I can read code, or I'm learning",
        "blurb": (
            "Claude still makes the technical calls, but explains what it changed "
            "and why, one idea at a time."
        ),
        "summary": "beginner",
        "confirmation": "I will make the technical calls and tell you what changed.",
    },
    "engineer": {
        "title": "I'm a software engineer",
        "blurb": (
            "Claude proposes options, surfaces trade-offs, and asks before choosing. "
            "No explanations you did not ask for."
        ),
        "summary": "engineer",
        "confirmation": "Terse, with trade-offs surfaced and choices put to you.",
    },
}

ORDER = ["none", "beginner", "engineer"]


def current() -> str | None:
    if PERSONA_FILE.exists():
        name = PERSONA_FILE.read_text().strip()
        if name in PERSONAS:
            return name
    return None


def install(name: str) -> None:
    if name not in PERSONAS:
        raise ValueError(f"unknown experience level: {name}")

    source = CLAUDE_DIR / "personas" / name
    CLAUDE_DIR.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source / "profile.md", PROFILE_FILE)

    settings = source / "settings.local.json"
    if settings.exists():
        shutil.copyfile(settings, SETTINGS_FILE)

    PERSONA_FILE.write_text(name + "\n")


def ask() -> str:
    """Asks the one question the doctor exists to ask."""
    index = ui.choose(
        "How much programming experience do you have?",
        [(PERSONAS[n]["title"], PERSONAS[n]["blurb"]) for n in ORDER],
        default=ORDER.index("engineer"),
    )
    return ORDER[index]


def ensure(force: bool = False, chosen: str | None = None) -> tuple[str | None, bool]:
    """Returns (persona, was_just_chosen). None means nobody has been asked yet."""
    if chosen:
        install(chosen)
        return chosen, True

    existing = current()
    if existing and not force:
        return existing, False

    if not ui.interactive():
        # A hook or a CI job is running us. Guessing would put words in
        # somebody's mouth, so leave it unanswered and say so.
        return existing, False

    name = ask()
    install(name)
    return name, True
