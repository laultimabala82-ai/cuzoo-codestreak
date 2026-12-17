#!/usr/bin/env python3
"""Núcleo de datos de CUZOO: la única fuente de verdad del estado vivo de la empresa.

Proyectos, tareas (con dependencias), aprobaciones, decisiones, clientes, finanzas, objetivos, riesgos,
reuniones y ejecuciones viven en SQLite (~/.cuzoo/cuzoo.db; cambia con CUZOO_HOME). Cada cambio queda en
la auditoría. Nada se inventa: lo que no se registra no existe.

CLI:  core.py list task [status=ready]      core.py add task title="X" project=PRJ-001 owner=HP-014
      core.py set TSK-001 status=ready      core.py decide APR-001 si|no ["nota"]
      core.py get TSK-001                   core.py report [días]        core.py alerts
"""
import csv
import datetime
import io
import json
import os
import re
import sqlite3
import sys
import threading
import time
from pathlib import Path

PLUGIN = Path(__file__).resolve().parent.parent
DIVS = ("HEPHA", "CREW", "ENTERTAINMENT", "CORPORATIVO", "PENDIENTE")
PRIO = ("Baja", "Media", "Alta", "Crítica")
PROJECT_STATUS = ("Idea", "Research", "Proposed", "Awaiting approval", "Approved", "In development", "Testing",
                  "Ready for release", "Released", "Maintenance", "Paused", "Cancelled", "Archived", "Pending classification")
PROJECT_STOPPED = {"Paused", "Cancelled", "Archived"}
TASK_STATUS = ("proposed", "backlog", "ready", "running", "review", "done", "blocked", "cancelled")
LEVEL3 = ("Baja", "Media", "Alta")
QUEUE_ONLY = {"running", "review"}  # sin un proceso detrás serían estados falsos


def F(**kw):
    return kw


