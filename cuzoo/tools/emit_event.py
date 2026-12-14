#!/usr/bin/env python3
"""Registra un evento REAL en ~/.cuzoo/events.jsonl para que CUZOO OFFICE lo muestre.

  emit_event.py meeting HP-001,HP-014 --room hep-meet --minutes 30 --title "Revisión"
  emit_event.py status HP-022 disconnected [--minutes 60]
Solo registra lo que tú declaras: no inventa nada. Estados válidos: waiting inactive resting disconnected unavailable.
"""
import argparse
import json
import os
import re
import time
from pathlib import Path

ID = re.compile(r"^[A-Z]{2}-\d{3}$")
STATES = {"waiting", "inactive", "resting", "disconnected", "unavailable"}
a = argparse.ArgumentParser()
a.add_argument("kind", choices=["meeting", "status"])
a.add_argument("who")
a.add_argument("state", nargs="?")
a.add_argument("--room")
a.add_argument("--title", default="Reunión")
a.add_argument("--minutes", type=float, default=30)
args = a.parse_args()
ids = args.who.split(",")
if not all(ID.match(i) for i in ids):
    raise SystemExit("IDs inválidos (formato HP-014)")
now = int(time.time() * 1000)
if args.kind == "meeting":
    ev = {"t": now, "ev": "meeting", "ids": ids, "room": args.room, "title": args.title[:80], "until": now + int(args.minutes * 60000)}
else:
    if args.state not in STATES or len(ids) != 1:
        raise SystemExit(f"status: un solo ID y estado en {sorted(STATES)}")
    ev = {"t": now, "ev": "status", "id": ids[0], "state": args.state}
    if args.state != "disconnected" or "--minutes" in os.sys.argv:
        ev["until"] = now + int(args.minutes * 60000)
home = Path(os.environ.get("CUZOO_HOME") or Path.home() / ".cuzoo")
home.mkdir(parents=True, exist_ok=True)
fd = os.open(home / "events.jsonl", os.O_WRONLY | os.O_APPEND | os.O_CREAT, 0o644)
os.write(fd, (json.dumps(ev, ensure_ascii=False) + "\n").encode())
os.close(fd)
print("registrado:", json.dumps(ev, ensure_ascii=False))
