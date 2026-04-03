import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

// ─── Overlay widget ───────────────────────────────────────────────────────────
const DevSpaceOverlay = GObject.registerClass(
class DevSpaceOverlay extends St.BoxLayout {
    _init(ext) {
        super._init({
            style_class: 'devspace-overlay',
            vertical: true,
            reactive: true,
            visible: false,
        });
        this._ext = ext;
        this._timers = [];
        this._pomodoroSec = 25 * 60;
        this._pomodoroRunning = false;
        this._pomodoroInterval = null;
        this._buildUI();
    }

    _buildUI() {
        // ── Header ────────────────────────────────────────────────────
        const header = new St.BoxLayout({ style_class: 'ds-header' });
        const title = new St.Label({ text: 'DevSpace', style_class: 'ds-title' });
        const hotkey = new St.Label({ text: 'F12', style_class: 'ds-hotkey-badge' });
        header.add_child(title);
        header.add_child(hotkey);
        this.add_child(header);

        // ── Row 1: Clock | Timer | Calendar ──────────────────────────
        const row1 = new St.BoxLayout({ style_class: 'ds-row' });

        // Clock card
        const clockCard = this._card();
        this._clockLabel = new St.Label({ text: '--:--:--', style_class: 'ds-clock-big' });
        this._dateLabel  = new St.Label({ text: '', style_class: 'ds-card-sub' });
        clockCard.add_child(new St.Label({ text: 'TIME', style_class: 'ds-card-label' }));
        clockCard.add_child(this._clockLabel);
        clockCard.add_child(this._dateLabel);

        // Pomodoro card
        const pomCard = this._card();
        this._pomLabel = new St.Label({ text: '25:00', style_class: 'ds-pom-value' });
        const pomBtnRow = new St.BoxLayout({ style_class: 'ds-btn-row' });
        this._pomStartBtn = new St.Button({ label: '▶  Start', style_class: 'ds-btn' });
        this._pomResetBtn = new St.Button({ label: 'Reset',   style_class: 'ds-btn ds-btn-ghost' });
        this._pomStartBtn.connect('clicked', () => this._togglePomodoro());
        this._pomResetBtn.connect('clicked', () => this._resetPomodoro());
        pomBtnRow.add_child(this._pomStartBtn);
        pomBtnRow.add_child(this._pomResetBtn);
        pomCard.add_child(new St.Label({ text: 'FOCUS TIMER — POMODORO', style_class: 'ds-card-label' }));
        pomCard.add_child(this._pomLabel);
        pomCard.add_child(pomBtnRow);

        // Calendar card
        const calCard  = this._card();
        const now = new Date();
        const monthName = now.toLocaleString('default', { month: 'long' }) + ' ' + now.getFullYear();
        calCard.add_child(new St.Label({ text: monthName.toUpperCase(), style_class: 'ds-card-label' }));
        calCard.add_child(this._buildCalendar());

        row1.add_child(clockCard);
        row1.add_child(pomCard);
        row1.add_child(calCard);
        this.add_child(row1);

        // ── Row 2: Sysmon | Quick Commands ───────────────────────────
        const row2 = new St.BoxLayout({ style_class: 'ds-row' });

        // Sysmon card
        const sysCard = this._card('wide');
        sysCard.add_child(new St.Label({ text: 'SYSTEM MONITOR', style_class: 'ds-card-label' }));
        const metrics = ['CPU', 'RAM', 'DISK'];
        const colors   = ['#5b8dee', '#7ec8a8', '#f4a942'];
        this._bars = {};
        this._barVals = {};
        metrics.forEach((m, i) => {
            const row = new St.BoxLayout({ style_class: 'ds-bar-row' });
            const lbl = new St.Label({ text: m, style_class: 'ds-bar-label' });
            const bg  = new St.Widget({ style_class: 'ds-bar-bg', x_expand: true });
            const fill = new St.Widget({ style_class: 'ds-bar-fill',
                style: `background: ${colors[i]}; width: 0px;` });
            bg.add_child(fill);
            const val = new St.Label({ text: '—', style_class: 'ds-bar-val' });
            row.add_child(lbl); row.add_child(bg); row.add_child(val);
            sysCard.add_child(row);
            this._bars[m]    = fill;
            this._barVals[M] = val;
        });

        // Quick Commands card
        const cmdCard = this._card();
        cmdCard.add_child(new St.Label({ text: 'QUICK COMMANDS', style_class: 'ds-card-label' }));
        const commands = [
            { label: '  git status',    cmd: 'git status',                     color: '#7ec8a8' },
            { label: '  git log',       cmd: 'git log --oneline -10',           color: '#7ec8a8' },
            { label: '  npm run dev',   cmd: 'npm run dev',                     color: '#f4a942' },
            { label: '  yarn dev',      cmd: 'yarn dev',                        color: '#f4a942' },
            { label: '  nmap scan',     cmd: 'nmap -sn 192.168.1.0/24',        color: '#e06c75' },
            { label: '  nmap ports',    cmd: 'nmap -sV --top-ports 100 localhost', color: '#e06c75' },
        ];
        const cmdGrid = new St.BoxLayout({ vertical: true, style_class: 'ds-cmd-grid' });
        commands.forEach(c => {
            const btn = new St.Button({
                label: c.label,
                style_class: 'ds-cmd-btn',
                style: `border-left: 3px solid ${c.color};`,
                x_expand: true,
            });
            btn.connect('clicked', () => this._runInTerminal(c.cmd));
            cmdGrid.add_child(btn);
        });
        cmdCard.add_child(cmdGrid);

        row2.add_child(sysCard);
        row2.add_child(cmdCard);
        this.add_child(row2);
    }

    _card(variant = '') {
        return new St.BoxLayout({
            style_class: `ds-card${variant ? ' ds-card-' + variant : ''}`,
            vertical: true,
        });
    }

    _buildCalendar() {
        const grid = new St.BoxLayout({ vertical: true, style_class: 'ds-cal-grid' });
        const now  = new Date();
        const today = now.getDate();
        const year  = now.getFullYear();
        const month = now.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const dayHeaders = new St.BoxLayout({ style_class: 'ds-cal-row' });
        ['S','M','T','W','T','F','S'].forEach(d => {
            dayHeaders.add_child(new St.Label({ text: d, style_class: 'ds-cal-head' }));
        });
        grid.add_child(dayHeaders);

        let dayCount = 1;
        for (let r = 0; r < 6 && dayCount <= daysInMonth; r++) {
            const row = new St.BoxLayout({ style_class: 'ds-cal-row' });
            for (let col = 0; col < 7; col++) {
                const cellDay = r === 0 ? col - firstDay + 1 : dayCount;
                if ((r === 0 && col < firstDay) || dayCount > daysInMonth) {
                    row.add_child(new St.Label({ text: ' ', style_class: 'ds-cal-day' }));
                } else {
                    const isToday = cellDay === today;
                    const lbl = new St.Label({
                        text: String(cellDay),
                        style_class: isToday ? 'ds-cal-day ds-cal-today' : 'ds-cal-day',
                    });
                    row.add_child(lbl);
                    dayCount++;
                }
            }
            grid.add_child(row);
            if (r === 0) dayCount = 7 - firstDay + 1;
        }
        return grid;
    }

    // ── Clock tick ───────────────────────────────────────────────────
    startClock() {
        this._updateClock();
        const id = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 1, () => {
            this._updateClock();
            return GLib.SOURCE_CONTINUE;
        });
        this._timers.push(id);
        this._startSysmon();
    }

    _updateClock() {
        const d = new Date();
        const pad = n => String(n).padStart(2, '0');
        this._clockLabel.text = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
        this._dateLabel.text  = d.toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'short' });
    }

    // ── Sysmon ───────────────────────────────────────────────────────
    _startSysmon() {
        const id = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 2, () => {
            this._updateSysmon();
            return GLib.SOURCE_CONTINUE;
        });
        this._timers.push(id);
        this._updateSysmon();
    }

    _updateSysmon() {
        try {
            const [, cpuOut] = GLib.spawn_command_line_sync(
                'python3 -c "import psutil; print(int(psutil.cpu_percent(interval=0.1)), int(psutil.virtual_memory().percent), int(psutil.disk_usage(\'/\').percent))"'
            );
            const parts = new TextDecoder().decode(cpuOut).trim().split(' ');
            const vals = { CPU: parseInt(parts[0]), RAM: parseInt(parts[1]), DISK: parseInt(parts[2]) };
            ['CPU','RAM','DISK'].forEach(k => {
                if (!isNaN(vals[k])) {
                    const pct = vals[k];
                    this._bars[k].style = this._bars[k].style.replace(/width:\s*\d+px/, `width: ${pct * 2}px`);
                    this._barVals[k].text = `${pct}%`;
                }
            });
        } catch(_) {}
    }

    // ── Pomodoro ─────────────────────────────────────────────────────
    _togglePomodoro() {
        this._pomodoroRunning = !this._pomodoroRunning;
        this._pomStartBtn.label = this._pomodoroRunning ? '⏸  Pause' : '▶  Start';
        if (this._pomodoroRunning) {
            this._pomodoroInterval = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 1, () => {
                if (this._pomodoroSec > 0) {
                    this._pomodoroSec--;
                    this._renderTimer();
                    return GLib.SOURCE_CONTINUE;
                }
                Main.notify('DevSpace', '🍅 Pomodoro complete! Take a break.');
                this._resetPomodoro();
                return GLib.SOURCE_REMOVE;
            });
            this._timers.push(this._pomodoroInterval);
        } else {
            if (this._pomodoroInterval) GLib.source_remove(this._pomodoroInterval);
        }
    }

    _resetPomodoro() {
        this._pomodoroRunning = false;
        if (this._pomodoroInterval) GLib.source_remove(this._pomodoroInterval);
        this._pomodoroSec = 25 * 60;
        this._pomStartBtn.label = '▶  Start';
        this._renderTimer();
    }

    _renderTimer() {
        const m = Math.floor(this._pomodoroSec / 60);
        const s = this._pomodoroSec % 60;
        this._pomLabel.text = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    }

    // ── Run command in new terminal ──────────────────────────────────
    _runInTerminal(cmd) {
        try {
            GLib.spawn_command_line_async(`bash -c "gnome-terminal -- bash -c '${cmd}; read -p \"\nPress Enter to close...\"'"`)
        } catch(_) {}
        this.hide();
    }

    stopAll() {
        this._timers.forEach(id => GLib.source_remove(id));
        this._timers = [];
    }
});

