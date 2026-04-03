# DevSpace Dashboard sry incompleted .... just tried but didnt work well 

A developer-focused overlay for GNOME Shell — press **F12** anywhere to summon a full-screen dashboard with a live clock, system monitor, focus timer, mini calendar, and one-click quick commands.


 

---

## Features

| Widget | Description |
|---|---|
| **Clock** | Live HH:MM:SS clock with date, IST timezone |
| **Focus Timer** | 25-min Pomodoro with start/pause/reset + GNOME notification on completion |
| **Mini Calendar** | Current month, today highlighted |
| **System Monitor** | Live CPU, RAM, Disk, Network bars (polls every 2s via psutil) |
| **Quick Commands** | Configurable one-click buttons — each opens in gnome-terminal |
| **Radar Scanner** | Pretty nmap UI built with `rich` — host discovery + port scanning |

---

## Requirements

- Ubuntu 22.04+ / any distro with GNOME 44+
- Python 3.10+
- `pip` (for psutil and rich)
- `nmap` (for radar scanner)

---

## Install

```bash
git clone https://github.com/YOUR_USERNAME/devspace-dashboard
cd devspace-dashboard
chmod +x install.sh
./install.sh
```

Then **log out and back in**, or restart GNOME Shell (`Alt+F2` → type `r` → Enter).

Press **F12** to toggle the overlay.

---

## Customize Quick Commands

Edit `~/devspace/commands/commands.yaml`:

```yaml
commands:
  - label: "my script"
    cmd:   "bash ~/scripts/my-script.sh"
    color: "#7ec8a8"
    group: custom
```

Reload the extension after editing (`gnome-extensions disable devspace@github.com && gnome-extensions enable devspace@github.com`).

---

## Widget Scripts (standalone)

All widgets run independently from the terminal:

```bash
# System stats (JSON output)
python3 ~/devspace/widgets/sysmon.py
python3 ~/devspace/widgets/sysmon.py --watch --interval 1

# Pomodoro timer (terminal)
python3 ~/devspace/widgets/pomodoro.py --minutes 25

# Radar network scanner
python3 ~/devspace/widgets/radar.py --target 192.168.1.0/24
python3 ~/devspace/widgets/radar.py --target 192.168.1.1 --ports
```

---

## Project Structure

```
devspace-dashboard/
├── install.sh                    # One-shot installer
├── README.md
├── devspace-extension/
│   ├── metadata.json             # GNOME extension manifest
│   ├── extension.js              # Main GNOME Shell extension (GJS)
│   └── stylesheet.css            # Overlay styling
├── widgets/
│   ├── sysmon.py                 # CPU / RAM / Disk / Net monitor
│   ├── pomodoro.py               # Standalone Pomodoro timer
│   └── radar.py                  # Radar network scanner (nmap + rich)
└── commands/
    └── commands.yaml             # Quick command configuration
```

---

## Uninstall

```bash
gnome-extensions disable devspace@github.com
rm -rf ~/.local/share/gnome-shell/extensions/devspace@github.com
rm -rf ~/devspace
```

---

## Contributing

PRs welcome! Ideas for new widgets: weather, docker container status, GitHub notifications, battery info.

## License

MIT
