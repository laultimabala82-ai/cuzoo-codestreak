#!/usr/bin/env python3
"""Hook de actividad de CUZOO: registra quién trabaja en qué y lo muestra con nombre real.

Entrada: JSON del evento por stdin. Salida: JSON {"systemMessage": ...} solo cuando un empleado recibe
una tarea o termina. El registro (JSONL) alimenta el panel, la línea de estado y los informes.
Nunca falla: un error aquí no debe romper la sesión del usuario. Solo registra agentes `cuzoo:*`.
"""
import json
import os
import sys
import time
from pathlib import Path

HOME = Path(os.environ.get("CUZOO_HOME") or Path.home() / ".cuzoo")
LOG = HOME / "events.jsonl"
ROSTER = Path(__file__).resolve().parent.parent / "data" / "roster.json"
ICON = {"HEPHA": "🟦", "CREW": "🟪", "ENTERTAINMENT": "🟧"}
MAX_LOG = 5 * 1024 * 1024
TARGET_KEYS = ("file_path", "path", "pattern", "command", "url", "query", "description")


def clean(value, limit):
    text = " ".join(str(value or "").split())
    return text if len(text) <= limit else text[: limit - 1] + "…"


def flatten(obj):
    """Texto de una respuesta de herramienta, sea str, dict o lista anidada."""
    if isinstance(obj, str):
        return obj
    if isinstance(obj, dict):
        return " ".join(flatten(v) for k, v in obj.items() if k in ("text", "content", "result", "output"))
    if isinstance(obj, list):
        return " ".join(flatten(v) for v in obj)
    return ""


def employee(agent_type):
    slug = agent_type.split(":", 1)[1] if str(agent_type).startswith("cuzoo:") else ""
    if not slug:
        return None
    for e in json.loads(ROSTER.read_text(encoding="utf-8")):
        if e["agent"] == slug:
            return e
    return None


def write(event):
    HOME.mkdir(parents=True, exist_ok=True)
    if LOG.exists() and LOG.stat().st_size > MAX_LOG:
        LOG.replace(HOME / "events.1.jsonl")
    line = (json.dumps(event, ensure_ascii=False) + "\n").encode("utf-8")
    fd = os.open(LOG, os.O_APPEND | os.O_CREAT | os.O_WRONLY, 0o600)
    try:
        os.write(fd, line)  # una sola escritura: atómica entre sesiones en paralelo
    finally:
        os.close(fd)


def find(kind, key, value):
    """Último evento del registro con ev=kind y event[key]==value (solo mira el final del archivo)."""
    if not LOG.exists() or not value:
        return None
    with open(LOG, "rb") as f:
        f.seek(max(0, LOG.stat().st_size - 262144))
        lines = f.read().decode("utf-8", "ignore").splitlines()
    for line in reversed(lines):
        try:
            ev = json.loads(line)
        except ValueError:
            continue
        if ev.get("ev") == kind and ev.get(key) == value:
            return ev
    return None


def duration(ms):
    s = int(ms / 1000)
    return f"{s} s" if s < 60 else f"{s // 60} min {s % 60} s"


def handle(data):
    event, tool = data.get("hook_event_name"), data.get("tool_name") or ""
    now, session = int(time.time() * 1000), (data.get("session_id") or "")[:8]
    tool_input = data.get("tool_input") if isinstance(data.get("tool_input"), dict) else {}
    agent_type = data.get("agent_type") or ""

    if event in ("PreToolUse", "PostToolUse") and tool in ("Agent", "Task"):
        emp = employee(tool_input.get("subagent_type") or "")
        if not emp:
            return None
        who = f"{ICON.get(emp['division'], '⬛')} {emp['name']} ({emp['id']} · {emp['role']})"
        tuid = data.get("tool_use_id")
        if event == "PreToolUse":
            task = clean(tool_input.get("description") or tool_input.get("prompt"), 140)
            write({"t": now, "ev": "assign", "id": emp["id"], "task": task, "tuid": tuid, "session": session})
            return f"{who} ▶ {task}"
        begun = find("assign", "tuid", tuid)
        took = f" en {duration(now - begun['t'])}" if begun else ""
        summary = clean(flatten(data.get("tool_response")), 160)
        return f"{ICON.get(emp['division'], '⬛')} {emp['name']} ({emp['id']}) ✔ terminó{took}" + (f" — {summary}" if summary else "")

    emp = employee(agent_type)
    if not emp:
        return None
    if event == "SubagentStart":
        write({"t": now, "ev": "start", "id": emp["id"], "aid": data.get("agent_id"), "session": session})
    elif event == "SubagentStop":
        begun = find("start", "aid", data.get("agent_id"))
        write({"t": now, "ev": "done", "id": emp["id"], "aid": data.get("agent_id"), "session": session,
               "summary": clean(data.get("last_assistant_message"), 200), "ms": now - begun["t"] if begun else None})
    elif event == "PreToolUse":
        target = next((clean(tool_input[k], 90) for k in TARGET_KEYS if tool_input.get(k)), "")
        if target and "/" in target and tool in ("Read", "Edit", "Write", "NotebookEdit"):
            target = target.rsplit("/", 1)[-1]
        write({"t": now, "ev": "tool", "id": emp["id"], "tool": tool, "target": target, "session": session})
    return None


def main():
    if os.environ.get("CUZOO_RUNNER"):  # la cola de CUZOO registra sus propios eventos
        return
    try:
        message = handle(json.load(sys.stdin))
    except Exception:  # noqa: BLE001 - un hook nunca debe romper la sesión
        return
    if message:
        print(json.dumps({"systemMessage": message}, ensure_ascii=False))


if __name__ == "__main__":
    main()
