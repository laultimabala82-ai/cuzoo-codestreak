#!/usr/bin/env python3
"""Lee solo las secciones necesarias del documento maestro (86 KB, ~21k tokens) en vez del archivo entero.

Uso: doc.py 4.13 2.6      secciones por número (con sus subsecciones de 3er nivel)
     doc.py P4            la Parte 4 completa
     doc.py --list        esquema compacto (número y título)
"""
import re
import sys
from pathlib import Path

DOC = Path(__file__).resolve().parent.parent / "docs" / "CUZOO_MASTER_PROMPT.md"
HEAD = re.compile(r"^(?:PART (\d+) — (.+)|(\d+\.\d+(?:\.\d+)?) (\S.{2,80}))$")


def outline(lines):
    """[(clave, título, línea_inicial)] en orden. Las claves son 'P4' para partes y '4.13' para secciones."""
    out = []
    for i, line in enumerate(lines):
        m = HEAD.match(line)
        if m:
            out.append((f"P{m.group(1)}", m.group(2), i) if m.group(1) else (m.group(3), m.group(4), i))
    return out


def extract(key, lines, heads):
    for idx, (k, _, start) in enumerate(heads):
        if k == key:
            # una parte llega hasta la siguiente parte; una sección, hasta el siguiente encabezado de su nivel o superior
            level = 0 if k.startswith("P") else k.count(".") + 1
            end = len(lines)
            for k2, _, s2 in heads[idx + 1:]:
                lvl2 = 0 if k2.startswith("P") else k2.count(".") + 1
                if lvl2 <= level or (level == 0 and lvl2 == 0):
                    end = s2
                    break
            while end > start and (not lines[end - 1].strip() or set(lines[end - 1]) <= {"="}):
                end -= 1
            return "\n".join(lines[start:end])
    return None


def main(argv):
    lines = DOC.read_text(encoding="utf-8").splitlines()
    heads = outline(lines)
    if not argv or argv == ["--list"]:
        print("\n".join(f"{k} {t[:60]}" for k, t, _ in heads))
        return
    for key in argv:
        text = extract(key.upper() if key[:1].lower() == "p" else key, lines, heads)
        print(text if text else f"Sección {key} no encontrada (usa --list).")


if __name__ == "__main__":
    main(sys.argv[1:])
