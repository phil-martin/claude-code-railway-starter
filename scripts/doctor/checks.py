"""
Everything the doctor knows how to look at, and how to put it right.

Each check answers three questions: is it fine, what is wrong in one sentence,
and can that be fixed without a person deciding anything.
"""

from __future__ import annotations

import json
import os
import re
import secrets
import shutil
import subprocess
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
NODE_MAJOR = 22
APP_PORT = 3000
WEB_PORT = 5173


@dataclass
class Finding:
    id: str
    ok: bool
    chip: str = ""          # short phrase for the summary line
    problem: str = ""       # one sentence, when not ok
    remedy: str = ""        # what fixing it will do
    fixable: bool = False
    blocking: bool = True   # False for things that only matter sometimes
    extra: dict = field(default_factory=dict)


def run(args: list[str], timeout: int = 600, cwd: Path | None = None) -> tuple[int, str]:
    try:
        done = subprocess.run(
            args,
            cwd=str(cwd or ROOT),
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        return done.returncode, (done.stdout + done.stderr).strip()
    except FileNotFoundError:
        return 127, f"{args[0]} is not installed"
    except subprocess.TimeoutExpired:
        return 124, f"{args[0]} took too long"


def app_health() -> dict | None:
    """Asks a running app about itself. Returns None when nothing is running."""
    for port in (WEB_PORT, APP_PORT):
        try:
            with urllib.request.urlopen(f"http://localhost:{port}/api/health", timeout=2) as r:
                return json.loads(r.read().decode())
        except (urllib.error.URLError, OSError, ValueError, TimeoutError):
            continue
    return None


# --------------------------------------------------------------------------
# Node
# --------------------------------------------------------------------------

def check_node() -> Finding:
    code, out = run(["node", "--version"], timeout=30)
    if code != 0:
        return Finding(
            "node",
            False,
            problem="Node.js is not installed.",
            remedy=f"install Node {NODE_MAJOR}",
            fixable=True,
        )
    match = re.match(r"v(\d+)\.(\d+)", out)
    if not match:
        return Finding("node", False, problem=f"Node.js reported an odd version ({out}).")
    major = int(match.group(1))
    if major < NODE_MAJOR:
        return Finding(
            "node",
            False,
            problem=f"Node.js is {out}, but this project needs {NODE_MAJOR} or newer.",
            remedy=f"install Node {NODE_MAJOR}",
            fixable=True,
        )
    return Finding("node", True, chip=f"node {out.lstrip('v')}")


def fix_node(ask) -> tuple[bool, str]:
    """Installs Node through mise, which needs no admin rights."""
    if not shutil.which("mise"):
        if not ask(
            "Node.js needs installing. May I install it with mise "
            "(https://mise.jdx.dev, no admin rights needed)?",
            default=False,
        ):
            return False, (
                f"Install Node {NODE_MAJOR} yourself from https://nodejs.org, then run ./doctor again."
            )
        code, out = run(["bash", "-c", "curl -fsSL https://mise.run | sh"], timeout=300)
        if code != 0:
            return False, f"Could not install mise. Install Node {NODE_MAJOR} from https://nodejs.org instead."

    mise = shutil.which("mise") or str(Path.home() / ".local/bin/mise")
    code, out = run([mise, "use", "--global", f"node@{NODE_MAJOR}"], timeout=900)
    if code != 0:
        return False, f"mise could not install Node: {out.splitlines()[-1] if out else 'unknown error'}"

    if shutil.which("node"):
        return True, ""
    return False, (
        f"Node {NODE_MAJOR} is installed. Close this terminal, open a new one, "
        "and run ./doctor again so it can be found."
    )


# --------------------------------------------------------------------------
# Dependencies
# --------------------------------------------------------------------------

def check_deps() -> Finding:
    modules = ROOT / "node_modules"
    lock = ROOT / "package-lock.json"
    if not modules.is_dir():
        return Finding(
            "deps",
            False,
            problem="The project's libraries are not installed yet.",
            remedy="install them",
            fixable=True,
        )
    stamp = modules / ".package-lock.json"
    if lock.exists() and stamp.exists() and lock.stat().st_mtime > stamp.stat().st_mtime + 1:
        return Finding(
            "deps",
            False,
            problem="The installed libraries are older than the project's list of them.",
            remedy="update them",
            fixable=True,
        )
    return Finding("deps", True, chip="libraries current")


def fix_deps(ask) -> tuple[bool, str]:
    code, out = run(["npm", "install", "--no-audit", "--no-fund"], timeout=900)
    if code != 0:
        tail = "\n".join(out.splitlines()[-6:])
        return False, f"npm install failed:\n{tail}"
    return True, ""


# --------------------------------------------------------------------------
# Configuration
# --------------------------------------------------------------------------

def read_env() -> dict[str, str]:
    values: dict[str, str] = {}
    path = ROOT / ".env"
    if not path.exists():
        return values
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        values[key.strip()] = value.strip()
    return values


def check_config() -> Finding:
    path = ROOT / ".env"
    if not path.exists():
        return Finding(
            "config",
            False,
            problem="There is no settings file yet.",
            remedy="create one with fresh secrets",
            fixable=True,
        )
    values = read_env()
    if not values.get("AUTH_SECRET"):
        return Finding(
            "config",
            False,
            problem="The settings file has no signing key.",
            remedy="generate one",
            fixable=True,
        )
    mode = values.get("AUTH_MODE", "none")
    return Finding(
        "config",
        True,
        chip=f"sign-in {'on' if mode == 'accounts' else 'off'}",
        extra={"authMode": mode},
    )


def fix_config(ask) -> tuple[bool, str]:
    path = ROOT / ".env"
    if not path.exists():
        example = ROOT / ".env.example"
        if not example.exists():
            return False, "`.env.example` is missing from the project."
        path.write_text(example.read_text())

    text = path.read_text()
    if re.search(r"^AUTH_SECRET=\s*$", text, flags=re.M):
        text = re.sub(r"^AUTH_SECRET=\s*$", f"AUTH_SECRET={secrets.token_hex(32)}", text, flags=re.M)
    elif "AUTH_SECRET=" not in text:
        text += f"\nAUTH_SECRET={secrets.token_hex(32)}\n"
    path.write_text(text)
    return True, ""


# --------------------------------------------------------------------------
# Database
# --------------------------------------------------------------------------

def check_database(deps_ok: bool) -> Finding:
    if not deps_ok:
        return Finding("database", False, problem="Cannot check the database until the libraries are installed.")

    running = app_health()
    if running and running.get("migrations"):
        status = running["migrations"]
    else:
        code, out = run(["npx", "tsx", "src/db/status.ts"], timeout=180)
        if code != 0:
            tail = "\n".join(out.splitlines()[-4:])
            return Finding(
                "database",
                False,
                problem="The database could not be opened.",
                remedy="set it up",
                fixable=True,
                extra={"detail": tail},
            )
        try:
            status = json.loads(out.splitlines()[-1])
        except (ValueError, IndexError):
            return Finding("database", False, problem="The database reported something unreadable.")

    if status.get("pending", 0) > 0:
        return Finding(
            "database",
            False,
            problem=f"The database is {status['pending']} change(s) behind the code.",
            remedy="bring it up to date",
            fixable=True,
            extra=status,
        )
    kind = "built-in" if status.get("dbKind") == "pglite" else "postgres"
    return Finding("database", True, chip=f"database ready ({kind})", extra=status)


def fix_database(ask) -> tuple[bool, str]:
    code, out = run(["npm", "run", "db:seed"], timeout=600)
    if code != 0:
        tail = "\n".join(out.splitlines()[-8:])
        return False, f"The database could not be prepared:\n{tail}"
    return True, ""


# --------------------------------------------------------------------------
# Browser (used for tests, and for showing you what changed)
# --------------------------------------------------------------------------

def check_browser(deps_ok: bool) -> Finding:
    if not deps_ok:
        return Finding("browser", False, blocking=False, problem="Not checked yet.")
    if os.environ.get("CHROMIUM_PATH"):
        return Finding("browser", True, chip="browser ready", blocking=False)
    probe = (
        "const {chromium}=require('@playwright/test');"
        "const fs=require('fs');"
        "process.exit(fs.existsSync(chromium.executablePath())?0:1)"
    )
    code, _ = run(["node", "-e", probe], timeout=120)
    if code != 0:
        return Finding(
            "browser",
            False,
            blocking=False,
            problem="The test browser is not installed, so screenshots and browser tests will not run.",
            remedy="download it (about 150 MB)",
            fixable=True,
        )
    return Finding("browser", True, chip="browser ready", blocking=False)


def fix_browser(ask) -> tuple[bool, str]:
    code, out = run(["npx", "playwright", "install", "chromium"], timeout=1800)
    if code != 0:
        return False, (
            "The test browser could not be downloaded. If this machine blocks downloads, "
            "point CHROMIUM_PATH at an existing Chromium and everything will use that."
        )
    return True, ""
