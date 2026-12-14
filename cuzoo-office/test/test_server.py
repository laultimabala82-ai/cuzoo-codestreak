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
                self.assertNotRegex(txt, r"https?://|sk-ant-|api[_-]?key", f.name)


if __name__ == "__main__":
    unittest.main()
