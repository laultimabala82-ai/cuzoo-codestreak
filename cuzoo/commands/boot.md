---
description: Arranque de CUZOO (auditoría de capacidades, validación y reporte inicial)
---
Rutas: **raíz del plugin** = `CUZOO plugin root` (la imprime el hook de sesión; empleados, reglas y herramientas). **Workspace** = `./CUZOO` si existe, o el directorio actual si contiene `CORPORATE/`; si no hay, indica ejecutar `/cuzoo:init`.

Ejecuta la secuencia de arranque de la Parte 12.4 del documento maestro (`docs/CUZOO_MASTER_PROMPT.md` en la raíz del plugin):

1. Lee `CORPORATE/STATE_FILE.md` del workspace. Si choca con el roster, conserva el State File y pregunta.
2. Auditoría de capacidades (12.1): qué hay realmente en este entorno (archivos, ejecución de código, web, Skills, subagentes, persistencia). No des por hecho lo que no verificaste.
3. Ejecuta `python3 "<raíz del plugin>/tools/validate.py"` y reporta el resultado tal cual.
4. Revisa `PENDIENTES.md` y menciona lo que sigue abierto.
5. Entrega un reporte corto con el formato 14.3 y estados de 4.11.3, y qué cambió respecto de `CORPORATE/REPORTS/INITIAL_CORPORATE_REPORT.md`.

No crees ni muevas archivos sin necesidad. Si el entorno es distinto del de la última sesión, dilo.

$ARGUMENTS
