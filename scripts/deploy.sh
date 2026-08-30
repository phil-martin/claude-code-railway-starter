#!/usr/bin/env bash
#
# Puts this app on the internet, on Railway.
#
# Safe to run repeatedly: the first run sets the project up, later runs just
# ship the current code. Every step says what it is doing, and if a Railway
# command is not available in your version of their CLI it tells you the
# manual equivalent rather than failing quietly.

set -uo pipefail
cd "$(dirname "$0")/.."

bold() { printf '\033[1m%s\033[0m\n' "$1"; }
dim()  { printf '\033[2m%s\033[0m\n' "$1"; }
fail() { printf '\033[31m%s\033[0m\n' "$1" >&2; }

step() { printf '\n'; bold "$1"; }

# --------------------------------------------------------------------------
step "1/6  Checking the app is in a fit state to publish"

if ! npm run verify >/tmp/deploy-verify.log 2>&1; then
  fail "npm run verify failed, so this is not ready to publish."
  tail -20 /tmp/deploy-verify.log >&2
  exit 1
fi
dim "     everything passes"

# --------------------------------------------------------------------------
step "2/6  Checking the Railway command-line tool"

if ! command -v railway >/dev/null 2>&1; then
  fail "The Railway tool is not installed."
  echo   "  Install it with one of:"
  echo   "      npm install -g @railway/cli"
  echo   "      brew install railway"
  echo   "  Then run this again."
  exit 1
fi
dim "     $(railway --version 2>/dev/null || echo 'installed')"

if ! railway whoami >/dev/null 2>&1; then
  echo "  You need to sign in to Railway. A browser window will open."
  railway login || { fail "Sign-in did not complete."; exit 1; }
fi
dim "     signed in as $(railway whoami 2>/dev/null | tail -1)"

# --------------------------------------------------------------------------
step "3/6  Finding or creating the project"

if ! railway status >/dev/null 2>&1; then
  echo "  This folder is not connected to a Railway project yet."
  echo "  Answer the questions it asks — the defaults are fine."
  railway init || { fail "Could not create the project."; exit 1; }
fi
dim "     connected"

# --------------------------------------------------------------------------
step "4/6  Making sure there is a database"

if railway variables 2>/dev/null | grep -q "DATABASE_URL"; then
  dim "     a database is already attached"
else
  echo "  Adding a Postgres database…"
  if ! railway add --database postgres 2>/dev/null; then
    fail "Could not add the database automatically."
    echo "  Add one by hand: open your project on railway.com, press New,"
    echo "  choose Database, then Postgres. Then run this again."
    exit 1
  fi
  dim "     added"
fi

# --------------------------------------------------------------------------
step "5/6  Settings"

set_var() {
  railway variables --set "$1=$2" >/dev/null 2>&1 ||
    railway variables set "$1=$2" >/dev/null 2>&1 ||
    { fail "Could not set $1. Set it by hand in the project's Variables tab."; return 1; }
}

AUTH_MODE=$(grep -E '^AUTH_MODE=' .env 2>/dev/null | cut -d= -f2- || echo none)
AUTH_MODE=${AUTH_MODE:-none}

if [ "$AUTH_MODE" = "none" ]; then
  cat <<'WARNING'

  ⚠  This app has sign-in switched off.

     That means everyone who opens the link sees exactly the same thing and
     shares the same saved information. That is right for something like a
     calculator or a dashboard, and wrong for anything personal.

     To turn sign-in on instead, stop here and run:  ./doctor --enable-accounts

WARNING
  printf '  Publish with sign-in off? [y/N] '
  read -r reply
  case "$reply" in [yY]*) ;; *) echo "  Stopped. Nothing was published."; exit 0 ;; esac
fi

# Production gets its own signing key, never the one from your laptop.
if ! railway variables 2>/dev/null | grep -q "AUTH_SECRET"; then
  set_var AUTH_SECRET "$(node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))')"
  dim "     generated a fresh signing key for production"
fi

set_var AUTH_MODE "$AUTH_MODE"
set_var NODE_ENV production
set_var DATABASE_URL '${{Postgres.DATABASE_URL}}'

if [ "$AUTH_MODE" = "accounts" ]; then
  RESEND_KEY=$(grep -E '^RESEND_API_KEY=' .env 2>/dev/null | cut -d= -f2- || echo "")
  if [ -n "$RESEND_KEY" ]; then
    set_var MAIL_DRIVER resend
    set_var RESEND_API_KEY "$RESEND_KEY"
    set_var MAIL_FROM "$(grep -E '^MAIL_FROM=' .env | cut -d= -f2-)"
  else
    fail "Sign-in is on, but there is no email service configured."
    echo "  Password resets will not work until there is one."
    echo "  Get a free key at https://resend.com, put it in .env as"
    echo "  RESEND_API_KEY=..., set MAIL_FROM=you@yourdomain, then run this again."
    exit 1
  fi
fi
dim "     settings applied"

# --------------------------------------------------------------------------
step "6/6  Publishing"
echo "  Uploading and building. This takes a couple of minutes the first time."

if ! railway up --detach; then
  fail "The upload failed. Run 'railway logs' to see why."
  exit 1
fi

DOMAIN=$(railway domain 2>/dev/null | grep -oE 'https?://[^ ]+' | head -1)
if [ -z "$DOMAIN" ]; then
  DOMAIN=$(railway domain 2>&1 | grep -oE '[a-z0-9.-]+\.up\.railway\.app' | head -1)
  [ -n "$DOMAIN" ] && DOMAIN="https://$DOMAIN"
fi

printf '\n'
if [ -n "$DOMAIN" ]; then
  bold "Published: $DOMAIN"
else
  bold "Published."
  dim  "Open your project on railway.com to find the address."
fi
dim "Run 'railway logs' if something looks wrong."
printf '\n'
