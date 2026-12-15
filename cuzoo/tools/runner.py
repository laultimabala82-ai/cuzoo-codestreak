#!/usr/bin/env python3
"""Cola autónoma de CUZOO: ejecuta las tareas listas lanzando al empleado como agente real de Claude.

Respeta dependencias, aprobaciones, paralelismo máximo y límite de gasto diario (ajustes en core).
Flujo de una tarea: ready → running → (review, si tiene revisor) → done | ready (reintento) | blocked.
Una tarea de tipo `plan` devuelve un JSON de tareas propuestas que el CEO aprueba en bloque.
Cada ejecución real escribe eventos en events.jsonl (la Office los muestra como verificados).
Uso directo: runner.py   (bucle; normalmente lo arranca cuzoo-office/server.py)
"""
import json
import os
import re
import shutil
import subprocess
import threading
import time
from pathlib import Path

import core

PLUGIN = core.PLUGIN
VERDICT = re.compile(r"VEREDICTO:\s*\**\s*(APROBADO|RECHAZADO)", re.I)
TARGET_KEYS = ("file_path", "path", "pattern", "command", "url", "query", "description")
RULES = ("Reglas: haz el trabajo de verdad dentro de la carpeta de trabajo; ejecuta y prueba lo que construyas siempre que puedas; "
         "no inventes datos, clientes ni resultados. Termina con un resumen en tres apartados: QUÉ HICE, EVIDENCIA "
         "(archivos creados, comandos ejecutados y su salida) y NO VERIFICADO.")


def emit(ev):
    h = core.home()
    h.mkdir(parents=True, exist_ok=True)
    fd = os.open(h / "events.jsonl", os.O_APPEND | os.O_CREAT | os.O_WRONLY, 0o600)
    try:
        os.write(fd, (json.dumps({"t": core.now_ms(), **ev}, ensure_ascii=False) + "\n").encode("utf-8"))
    finally:
        os.close(fd)


def workdir(project):
    p = Path(project.get("path") or core.home() / "work" / project["id"]).expanduser()
    p.mkdir(parents=True, exist_ok=True)
    return p


def prompt_for(task, phase, project, tasks):
    emp = core.roster()[task["reviewer"] if phase == "review" else task["owner"]]
    head = (f"Eres {emp['name']} ({emp['id']} · {emp['role']}) de CUZOO.\nProyecto {project['id']} «{project['name']}»: {project.get('description') or 'sin descripción'}\n"
            f"Tarea {task['id']}: {task['title']}\n{task.get('description') or ''}\nEntregable esperado: {task.get('deliverable') or 'no especificado'}\n")
    deps = "".join(f"\n--- Resultado de {d['id']} «{d['title']}» ---\n{(d.get('result') or 'sin resultado')[:1500]}\n"
                   for d in tasks if d["id"] in (task.get("deps") or []))
    if phase == "review":
        return (head + f"\nEres el REVISOR independiente; no modifiques nada. Esto es lo que declara {task['owner']}:\n{(task.get('result') or '')[:6000]}\n\n"
                "Comprueba los archivos y la evidencia en la carpeta de trabajo, y ejecuta lo necesario para verificarla (pruebas, sintaxis); no modifiques nada. Señala cada problema con su ubicación. "
                "La última línea de tu respuesta debe ser exactamente `VEREDICTO: APROBADO` o `VEREDICTO: RECHAZADO`.")
    if task.get("type") == "plan":
        team = "\n".join(f"{e['id']} · {e['role']} · {e['spec']}" for e in core.roster().values() if e["division"] == emp["division"])
        return (head + "\nDescompón el proyecto en 3 a 8 tareas concretas y verificables. Asigna cada una al empleado más adecuado de esta lista "
                f"(usa su ID exacto) y pon un revisor distinto del responsable en las que produzcan un entregable:\n{team}\n\n"
                "No ejecutes el trabajo. Responde SOLO con un bloque ```json que contenga una lista de objetos con: title, description, owner, reviewer (o null), "
                "deliverable, priority (Baja|Media|Alta|Crítica), needs_approval (true si cuesta dinero, es irreversible o toca datos de clientes) "
                "y deps (lista de índices, empezando en 0, de las tareas de las que depende).")
    fb = f"\nUna revisión anterior RECHAZÓ el trabajo. Corrige esto:\n{task['feedback'][:3000]}\n" if task.get("feedback") else ""
    return head + deps + fb + "\n" + RULES


