#!/usr/bin/env python3
"""¿Quién sirve para X? Busca empleados por palabras clave (ES o EN) sin que el modelo lea el roster.

Uso: who.py <palabras...> [-d HEPHA|CREW|ENTERTAINMENT] [-n 6]
Salida: una línea por empleado: ID · nombre · cargo · división · agente — especialidad. ~25 tokens por línea.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

ROSTER = Path(__file__).resolve().parent.parent / "data" / "roster.json"
SYN = {  # español -> términos en inglés que usan los cargos
    "diseno": "design designer", "marca": "brand identity", "logo": "brand identity", "sitio": "web frontend",
    "web": "web frontend", "app": "mobile frontend", "movil": "mobile", "juego": "game", "videojuego": "game",
    "musica": "music audio composer", "audio": "audio sound", "sonido": "sound audio", "cliente": "client customer account",
    "prueba": "test qa", "pruebas": "test qa", "seguridad": "security", "datos": "data analytics", "analisis": "analyst analytics",
    "mercado": "market research", "ventas": "sales", "contenido": "content copy", "texto": "copy writer", "ilustracion": "illustrator",
    "narrativa": "narrative story", "historia": "narrative story", "nivel": "level", "arte": "art", "interfaz": "ui interface",
    "usuario": "ux user", "arquitectura": "architect architecture", "backend": "backend api", "automatizacion": "automation bots",
    "precio": "pricing", "precios": "pricing", "estrategia": "strategy strategist", "producto": "product", "idea": "innovation concept",
    "accesibilidad": "accessibility", "rendimiento": "performance optimization", "ia": "ai", "video": "motion video",
}


def norm(text):
    return unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()


def words(text):
    return [w for w in re.findall(r"[a-z0-9]+", norm(text)) if len(w) >= 3 or w == "ia"]


def stem(w):
    return w[:5]


def search(query, division=None, n=6):
    terms = set()
    for w in words(query):
        terms.add(stem(w))
        terms.update(stem(s) for s in SYN.get(w, "").split())
    scored = []
    for e in json.loads(ROSTER.read_text(encoding="utf-8")):
        if division and e["division"].upper() != division.upper():
            continue
        role, spec, dept = {stem(w) for w in words(e["role"])}, {stem(w) for w in words(e["spec"])}, {stem(w) for w in words(e["dept"])}
        score = 3 * len(terms & role) + 2 * len(terms & spec) + len(terms & dept)
        if score:
            scored.append((-score, e["id"], e))
    return [e for _, _, e in sorted(scored)[:n]]


def main(argv):
    division, n, query = None, 6, []
    it = iter(argv)
    for a in it:
        if a == "-d":
            division = next(it, None)
        elif a == "-n":
            n = int(next(it, 6))
        else:
            query.append(a)
    found = search(" ".join(query), division, n)
    for e in found:
        print(f"{e['id']} · {e['name']} · {e['role']} · {e['division']} · {e['agent']} — {e['spec'][:90]}")
    if not found:
        print("Sin coincidencias: prueba otras palabras o sin -d.")


if __name__ == "__main__":
    main(sys.argv[1:])
