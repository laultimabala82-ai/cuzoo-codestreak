#!/usr/bin/env python3
"""Servidor local de CUZOO OFFICE: sirve web/ y expone el registro real de CUZOO como solo lectura.

Adaptador de archivos: roster + perfiles (plugin), proyectos/tareas (workspace si existe, si no plugin).
No genera empleados, proyectos ni tareas: si un dato no existe, no se envía. Solo 127.0.0.1.
Uso: server.py [--port 8780] [--registry DIR_PLUGIN] [--workspace DIR]
"""
import json
import mimetypes
import os
import re
import sys
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
WEB = HERE / "web"
PLUGIN = Path(os.environ.get("CUZOO_PLUGIN") or HERE.parent / "cuzoo")
WORKSPACE = Path(os.environ["CUZOO_WORKSPACE"]) if os.environ.get("CUZOO_WORKSPACE") else None
EVENTS = Path(os.environ.get("CUZOO_HOME") or Path.home() / ".cuzoo") / "events.jsonl"
EXPECTED = {"HEPHA": 53, "CREW": 47, "ENTERTAINMENT": 28}
ID = re.compile(r"^[A-Z]{2}-\d{3}$")
CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'"


def corp(rel):
    """Archivo corporativo: el workspace manda sobre el plugin (estado vivo vs. definiciones)."""
    for base in (WORKSPACE, WORKSPACE / "CORPORATE" if WORKSPACE else None, PLUGIN / "CORPORATE"):
        if base and (base / rel).exists():
            return base / rel
    return None


def table(path, headers):
    """Filas de la primera tabla markdown cuya cabecera empieza por `headers`."""
    if not path:
        return []
    rows, on = [], False
    for line in path.read_text(encoding="utf-8").splitlines():
        cells = [c.strip().strip("`") for c in line.strip().strip("|").split("|")] if line.startswith("|") else None
        if cells and cells[0] == headers[0]:
            on = True
        elif on and cells and not set("".join(cells)) <= set("-: "):
            rows.append(dict(zip(headers, cells)))
        elif on and not cells:
            break
    return rows


def sections(text):
    return {m.group(1): m.group(2).strip() for m in re.finditer(r"^## (.+?)\n(.*?)(?=^## |\Z)", text, re.S | re.M)}


def employee(e):
    p = PLUGIN / e["division"] / "EMPLOYEES" / f"{e['id']}.md"
    s = sections(p.read_text(encoding="utf-8")) if p.exists() else {}
    bullets = [b[2:].strip() for b in s.get("Responsabilidades", "").splitlines() if b.startswith("- ")]
    hist = s.get("Asignaciones e historial", "")
    return {**{k: e[k] for k in ("id", "name", "role", "division", "dept", "reports", "kind", "spec")},
            "level": s.get("Experiencia y nivel") or None, "responsibilities": bullets,
            "skills": s.get("Herramientas, tecnologías y Skills") or None, "personality": s.get("Personalidad y estilo de trabajo") or None,
            "assignedProjects": [] if hist.startswith("Sin proyectos") else None}


def registry():
    emps = [employee(e) for e in json.loads((PLUGIN / "data" / "roster.json").read_text(encoding="utf-8"))]
    counts = {d: sum(e["division"] == d for e in emps) for d in EXPECTED}
    projects = [{"id": r["ID"], "name": r["Nombre"], "division": r["División primaria"], "status": r["Estado"], "notes": r["Notas"]}
                for r in table(corp("PROJECT_REGISTRY/REGISTRY.md"), ["ID", "Nombre", "División primaria", "Apoyo", "Estado", "Ubicación", "Notas"]) if r["ID"].startswith("PRJ")]
    tasks = [{"id": r["ID"], "title": r["Título"], "project": r["Proyecto"], "division": r["División"], "owner": r["Responsable"],
              "priority": r["Prioridad"], "status": r["Estado"]}
             for r in table(corp("OPERATIONS/OPERATIONS.md"), ["ID", "Título", "Proyecto", "División", "Responsable", "Prioridad", "Estado", "Entregable (evidencia)"]) if r["ID"].startswith("TSK")]
    for t in tasks:  # una tarea cuyo responsable es un ID de empleado se asigna; "CEO"/"Orquestador" no son empleados
        for e in emps:
            if t["owner"].startswith(e["id"]):
                e["assignedTasks"] = e.get("assignedTasks", []) + [t["id"]]
    return {"meta": {"source": "files", "syncedAt": int(time.time() * 1000), "plugin": str(PLUGIN),
                     "workspace": str(WORKSPACE) if WORKSPACE else None,
                     "countsOk": counts == EXPECTED and len(emps) == 128, "counts": counts, "expected": EXPECTED},
            "employees": emps, "projects": projects, "tasks": tasks}


def events(after=0, limit=1000):
    try:
        lines = EVENTS.read_text(encoding="utf-8").splitlines()
    except OSError:
        return {"events": [], "total": 0}
    out = []
    for i, line in enumerate(lines[after:], start=after + 1):
        try:
            e = json.loads(line)
            e["n"] = i
            out.append(e)
        except ValueError:
            pass
    return {"events": out[-limit:], "total": len(lines)}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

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

    def do_GET(self):
        if (self.headers.get("Host") or "").split(":")[0] not in ("127.0.0.1", "localhost"):  # anti DNS-rebinding
            return self.send(403, "host no permitido", "text/plain")
        path, _, qs = self.path.partition("?")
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
    print(f"CUZOO OFFICE: http://127.0.0.1:{srv.server_address[1]}/", flush=True)
    srv.serve_forever()


if __name__ == "__main__":
    mimetypes.add_type("application/javascript", ".js")
    main(sys.argv[1:])
