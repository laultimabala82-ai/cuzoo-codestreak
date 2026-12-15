---
disable-model-invocation: true
description: Actualizar el State File al cerrar una sesión
---

Actualiza `CORPORATE/STATE_FILE.md` del workspace según la Parte 12.3, con datos reales y solo de lo que verificaste.

1. Corre `python3 "<raíz del plugin>/tools/validate.py"` y anota los conteos.
2. Lee el estado vivo del núcleo (`python3 <raíz del plugin>/tools/core.py report 7` y `alerts`) y `PENDIENTES.md` del workspace.
3. Reescribe el State File: avance de la plantilla, IDs asignados, decisiones abiertas, resumen del registro de proyectos, fecha del último reporte, elementos aprobados, bloqueados y próximos pasos.
4. Di si el cambio quedó guardado en disco. Si la carpeta es un repositorio git, indica si falta hacer commit y push; no afirmes persistencia que no verificaste.

$ARGUMENTS
