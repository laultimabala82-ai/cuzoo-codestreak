#!/usr/bin/env python3
"""Línea de estado de Claude Code: quién de CUZOO está trabajando ahora, con nombre real.

Claude Code le pasa JSON por stdin (se ignora) y muestra la línea que se imprime. Lee ~/.cuzoo/events.jsonl.
Autónomo (solo biblioteca estándar) para poder copiarse a ~/.cuzoo/statusline.py (ruta estable).
"""
import json
import os
import sys
import time
from pathlib import Path

HOME = Path(os.environ.get("CUZOO_HOME") or Path.home() / ".cuzoo")
ROSTER = Path(os.environ.get("CUZOO_ROSTER") or HOME / "roster.json")
if not ROSTER.exists():
    ROSTER = Path(__file__).resolve().parent.parent / "data" / "roster.json"
FRESH_MS = 180_000
COLOR = {"HEPHA": 39, "CREW": 135, "ENTERTAINMENT": 208}


def active(now_ms):
    log = HOME / "events.jsonl"
    state = {}
    if log.exists():
        with open(log, "rb") as f:
            f.seek(max(0, log.stat().st_size - 131072))
            lines = f.read().decode("utf-8", "ignore").splitlines()
        for line in lines:
            try:
                ev = json.loads(line)
            except ValueError:
                continue
            state[ev.get("id")] = ev
    return {k: v for k, v in state.items() if v.get("ev") != "done" and now_ms - v.get("t", 0) < FRESH_MS}


def render(now_ms=None):
    now_ms = now_ms or int(time.time() * 1000)
    try:
        roster = {e["id"]: e for e in json.loads(ROSTER.read_text(encoding="utf-8"))}
        working = active(now_ms)
    except (OSError, ValueError):
        return "🏢 CUZOO"
    if not working:
        return "🏢 CUZOO · en reposo"
    color = not os.environ.get("NO_COLOR")
    parts = []
    for id_, ev in list(working.items())[:3]:
        e = roster.get(id_)
        if not e:
            continue
        doing = ev.get("target") or ev.get("task") or ""
        name = f"\033[38;5;{COLOR.get(e['division'], 250)}m{e['name']}\033[0m" if color else e["name"]
        parts.append(f"{name}" + (f" ({doing[:28]})" if doing else ""))
    extra = f" +{len(working) - 3}" if len(working) > 3 else ""
    return f"🏢 CUZOO · {len(working)} trabajando: " + " · ".join(parts) + extra


if __name__ == "__main__":
    try:
        sys.stdin.read()
    except OSError:
        pass
    print(render())
