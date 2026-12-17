import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path

os.environ["CUZOO_HOME"] = tempfile.mkdtemp()
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import server  # noqa: E402


class T(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()
        cls.base = f"http://127.0.0.1:{cls.srv.server_address[1]}"

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()

    def get(self, path, host=None):
        req = urllib.request.Request(self.base + path, headers={"Host": host} if host else {})
        try:
            with urllib.request.urlopen(req) as r:
                return r.status, r.read(), r.headers
        except urllib.error.HTTPError as e:
            return e.code, b"", e.headers

    def test_registry_matches_company_numbers(self):
        _, body, _ = self.get("/api/registry")
        r = json.loads(body)
        self.assertEqual(len(r["employees"]), 128)
        self.assertTrue(r["meta"]["countsOk"])
        self.assertEqual(r["meta"]["counts"], {"HEPHA": 53, "CREW": 47, "ENTERTAINMENT": 28})
        self.assertEqual(len({e["id"] for e in r["employees"]}), 128)
        self.assertTrue(all(t["owner"] and "id" in t for t in r["tasks"]))
        self.assertTrue(all("assignedTasks" not in e for e in r["employees"]), "ninguna tarea tiene un empleado como responsable: no se inventan asignaciones")

    def test_events_incremental_and_no_invention(self):
        self.assertEqual(json.loads(self.get("/api/events?after=0")[1])["events"], [])
        (Path(os.environ["CUZOO_HOME"]) / "events.jsonl").write_text('{"t":1,"ev":"assign","id":"HP-022"}\nbasura\n')
        d = json.loads(self.get("/api/events?after=0")[1])
        self.assertEqual((len(d["events"]), d["total"]), (1, 2))
        self.assertEqual(json.loads(self.get("/api/events?after=2")[1])["events"], [])
        with open(Path(os.environ["CUZOO_HOME"]) / "events.jsonl", "a") as f:
            f.write('{"t":2,"ev":"done","id":"HP-022"}\n{"t":3,"ev":"a medio escri')
        d2 = json.loads(self.get("/api/events?after=2")[1])
        self.assertEqual(([e["ev"] for e in d2["events"]], d2["total"], d2["gen"]), (["done"], 3, d["gen"]), "solo lo nuevo; la línea incompleta espera")

    def post(self, path, body, headers=None):
        h = {"Content-Type": "application/json", "X-CUZOO": "1"} if headers is None else headers
        req = urllib.request.Request(self.base + path, data=json.dumps(body).encode(), headers=h, method="POST")
        try:
            with urllib.request.urlopen(req) as r:
                return r.status, json.loads(r.read())
        except urllib.error.HTTPError as e:
            return e.code, json.loads(e.read() or b"{}") if e.code == 400 else {}

    def test_management_api_validates_audits_and_feeds_the_office(self):
        s, p = self.post("/api/create", {"kind": "project", "data": {"name": "Tienda", "division": "HEPHA", "status": "In development", "manager": "HP-001"}})
        self.assertEqual(s, 200)
        s, t = self.post("/api/create", {"kind": "task", "data": {"title": "API", "project": p["id"], "owner": "HP-014", "status": "ready", "needs_approval": True}})
        self.assertEqual((s, t["status"]), (200, "ready"))
        self.assertEqual(self.post("/api/create", {"kind": "task", "data": {"title": "x", "project": "PRJ-999"}})[0], 400)
        self.assertEqual(self.post("/api/update", {"id": t["id"], "patch": {"result": "inventado"}})[0], 400, "el resultado solo lo escribe la cola")
        self.assertEqual(self.post("/api/create", {"kind": "run", "data": {}})[0], 400)
        self.assertEqual(self.post("/api/run", {"id": t["id"]})[0], 400, "sin aprobación no se ejecuta")
        st = json.loads(self.get("/api/state")[1])
        apr = [a for a in st["items"]["approval"] if a["ref"] == t["id"]]
        self.assertEqual(len(apr), 1)
        self.assertEqual(st["runnable"], [])
        self.assertFalse(st["settings"]["autopilot"], "el piloto nace apagado")
        self.assertEqual(self.post("/api/decide", {"id": apr[0]["id"], "approve": True})[0], 200)
        st = json.loads(self.get("/api/state")[1])
        self.assertEqual(st["runnable"], [t["id"]])
        self.assertTrue(any(d["title"].startswith("Aprobado") for d in st["items"]["decision"]))
        reg = json.loads(self.get("/api/registry")[1])
        self.assertIn(t["id"], next(e for e in reg["employees"] if e["id"] == "HP-014")["assignedTasks"])
        ap = {e["id"]: e["assignedProjects"] for e in reg["employees"]}
        self.assertEqual((ap["HP-014"], ap["HP-001"], ap["HP-022"]), ([p["id"]], [p["id"]], []), "proyectos derivados del núcleo, nunca inventados")
        self.assertTrue(any(a["id"] == t["id"] for a in json.loads(self.get("/api/report?days=1")[1])["audit"]))
        self.assertEqual(self.post("/api/settings", {"patch": {"max_parallel": 50}})[0], 400)
        self.post("/api/update", {"id": t["id"], "patch": {"status": "cancelled"}})

    def test_writes_need_local_origin_and_custom_header(self):
        body = {"kind": "client", "data": {"name": "X"}}
        self.assertEqual(self.post("/api/create", body, {"Content-Type": "application/json"})[0], 403, "sin cabecera propia (CSRF)")
        self.assertEqual(self.post("/api/create", body, {"X-CUZOO": "1", "Origin": "https://evil.example"})[0], 403)
        self.assertEqual(self.post("/api/create", body, {"X-CUZOO": "1", "Host": "evil.example"})[0], 403)
        self.assertEqual(json.loads(self.get("/api/state")[1])["items"]["client"], [])

    def test_csv_export_and_optional_password(self):
        s, body, h = self.get("/api/export?kind=project")
        self.assertEqual((s, h["Content-Type"]), (200, "text/csv; charset=utf-8"))
        self.assertIn("PRJ-001", body.decode("utf-8-sig"))
        self.assertEqual(self.get("/api/export?kind=nada")[0], 400)
        server.PASSWORD = "clave ñ"
        try:
            s, _, h = self.get("/api/state")
            self.assertEqual((s, h["WWW-Authenticate"][:5]), (401, "Basic"))
            self.assertEqual(self.get("/")[0], 401)
            self.assertEqual(self.post("/api/create", {"kind": "client", "data": {"name": "X"}})[0], 401)
            import base64
            for pw, want in (("mala", 401), ("clave ñ", 200)):
                req = urllib.request.Request(self.base + "/api/state", headers={"Authorization": "Basic " + base64.b64encode(f"ceo:{pw}".encode()).decode()})
                try:
                    code = urllib.request.urlopen(req).status
                except urllib.error.HTTPError as e:
                    code = e.code
                self.assertEqual(code, want)
        finally:
            server.PASSWORD = ""

    def test_security(self):
        self.assertEqual(self.get("/", host="evil.example")[0], 403)
        self.assertEqual(self.get("/../server.py")[0], 404)
        self.assertEqual(self.get("/%2e%2e/server.py")[0], 404)
        s, _, h = self.get("/")
        self.assertEqual(s, 200)
        self.assertIn("script-src 'self'", h["Content-Security-Policy"])
        self.assertEqual(self.get("/js/main.js")[0], 200)

    def test_no_secrets_or_external_urls_in_web(self):
        for f in (Path(server.WEB)).rglob("*"):
            if f.is_file() and f.suffix in {".js", ".html", ".css", ".json"}:
                txt = f.read_text(encoding="utf-8")
                self.assertNotRegex(txt, r"https?://|sk-" r"ant-|api[_-]?key", f.name)


if __name__ == "__main__":
    unittest.main()
