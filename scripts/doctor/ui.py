"""Terminal output for the doctor. Plain, quiet, and colourless when piped."""

from __future__ import annotations

import os
import sys

_COLOUR = (
    sys.stdout.isatty()
    and os.environ.get("NO_COLOR") is None
    and os.environ.get("TERM") != "dumb"
)


def _wrap(code: str, text: str) -> str:
    return f"\033[{code}m{text}\033[0m" if _COLOUR else text


def green(t: str) -> str:
    return _wrap("32", t)


def red(t: str) -> str:
    return _wrap("31", t)


def yellow(t: str) -> str:
    return _wrap("33", t)


def dim(t: str) -> str:
    return _wrap("2", t)


def bold(t: str) -> str:
    return _wrap("1", t)


TICK = green("✔")
CROSS = red("✘")
WARN = yellow("!")


def say(text: str = "") -> None:
    print(text)


def interactive() -> bool:
    """True when there is a person on the other end who can answer a question."""
    return sys.stdin.isatty() and sys.stdout.isatty()


def confirm(question: str, default: bool = True) -> bool:
    if not interactive():
        return default
    suffix = "[Y/n]" if default else "[y/N]"
    while True:
        answer = input(f"  {question} {dim(suffix)} ").strip().lower()
        if not answer:
            return default
        if answer in ("y", "yes"):
            return True
        if answer in ("n", "no"):
            return False


def choose(question: str, options: list[tuple[str, str]], default: int = 0) -> int:
    """Asks a numbered question. options is a list of (title, explanation)."""
    say()
    say(f"  {bold(question)}")
    say()
    for i, (title, explanation) in enumerate(options, start=1):
        say(f"    {bold(str(i))}  {title}")
        say(f"       {dim(explanation)}")
    say()

    if not interactive():
        return default

    while True:
        answer = input(f"  Type 1, 2 or 3 {dim(f'[{default + 1}]')} ").strip()
        if not answer:
            return default
        if answer.isdigit() and 1 <= int(answer) <= len(options):
            return int(answer) - 1
