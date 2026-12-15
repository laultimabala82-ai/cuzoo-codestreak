---
disable-model-invocation: true
description: Generar un reporte factual (corporativo, de división o de proyecto)
argument-hint: <corporate | hepha | crew | entertainment | PRJ-###>
---

Genera el reporte pedido con la estructura de la Parte 14.

- Datos vivos: `python3 <raíz del plugin>/tools/core.py report <días>`, `alerts` y `list <project|task|decision|client|finance|goal|risk>` (proyectos, tareas, decisiones, finanzas, rendimiento). Los `.md` de registro del workspace son historial.
- `corporate`: usa 14.2 (A a L) con el núcleo más los documentos del workspace: `STRATEGY.md`, `SKILL_LIBRARY/LIBRARY.md`, Laboratorio y Academia.
- División: estado, proyectos activos, avance por departamento, hitos, riesgos, hallazgos de consultores, decisiones requeridas, dependencias.
- Proyecto: estado, hitos, tareas, riesgos (4.12), presupuesto, bloqueos.

Reglas: solo hechos verificables en los archivos; estados de 4.11.3 para componentes de CUZOO; "Sin datos" cuando no haya datos; nunca presentes lo planeado como completado ni escondas problemas. Corre `python3 "<raíz del plugin>/tools/validate.py"` para el estado de los perfiles. Guarda el reporte en `CORPORATE/REPORTS/` del workspace solo si el CEO lo pide.

Alcance: $ARGUMENTS