# Tipos de campo: enum, ref (id de otra entidad), refs (lista), num, bool, date, datetime, long (texto largo).
# `ro` = lo escribe el sistema, no el formulario.
SCHEMA = {
    "project": {"prefix": "PRJ", "label": "Proyectos", "title": "name", "cols": ["name", "division", "status", "priority", "manager"], "fields": {
        "name": F(label="Nombre", req=True), "description": F(label="Descripción", long=True),
        "division": F(label="División primaria", enum=DIVS, default="PENDIENTE"), "status": F(label="Estado", enum=PROJECT_STATUS, default="Idea"),
        "priority": F(label="Prioridad", enum=PRIO, default="Media"), "manager": F(label="Responsable", ref="employee"),
        "client": F(label="Cliente", ref="client"), "goal": F(label="Objetivo", ref="goal"),
        "path": F(label="Carpeta de trabajo"), "budget": F(label="Presupuesto", num=True), "due": F(label="Fecha límite", date=True),
        "notes": F(label="Notas", long=True)}},
    "task": {"prefix": "TSK", "label": "Tareas", "title": "title", "cols": ["title", "project", "owner", "status", "priority"], "fields": {
        "title": F(label="Título", req=True), "description": F(label="Descripción", long=True),
        "project": F(label="Proyecto", ref="project", req=True), "owner": F(label="Responsable", ref="employee"),
        "reviewer": F(label="Revisor", ref="employee"), "status": F(label="Estado", enum=TASK_STATUS, default="backlog"),
        "priority": F(label="Prioridad", enum=PRIO, default="Media"), "deps": F(label="Depende de", refs="task"),
        "type": F(label="Tipo", enum=("work", "plan"), default="work"), "deliverable": F(label="Entregable esperado", long=True),
        "needs_approval": F(label="Requiere aprobación del CEO", bool=True), "due": F(label="Fecha límite", date=True),
        "evidence": F(label="Evidencia / notas", long=True),
        "approved": F(ro=True, bool=True), "plan": F(ro=True), "result": F(label="Resultado", ro=True, long=True),
        "feedback": F(label="Corrección pedida", ro=True, long=True), "attempts": F(ro=True, num=True), "blocked_reason": F(label="Motivo del bloqueo", ro=True)}},
    "approval": {"prefix": "APR", "label": "Aprobaciones", "title": "title", "cols": ["title", "about", "status"], "fields": {
        "title": F(label="Asunto", req=True), "detail": F(label="Detalle", long=True), "about": F(label="Tipo", enum=("task", "plan", "other"), default="other"),
        "ref": F(label="Referencia"), "status": F(label="Estado", enum=("pending", "approved", "rejected"), default="pending"), "note": F(label="Nota", long=True)}},
    "decision": {"prefix": "DEC", "label": "Decisiones", "title": "title", "cols": ["title", "level", "by", "date"], "fields": {
        "title": F(label="Título", req=True), "context": F(label="Contexto", long=True), "decision": F(label="Decisión", long=True),
        "level": F(label="Nivel", enum=("Empleado", "Departamento", "División", "Corporativo"), default="Corporativo"),
        "by": F(label="Decidida por", default="CEO"), "date": F(label="Fecha", date=True)}},
    "client": {"prefix": "CLI", "label": "Clientes", "title": "name", "cols": ["name", "status", "contact", "email"], "fields": {
        "name": F(label="Nombre", req=True), "contact": F(label="Contacto"), "email": F(label="Correo"),
        "status": F(label="Estado", enum=("Prospecto", "Activo", "Pausado", "Cerrado"), default="Prospecto"), "notes": F(label="Notas", long=True)}},
    "finance": {"prefix": "FIN", "label": "Finanzas", "title": "note", "cols": ["date", "flow", "amount", "currency", "category", "note"], "fields": {
        "date": F(label="Fecha", date=True, req=True), "flow": F(label="Tipo", enum=("Ingreso", "Gasto"), req=True),
        "amount": F(label="Importe", num=True, req=True), "currency": F(label="Moneda", default="USD"), "category": F(label="Categoría"),
        "project": F(label="Proyecto", ref="project"), "client": F(label="Cliente", ref="client"), "note": F(label="Concepto")}},
    "goal": {"prefix": "OBJ", "label": "Objetivos", "title": "title", "cols": ["title", "status", "current", "target", "unit", "due"], "fields": {
        "title": F(label="Objetivo", req=True), "description": F(label="Descripción", long=True),
        "status": F(label="Estado", enum=("Activo", "Logrado", "Abandonado"), default="Activo"),
        "target": F(label="Meta", num=True), "current": F(label="Valor actual", num=True), "unit": F(label="Unidad"), "due": F(label="Fecha límite", date=True)}},
    "risk": {"prefix": "RSK", "label": "Riesgos", "title": "title", "cols": ["title", "probability", "impact", "status", "owner"], "fields": {
        "title": F(label="Riesgo", req=True), "description": F(label="Descripción", long=True), "project": F(label="Proyecto", ref="project"),
        "probability": F(label="Probabilidad", enum=LEVEL3, default="Media"), "impact": F(label="Impacto", enum=LEVEL3, default="Media"),
        "mitigation": F(label="Mitigación", long=True), "owner": F(label="Responsable", ref="employee"),
        "status": F(label="Estado", enum=("Abierto", "Mitigado", "Cerrado"), default="Abierto")}},
    "meeting": {"prefix": "MTG", "label": "Reuniones", "title": "title", "cols": ["title", "start", "minutes", "room"], "fields": {
        "title": F(label="Título", req=True), "start": F(label="Inicio", datetime=True, req=True), "minutes": F(label="Minutos", num=True, default=30),
        "attendees": F(label="Asistentes", refs="employee"), "room": F(label="Sala (id de la Office)"), "notes": F(label="Notas", long=True),
        "emitted": F(ro=True, bool=True)}},
    "run": {"prefix": "RUN", "label": "Ejecuciones", "title": "task", "system": True, "cols": ["task", "employee", "phase", "ok", "cost"], "fields": {
        k: F(ro=True) for k in ("task", "employee", "phase", "started", "ended", "ok", "cost", "turns", "output")}},
}
PREFIX = {v["prefix"]: k for k, v in SCHEMA.items()}
DEFAULT_SETTINGS = {
    "autopilot": False, "max_parallel": 2, "daily_budget_usd": 5.0, "max_attempts": 2, "task_timeout_min": 20, "model": "",
    "allowed_tools": "Read Write Edit Glob Grep WebSearch WebFetch Bash(python3:*) Bash(node:*) Bash(npm:*) Bash(ls:*) Bash(git status:*) Bash(git diff:*)",
}


class Invalid(ValueError):
    pass


def home():
    return Path(os.environ.get("CUZOO_HOME") or Path.home() / ".cuzoo")


def now_ms():
    return int(time.time() * 1000)


_roster = None
_local = threading.local()