def command(task, phase, prompt, s, budget_left):
    emp = core.roster()[task["reviewer"] if phase == "review" else task["owner"]]
    if task.get("type") == "plan" and phase != "review":
        tools = "Read Glob Grep"
    elif phase == "review":  # el revisor ejecuta para verificar, pero no edita
        tools = " ".join(t for t in s["allowed_tools"].split() if t not in ("Write", "Edit", "NotebookEdit"))
    else:
        tools = s["allowed_tools"]
    cmd = ["claude", "-p", prompt, "--agent", f"cuzoo:{emp['agent']}", "--plugin-dir", str(PLUGIN), "--output-format", "stream-json", "--verbose",
           "--permission-mode", "acceptEdits", "--allowedTools", *tools.split()]
    if s["model"]:
        cmd += ["--model", s["model"]]
    if budget_left > 0:
        cmd += ["--max-budget-usd", f"{budget_left:.2f}"]
    return cmd


def parse_plan(text):
    m = re.search(r"```json\s*(.*?)```", text or "", re.S)
    plan = json.loads(m.group(1) if m else text)
    if not isinstance(plan, list) or not plan or not all(isinstance(x, dict) and x.get("title") for x in plan):
        raise ValueError("el plan no es una lista de tareas con título")
    return plan[:12]


