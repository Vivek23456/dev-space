#!/usr/bin/env python3
"""DevSpace — Standalone Pomodoro Timer"""

import time, sys, subprocess

def notify(title, body):
    try:
        subprocess.run(['notify-send', '-i', 'alarm-clock', title, body], check=False)
    except FileNotFoundError:
        pass

def run(minutes=25):
    total = minutes * 60
    print(f"\n  DevSpace Pomodoro — {minutes} min focus session")
    print("  Press Ctrl+C to cancel\n")
    start = time.time()
    try:
        while True:
            elapsed   = time.time() - start
            remaining = total - int(elapsed)
            if remaining <= 0:
                break
            m, s    = divmod(remaining, 60)
            bar_len = 30
            filled  = int((elapsed / total) * bar_len)
            bar     = 'X' * filled + '.' * (bar_len - filled)
            print(f"\r  [{bar}]  {m:02d}:{s:02d} remaining", end='', flush=True)
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n\n  Session cancelled.\n")
        return
    print("\n\n  Pomodoro complete! Take a 5-minute break.\n")
    notify("DevSpace", "Pomodoro complete! Take a break.")

if __name__ == '__main__':
    mins = 25
    if '--minutes' in sys.argv:
        try:
            mins = int(sys.argv[sys.argv.index('--minutes') + 1])
        except (IndexError, ValueError):
            pass
    run(mins)
