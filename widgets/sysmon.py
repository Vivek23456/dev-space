#!/usr/bin/env python3
"""DevSpace — System Monitor Widget"""

import json, time, sys

try:
    import psutil
except ImportError:
    print(json.dumps({"error": "Run: pip install psutil --break-system-packages"}))
    sys.exit(1)

def get_stats():
    cpu  = psutil.cpu_percent(interval=0.5)
    mem  = psutil.virtual_memory()
    disk = psutil.disk_usage('/')
    net  = psutil.net_io_counters()
    return {
        "cpu_percent":   round(cpu, 1),
        "ram_percent":   round(mem.percent, 1),
        "ram_used_gb":   round(mem.used / 1e9, 2),
        "ram_total_gb":  round(mem.total / 1e9, 2),
        "disk_percent":  round(disk.percent, 1),
        "disk_used_gb":  round(disk.used / 1e9, 1),
        "disk_total_gb": round(disk.total / 1e9, 1),
        "net_sent_mb":   round(net.bytes_sent / 1e6, 1),
        "net_recv_mb":   round(net.bytes_recv / 1e6, 1),
    }

if __name__ == '__main__':
    watch    = '--watch'    in sys.argv
    interval = float(sys.argv[sys.argv.index('--interval')+1]) if '--interval' in sys.argv else 2.0
    if watch:
        try:
            while True:
                print(json.dumps(get_stats()), flush=True)
                time.sleep(interval)
        except KeyboardInterrupt:
            pass
    else:
        print(json.dumps(get_stats()))
