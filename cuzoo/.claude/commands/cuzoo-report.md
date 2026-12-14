---
description: Generar un reporte factual (corporativo, de división o de proyecto)
argument-hint: <corporate | hepha | crew | entertainment | PRJ-###>
---
Genera el reporte pedido con la estructura de la Parte 14.

- `corporate`: usa 14.2 (A a L) como base y lee los registros reales: roster, `REGISTRY.md`, Decision Log, `OPERATIONS.md`, `BUSINESS.md`, `STRATEGY.md`, `LIBRARY.md`, Laboratorio y Academia.
- División: estado, proyectos activos, avance por departamento, hitos, riesgos, hallazgos de consultores, decisiones requeridas, dependencias.
- Proyecto: estado, hitos, tareas, riesgos (4.12), presupuesto, bloqueos.

Reglas: solo hechos verificables en los archivos; estados de 4.11.3 para componentes de CUZOO; "Sin datos" cuando no haya datos; nunca presentes lo planeado como completado ni escondas problemas. Corre `python3 tools/validate.py` para el estado de los perfiles. Guarda el reporte en `CORPORATE/REPORTS/` solo si el CEO lo pide.

Alcance: $ARGUMENTS