def roster():
    global _roster
    if _roster is None:
        _roster = {e["id"]: e for e in json.loads((PLUGIN / "data" / "roster.json").read_text(encoding="utf-8"))}
    return _roster


def db():
    """Una conexión por hilo: segura entre hilos y procesos (WAL + espera de bloqueo)."""
    h = home()
    if getattr(_local, "path", None) == h:
        return _local.con
    h.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(h / "cuzoo.db", timeout=15, isolation_level=None)
    _local.path, _local.con = h, con
    if not con.execute("SELECT name FROM sqlite_master WHERE name='items'").fetchone():
        con.executescript("""PRAGMA journal_mode=WAL;
            CREATE TABLE IF NOT EXISTS items(id TEXT PRIMARY KEY, kind TEXT, data TEXT, created INT, updated INT);
            CREATE INDEX IF NOT EXISTS items_kind ON items(kind);
            CREATE TABLE IF NOT EXISTS seq(kind TEXT PRIMARY KEY, n INT);
            CREATE TABLE IF NOT EXISTS audit(n INTEGER PRIMARY KEY AUTOINCREMENT, t INT, actor TEXT, action TEXT, id TEXT, diff TEXT);
            CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT);""")
        _import_legacy(con)
    return con


def close():
    """Cierra la conexión del hilo actual (los hilos de corta vida del servidor la llaman al terminar)."""
    con = getattr(_local, "con", None)
    if con:
        con.close()
        _local.path = _local.con = None


def _import_legacy(con):
    """Primera vez: trae los proyectos del registro Markdown y continúa la numeración de decisiones."""
    reg, dec = PLUGIN / "CORPORATE/PROJECT_REGISTRY/REGISTRY.md", PLUGIN / "CORPORATE/DECISIONS/DECISION_LOG.md"
    t, top = now_ms(), 0
    if reg.exists():
        for line in reg.read_text(encoding="utf-8").splitlines():
            c = [x.strip().strip("`") for x in line.strip().strip("|").split(" | ")]
            if len(c) >= 7 and re.fullmatch(r"PRJ-\d{3}", c[0]):
                div = c[2].upper() if c[2].upper() in DIVS else "CORPORATIVO" if c[2] == "Corporativo" else "PENDIENTE"
                data = {"name": c[1].replace("`", ""), "division": div, "status": c[4] if c[4] in PROJECT_STATUS else "Pending classification",
                        "priority": "Media", "path": "", "notes": c[6]}
                con.execute("INSERT OR IGNORE INTO items VALUES(?,?,?,?,?)", (c[0], "project", json.dumps(data, ensure_ascii=False), t, t))
                top = max(top, int(c[0][4:]))
        con.execute("INSERT OR REPLACE INTO seq VALUES('project',?)", (top,))
    if dec.exists():
        text = dec.read_text(encoding="utf-8")
        found = {}
        for line in text.splitlines():  # DEC-001…006: filas de tabla
            c = [x.strip() for x in line.strip().strip("|").split(" | ")]
            if len(c) >= 7 and re.fullmatch(r"DEC-\d{3}", c[0]):
                found[c[0]] = {"title": c[1][:300], "context": c[3], "decision": f"{c[4]} (estado: {c[5]})", "level": "Corporativo", "by": "CEO", "date": c[6]}
        for m in re.finditer(r"^## (DEC-\d{3}) — (.+?)\n(.*?)(?=^## |\Z)", text, re.S | re.M):  # DEC-007 en adelante: secciones
            d = re.search(r"\*\*Fecha:\*\* (\d{4}-\d\d-\d\d)", m.group(3))
            found[m.group(1)] = {"title": m.group(2).strip()[:300], "context": "", "decision": m.group(3).strip(), "level": "Corporativo", "by": "CEO", "date": d.group(1) if d else None}
        for k, data in found.items():
            con.execute("INSERT OR IGNORE INTO items VALUES(?,?,?,?,?)", (k, "decision", json.dumps(data, ensure_ascii=False), t, t))
        n = max([int(x) for x in re.findall(r"DEC-(\d{3})", text)] or [0])
        con.execute("INSERT OR REPLACE INTO seq VALUES('decision',?)", (n,))


def kind_of(item_id):
    k = PREFIX.get(str(item_id).split("-")[0])
    if not k:
        raise Invalid(f"id desconocido: {item_id}")
    return k


