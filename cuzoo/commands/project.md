---
disable-model-invocation: true
description: Registrar y clasificar un proyecto nuevo y proponer su plan inicial
argument-hint: <descripción del proyecto>
---

Aplica la Parte 9.3 al proyecto descrito abajo.

1. Clasifica con 9.3.1: HEPHA, CREW, ENTERTAINMENT, Corporativo o Pendiente de clasificación. Una sola división primaria; indica las de apoyo. Si falta información esencial, haz **una** pregunta corta y espera.
2. Elige el modo (4.13): LIGHT, STANDARD o FULL, y dilo.
3. Regístralo en el núcleo: `python3 <raíz del plugin>/tools/core.py add project name="…" division=… status=… manager=<ID del gerente>` (devuelve el PRJ-###). Solo los campos conocidos; no inventes el resto.
4. Propón (no ejecutes) los departamentos necesarios, las primeras tareas (se crean con `core.py add task …` o con «Planificar» en la Office, y el CEO las aprueba), y si requiere presupuesto (BUSINESS), consultores o aprobación del CEO.
5. Si la decisión es significativa, regístrala: `core.py add decision title="…" decision="…"`.
6. Informa qué quedó registrado (ejecutado) y qué solo propuesto.

No empieces producción sustancial antes de que el CEO confirme.

Proyecto: $ARGUMENTS
