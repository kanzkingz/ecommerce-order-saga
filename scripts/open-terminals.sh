#!/bin/bash
# Opens a new terminal window with one tab per service, each running in dev mode.
#
#   ./scripts/open-terminals.sh                      # all 7 apps
#   ./scripts/open-terminals.sh backend              # auth, inventory, order, payment services + api-gateway
#   ./scripts/open-terminals.sh frontend             # web, dashboard-web
#   ./scripts/open-terminals.sh api-gateway web      # any apps by name
#
# Uses iTerm2 (one window, a tab per service) when it is installed,
# otherwise the macOS Terminal app (a window per service).
# Set DRY_RUN=1 to print the commands without opening anything.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

BACKEND=(auth-service inventory-service order-service payment-service api-gateway)
FRONTEND=(web dashboard-web)

dev_command() {
  case "$1" in
    auth-service | inventory-service | order-service | payment-service | api-gateway) echo "pnpm start:dev" ;;
    web | dashboard-web) echo "pnpm dev" ;;
    *) return 1 ;;
  esac
}

# ---- pick apps from the arguments (services first, gateway, then web) ----
selected=()
if [[ $# -eq 0 ]]; then set -- all; fi
for arg in "$@"; do
  case "$arg" in
    all) selected+=("${BACKEND[@]}" "${FRONTEND[@]}") ;;
    backend) selected+=("${BACKEND[@]}") ;;
    frontend) selected+=("${FRONTEND[@]}") ;;
    -h | --help)
      sed -n '2,11p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *)
      if ! dev_command "$arg" >/dev/null; then
        echo "Unknown service: $arg" >&2
        echo "Use: all, backend, frontend, ${BACKEND[*]} ${FRONTEND[*]}" >&2
        exit 1
      fi
      selected+=("$arg")
      ;;
  esac
done

# drop duplicates, keep order
services=()
for s in "${selected[@]}"; do
  [[ " ${services[*]-} " == *" $s "* ]] || services+=("$s")
done

# ---- warn about first-time setup ----
for s in "${services[@]}"; do
  if [[ ! -d "$ROOT/apps/$s/node_modules" ]]; then
    echo "Note: $s has no node_modules yet. Run 'pnpm install:all' first." >&2
  fi
  if [[ ! -f "$ROOT/apps/$s/.env" && $s != web && $s != dashboard-web ]]; then
    echo "Note: apps/$s/.env is missing. Copy it from .env.example." >&2
  fi
done

# every app imports @shop/shared from its dist: build it once before the tabs start
if [[ "${DRY_RUN:-}" != 1 ]]; then
  (cd "$ROOT" && pnpm --silent build:shared)
fi

# AppleScript string literal: escape backslashes and double quotes
as_string() { local s=${1//\\/\\\\}; echo "\"${s//\"/\\\"}\""; }

command_for() {
  printf "cd %q && %s" "$ROOT/apps/$1" "$(dev_command "$1")"
}

if [[ "${DRY_RUN:-}" == 1 ]]; then
  for s in "${services[@]}"; do echo "[$s] $(command_for "$s")"; done
  exit 0
fi

if [[ -d "/Applications/iTerm.app" ]]; then
  script='tell application "iTerm"
  activate
  set newWindow to (create window with default profile)'
  first=1
  for s in "${services[@]}"; do
    cmd=$(as_string "$(command_for "$s")")
    name=$(as_string "$s")
    if [[ $first == 1 ]]; then
      script+="
  tell current session of newWindow
    set name to $name
    write text $cmd
  end tell"
      first=0
    else
      script+="
  tell newWindow
    set newTab to (create tab with default profile)
    tell current session of newTab
      set name to $name
      write text $cmd
    end tell
  end tell"
    fi
  done
  script+="
end tell"
else
  # Terminal.app: one window per service (its scripting can't open tabs directly)
  script='tell application "Terminal"
  activate'
  for s in "${services[@]}"; do
    script+="
  do script $(as_string "$(command_for "$s")")"
  done
  script+="
end tell"
fi

osascript -e "$script" >/dev/null
echo "Opened ${#services[@]} terminal tab(s): ${services[*]}"