// ─── Extension entry point ────────────────────────────────────────────────────
export default class DevSpaceExtension extends Extension {
    enable() {
        this._overlay = new DevSpaceOverlay(this);
        Main.uiGroup.add_child(this._overlay);
        this._overlay.startClock();

        // Position overlay: centered, near top
        const monitor = Main.layoutManager.primaryMonitor;
        this._overlay.set_position(
            Math.floor(monitor.x + (monitor.width - 900) / 2),
            Math.floor(monitor.y + 60)
        );
        this._overlay.set_size(900, -1);

        // F12 hotkey
        this._keyHandler = global.stage.connect('key-press-event', (_, event) => {
            if (event.get_key_symbol() === Clutter.KEY_F12) {
                this._overlay.visible ? this._overlay.hide() : this._overlay.show();
                return Clutter.EVENT_STOP;
            }
            return Clutter.EVENT_PROPAGATE;
        });

        // Click outside to close
        this._clickHandler = global.stage.connect('button-press-event', (_, event) => {
            if (this._overlay.visible) {
                const [ex, ey] = event.get_coords();
                const [ox, oy] = this._overlay.get_transformed_position();
                const [ow, oh] = [this._overlay.width, this._overlay.height];
                if (ex < ox || ex > ox + ow || ey < oy || ey > oy + oh)
                    this._overlay.hide();
            }
            return Clutter.EVENT_PROPAGATE;
        });
    }

    disable() {
        if (this._overlay) {
            this._overlay.stopAll();
            Main.uiGroup.remove_child(this._overlay);
            this._overlay = null;
        }
        if (this._keyHandler)   global.stage.disconnect(this._keyHandler);
        if (this._clickHandler) global.stage.disconnect(this._clickHandler);
    }
}
