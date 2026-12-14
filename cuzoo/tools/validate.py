#!/usr/bin/env python3
"""Validación de CUZOO (Parte 13, fase 10).

Uso: python3 tools/validate.py [--write]
--write actualiza la columna "Perfil" de ROSTER.md: "Completo" solo si el perfil pasa todas las
comprobaciones, "Parcial" si el archivo existe pero falla, "No creado" si no existe.
Código de salida 1 si algo falla.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ROSTER = ROOT / "CORPORATE/EMPLOYEE_SYSTEM/ROSTER.md"
EXPECTED = {
    "HEPHA": {"Creativity": 10, "Programming": 10, "Marketing": 15, "Customer Service": 5,
              "Graphic Design": 10, "Consultants": 2, "Management": 1},
    "CREW": {"Music Production": 4, "Creativity": 10, "Marketing": 10, "Programming": 10,
             "Graphic Design": 10, "Consultants": 2, "Management": 1},
    "ENTERTAINMENT": {"Programming": 7, "Marketing": 5, "Ideas and Creativity": 7,
                      "Graphic Design": 6, "Consultants": 2, "Management": 1},
}
PREFIX = {"HEPHA": "HP", "CREW": "CR", "ENTERTAINMENT": "EN"}
HEADINGS = ["Identificación", "Especialización", "Responsabilidades", "Experiencia y nivel",
            "Fortalezas y limitaciones", "Personalidad y estilo de trabajo",
            "Toma de decisiones y colaboración", "Herramientas, tecnologías y Skills",
            "Asignaciones e historial", "Formación y desarrollo"]
ROW = re.compile(r"^\| ([A-Z]{2}-\d{3}) \| (.+?) \| (\w+) \| (.+?) \| (.+?) \| (.+?) \| (.+?) \|$")

errors = []
rows = []
for line in ROSTER.read_text(encoding="utf-8").splitlines():
    m = ROW.match(line)
    if m:
        rows.append(dict(zip(("id", "name", "div", "dept", "role", "reports", "status"), m.groups())))

# Estructura del roster
if len(rows) != 128:
    errors.append(f"roster: {len(rows)} filas, se esperaban 128")
ids = [r["id"] for r in rows]
names = [r["name"] for r in rows]
for label, values in (("ID", ids), ("nombre", names)):
    dup = sorted({v for v in values if values.count(v) > 1})
    if dup:
        errors.append(f"roster: {label} duplicado: {dup}")
for div, depts in EXPECTED.items():
    div_rows = [r for r in rows if r["div"] == div]
    if len(div_rows) != sum(depts.values()):
        errors.append(f"{div}: {len(div_rows)} empleados, se esperaban {sum(depts.values())}")
    for dept, n in depts.items():
        got = sum(1 for r in div_rows if r["dept"] == dept)
        if got != n:
            errors.append(f"{div}/{dept}: {got} empleados, se esperaban {n}")
    expected_ids = {f"{PREFIX[div]}-{i:03d}" for i in range(1, sum(depts.values()) + 1)}
    if {r["id"] for r in div_rows} != expected_ids:
        errors.append(f"{div}: los IDs no cubren {PREFIX[div]}-001..{PREFIX[div]}-{len(expected_ids):03d}")
for r in rows:
    target = r["reports"].split()[0]
    if target != "CEO" and target not in ids:
        errors.append(f"{r['id']}: 'Reporta a' apunta a un ID inexistente: {target}")

# Perfiles
personalities = {}
state = {}
for r in rows:
    path = ROOT / r["div"] / "EMPLOYEES" / f"{r['id']}.md"
    if not path.exists():
        state[r["id"]] = "No creado"
        errors.append(f"{r['id']}: falta el perfil {path.relative_to(ROOT)}")
        continue
    text = path.read_text(encoding="utf-8")
    problems = []
    if text.splitlines()[0].strip() != f"# {r['id']} · {r['name']}":
        problems.append("H1 no coincide con el roster")
    if "**Estado del perfil:** Completo" not in text:
        problems.append("falta la línea de estado 'Completo'")
    for h in HEADINGS:
        if f"\n## {h}\n" not in text:
            problems.append(f"falta el encabezado '{h}'")
    section = re.search(r"## Personalidad y estilo de trabajo\n(.*?)(?=\n## |\Z)", text, re.S)
    if section:
        key = " ".join(section.group(1).lower().split())
        if len(key) < 80:
            problems.append("personalidad demasiado corta")
        personalities.setdefault(key, []).append(r["id"])
    state[r["id"]] = "Parcial" if problems else "Completo"
    errors.extend(f"{r['id']}: {p}" for p in problems)
for key, who in personalities.items():
    if len(who) > 1:
        errors.append(f"personalidad idéntica en {who}")
for div in EXPECTED:
    for f in (ROOT / div / "EMPLOYEES").glob("*.md") if (ROOT / div / "EMPLOYEES").exists() else []:
        if f.stem not in ids:
            errors.append(f"{div}/EMPLOYEES/{f.name}: no está en el roster")

# Resumen
for div, depts in EXPECTED.items():
    done = sum(1 for r in rows if r["div"] == div and state.get(r["id"]) == "Completo")
    print(f"{div}: {done}/{sum(depts.values())} perfiles completos")
print(f"TOTAL: {sum(v == 'Completo' for v in state.values())}/128 perfiles completos")

if "--write" in sys.argv:
    out = []
    for line in ROSTER.read_text(encoding="utf-8").splitlines():
        m = ROW.match(line)
        if m:
            line = line[: line.rindex("|", 0, len(line) - 1)] + f"| {state[m.group(1)]} |"
        out.append(line)
    ROSTER.write_text("\n".join(out) + "\n", encoding="utf-8")
    print("ROSTER.md actualizado")

if errors:
    print(f"\n{len(errors)} problema(s):")
    print("\n".join(f"  - {e}" for e in errors[:60]))
    sys.exit(1)
print("OK: todas las comprobaciones pasaron")
