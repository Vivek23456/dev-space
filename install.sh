#!/usr/bin/env bash
# ============================================================
# DevSpace Dashboard — Installer
# Tested on Ubuntu 22.04 / 24.04 with GNOME 44+
# ============================================================
set -euo pipefail

BLUE='\033[0;34m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
RED='\033[0;31m';  RESET='\033[0m';    BOLD='\033[1m'

info()  { echo -e "${BLUE}[devspace]${RESET} $*"; }
ok()    { echo -e "${GREEN}[  OK  ]${RESET} $*"; }
warn()  { echo -e "${YELLOW}[ WARN ]${RESET} $*"; }
error() { echo -e "${RED}[ERROR ]${RESET} $*"; exit 1; }

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
EXT_UUID="devspace@github.com"
EXT_DIR="$HOME/.local/share/gnome-shell/extensions/$EXT_UUID"

echo ""
echo -e "${BOLD}  DevSpace Dashboard — Installer${RESET}"
echo "  ─────────────────────────────────"
echo ""

# ── 1. Check GNOME ────────────────────────────────────────────
info "Checking desktop environment..."
if [[ "${XDG_CURRENT_DESKTOP:-}" != *GNOME* ]]; then
    warn "XDG_CURRENT_DESKTOP is '${XDG_CURRENT_DESKTOP:-unset}'. DevSpace targets GNOME."
    warn "Continuing anyway — extension may not load."
fi

# ── 2. Python deps ────────────────────────────────────────────
info "Installing Python dependencies..."
pip install psutil rich --break-system-packages --quiet \
    || pip install psutil rich --user --quiet \
    || warn "pip install failed — install psutil and rich manually."
ok "Python deps ready."

# ── 3. nmap ───────────────────────────────────────────────────
if ! command -v nmap &>/dev/null; then
    info "Installing nmap..."
    sudo apt-get install -y nmap --quiet || warn "Could not install nmap. Install manually: sudo apt install nmap"
else
    ok "nmap already installed."
fi

# ── 4. JetBrains Mono font (optional, nice to have) ──────────
if ! fc-list | grep -qi "JetBrains"; then
    info "Installing JetBrains Mono font..."
    sudo apt-get install -y fonts-jetbrains-mono --quiet 2>/dev/null \
        || warn "Font not installed — overlay will fall back to Fira Code / monospace."
else
    ok "JetBrains Mono already installed."
fi

# ── 5. Copy extension ─────────────────────────────────────────
info "Installing GNOME extension..."
mkdir -p "$EXT_DIR"
cp -r "$SCRIPT_DIR/devspace-extension/." "$EXT_DIR/"
ok "Extension copied to $EXT_DIR"

# ── 6. Copy widgets & commands ────────────────────────────────
info "Copying widgets and commands..."
mkdir -p "$HOME/devspace"
cp -r "$SCRIPT_DIR/widgets/."  "$HOME/devspace/widgets/"
cp -r "$SCRIPT_DIR/commands/." "$HOME/devspace/commands/"
chmod +x "$HOME/devspace/widgets/"*.py
ok "Widgets installed to ~/devspace/"

# ── 7. Enable extension ───────────────────────────────────────
info "Enabling extension..."
gnome-extensions enable "$EXT_UUID" 2>/dev/null || {
    warn "Could not auto-enable. After restart, run:"
    warn "  gnome-extensions enable $EXT_UUID"
}

echo ""
echo -e "${GREEN}${BOLD}  Installation complete!${RESET}"
echo ""
echo "  Next steps:"
echo "   1. Log out and back in (or restart GNOME Shell: Alt+F2 → type 'r' → Enter)"
echo "   2. Press F12 to open the DevSpace overlay"
echo "   3. Edit ~/devspace/commands/commands.yaml to customize quick commands"
echo ""
