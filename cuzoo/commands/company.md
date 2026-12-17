---
disable-model-invocation: true
description: Operar CUZOO como empresa completa sobre un encargo (gerente, equipo, consultores, informe)
argument-hint: <encargo>
---
Pipeline con empleados reales; cada subagente se muestra con su nombre en vivo. Modo mínimo responsable (LIGHT/STANDARD/FULL, 4.13); dilo.
1. Clasifica la división (doc.py 9.3.1 solo si dudas). Registra o reutiliza el proyecto en el núcleo (`python3 <raíz del plugin>/tools/core.py list project` / `add project name="…" division=… manager=<gerente> status="In development"`).
2. Gerente de división (HP-001 / CR-001 / EN-001) como subagente: plan en ≤150 palabras con qué roles faltan.
3. Elige ejecutores con `tools/who.py`; crea su tarea en el núcleo (`add task … owner=<ID> status=backlog`) y lánzalos en paralelo (tú los lanzas: los subagentes no crean subagentes).
4. En STANDARD/FULL: el consultor que corresponda revisa (HP-002/003, CR-002/003, EN-002/003) pasando rutas, no textos.
5. Informe final: resultado primero, quién hizo qué (nombres), dictamen, riesgos, decisiones para el CEO. Cierra en el núcleo cada tarea con evidencia (`set TSK-### status=done evidence="…"`) o como `blocked`, y registra el dictamen relevante con `add decision`. Solo lo que ocurrió.

Encargo: $ARGUMENTS
