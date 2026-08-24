"""
Turning sign-in on and off.

Switching modes changes no application code -- identity exists either way --
so this only rewrites one setting and then says what still needs doing.
"""

from __future__ import annotations

import re
from pathlib import Path

from . import ui
from .checks import read_env

ROOT = Path(__file__).resolve().parents[2]
ENV = ROOT / ".env"


def set_mode(mode: str) -> bool:
    if not ENV.exists():
        ui.say(f"  {ui.CROSS} There is no settings file yet. Run ./doctor first.")
        return False

    text = ENV.read_text()
    if re.search(r"^AUTH_MODE=", text, flags=re.M):
        text = re.sub(r"^AUTH_MODE=.*$", f"AUTH_MODE={mode}", text, flags=re.M)
    else:
        text += f"\nAUTH_MODE={mode}\n"
    ENV.write_text(text)
    return True


def enable() -> int:
    if not set_mode("accounts"):
        return 1

    values = read_env()
    ui.say()
    ui.say(f"  {ui.TICK} Sign-in is now on.")
    ui.say()
    ui.say("  What that means:")
    ui.say(ui.dim("    · People can create an account, sign in, and reset a password."))
    ui.say(ui.dim("    · Locally, reset emails are captured at /__dev/mail — nothing is really sent."))
    ui.say(ui.dim("    · Everything already saved still belongs to the built-in account."))
    ui.say()
    ui.say("  Next:")
    ui.say(ui.dim("    1. npm run dev, then create your account at http://localhost:5173/sign-up"))
    ui.say(ui.dim("    2. npx tsx src/db/claim.ts you@example.com"))
    ui.say(ui.dim("       (gives everything that already exists to that account)"))

    if not values.get("RESEND_API_KEY"):
        ui.say()
        ui.say(
            f"  {ui.WARN} Before publishing this, you need an email service or nobody "
            "will be able to reset a password."
        )
        ui.say(ui.dim("     Get a free key at https://resend.com and put it in .env as RESEND_API_KEY."))
    ui.say()
    return 0


def disable() -> int:
    if not set_mode("none"):
        return 1
    ui.say()
    ui.say(f"  {ui.TICK} Sign-in is now off.")
    ui.say()
    ui.say(ui.dim("  Everyone who opens the app now shares one built-in account."))
    ui.say(ui.dim("  Existing accounts are left alone; they are simply not used."))
    ui.say()
    return 0
