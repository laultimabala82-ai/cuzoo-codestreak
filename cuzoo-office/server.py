#!/usr/bin/env python3
"""Servidor local de CUZOO OFFICE: sirve web/ y expone el registro real de CUZOO como solo lectura.

Adaptador de archivos: roster + perfiles (plugin), proyectos/tareas (workspace si existe, si no plugin).
Proyectos, tareas y el resto del estado vivo salen del núcleo (cuzoo/tools/core.py, SQLite) y se gestionan
por /api/state y los POST de /api/*. También arranca la cola autónoma (runner), que solo ejecuta con el piloto encendido.
No genera empleados, proyectos ni tareas: si un dato no existe, no se envía. Solo 127.0.0.1.
Uso: server.py [--port 8780] [--no-runner]
"""
import base64
import hmac
import json
import mimetypes
import os
import re
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
WEB = HERE / "web"
PLUGIN = Path(os.environ.get("CUZOO_PLUGIN") or HERE.parent / "cuzoo")
EVENTS = Path(os.environ.get("CUZOO_HOME") or Path.home() / ".cuzoo") / "events.jsonl"
sys.path.insert(0, str(PLUGIN / "tools"))
import core  # noqa: E402
import runner  # noqa: E402

RUNNER = runner.Runner()
PASSWORD = os.environ.get("CUZOO_PASSWORD") or ""  # opcional: exige contraseña (HTTP Basic, cualquier usuario) a quien abra la app
EXPECTED = {"HEPHA": 53, "CREW": 47, "ENTERTAINMENT": 28}
ID = re.compile(r"^[A-Z]{2}-\d{3}$")
CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'"


def sections(text):
    return {m.group(1): m.group(2).strip() for m in re.finditer(r"^## (.+?)\n(.*?)(?=^## |\Z)", text, re.S | re.M)}


def employee(e):
    p = PLUGIN / e["division"] / "EMPLOYEES" / f"{e['id']}.md"
    s = sections(p.read_text(encoding="utf-8")) if p.exists() else {}
    bullets = [b[2:].strip() for b in s.get("Responsabilidades", "").splitlines() if b.startswith("- ")]
    return {**{k: e[k] for k in ("id", "name", "role", "division", "dept", "reports", "kind", "spec")},
            "level": s.get("Experiencia y nivel") or None, "responsibilities": bullets,
            "skills": s.get("Herramientas, tecnologías y Skills") or None, "personality": s.get("Personalidad y estilo de trabajo") or None,
            "assignedProjects": []}


def registry():
    emps = [employee(e) for e in json.loads((PLUGIN / "data" / "roster.json").read_text(encoding="utf-8"))]
    counts = {d: sum(e["division"] == d for e in emps) for d in EXPECTED}
    pj = {p["id"]: p for p in core.items("project")}
    projects = [{"id": p["id"], "name": p["name"], "division": p["division"], "status": p["status"], "notes": p.get("notes") or ""} for p in pj.values()]
    tasks = [{"id": t["id"], "title": t["title"], "project": t["project"], "division": pj.get(t["project"], {}).get("division", ""),
              "owner": t.get("owner") or "", "priority": t.get("priority"), "status": t["status"]} for t in core.items("task")]
    by_id = {e["id"]: e for e in emps}
    for p in pj.values():  # proyectos del núcleo: los que dirige o en los que tiene tareas abiertas
        if p.get("manager") in by_id and p["status"] not in core.PROJECT_STOPPED:
            by_id[p["manager"]]["assignedProjects"].append(p["id"])
    for t in tasks:
        if t["owner"] in by_id and t["status"] not in ("done", "cancelled") and t["project"] not in by_id[t["owner"]]["assignedProjects"]:
            by_id[t["owner"]]["assignedProjects"].append(t["project"])
    for t in tasks:  # una tarea cuyo responsable es un ID de empleado se asigna; "CEO"/"Orquestador" no son empleados
        for e in emps:
            if t["owner"] == e["id"] and t["status"] not in ("done", "cancelled"):
                e["assignedTasks"] = e.get("assignedTasks", []) + [t["id"]]
    return {"meta": {"source": "core", "syncedAt": int(time.time() * 1000), "plugin": str(PLUGIN),
                     "countsOk": counts == EXPECTED and len(emps) == 128, "counts": counts, "expected": EXPECTED},
            "employees": emps, "projects": projects, "tasks": tasks}


_ev = {"gen": None, "size": 0, "lines": []}
_ev_lock = threading.Lock()


def events(after=0, limit=1000):
    """Lectura incremental: solo se leen los bytes nuevos. `gen` cambia si el archivo rota o se reemplaza."""
    with _ev_lock:
        try:
            st = EVENTS.stat()
        except OSError:
            return {"events": [], "total": 0, "gen": None}
        if _ev["gen"] != st.st_ino or st.st_size < _ev["size"]:
            _ev.update(gen=st.st_ino, size=0, lines=[])
        if st.st_size > _ev["size"]:
            with open(EVENTS, "rb") as f:
                f.seek(_ev["size"])
                chunk = f.read()
            end = chunk.rfind(b"\n") + 1  # una línea a medio escribir se lee en la siguiente vuelta
            _ev["lines"] += chunk[:end].decode("utf-8", "replace").splitlines()
            _ev["size"] += end
        lines, out = _ev["lines"], []
        for i, line in enumerate(lines[after:], start=after + 1):
            try:
                e = json.loads(line)
                e["n"] = i
                out.append(e)
            except ValueError:
                pass
        return {"events": out[-limit:], "total": len(lines), "gen": _ev["gen"]}


