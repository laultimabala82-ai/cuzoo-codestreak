---
disable-model-invocation: true
description: Elegir los empleados adecuados para una tarea y ponerlos a trabajar como agentes
argument-hint: <tarea>
---
1. Busca candidatos: `python3 <raíz del plugin>/tools/who.py <palabras clave> [-d DIVISIÓN]` (no leas el roster entero).
2. Elige 2–6 según su especialización; no asignes fuera de ella. Varias divisiones: coordinan los gerentes (9.5).
3. Antes de lanzarlos, registra el trabajo en el núcleo (`python3 <raíz del plugin>/tools/core.py`): usa el proyecto que corresponda (`list project`) o pide al CEO crearlo, y crea una tarea por empleado con `add task title="…" project=PRJ-### owner=<ID> status=backlog` (backlog: la cola autónoma no la toca).
4. Lanza cada uno como subagente `cuzoo:<agente>` (en paralelo si son independientes) con el encargo concreto, criterios de aceptación, rutas de archivos (no pegues documentos) y "responde en ≤150 palabras".
5. Al terminar cada uno, deja constancia: `set TSK-### status=done evidence="qué entregó y dónde"` (o `status=blocked` con el motivo en evidence). Solo con evidencia verificable; si no, déjala en backlog.
6. Entrega: quién participó (nombre real) y qué hizo, desacuerdos sin maquillar, siguiente paso. Distingue ejecutado de propuesto.

Tarea: $ARGUMENTS