class Runner:
    def __init__(self, spawn=None):
        self.spawn = spawn or self._popen
        self.active = {}  # id de tarea -> {proc, phase, emp, started, out}
        self.lock = threading.Lock()
        self.recovered = False
        self.problem = None  # motivo por el que la cola no puede lanzar agentes (visible en la Bandeja)

    @staticmethod
    def _popen(cmd, cwd):
        exe = shutil.which(cmd[0])
        if not exe:
            raise core.Invalid("no se encontró el comando `claude`: instala Claude Code e inicia sesión en este equipo")
        return subprocess.Popen([exe, *cmd[1:]], cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, stdin=subprocess.DEVNULL,
                                                                 text=True, encoding="utf-8", errors="replace", env={**os.environ, "CUZOO_RUNNER": "1"})

    # ---------- ciclo ----------
    def tick(self):
        if not self.recovered:  # tras un reinicio, lo que quedó "running" sin proceso vuelve a la cola
            self.recovered = True
            for t in core.items("task", status="running"):
                core.update(t["id"], {"status": "ready"}, "cola", system=True)
        self._meetings()
        s = core.settings()
        for tid, a in list(self.active.items()):
            if a["proc"].poll() is None and time.time() - a["started"] / 1000 > s["task_timeout_min"] * 60:
                a["timeout"] = True
                a["proc"].kill()
            if a["proc"].poll() is not None:
                a["reader"].join(timeout=5)
                self._finish(tid, a, s)
        if not s["autopilot"]:
            return
        self.problem = None if self.spawn != self._popen or shutil.which("claude") else "No se encontró el comando `claude` en este equipo: la cola no puede lanzar agentes."
        if self.problem:
            return
        if s["daily_budget_usd"] and core.spend(core._day_start()) >= s["daily_budget_usd"]:
            return
        tasks, projects = core.items("task"), core.items("project")
        queue = [(t, "work") for t in core.runnable(tasks, projects)] + [(t, "review") for t in tasks if t["status"] == "review" and t.get("reviewer")]
        busy = {a["emp"] for a in self.active.values()}
        for t, phase in queue:
            emp = t["reviewer"] if phase == "review" else t["owner"]
            if len(self.active) >= s["max_parallel"]:
                break
            if t["id"] in self.active or emp in busy:  # un empleado, una tarea a la vez
                continue
            try:
                self.start(t["id"], phase, s)
                busy.add(emp)
            except (core.Invalid, OSError) as e:
                self._set(t["id"], status="blocked", blocked_reason=f"no se pudo iniciar: {e}"[:300])

    def start(self, task_id, phase=None, s=None):
        """Inicia una tarea ahora (también la usa el botón «Ejecutar» con el piloto apagado)."""
        with self.lock:
            t, s = core.get(task_id), s or core.settings()
            if not t or t["kind"] != "task" or task_id in self.active:
                raise core.Invalid("la tarea no existe o ya se está ejecutando")
            phase = phase or ("review" if t["status"] == "review" else "work")
            emp = t.get("reviewer") if phase == "review" else t.get("owner")
            if not emp:
                raise core.Invalid("la tarea no tiene responsable")
            budget_left = s["daily_budget_usd"] - core.spend(core._day_start()) if s["daily_budget_usd"] else 0.0
            if s["daily_budget_usd"] and budget_left <= 0:
                raise core.Invalid("límite de gasto diario alcanzado: súbelo en Ajustes o espera a mañana")
            if t.get("needs_approval") and not t.get("approved"):
                raise core.Invalid("la tarea requiere aprobación del CEO")
            project, tasks = core.get(t["project"]), core.items("task")
            if any(d["status"] != "done" for d in tasks if d["id"] in (t.get("deps") or [])):
                raise core.Invalid("la tarea tiene dependencias sin terminar")
            proc = self.spawn(command(t, phase, prompt_for(t, phase, project, tasks), s, budget_left), str(workdir(project)))
            a = {"proc": proc, "phase": "plan" if t.get("type") == "plan" and phase == "work" else phase, "emp": emp, "started": core.now_ms(), "out": {}}
            a["reader"] = threading.Thread(target=self._read, args=(proc, a, emp, task_id), daemon=True)
            self.active[task_id] = a
            if phase == "work":
                core.update(task_id, {"status": "running"}, "cola", system=True)
            emit({"ev": "assign", "id": emp, "task": f"{task_id} {t['title']}"[:140], "ref": task_id, "session": task_id})
            emit({"ev": "start", "id": emp, "session": task_id})
            a["reader"].start()

    def stop(self, task_id):
        a = self.active.get(task_id)
        if not a:
            raise core.Invalid("la tarea no se está ejecutando")
        a["stopped"] = True
        a["proc"].kill()

    def _read(self, proc, a, emp, sid):
        for line in proc.stdout:
            try:
                m = json.loads(line)
            except ValueError:
                continue
            if m.get("type") == "assistant":
                for c in (m.get("message") or {}).get("content") or []:
                    if c.get("type") == "tool_use":
                        inp = c.get("input") or {}
                        target = next((" ".join(str(inp[k]).split())[:90] for k in TARGET_KEYS if inp.get(k)), "")
                        emit({"ev": "tool", "id": emp, "tool": c.get("name"), "target": target.rsplit("/", 1)[-1] if c.get("name") in ("Read", "Edit", "Write") else target, "session": sid})
            elif m.get("type") == "result":
                a["out"] = m

    def _finish(self, tid, a, s):
        del self.active[tid]
        out, t = a["out"], core.get(tid)
        text = str(out.get("result") or "")
        ok = bool(out) and not out.get("is_error") and a["proc"].returncode == 0 and not a.get("timeout") and not a.get("stopped")
        core.create("run", {"task": tid, "employee": a["emp"], "phase": a["phase"], "started": a["started"], "ended": core.now_ms(), "ok": ok,
                            "cost": out.get("total_cost_usd") or 0, "turns": out.get("num_turns"), "output": text[-8000:]}, "cola", system=True)
        emit({"ev": "done", "id": a["emp"], "summary": " ".join(text.split())[:200], "ms": core.now_ms() - a["started"], "ref": tid, "ok": ok, "session": tid})
        if not t or t["status"] == "cancelled":
            return
        why = "detenida por el CEO" if a.get("stopped") else "superó el tiempo máximo" if a.get("timeout") else f"el agente falló: {text[:200] or 'sin salida'}"
        if a.get("stopped"):
            return self._set(tid, status="blocked", blocked_reason=why)
        if not ok:
            return self._retry(t, s, why, back="review" if a["phase"] == "review" else "ready")
        if a["phase"] == "plan":
            try:
                self._propose(t, parse_plan(text))
            except (ValueError, core.Invalid) as e:
                return self._retry(t, s, f"plan inválido: {e}")
            return self._set(tid, status="done", result=text)
        if a["phase"] == "review":
            v = VERDICT.findall(text)
            if v and v[-1].upper() == "APROBADO":
                return self._set(tid, status="done", feedback=None)
            return self._retry(t, s, "la revisión rechazó el trabajo" if v else "la revisión no dio veredicto", feedback=text if v else None)
        self._set(tid, status="review" if t.get("reviewer") else "done", result=text)

    def _set(self, tid, **patch):
        core.update(tid, patch, "cola", system=True)

    def _retry(self, t, s, why, feedback=None, back="ready"):
        n = int(t.get("attempts") or 0) + 1
        patch = {"attempts": n, "status": back, "blocked_reason": None} if n < s["max_attempts"] else {"attempts": n, "status": "blocked", "blocked_reason": f"{why} ({n} intentos)"}
        if feedback:
            patch["feedback"] = feedback
        self._set(t["id"], **patch)

    def _propose(self, plan_task, plan):
        ids = []
        for x in plan:
            data = {"title": str(x["title"])[:300], "description": x.get("description") or "", "project": plan_task["project"], "status": "proposed",
                    "deliverable": x.get("deliverable") or "", "priority": x.get("priority") if x.get("priority") in core.PRIO else "Media",
                    "needs_approval": bool(x.get("needs_approval")), "owner": x.get("owner") if x.get("owner") in core.roster() else None,
                    "reviewer": x.get("reviewer") if x.get("reviewer") in core.roster() and x.get("reviewer") != x.get("owner") else None,
                    "deps": [ids[i] for i in x.get("deps") or [] if isinstance(i, int) and 0 <= i < len(ids)]}
            ids.append(core.create("task", data, plan_task["owner"])["id"])
            core.update(ids[-1], {"plan": plan_task["id"]}, plan_task["owner"], system=True)
        core.create("approval", {"title": f"Plan de {plan_task['project']}: {len(ids)} tareas propuestas por {plan_task['owner']}", "about": "plan", "ref": plan_task["id"],
                                 "detail": "\n".join(f"{i} · {x['title']} → {x.get('owner') or 'sin responsable'}" for i, x in zip(ids, plan))}, plan_task["owner"])

    def _meetings(self):
        """Una reunión registrada cuya hora ya llegó se publica como evento real para la Office."""
        now = time.time()
        for m in core.items("meeting"):
            try:
                start = time.mktime(time.strptime(m["start"][:16], "%Y-%m-%dT%H:%M"))
            except (ValueError, KeyError):
                continue
            end = start + (m.get("minutes") or 30) * 60
            if not m.get("emitted") and start <= now:
                core.update(m["id"], {"emitted": True}, "cola", system=True)
                if now < end and m.get("attendees"):
                    emit({"ev": "meeting", "ids": m["attendees"], "room": m.get("room") or None, "title": m["title"][:80], "until": int(end * 1000)})

    def loop(self, stop=None, every=2.0):
        while not (stop and stop.is_set()):
            try:
                self.tick()
            except Exception as e:  # noqa: BLE001 - la cola no debe morir por una tarea; el error queda visible
                print("cola:", e, flush=True)
            time.sleep(every)


if __name__ == "__main__":
    Runner().loop()