def _row(r):
    return {**json.loads(r[2]), "id": r[0], "kind": r[1], "created": r[3], "updated": r[4]}


def get(item_id, con=None):
    r = (con or db()).execute("SELECT * FROM items WHERE id=?", (item_id,)).fetchone()
    return _row(r) if r else None


def items(kind=None, con=None, **where):
    con = con or db()
    rows = con.execute("SELECT * FROM items WHERE kind=? ORDER BY created, id", (kind,)) if kind else con.execute("SELECT * FROM items ORDER BY created, id")
    out = [_row(r) for r in rows]
    return [i for i in out if all(i.get(k) == v for k, v in where.items())]


def _exists(kind, ref, con):
    return ref in roster() if kind == "employee" else bool(con.execute("SELECT 1 FROM items WHERE id=? AND kind=?", (ref, kind)).fetchone())


def _clean(kind, data, con, partial=False, system=False):
    """Valida y normaliza. Rechaza campos desconocidos, enums inválidos y referencias que no existen."""
    fields, out = SCHEMA[kind]["fields"], {}
    if kind == "run":  # lo escribe solo la cola, con tipos nativos
        return dict(data)
    for k, v in data.items():
        f = fields.get(k)
        if f is None or (f.get("ro") and not system):
            raise Invalid(f"campo no permitido: {k}")
        if v in ("", None, []):
            out[k] = [] if "refs" in f else False if f.get("bool") else None
        elif "enum" in f:
            if v not in f["enum"]:
                raise Invalid(f"{k}: «{v}» no es uno de {', '.join(f['enum'])}")
            out[k] = v
        elif f.get("num"):
            try:
                out[k] = float(v)
            except (TypeError, ValueError):
                raise Invalid(f"{k}: se esperaba un número") from None
        elif f.get("bool"):
            out[k] = v in (True, "true", "1", 1, "si", "sí", "on")
        elif "ref" in f:
            if not _exists(f["ref"], v, con):
                raise Invalid(f"{k}: no existe {v}")
            out[k] = v
        elif "refs" in f:
            v = [x.strip() for x in v.split(",") if x.strip()] if isinstance(v, str) else list(v)
            bad = [x for x in v if not _exists(f["refs"], x, con)]
            if bad:
                raise Invalid(f"{k}: no existe {', '.join(bad)}")
            out[k] = v
        elif f.get("date") or f.get("datetime"):
            try:
                datetime.datetime.fromisoformat(str(v))
            except ValueError:
                raise Invalid(f"{k}: fecha inválida") from None
            out[k] = str(v)
        else:
            out[k] = str(v)[:20000] if f.get("long") else str(v)[:300]
    if kind == "task" and not system and out.get("status") in QUEUE_ONLY:
        raise Invalid("«En ejecución» y «En revisión» los pone la cola al lanzar un agente: usa «Lista» o «Ejecutar ahora»")
    if not partial:
        for k, f in fields.items():
            if out.get(k) in (None, []) and "default" in f:
                out[k] = f["default"]
            if f.get("req") and out.get(k) in (None, ""):
                raise Invalid(f"falta {f.get('label', k)}")
    return out


def _audit(con, actor, action, item_id, diff):
    con.execute("INSERT INTO audit(t,actor,action,id,diff) VALUES(?,?,?,?,?)", (now_ms(), actor, action, item_id, json.dumps(diff, ensure_ascii=False)[:4000]))


def create(kind, data, actor="ceo", system=False):
    if kind not in SCHEMA or (SCHEMA[kind].get("system") and not system):
        raise Invalid(f"tipo no permitido: {kind}")
    con = db()
    clean = _clean(kind, data, con, system=system)
    con.execute("BEGIN IMMEDIATE")
    try:
        n = (con.execute("SELECT n FROM seq WHERE kind=?", (kind,)).fetchone() or (0,))[0] + 1
        con.execute("INSERT OR REPLACE INTO seq VALUES(?,?)", (kind, n))
        item_id, t = f"{SCHEMA[kind]['prefix']}-{n:03d}", now_ms()
        con.execute("INSERT INTO items VALUES(?,?,?,?,?)", (item_id, kind, json.dumps(clean, ensure_ascii=False), t, t))
        if kind != "run":
            _audit(con, actor, "create", item_id, clean)
        con.execute("COMMIT")
    except BaseException:
        con.execute("ROLLBACK")
        raise
    _after(item_id, con)
    return get(item_id, con)


