#!/usr/bin/env python3
"""Pruebas del plugin CUZOO. Uso: python3 -m unittest discover -s tools -p "test_*.py" -v"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPO = ROOT.parent
sys.path.insert(0, str(ROOT / "tools"))
import build  # noqa: E402
import init_workspace  # noqa: E402

ROWS = build.load_roster()
CONSULTANTS = [r[0] for r in ROWS if r[3] == "Consultants"]


def frontmatter(path):
    text = path.read_text(encoding="utf-8")
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    assert m, f"sin frontmatter: {path}"
    data = {}
    for line in m.group(1).splitlines():
        key, _, value = line.partition(":")
        value = value.strip()
        data[key.strip()] = json.loads(value) if value.startswith('"') else value
    return data, text[m.end():]


class Manifests(unittest.TestCase):
    def test_plugin_and_marketplace_agree(self):
        plugin = json.loads((ROOT / ".claude-plugin/plugin.json").read_text())
        market = json.loads((REPO / ".claude-plugin/marketplace.json").read_text())
        entry = market["plugins"][0]
        self.assertEqual(plugin["name"], entry["name"])
        self.assertEqual(plugin["version"], entry["version"])
        self.assertTrue((REPO / entry["source"] / ".claude-plugin/plugin.json").exists())
        self.assertTrue(plugin["description"])


class Agents(unittest.TestCase):
    def test_one_agent_per_employee(self):
        files = sorted((ROOT / "agents").glob("*.md"))
        self.assertEqual(len(files), 128)
        self.assertEqual(len(ROWS), 128)
        names = []
        for f in files:
            meta, body = frontmatter(f)
            self.assertEqual(meta["name"], f.stem)
            self.assertRegex(meta["name"], r"^[a-z0-9-]{1,64}$")
            self.assertTrue(0 < len(meta["description"]) <= 80, f.name)
            self.assertIn("## Reglas", body)
            names.append(meta["name"])
        self.assertEqual(len(set(names)), 128)

    def test_agent_matches_roster_and_embeds_profile(self):
        for id_, name, div, *_ in ROWS:
            agent = ROOT / "agents" / f"{build.agent_name(id_, name)}.md"
            self.assertTrue(agent.exists(), f"falta agente de {id_}")
            profile = (ROOT / div / "EMPLOYEES" / f"{id_}.md").read_text(encoding="utf-8")
            personality = re.search(r"## Personalidad y estilo de trabajo\n(.*?)\n## ", profile, re.S).group(1).strip()
            self.assertIn(personality, agent.read_text(encoding="utf-8"), id_)

    def test_slug_keeps_special_letters(self):
        self.assertEqual(build.slug("Selin Aydın"), "selin-aydin")
        self.assertEqual(build.slug("Anders Bjørnstad"), "anders-bjornstad")
        self.assertEqual(build.slug("Marta Szymańska"), "marta-szymanska")

    def test_only_consultants_are_read_only(self):
        for id_, name, *_ in ROWS:
            meta, _ = frontmatter(ROOT / "agents" / f"{build.agent_name(id_, name)}.md")
            if id_ in CONSULTANTS:
                self.assertEqual(meta.get("tools"), "Read, Grep, Glob", id_)
            else:
                self.assertNotIn("tools", meta, id_)

    def test_generated_files_are_not_stale(self):
        with tempfile.TemporaryDirectory() as tmp:
            build.build(Path(tmp))
            for rel in [p.relative_to(tmp) for p in Path(tmp).rglob("*") if p.is_file()]:
                self.assertEqual((Path(tmp) / rel).read_bytes(), (ROOT / rel).read_bytes(),
                                 f"{rel} desactualizado: ejecutar python3 tools/build.py")


class Commands(unittest.TestCase):
    def test_commands_have_description_and_real_paths(self):
        files = sorted((ROOT / "commands").glob("*.md"))
        self.assertEqual({f.stem for f in files}, {"boot", "init", "project", "review", "idea", "team", "report", "state", "company", "standup", "live", "office"})
        for f in files:
            meta, body = frontmatter(f)
            self.assertTrue(meta["description"], f.name)
            for tool in re.findall(r"tools/([a-z_]+\.py)", body):
                self.assertTrue((ROOT / "tools" / tool).exists(), f"{f.name} cita tools/{tool}")

    def test_review_command_names_real_consultants(self):
        body = (ROOT / "commands/review.md").read_text(encoding="utf-8")
        for name in re.findall(r"cuzoo:([a-z0-9-]+)", body):
            self.assertTrue((ROOT / "agents" / f"{name}.md").exists(), name)

    def test_no_stale_command_names(self):
        for f in list(ROOT.rglob("*.md")) + [REPO / "README.md"]:
            self.assertNotRegex(f.read_text(encoding="utf-8"), r"/cuzoo-(boot|project|review|idea|report|state)", str(f))


class Skills(unittest.TestCase):
    def test_skills(self):
        dirs = sorted((ROOT / "skills").iterdir())
        self.assertEqual({d.name for d in dirs}, set(build.SKILLS))
        for d in dirs:
            meta, body = frontmatter(d / "SKILL.md")
            self.assertEqual(meta["name"], d.name)
            self.assertTrue(meta["description"] and len(body) > 200)


class Hook(unittest.TestCase):
    def run_hook(self, cwd):
        env = dict(os.environ, CLAUDE_PLUGIN_ROOT=str(ROOT))
        out = subprocess.run(["bash", str(ROOT / "hooks/session-start.sh")], cwd=cwd, env=env,
                             capture_output=True, text=True, check=True).stdout
        return json.loads(out)["hookSpecificOutput"]["additionalContext"]

    def test_hooks_json_points_to_executable_script(self):
        hooks = json.loads((ROOT / "hooks/hooks.json").read_text())
        cmd = hooks["hooks"]["SessionStart"][0]["hooks"][0]["command"]
        self.assertIn("${CLAUDE_PLUGIN_ROOT}/hooks/session-start.sh", cmd)
        self.assertTrue(os.access(ROOT / "hooks/session-start.sh", os.X_OK))

    def test_hook_injects_core_rules_elsewhere(self):
        with tempfile.TemporaryDirectory() as tmp:
            ctx = self.run_hook(tmp)
            self.assertIn(f"CUZOO plugin root: {ROOT}", ctx)
            self.assertIn("sin iniciar", ctx)
            self.assertIn("Honestidad", ctx)
            self.assertLess(len(ctx), 1500)  # stub, no el CLAUDE.md completo

    def test_hook_detects_workspace_and_skips_duplicate_inside_plugin(self):
        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "CUZOO").mkdir()
            self.assertIn("workspace: ./CUZOO", self.run_hook(tmp))


class Workspace(unittest.TestCase):
    def test_init_never_overwrites(self):
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp) / "CUZOO"
            created, skipped = init_workspace.init(dest)
            self.assertEqual(skipped, 0)
            for key in ("CORPORATE/PROJECT_REGISTRY/REGISTRY.md", "CORPORATE/DECISIONS/DECISION_LOG.md",
                        "CORPORATE/STATE_FILE.md", "CORPORATE/EMPLOYEE_SYSTEM/ROSTER.md", "PENDIENTES.md"):
                self.assertTrue((dest / key).exists(), key)
            self.assertFalse((dest / "agents").exists())  # las definiciones se quedan en el plugin
            mine = dest / "PENDIENTES.md"
            mine.write_text("mi contenido", encoding="utf-8")
            created2, skipped2 = init_workspace.init(dest)
            self.assertEqual(created2, 0)
            self.assertEqual(skipped2, created)
            self.assertEqual(mine.read_text(encoding="utf-8"), "mi contenido")


class Repo(unittest.TestCase):
    def test_roster_validator_passes(self):
        r = subprocess.run([sys.executable, str(ROOT / "tools/validate.py")], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stdout[-800:])
        self.assertIn("TOTAL: 128/128", r.stdout)

    def test_no_secrets_or_private_data(self):
        bad = re.compile(r"sk-ant-|ghp_[A-Za-z0-9]{20}|AKIA[0-9A-Z]{16}|@gmail\.com|Co-Authored-By")
        for f in list(ROOT.rglob("*")) + [REPO / "README.md"]:
            if f.is_file() and f.suffix in {".md", ".json", ".py", ".sh", ".yml"} and f.name != "test_plugin.py":
                self.assertIsNone(bad.search(f.read_text(encoding="utf-8")), str(f))

    @unittest.skipUnless(shutil.which("claude"), "claude CLI no disponible")
    def test_official_plugin_validation(self):
        for target in (ROOT, REPO):
            r = subprocess.run(["claude", "plugin", "validate", str(target)], capture_output=True, text=True)
            self.assertEqual(r.returncode, 0, r.stdout[-800:] + r.stderr[-400:])




import importlib.util
import subprocess
import sys


def _load(name, rel):
    spec = importlib.util.spec_from_file_location(name, ROOT / rel)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class Live(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        os.environ["CUZOO_HOME"] = self.tmp
        self.act = _load("activity", "hooks/activity.py")
        self.act.HOME = Path(self.tmp)
        self.act.LOG = Path(self.tmp) / "events.jsonl"

    def agent_call(self, ev="PreToolUse"):
        return {"hook_event_name": ev, "tool_name": "Agent", "tool_use_id": "u1",
                "tool_input": {"subagent_type": "cuzoo:hp-022-sofia-larranaga", "description": "Probar login"}}

    def test_assign_shows_real_name_and_logs(self):
        out = self.act.handle(self.agent_call())
        self.assertIn("Sofía Larrañaga", out)
        self.assertIn("HP-022", out)
        self.assertIn('"assign"', self.act.LOG.read_text())

    def test_non_cuzoo_and_garbage_ignored(self):
        d = self.agent_call()
        d["tool_input"]["subagent_type"] = "Explore"
        self.assertIsNone(self.act.handle(d))
        self.assertFalse(self.act.LOG.exists())
        r = subprocess.run(["bash", str(ROOT / "hooks/activity.sh")], input="no json", capture_output=True, text=True)
        self.assertEqual(r.returncode, 0)

    def test_roster_json_in_sync(self):
        r = json.loads((ROOT / "data/roster.json").read_text())
        self.assertEqual(len(r), 128)
        self.assertEqual({e["agent"] for e in r}, {f.stem for f in (ROOT / "agents").glob("*.md")})

    def test_who_and_doc(self):
        who = _load("who", "tools/who.py")
        self.assertTrue(any(e["id"] == "HP-022" for e in who.search("pruebas calidad", "HEPHA")))
        doc = _load("doc", "tools/doc.py")
        lines = doc.DOC.read_text().splitlines()
        text = doc.extract("4.13", lines, doc.outline(lines))
        self.assertIn("LIGHT", text)
        self.assertLess(len(text), 6000)

    def test_dashboard_security_and_export(self):
        dash = _load("dash", "tools/dashboard.py")
        self.assertIsNone(dash.profile("../../CLAUDE"))
        self.assertIn("Sofía", dash.profile("HP-022"))
        out = Path(self.tmp) / "d.html"
        dash.main(["--export", str(out)])
        html = out.read_text()
        self.assertIn("Sofía Larrañaga", html)
        self.assertNotIn("__BAKED__", html)
        self.assertNotIn("innerHTML", html)

    def test_statusline_idle(self):
        r = subprocess.run([sys.executable, str(ROOT / "tools/statusline.py")], input="", capture_output=True, text=True,
                           env={**os.environ, "CUZOO_HOME": self.tmp})
        self.assertIn("en reposo", r.stdout)

if __name__ == "__main__":
    unittest.main()
