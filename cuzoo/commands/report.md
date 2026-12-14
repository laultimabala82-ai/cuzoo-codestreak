---
description: Generar un reporte factual (corporativo, de división o de proyecto)
argument-hint: <corporate | hepha | crew | entertainment | PRJ-###>
---
Rutas: **raíz del plugin** = `CUZOO plugin root` (hook de sesión). **Workspace** = `./CUZOO` si existe, o el directorio actual si contiene `CORPORATE/`; si no hay, indica ejecutar `/cuzoo:init`.

Genera el reporte pedido con la estructura de la Parte 14.

- `corporate`: usa 14.2 (A a L) y lee los registros reales del workspace: roster, `REGISTRY.md`, Decision Log, `OPERATIONS.md`, `BUSINESS.md`, `STRATEGY.md`, `SKILL_LIBRARY/LIBRARY.md`, Laboratorio y Academia.
- División: estado, proyectos activos, avance por departamento, hitos, riesgos, hallazgos de consultores, decisiones requeridas, dependencias.
- Proyecto: estado, hitos, tareas, riesgos (4.12), presupuesto, bloqueos.

Reglas: solo hechos verificables en los archivos; estados de 4.11.3 para componentes de CUZOO; "Sin datos" cuando no haya datos; nunca presentes lo planeado como completado ni escondas problemas. Corre `python3 "<raíz del plugin>/tools/validate.py"` para el estado de los perfiles. Guarda el reporte en `CORPORATE/REPORTS/` del workspace solo si el CEO lo pide.

Alcance: $ARGUMENTS