def update(item_id, patch, actor="ceo", system=False):
    con, kind = db(), kind_of(item_id)
    clean = _clean(kind, patch, con, partial=True, system=system)
    con.execute("BEGIN IMMEDIATE")
    try:
        r = con.execute("SELECT data FROM items WHERE id=?", (item_id,)).fetchone()
        if not r:
            raise Invalid(f"no existe {item_id}")
        old = json.loads(r[0])
        if kind == "task" and item_id in (clean.get("deps") or []):
            raise Invalid("una tarea no puede depender de sí misma")
        diff = {k: v for k, v in clean.items() if old.get(k) != v}
        if diff:
            con.execute("UPDATE items SET data=?, updated=? WHERE id=?", (json.dumps({**old, **diff}, ensure_ascii=False), now_ms(), item_id))
            if kind != "run":
                _audit(con, actor, "update", item_id, {k: (str(v)[:300] if isinstance(v, str) else v) for k, v in diff.items()})
        con.execute("COMMIT")
    except BaseException:
        con.execute("ROLLBACK")
        raise
    _after(item_id, con)
    return get(item_id, con)


def delete(item_id, actor="ceo"):
    con, kind = db(), kind_of(item_id)
    if SCHEMA[kind].get("system"):
        raise Invalid("no se puede borrar")
    used = [i["id"] for i in items(con=con) if item_id in json.dumps([v for k, v in i.items() if k not in ("id", "result", "feedback", "notes", "description", "detail")])]
    if used:
        raise Invalid(f"{item_id} está en uso por {', '.join(used[:5])}")
    con.execute("DELETE FROM items WHERE id=?", (item_id,))
    _audit(con, actor, "delete", item_id, {})


def _after(item_id, con):
    """Regla de gobierno: una tarea lista que requiere aprobación genera su solicitud en la bandeja del CEO."""
    t = get(item_id, con)
    if t and t["kind"] == "task" and t.get("status") == "ready" and t.get("needs_approval") and not t.get("approved"):
        if not any(a.get("ref") == item_id and a["status"] == "pending" for a in items("approval", con)):
            create("approval", {"title": f"Ejecutar {item_id}: {t['title']}"[:300], "about": "task", "ref": item_id,
                                "detail": t.get("description") or ""}, actor="sistema")


def decide(approval_id, approve, note="", actor="ceo"):
    """Aprueba o rechaza. Aplica el efecto y deja la decisión en el Decision Log."""
    a = get(approval_id)
    if not a or a["kind"] != "approval" or a["status"] != "pending":
        raise Invalid("la aprobación no existe o ya fue decidida")
    update(approval_id, {"status": "approved" if approve else "rejected", "note": note}, actor)
    if a.get("ref"):
        if a["about"] == "task" and get(a["ref"]):
            update(a["ref"], {"approved": True} if approve else {"status": "cancelled"}, actor, system=True)
        elif a["about"] == "plan":
            for t in items("task", plan=a["ref"], status="proposed"):
                update(t["id"], {"status": "ready" if approve else "cancelled"}, actor, system=True)
    create("decision", {"title": f"{'Aprobado' if approve else 'Rechazado'}: {a['title']}"[:300], "context": a.get("detail") or "",
                        "decision": note or ("Aprobado" if approve else "Rechazado"), "level": "Corporativo", "by": "CEO",
                        "date": datetime.date.today().isoformat()}, actor)
    return get(approval_id)


def settings():
    r = db().execute("SELECT v FROM kv WHERE k='settings'").fetchone()
    return {**DEFAULT_SETTINGS, **(json.loads(r[0]) if r else {})}


def set_settings(patch, actor="ceo"):
    cur = settings()
    for k, v in patch.items():
        if k not in DEFAULT_SETTINGS:
            raise Invalid(f"ajuste desconocido: {k}")
        d = DEFAULT_SETTINGS[k]
        try:
            cur[k] = (v in (True, "true", "1", 1, "on")) if isinstance(d, bool) else type(d)(v)
        except (TypeError, ValueError):
            raise Invalid(f"{k}: valor inválido") from None
    if not (1 <= cur["max_parallel"] <= 8 and cur["daily_budget_usd"] >= 0 and 1 <= cur["max_attempts"] <= 5 and 1 <= cur["task_timeout_min"] <= 180):
        raise Invalid("ajustes fuera de rango")
    con = db()
    con.execute("INSERT OR REPLACE INTO kv VALUES('settings',?)", (json.dumps(cur),))
    _audit(con, actor, "settings", "settings", patch)
    return cur


