---
description: Arranque de CUZOO (auditoría de capacidades, validación y reporte inicial)
---
Ejecuta la secuencia de arranque de la Parte 12.4 del documento maestro (`docs/CUZOO_MASTER_PROMPT.md`).

1. Lee `CLAUDE.md` y `CORPORATE/STATE_FILE.md`. Si el State File choca con el roster, conserva el State File y pregunta.
2. Auditoría de capacidades (12.1): qué hay realmente en este entorno (archivos, ejecución de código, web, Skills instalados, subagentes, persistencia). No des por hecho lo que no verificaste.
3. Ejecuta `python3 tools/validate.py` e informa el resultado tal cual.
4. Revisa `PENDIENTES.md` y menciona lo que sigue abierto.
5. Entrega un reporte corto con el formato 14.3 y estados de 4.11.3. Si hay un `CORPORATE/REPORTS/INITIAL_CORPORATE_REPORT.md`, indica qué cambió respecto de él.

No crees ni muevas archivos sin necesidad. Si el entorno es distinto al de la última sesión, dilo.

$ARGUMENTS
