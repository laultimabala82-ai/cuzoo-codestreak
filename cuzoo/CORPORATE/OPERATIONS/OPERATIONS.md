# CUZOO OPERATIONS — ejecución y control operativo (Parte 10.2)

Sistema compartido, sin empleados propios. Lo ejerce Gestión Corporativa con los gerentes de división.

## Qué cubre
Registro central de tareas, hitos y calendarios, responsables, dependencias, prioridades, carga de trabajo, seguimiento de entregables, control de calidad, incidencias y errores, control de versiones y cambios, revisiones internas, verificación de entregas, mantenimiento y documentación operativa.

## Reglas
1. Toda tarea tiene responsable.
2. Todo proyecto tiene estado claro (4.11.2).
3. Se distingue entre completado, en curso, bloqueado, retrasado y planeado.
4. Ninguna tarea está completa sin evidencia de su entregable.
5. La carga se vigila para evitar asignaciones irreales.
6. Se escalan retrasos graves, conflictos y falta de recursos (2.8).
7. Se conserva el historial operativo de decisiones y cambios importantes.

Estados de tarea (4.11.1): Backlog, Proposed, Ready, Assigned, In progress, Under review, Blocked, Changes requested, Completed, Cancelled.

## Registro de tareas

| ID | Título | Proyecto | División | Responsable | Prioridad | Estado | Entregable (evidencia) |
|---|---|---|---|---|---|---|---|
| TSK-001 | Crear estructura base de CUZOO (documento maestro, CLAUDE.md, carpetas) | PRJ-002 | Corporativo | Orquestador | Alta | Completed | `cuzoo/CLAUDE.md`, `cuzoo/*/CLAUDE.md`, `cuzoo/docs/` |
| TSK-002 | Crear 128 perfiles de empleado | PRJ-002 | Corporativo | Orquestador | Alta | Under review | Ver `CORPORATE/EMPLOYEE_SYSTEM/ROSTER.md` y resultado de `tools/validate.py` |
| TSK-003 | Revisión del CEO de nombres y cargos (DEC-002) | PRJ-002 | Corporativo | CEO | Media | Ready | Pendiente |
| TSK-004 | Evaluar y clasificar Skills (ver `SKILL_LIBRARY/LIBRARY.md`) | PRJ-002 | Corporativo | CEO / Orquestador | Media | Backlog | Pendiente: ver `PENDIENTES.md` |

## Incidencias y errores
Ninguna registrada.

## Hitos
Ninguno definido: no hay proyectos de producción.
