#!/usr/bin/env python3
"""
The doctor.

Run ./doctor and this decides whether the project can run, fixes what it can,
and says so in one line.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from doctor import accounts, checks, persona, ui  # noqa: E402

FIXERS = {
    "node": checks.fix_node,
    "deps": checks.fix_deps,
    "config": checks.fix_config,
    "database": checks.fix_database,
    "browser": checks.fix_browser,
}


def gather() -> list[checks.Finding]:
    node = checks.check_node()
    deps = checks.check_deps() if node.ok else checks.Finding(
        "deps", False, problem="Cannot check the libraries until Node.js is installed."
    )
    config = checks.check_config()
    database = checks.check_database(deps.ok)
    browser = checks.check_browser(deps.ok)
    return [node, deps, config, database, browser]


def summary_line(findings: list[checks.Finding], persona_name: str | None) -> str:
    broken = [f for f in findings if not f.ok and f.blocking]
    warnings = [f for f in findings if not f.ok and not f.blocking]

    if broken:
        fixable = sum(1 for f in broken if f.fixable)
        word = "thing needs" if len(broken) == 1 else "things need"
        tail = f" ({fixable} fixable automatically)" if fixable else ""
        return f"{ui.CROSS} {len(broken)} {word} attention{tail}"

    chips = [f.chip for f in findings if f.ok and f.chip]
    chips.append(
        f"mode: {persona.PERSONAS[persona_name]['summary']}"
        if persona_name
        else ui.yellow("mode: not chosen")
    )
    if warnings:
        chips.append(ui.yellow(f"{len(warnings)} optional item(s) missing"))
    return f"{ui.TICK} Ready {ui.dim('—')} " + ui.dim(" · ").join(chips)


def as_json(findings: list[checks.Finding], persona_name: str | None) -> str:
    return json.dumps(
        {
            "ready": all(f.ok for f in findings if f.blocking),
            "persona": persona_name,
            "checks": [
                {
                    "id": f.id,
                    "ok": f.ok,
                    "blocking": f.blocking,
                    "summary": f.chip or f.problem,
                    "fixable": f.fixable,
                    **({"extra": f.extra} if f.extra else {}),
                }
                for f in findings
            ],
        },
        indent=2,
    )


def repair(findings: list[checks.Finding], assume_yes: bool) -> list[checks.Finding]:
    """
    Fixes what it can, re-checks, and goes round again.

    One pass is not enough: installing the libraries is what makes the database
    checkable in the first place, so a fix can reveal the next problem. Each
    fix is attempted once, so nothing that genuinely cannot be fixed is retried
    in a loop.
    """

    def ask(question: str, default: bool = True) -> bool:
        # Anything that changes the machine itself asks with default=False, so
        # an unattended run never installs software behind someone's back.
        return True if assume_yes else ui.confirm(question, default)

    attempted: set[str] = set()

    for _ in range(4):
        pending = [f for f in findings if not f.ok and f.fixable and f.id not in attempted]
        if not pending:
            break

        for finding in pending:
            attempted.add(finding.id)
            ui.say(f"  {ui.dim('…')} {finding.problem} {ui.dim(f'Fixing: {finding.remedy}.')}")
            ok, message = FIXERS[finding.id](ask)
            if not ok and message:
                ui.say(f"  {ui.CROSS} {message}")

        findings = gather()

    return findings


def report(findings: list[checks.Finding]) -> None:
    for finding in findings:
        if finding.ok:
            continue
        mark = ui.CROSS if finding.blocking else ui.WARN
        ui.say(f"  {mark} {finding.problem}")
        detail = finding.extra.get("detail")
        if detail:
            for line in str(detail).splitlines()[:4]:
                ui.say(f"    {ui.dim(line)}")


def main() -> int:
    parser = argparse.ArgumentParser(prog="./doctor", add_help=True)
    parser.add_argument("--check", action="store_true", help="report only, change nothing")
    parser.add_argument("--json", action="store_true", help="machine-readable output")
    parser.add_argument("--yes", "-y", action="store_true", help="do not ask before installing")
    parser.add_argument("--reconfigure", action="store_true", help="ask the experience question again")
    parser.add_argument("--persona", choices=list(persona.PERSONAS), help="set the experience level directly")
    parser.add_argument("--enable-accounts", action="store_true", help="turn sign-in on")
    parser.add_argument("--disable-accounts", action="store_true", help="turn sign-in off")
    args = parser.parse_args()

    if args.enable_accounts:
        return accounts.enable()
    if args.disable_accounts:
        return accounts.disable()

    quiet = args.json

    if not quiet:
        ui.say()

    # The experience question comes first: it decides how everything else is
    # phrased, and a hook that reads --json needs the answer too.
    persona_name: str | None
    if args.check or args.json:
        persona_name = persona.current()
        if args.persona:
            persona.install(args.persona)
            persona_name = args.persona
    else:
        persona_name, freshly_chosen = persona.ensure(
            force=args.reconfigure, chosen=args.persona
        )
        if freshly_chosen and not quiet:
            ui.say()
            ui.say(f"  {ui.TICK} Got it. {persona.PERSONAS[persona_name]['confirmation']}")
            ui.say()

    findings = gather()

    if not args.check and not args.json:
        findings = repair(findings, assume_yes=args.yes)

    if args.json:
        print(as_json(findings, persona_name))
    else:
        report(findings)
        ui.say(f"  {summary_line(findings, persona_name)}")
        if persona_name is None:
            ui.say(f"  {ui.dim('Run ./doctor in a terminal to choose how Claude should work with you.')}")
        if all(f.ok for f in findings if f.blocking):
            ui.say(f"  {ui.dim('Start it with: npm run dev')}")
        ui.say()

    return 0 if all(f.ok for f in findings if f.blocking) else 1


if __name__ == "__main__":
    sys.exit(main())