def api_post(path, body):
    """Operaciones de gestión. Todo pasa por core (validación + auditoría)."""
    if path == "/api/create":
        return core.create(body["kind"], body.get("data") or {})
    if path == "/api/update":
        return core.update(body["id"], body.get("patch") or {})
    if path == "/api/delete":
        return core.delete(body["id"]) or {"ok": True}
    if path == "/api/decide":
        return core.decide(body["id"], bool(body.get("approve")), str(body.get("note") or ""))
    if path == "/api/settings":
        return core.set_settings(body.get("patch") or {})
    if path == "/api/run":
        return RUNNER.start(body["id"]) or {"ok": True}
    if path == "/api/stop":
        return RUNNER.stop(body["id"]) or {"ok": True}
    if path == "/api/plan":  # pide al responsable del proyecto que lo descomponga en tareas
        p = core.get(body["id"])
        if not p or p["kind"] != "project" or not p.get("manager"):
            raise core.Invalid("el proyecto necesita un responsable para planificarlo")
        return core.create("task", {"title": f"Planificar {p['id']}: {p['name']}"[:300], "project": p["id"], "owner": p["manager"], "type": "plan", "status": "ready"})
    raise KeyError(path)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def finish(self):
        super().finish()
        core.close()

    def send(self, code, body, ctype):
        b = body if isinstance(body, bytes) else body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(b)

    def json(self, code, obj):
        self.send(code, json.dumps(obj, ensure_ascii=False), "application/json; charset=utf-8")

    def local(self):
        return (self.headers.get("Host") or "").split(":")[0] in ("127.0.0.1", "localhost")  # anti DNS-rebinding

    def denied(self):
        """Con CUZOO_PASSWORD definida, responde 401 y devuelve True si la petición no trae la contraseña."""
        if not PASSWORD:
            return False
        try:
            given = base64.b64decode((self.headers.get("Authorization") or "").removeprefix("Basic ")).decode("utf-8").partition(":")[2]
        except ValueError:
            given = ""
        if hmac.compare_digest(given.encode(), PASSWORD.encode()):
            return False
        self.send_response(401)
        self.send_header("WWW-Authenticate", 'Basic realm="CUZOO OFFICE", charset="UTF-8"')
        self.send_header("Content-Length", "0")
        self.end_headers()
        return True

    def do_POST(self):
        # Anti-CSRF: cabecera propia (un formulario de otra web no puede enviarla) + origen local + JSON.
        origin = self.headers.get("Origin")
        if not self.local() or self.headers.get("X-CUZOO") != "1" or (origin and not re.match(r"^http://(127\.0\.0\.1|localhost)(:\d+)?$", origin)):
            return self.send(403, "no permitido", "text/plain")
        if self.denied():
            return
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if n > 1_000_000:
                return self.send(413, "demasiado grande", "text/plain")
            body = json.loads(self.rfile.read(n) or b"{}")
            self.json(200, api_post(self.path.partition("?")[0], body))
        except core.Invalid as e:
            self.json(400, {"error": str(e)})
        except (KeyError, ValueError, TypeError, AttributeError, OSError) as e:
            self.json(400, {"error": f"petición inválida: {e}"})

    def do_GET(self):
        if not self.local():
            return self.send(403, "host no permitido", "text/plain")
        if self.denied():
            return
        path, _, qs = self.path.partition("?")
        if path == "/api/export":
            m = re.search(r"kind=(\w+)", qs)
            try:
                return self.send(200, "\ufeff" + core.export_csv(m.group(1) if m else ""), "text/csv; charset=utf-8")  # BOM: Excel lee bien los acentos
            except core.Invalid as e:
                return self.json(400, {"error": str(e)})
        if path == "/api/state":
            return self.json(200, {**core.state(), "schema": core.public_schema(), "queueProblem": RUNNER.problem, "running": {k: {"phase": a["phase"], "emp": a["emp"], "started": a["started"]} for k, a in list(RUNNER.active.items())},
                                   "employees": [{k: e[k] for k in ("id", "name", "role", "division")} for e in core.roster().values()]})
        if path == "/api/report":
            m = re.search(r"days=(\d+)", qs)
            return self.json(200, core.report(min(365, max(1, int(m.group(1)))) if m else 1))
        if path == "/api/registry":
            return self.send(200, json.dumps(registry(), ensure_ascii=False), "application/json; charset=utf-8")
        if path == "/api/events":
            m = re.search(r"after=(\d+)", qs)
            return self.send(200, json.dumps(events(int(m.group(1)) if m else 0), ensure_ascii=False), "application/json; charset=utf-8")
        f = (WEB / ("index.html" if path == "/" else path.lstrip("/"))).resolve()
        if WEB.resolve() in f.parents and f.is_file():
            ctype = mimetypes.guess_type(f.name)[0] or "application/octet-stream"
            return self.send(200, f.read_bytes(), ctype + ("; charset=utf-8" if ctype.startswith(("text", "application/json", "application/javascript")) else ""))
        self.send(404, "no existe", "text/plain")


def main(argv):
    port = int(argv[argv.index("--port") + 1]) if "--port" in argv else 8780
    srv = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    if "--no-runner" not in argv:
        threading.Thread(target=RUNNER.loop, daemon=True).start()
    print(f"CUZOO OFFICE: http://127.0.0.1:{srv.server_address[1]}/", flush=True)
    srv.serve_forever()


if __name__ == "__main__":
    mimetypes.add_type("application/javascript", ".js")
    main(sys.argv[1:])