def _day_start(days=1):
    d = datetime.datetime.combine(datetime.date.today() - datetime.timedelta(days=days - 1), datetime.time.min)
    return int(d.timestamp() * 1000)


def spend(since_ms):
    return round(sum(r.get("cost") or 0 for r in items("run") if (r.get("started") or 0) >= since_ms), 4)


def runnable(tasks=None, projects=None):
    """Tareas que la cola puede iniciar: listas, con responsable, dependencias terminadas, aprobadas si hace falta."""
    tasks = tasks if tasks is not None else items("task")
    by = {t["id"]: t for t in tasks}
    proj = {p["id"]: p for p in (projects if projects is not None else items("project"))}
    order = {p: i for i, p in enumerate(reversed(PRIO))}
    ok = [t for t in tasks if t["status"] == "ready" and t.get("owner")
          and all(by.get(d, {}).get("status") == "done" for d in t.get("deps") or [])
          and (not t.get("needs_approval") or t.get("approved"))
          and proj.get(t["project"], {}).get("status") not in PROJECT_STOPPED]
    return sorted(ok, key=lambda t: (order.get(t.get("priority"), 9), t["created"]))


def alerts():
    today, out = datetime.date.today().isoformat(), []
    tasks, s = items("task"), settings()
    by = {t["id"]: t for t in tasks}
    for a in items("approval", status="pending"):
        out.append({"level": "action", "id": a["id"], "text": f"Aprobación pendiente: {a['title']}"})
    for t in tasks:
        if t["status"] == "blocked":
            out.append({"level": "bad", "id": t["id"], "text": f"{t['id']} bloqueada: {t.get('blocked_reason') or 'sin motivo registrado'}"})
        elif t["status"] == "ready" and not t.get("owner"):
            out.append({"level": "warn", "id": t["id"], "text": f"{t['id']} está lista pero no tiene responsable"})
        elif t["status"] in ("ready", "backlog") and any(by.get(d, {}).get("status") in ("cancelled", "blocked") for d in t.get("deps") or []):
            out.append({"level": "warn", "id": t["id"], "text": f"{t['id']} depende de una tarea bloqueada o cancelada"})
        if t.get("due") and t["due"] < today and t["status"] not in ("done", "cancelled"):
            out.append({"level": "warn", "id": t["id"], "text": f"{t['id']} venció el {t['due']}"})
    for p in items("project"):
        if p.get("due") and p["due"] < today and p["status"] not in ("Released", "Maintenance", "Cancelled", "Archived"):
            out.append({"level": "warn", "id": p["id"], "text": f"{p['id']} {p['name']} venció el {p['due']}"})
    for r in items("risk", status="Abierto"):
        if r.get("probability") == "Alta" and r.get("impact") == "Alta":
            out.append({"level": "bad", "id": r["id"], "text": f"Riesgo alto abierto: {r['title']}"})
    spent = spend(_day_start())
    if s["daily_budget_usd"] and spent >= s["daily_budget_usd"]:
        out.append({"level": "warn", "id": "settings", "text": f"Límite de gasto diario alcanzado ({spent:.2f} de {s['daily_budget_usd']:.2f} USD): la cola no inicia tareas nuevas"})
    return out


