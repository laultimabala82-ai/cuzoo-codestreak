---
disable-model-invocation: true
description: Gestionar la empresa desde el chat: proyectos, tareas, aprobaciones, clientes, finanzas, reportes
argument-hint: <qué quieres hacer, p. ej. "crea una tarea para HP-014 en PRJ-003">
---
Usa el núcleo de CUZOO con `python3 <raíz del plugin>/tools/core.py` (única fuente de verdad; valida y audita cada cambio):
- `list <tipo> [campo=valor]` · `get <ID>` · `add <tipo> campo=valor …` · `set <ID> campo=valor …` · `decide <APR-###> si|no ["nota"]` · `report [días]` · `alerts`
- Tipos: project, task, approval, decision, client, finance, goal, risk, meeting. Estados de tarea: proposed, backlog, ready, running, review, done, blocked, cancelled.
- Una tarea `ready` con responsable la ejecuta la cola autónoma si el piloto está encendido (se enciende en la Office, pestaña Bandeja). No la ejecutes tú por tu cuenta.
Haz solo lo pedido, confirma con el ID devuelto y no inventes datos (clientes, importes, fechas) que el CEO no haya dado. `decide` solo cuando el CEO lo diga expresamente.

Petición: $ARGUMENTS
