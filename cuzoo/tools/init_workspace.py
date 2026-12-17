#!/usr/bin/env python3
"""Crea el workspace de CUZOO (el estado vivo de la empresa) copiando las plantillas del plugin.

El plugin se reemplaza al actualizarse; el estado (registro de proyectos, decisiones, tareas, finanzas)
debe vivir en una carpeta del usuario. Nunca sobrescribe archivos existentes.
Uso: python3 tools/init_workspace.py [DESTINO]    (por omisión ./CUZOO)
"""
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
COPY = ["CORPORATE", "LABORATORY", "ACADEMY", "SKILL_LIBRARY", "SHARED_RESOURCES", "PENDIENTES.md"]


def init(dest):
    created = skipped = 0
    for name in COPY:
        src = ROOT / name
        for f in [src] if src.is_file() else sorted(p for p in src.rglob("*") if p.is_file()):
            target = dest / f.relative_to(ROOT)
            if target.exists():
                skipped += 1
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(f, target)
            created += 1
    return created, skipped


if __name__ == "__main__":
    dest = Path(sys.argv[1] if len(sys.argv) > 1 else "CUZOO")
    c, s = init(dest)
    print(f"{c} archivos creados, {s} ya existían (no se sobrescribieron) en {dest}")
