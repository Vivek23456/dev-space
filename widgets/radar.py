#!/usr/bin/env python3
"""DevSpace — Radar Network Scanner (pretty terminal UI over nmap)"""

import subprocess, sys, re, shutil

try:
    from rich.console import Console
    from rich.table   import Table
    from rich.panel   import Panel
    from rich.text    import Text
    from rich         import box as rbox
except ImportError:
    print("Install rich: pip install rich --break-system-packages")
    sys.exit(1)

console = Console()

def check_nmap():
    if not shutil.which('nmap'):
        console.print("[bold red]nmap not found.[/] Install: sudo apt install nmap")
        sys.exit(1)

def scan_hosts(target):
    console.print(f"\n[bold cyan]DevSpace Radar[/] scanning [yellow]{target}[/]\n")
    out = subprocess.run(['nmap', '-sn', target], capture_output=True, text=True).stdout
    hosts, cur = [], {}
    for line in out.splitlines():
        if 'Nmap scan report' in line:
            if cur: hosts.append(cur)
            ip  = re.search(r'(\d+\.\d+\.\d+\.\d+)', line)
            hn  = re.search(r'for (.+?) \(', line)
            cur = {'ip': ip.group(1) if ip else '?', 'hostname': hn.group(1) if hn else ''}
        elif 'MAC Address' in line:
            m = re.search(r'MAC Address: ([\w:]+) \((.+?)\)', line)
            if m: cur['mac'] = m.group(1); cur['vendor'] = m.group(2)
    if cur: hosts.append(cur)
    return hosts

def scan_ports(target):
    console.print(f"\n[bold cyan]DevSpace Radar[/] port scan [yellow]{target}[/]\n")
    out = subprocess.run(['nmap', '-sV', '--top-ports', '100', target], capture_output=True, text=True).stdout
    ports = []
    for line in out.splitlines():
        m = re.match(r'(\d+)/(\w+)\s+(\w+)\s+([\w\-]+)\s*(.*)', line)
        if m:
            ports.append({'port': m.group(1), 'proto': m.group(2),
                          'state': m.group(3), 'service': m.group(4), 'version': m.group(5).strip()})
    return ports

def render_hosts(hosts):
    t = Table(box=rbox.SIMPLE_HEAVY, header_style="bold cyan", border_style="dim cyan")
    t.add_column("IP",       style="bold white", min_width=16)
    t.add_column("Hostname", style="dim white",  min_width=20)
    t.add_column("MAC",      style="yellow",     min_width=18)
    t.add_column("Vendor",   style="dim yellow", min_width=20)
    for h in hosts:
        t.add_row(h.get('ip',''), h.get('hostname','--'), h.get('mac','--'), h.get('vendor','--'))
    console.print(Panel(t, title=f"[cyan]{len(hosts)} hosts found[/]", border_style="cyan"))

def render_ports(ports):
    t = Table(box=rbox.SIMPLE_HEAVY, header_style="bold magenta", border_style="dim magenta")
    t.add_column("Port",    style="bold white", min_width=8)
    t.add_column("Proto",   style="dim white",  min_width=6)
    t.add_column("State",   min_width=8)
    t.add_column("Service", style="yellow",     min_width=12)
    t.add_column("Version", style="dim yellow", min_width=24)
    for p in ports:
        st = Text(p['state'], style="bold green" if p['state']=='open' else "dim red")
        t.add_row(p['port'], p['proto'], st, p['service'], p['version'])
    console.print(Panel(t, title=f"[magenta]{len(ports)} ports[/]", border_style="magenta"))

if __name__ == '__main__':
    check_nmap()
    target    = sys.argv[sys.argv.index('--target')+1] if '--target' in sys.argv else '192.168.1.0/24'
    port_mode = '--ports' in sys.argv
    if port_mode:
        render_ports(scan_ports(target.split('/')[0]))
    else:
        render_hosts(scan_hosts(target))