def report(days=1):
    """Reporte derivado solo de registros reales. Sin registros, los totales son cero."""
    since, tasks, runs = _day_start(days), items("task"), items("run")
    recent = [r for r in runs if (r.get("started") or 0) >= since]
    since_date = datetime.date.fromtimestamp(since / 1000).isoformat()
    fin = [f for f in items("finance") if f.get("date", "") >= since_date]
    money = {}
    for f in fin:
        m = money.setdefault(f.get("currency") or "USD", {"income": 0.0, "expense": 0.0})
        m["income" if f["flow"] == "Ingreso" else "expense"] += f.get("amount") or 0
    per = {}
    for r in runs:
        e = per.setdefault(r.get("employee"), {"runs": 0, "ok": 0, "cost": 0.0, "ms": 0, "reviews": 0})
        e["runs"] += 1
        e["ok"] += bool(r.get("ok"))
        e["cost"] = round(e["cost"] + (r.get("cost") or 0), 4)
        e["ms"] += max(0, (r.get("ended") or 0) - (r.get("started") or 0))
        e["reviews"] += r.get("phase") == "review"
    for t in tasks:
        if t.get("owner"):
            e = per.setdefault(t["owner"], {"runs": 0, "ok": 0, "cost": 0.0, "ms": 0, "reviews": 0})
            e["open"] = e.get("open", 0) + (t["status"] not in ("done", "cancelled"))
            e["done"] = e.get("done", 0) + (t["status"] == "done")
    con = db()
    return {
        "days": days, "since": since,
        "tasks": {s: sum(t["status"] == s for t in tasks) for s in TASK_STATUS},
        "done": [{"id": t["id"], "title": t["title"], "owner": t.get("owner")} for t in tasks if t["status"] == "done" and t["updated"] >= since],
        "blocked": [{"id": t["id"], "title": t["title"], "reason": t.get("blocked_reason")} for t in tasks if t["status"] == "blocked"],
        "projects": {s: n for s in PROJECT_STATUS if (n := sum(p["status"] == s for p in items("project")))},
        "runs": {"count": len(recent), "ok": sum(bool(r.get("ok")) for r in recent), "cost": round(sum(r.get("cost") or 0 for r in recent), 4)},
        "finance": money, "employees": per,
        "audit": [dict(zip(("n", "t", "actor", "action", "id", "diff"), r)) for r in con.execute("SELECT * FROM audit WHERE t>=? ORDER BY n DESC LIMIT 200", (since,))],
    }


def export_csv(kind):
    """CSV de una entidad. Las celdas que empiezan por = + - @ se neutralizan (inyección de fórmulas en hojas de cálculo)."""
    if kind not in SCHEMA:
        raise Invalid(f"tipo desconocido: {kind}")
    cols = ["id", *[k for k in SCHEMA[kind]["fields"] if k != "output"]]
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(cols)
    for i in items(kind):
        row = [", ".join(v) if isinstance(v := i.get(c), list) else "" if v is None else str(v) for c in cols]
        w.writerow(["'" + x if x[:1] in "=+-@" else x for x in row])
    return buf.getvalue()


def public_schema():
    return {k: {**{x: v[x] for x in ("prefix", "label", "title", "cols")}, "system": bool(v.get("system")), "fields": v["fields"]} for k, v in SCHEMA.items()}


def state():
    allitems = items()
    by = {}
    for i in allitems:
        if i["kind"] == "run":
            i = {k: v for k, v in i.items() if k != "output"}
        by.setdefault(i["kind"], []).append(i)
    by["run"] = by.get("run", [])[-200:]
    return {"items": {k: by.get(k, []) for k in SCHEMA}, "settings": settings(), "alerts": alerts(), "spentToday": spend(_day_start()),
            "runnable": [t["id"] for t in runnable(by.get("task", []), by.get("project", []))]}


def main(argv):
    if not argv:
        print(__doc__)
        return 0
    cmd, args = argv[0], argv[1:]
    if os.environ.get("CUZOO_RUNNER") and cmd in ("add", "set", "decide"):
        # Gobierno: un agente lanzado por la cola no aprueba, no cierra su tarea ni cambia registros. Es una barrera, no un sandbox.
        print("error: los agentes de la cola solo pueden consultar; los cambios los hace el CEO o la propia cola", file=sys.stderr)
        return 1
    kv = dict(a.split("=", 1) for a in args if "=" in a)
    pos = [a for a in args if "=" not in a]
    try:
        if cmd == "list":
            for i in items(pos[0], **kv):
                print(i["id"], "·", i.get(SCHEMA[i["kind"]]["title"]) or "", "·", i.get("status", ""))
        elif cmd == "get":
            print(json.dumps(get(pos[0]), ensure_ascii=False, indent=1))
        elif cmd == "add":
            print(create(pos[0], kv, actor="cli")["id"])
        elif cmd == "set":
            update(pos[0], kv, actor="cli")
            print("ok")
        elif cmd == "decide":
            decide(pos[0], pos[1].lower() in ("si", "sí", "yes", "y"), pos[2] if len(pos) > 2 else "", actor="cli")
            print("ok")
        elif cmd == "report":
            print(json.dumps(report(int(pos[0]) if pos else 1), ensure_ascii=False, indent=1))
        elif cmd == "alerts":
            for a in alerts():
                print(a["level"], "·", a["text"])
        else:
            print(__doc__)
            return 2
    except (Invalid, IndexError) as e:
        print("error:", e, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
