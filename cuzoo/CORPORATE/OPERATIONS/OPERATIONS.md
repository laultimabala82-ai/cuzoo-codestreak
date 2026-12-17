# CUZOO OPERATIONS — ejecución y control operativo (Parte 10.2)

> **Desde v2 las tareas viven en el núcleo** (`python3 tools/core.py list task`, o el Tablero de CUZOO OFFICE). Las tablas de este archivo son históricas.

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
| TSK-002 | Crear 128 perfiles de empleado | PRJ-002 | Corporativo | Orquestador | Alta | Completed | `python3 tools/validate.py`: 128/128 completos |
| TSK-003 | Revisión del CEO de nombres y cargos (DEC-002) | PRJ-002 | Corporativo | CEO | Media | Ready | Pendiente |
| TSK-004 | Evaluar y clasificar Skills (ver `SKILL_LIBRARY/LIBRARY.md`) | PRJ-002 | Corporativo | CEO / Orquestador | Media | Backlog | Pendiente: ver `PENDIENTES.md` |
| TSK-005 | Probar el plugin instalado: `/cuzoo:*` y agentes | PRJ-002 | Corporativo | CEO | Alta | Under review | Probado en el CLI de la nube (agente HP-002, `/cuzoo:init`, `/cuzoo:team`); falta la prueba en el equipo del CEO (DEC-006) |
| TSK-006 | Clasificar PRJ-001 (`cuzoo-codestreak`) | PRJ-001 | Corporativo | CEO | Media | Ready | Pendiente |

## Incidencias y errores
Ninguna registrada.

## Hitos
Ninguno definido: no hay proyectos de producción.
