"""Pruebas del núcleo y de la cola. La cola se prueba con un proceso falso: aquí no se llama a ningún modelo."""
import json
import os
import tempfile
import unittest

os.environ["CUZOO_HOME"] = tempfile.mkdtemp()
import core  # noqa: E402
import runner  # noqa: E402


class FakeProc:
    def __init__(self, result, code=0, cost=0.01):
        tool = {"type": "assistant", "message": {"content": [{"type": "tool_use", "name": "Write", "input": {"file_path": "/x/juego.html"}}]}}
        self.stdout = [json.dumps(tool) + "\n", "basura\n", json.dumps({"type": "result", "result": result, "total_cost_usd": cost, "num_turns": 2, "is_error": code != 0}) + "\n"]
        self.returncode = code

    def poll(self):
        return self.returncode

    def kill(self):
        self.returncode = -9


def make_runner(answers):
    """answers: función (cmd) -> FakeProc. Guarda los comandos lanzados."""
    calls = []

    def spawn(cmd, cwd):
        calls.append(cmd)
        return answers(cmd)
    r = runner.Runner(spawn)
    r.calls = calls
    return r


def drain(r, n=12):
    for _ in range(n):
        r.tick()
        for a in list(r.active.values()):
            a["reader"].join()


class Core(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        core.set_settings({"autopilot": False})
        cls.p = core.create("project", {"name": "Web de prueba", "division": "HEPHA", "status": "In development", "manager": "HP-001"})["id"]

    def test_legacy_import_and_ids(self):
        self.assertEqual({p["id"] for p in core.items("project")} >= {"PRJ-001", "PRJ-002"}, True)
        self.assertEqual(self.p, "PRJ-003")
        old = {d["id"]: d for d in core.items("decision")}
        self.assertEqual(sorted(old)[:8], [f"DEC-00{i}" for i in range(1, 9)], "las 8 decisiones del Markdown están en el núcleo")
        self.assertTrue(old["DEC-002"]["title"].startswith("Nombres") and old["DEC-008"]["date"] == "2026-12-15")
        self.assertGreater(int(core.create("decision", {"title": "x"})["id"][4:]), 8, "las nuevas continúan la numeración")

    def test_csv_export_neutralizes_formulas(self):
        c = core.create("client", {"name": "=HYPERLINK(1)", "notes": "a, b"})["id"]
        rows = core.export_csv("client").splitlines()
        self.assertEqual(rows[0].split(",")[:2], ["id", "name"])
        self.assertTrue(any(r.startswith(c + ",'=HYPERLINK") and '"a, b"' in r for r in rows))
        core.delete(c)

    def test_queue_agents_cannot_change_records_from_the_cli(self):
        os.environ["CUZOO_RUNNER"] = "1"
        try:
            n = len(core.items("client"))
            self.assertEqual([core.main(a) for a in (["add", "client", "name=x"], ["set", self.p, "status=Cancelled"], ["decide", "APR-001", "si"])], [1, 1, 1])
            self.assertEqual(core.main(["list", "project"]), 0)
            self.assertEqual((len(core.items("client")), core.get(self.p)["status"]), (n, "In development"))
        finally:
            del os.environ["CUZOO_RUNNER"]

    def test_validation(self):
        for bad in ({"title": "x"}, {"title": "x", "project": "PRJ-999"}, {"title": "x", "project": self.p, "owner": "HP-999"},
                    {"title": "x", "project": self.p, "status": "volando"}, {"title": "x", "project": self.p, "inventado": 1},
                    {"title": "x", "project": self.p, "result": "hecho"}, {"title": "x", "project": self.p, "due": "mañana"}):
            with self.assertRaises(core.Invalid, msg=str(bad)):
                core.create("task", bad)
        with self.assertRaises(core.Invalid):
            core.create("run", {"task": "x"})
        with self.assertRaises(core.Invalid):
            core.create("finance", {"date": "2026-01-01", "flow": "Ingreso", "amount": "mucho"})
        with self.assertRaises(core.Invalid):
            core.set_settings({"max_parallel": 99})
        t = core.create("task", {"title": "x", "project": self.p})["id"]
        for st in ("running", "review"):
            with self.assertRaises(core.Invalid, msg=f"{st} sin proceso sería un estado falso"):
                core.update(t, {"status": st})
        core.update(t, {"status": "cancelled"})

    def test_dependencies_approval_and_decision_log(self):
        a = core.create("task", {"title": "A", "project": self.p, "owner": "HP-014", "status": "ready"})["id"]
        b = core.create("task", {"title": "B", "project": self.p, "owner": "HP-022", "status": "ready", "deps": [a], "needs_approval": True})["id"]
        ids = lambda: [t["id"] for t in core.runnable() if t["id"] in (a, b)]  # noqa: E731
        self.assertEqual(ids(), [a], "B espera a A y a la aprobación")
        core.update(a, {"status": "done"})
        self.assertEqual(ids(), [], "B sigue esperando la aprobación del CEO")
        apr = [x for x in core.items("approval") if x.get("ref") == b]
        self.assertEqual(len(apr), 1)
        self.assertTrue(any(x["id"] == apr[0]["id"] for x in core.alerts()))
        n = len(core.items("decision"))
        core.decide(apr[0]["id"], True, "adelante")
        self.assertEqual(ids(), [b])
        self.assertEqual(len(core.items("decision")), n + 1, "la decisión queda en el Decision Log")
        with self.assertRaises(core.Invalid):
            core.decide(apr[0]["id"], True)
        with self.assertRaises(core.Invalid):
            core.update(b, {"deps": [b]})
        with self.assertRaises(core.Invalid, msg="en uso"):
            core.delete(a)
        core.update(self.p, {"status": "Paused"})
        self.assertEqual(ids(), [], "un proyecto pausado no ejecuta")
        core.update(self.p, {"status": "In development"})
        core.update(b, {"status": "cancelled"})

    def test_audit_and_report_are_derived(self):
        core.create("finance", {"date": "2020-01-01", "flow": "Ingreso", "amount": 100})
        core.create("finance", {"date": core.datetime.date.today().isoformat(), "flow": "Gasto", "amount": 40, "currency": "EUR"})
        r = core.report(1)
        self.assertEqual(r["finance"], {"EUR": {"income": 0.0, "expense": 40.0}}, "solo el periodo, por moneda")
        self.assertTrue(any(a["action"] == "create" for a in r["audit"]))
        self.assertEqual(core.report(1)["runs"]["count"], len([x for x in core.items("run")]))


class Queue(unittest.TestCase):
    def setUp(self):
        core.set_settings({"autopilot": True, "max_parallel": 2, "daily_budget_usd": 0, "max_attempts": 2})
        for t in core.items("task"):
            if t["status"] not in ("done", "cancelled"):
                core.update(t["id"], {"status": "cancelled"})
        self.p = core.create("project", {"name": "Cola", "division": "ENTERTAINMENT", "status": "In development", "manager": "EN-001"})["id"]
        open(core.home() / "events.jsonl", "w").close()

    def events(self):
        return [json.loads(x) for x in (core.home() / "events.jsonl").read_text(encoding="utf-8").splitlines()]

    def test_work_review_reject_then_approve(self):
        t = core.create("task", {"title": "Juego", "project": self.p, "owner": "EN-005", "reviewer": "EN-002", "status": "ready"})["id"]
        verdicts = iter(["mal\nVEREDICTO: RECHAZADO", "bien\nVEREDICTO: APROBADO"])
        r = make_runner(lambda cmd: FakeProc(next(verdicts)) if "REVISOR" in cmd[2] else FakeProc("QUÉ HICE: el juego"))
        drain(r)
        got = core.get(t)
        self.assertEqual((got["status"], got["attempts"]), ("done", 1.0))
        self.assertEqual([("review" if "REVISOR" in c[2] else "work") for c in r.calls], ["work", "review", "work", "review"])
        self.assertIn("RECHAZÓ", r.calls[2][2], "el reintento recibe la corrección")
        self.assertIn("cuzoo:en-005-andrea-maldonado", r.calls[0])
        rev = r.calls[1][r.calls[1].index("--allowedTools") + 1:]
        self.assertTrue("Bash(python3:*)" in rev and not {"Write", "Edit"} & set(rev), "el revisor ejecuta para verificar pero no edita")
        ev = self.events()
        self.assertEqual([e["ev"] for e in ev if e["id"] == "EN-005"][:4], ["assign", "start", "tool", "done"])
        self.assertEqual({e["session"] for e in ev}, {t}, "la sesión es la tarea: dos tareas distintas no figuran como colaboración")
        self.assertTrue(all(e["t"] <= core.now_ms() for e in ev))
        self.assertEqual(len(core.items("run", task=t)), 4)

    def test_failure_blocks_after_max_attempts_and_budget_stops_queue(self):
        t = core.create("task", {"title": "Falla", "project": self.p, "owner": "EN-005", "status": "ready"})["id"]
        core.set_settings({"daily_budget_usd": 5})
        r = make_runner(lambda cmd: FakeProc("boom", code=1, cost=3))
        drain(r)
        got = core.get(t)
        self.assertEqual(got["status"], "blocked")
        self.assertIn("2 intentos", got["blocked_reason"])
        self.assertTrue(any(a["id"] == t and a["level"] == "bad" for a in core.alerts()))
        t2 = core.create("task", {"title": "Otra", "project": self.p, "owner": "EN-006", "status": "ready"})["id"]
        drain(r, 3)
        self.assertEqual(core.get(t2)["status"], "ready", "gasto de hoy (6) ≥ límite (5): no inicia")
        self.assertTrue(any("Límite de gasto" in a["text"] for a in core.alerts()))
        with self.assertRaises(core.Invalid, msg="ni a mano se pasa del límite"):
            r.start(t2)
        core.set_settings({"daily_budget_usd": 0, "autopilot": False})
        drain(r, 3)
        self.assertEqual(core.get(t2)["status"], "ready", "piloto apagado: nada se ejecuta solo")
        core.update(t2, {"status": "cancelled"})

    def test_plan_proposes_tasks_for_ceo_approval(self):
        core.set_settings({"daily_budget_usd": 0})
        plan = [{"title": "Diseño", "owner": "EN-018", "deps": []}, {"title": "Código", "owner": "EN-005", "reviewer": "EN-002", "deps": [0]}, {"title": "Fantasma", "owner": "XX-999", "deps": [7]}]
        t = core.create("task", {"title": "Planificar", "project": self.p, "owner": "EN-001", "type": "plan", "status": "ready"})["id"]
        r = make_runner(lambda cmd: FakeProc("Plan:\n```json\n" + json.dumps(plan) + "\n```"))
        drain(r, 4)
        new = core.items("task", plan=t)
        self.assertEqual([(x["title"], x["status"], x.get("owner")) for x in new], [("Diseño", "proposed", "EN-018"), ("Código", "proposed", "EN-005"), ("Fantasma", "proposed", None)])
        self.assertEqual(new[1]["deps"], [new[0]["id"]])
        self.assertEqual(len(r.calls), 1, "lo propuesto no se ejecuta sin aprobación")
        apr = [a for a in core.items("approval", status="pending") if a.get("ref") == t][0]
        core.set_settings({"autopilot": False})
        core.decide(apr["id"], True)
        self.assertEqual({x["status"] for x in core.items("task", plan=t)}, {"ready"})
        self.assertTrue(any("no tiene responsable" in a["text"] for a in core.alerts()))

    def test_manual_start_guards_and_crash_recovery(self):
        core.set_settings({"autopilot": False})
        a = core.create("task", {"title": "A", "project": self.p, "owner": "EN-005"})["id"]
        b = core.create("task", {"title": "B", "project": self.p, "owner": "EN-006", "deps": [a]})["id"]
        c = core.create("task", {"title": "C", "project": self.p})["id"]
        r = make_runner(lambda cmd: FakeProc("ok"))
        for bad in (b, c, "TSK-999"):
            with self.assertRaises(core.Invalid):
                r.start(bad)
        core.set_settings({"daily_budget_usd": 100})
        r.start(a)
        i = r.calls[-1].index("--max-budget-usd")
        self.assertLessEqual(float(r.calls[-1][i + 1]), 100, "la ejecución manual lleva tope de gasto")
        core.set_settings({"daily_budget_usd": 0})
        drain(r, 2)
        self.assertEqual(core.get(a)["status"], "done")
        core.update(b, {"status": "running"}, system=True)
        make_runner(lambda cmd: FakeProc("ok")).tick()
        self.assertEqual(core.get(b)["status"], "ready", "una tarea huérfana vuelve a la cola al reiniciar")

    def test_registered_meeting_is_emitted_once(self):
        m = core.create("meeting", {"title": "Sync", "start": core.datetime.datetime.now().isoformat()[:16], "minutes": 30, "attendees": ["EN-001", "EN-002"]})["id"]
        future = core.create("meeting", {"title": "Luego", "start": "2999-01-01T10:00", "attendees": ["EN-001"]})["id"]
        r = make_runner(lambda cmd: FakeProc("ok"))
        r.tick()
        r.tick()
        ev = [e for e in self.events() if e["ev"] == "meeting"]
        self.assertEqual(len(ev), 1)
        self.assertEqual(ev[0]["ids"], ["EN-001", "EN-002"])
        self.assertFalse(core.get(future).get("emitted"))
        self.assertTrue(core.get(m)["emitted"])


if __name__ == "__main__":
    unittest.main()
