#!/usr/bin/env python3
"""Panel en vivo de CUZOO: quién trabaja en qué, con nombres reales. Solo stdlib, solo 127.0.0.1.

Uso: dashboard.py [--port 8765] [--sim] [--export out.html]
  --sim      el navegador muestra actividad SIMULADA (etiquetada; nunca toca el registro real)
  --export   escribe un HTML autónomo con roster y eventos actuales (sin servidor)
"""
import json
import os
import re
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PLUGIN = Path(__file__).resolve().parent.parent
HOME = Path(os.environ.get("CUZOO_HOME") or Path.home() / ".cuzoo")
LOG = HOME / "events.jsonl"
ID = re.compile(r"^[A-Z]{2}-\d{3}$")
CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'"


def roster():
    return json.loads((PLUGIN / "data" / "roster.json").read_text(encoding="utf-8"))


def events(after=0, limit=500):
    """Eventos con índice de línea > after. El índice es la posición en el archivo actual."""
    try:
        lines = LOG.read_text(encoding="utf-8").splitlines()
    except OSError:
        return [], 0
    out = []
    for i, line in enumerate(lines[after:], start=after + 1):
        try:
            e = json.loads(line)
        except ValueError:
            continue
        e["n"] = i
        out.append(e)
    return out[-limit:], len(lines)


def profile(pid):
    if not ID.match(pid):
        return None
    for e in roster():
        if e["id"] == pid:
            p = PLUGIN / e["division"] / "EMPLOYEES" / f"{pid}.md"
            return p.read_text(encoding="utf-8") if p.exists() else None
    return None


def page(baked=None):
    html = (PLUGIN / "dashboard" / "index.html").read_text(encoding="utf-8")
    data = json.dumps(baked or {}, ensure_ascii=False).replace("<", "\\u003c")
    return html.replace("/*__BAKED__*/{}", data)


class Handler(BaseHTTPRequestHandler):
    sim = False

    def log_message(self, *a):
        pass

    def send(self, code, body, ctype):
        b = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype + "; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        host = (self.headers.get("Host") or "").split(":")[0]
        if host not in ("127.0.0.1", "localhost"):  # defensa contra DNS rebinding
            return self.send(403, "host no permitido", "text/plain")
        path, _, qs = self.path.partition("?")
        if path == "/":
            return self.send(200, page({"sim": self.sim}), "text/html")
        if path == "/api/roster":
            return self.send(200, json.dumps(roster(), ensure_ascii=False), "application/json")
        if path == "/api/events":
            m = re.search(r"after=(\d+)", qs)
            ev, total = events(int(m.group(1)) if m else 0)
            return self.send(200, json.dumps({"events": ev, "total": total}, ensure_ascii=False), "application/json")
        if path.startswith("/api/profile/"):
            text = profile(path.rsplit("/", 1)[1])
            return self.send(200, text, "text/plain") if text else self.send(404, "no existe", "text/plain")
        self.send(404, "no existe", "text/plain")


def main(argv):
    if "--export" in argv:
        out = Path(argv[argv.index("--export") + 1])
        ev, _ = events(0, 2000)
        profs = {e["id"]: profile(e["id"]) for e in roster()}
        out.write_text(page({"roster": roster(), "events": ev, "profiles": profs, "sim": "--sim" in argv}), encoding="utf-8")
        print(f"Exportado: {out}")
        return
    port = int(argv[argv.index("--port") + 1]) if "--port" in argv else 8765
    Handler.sim = "--sim" in argv
    srv = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"Panel CUZOO: http://127.0.0.1:{srv.server_address[1]}/" + ("  [SIMULACIÓN]" if Handler.sim else ""), flush=True)
    srv.serve_forever()


if __name__ == "__main__":
    main(sys.argv[1:])
