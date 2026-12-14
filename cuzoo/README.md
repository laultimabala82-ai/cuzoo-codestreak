# CUZOO — sistema operativo listo para trasladar

Esta carpeta contiene el sistema CUZOO completo para usar con Claude Code en una carpeta local.

## Contenido
```
cuzoo/
  CLAUDE.md                     Reglas siempre activas e índice
  PENDIENTES.md                 Notas del CEO (mejorar el plan cuando haya más Skills)
  docs/CUZOO_MASTER_PROMPT.md   Documento maestro completo (fuente de verdad)
  CORPORATE/                    Gobierno, roster, decisiones, registro de proyectos,
                                colaboración, negocio, operaciones, estrategia, informes, estado
  HEPHA/  CREW/  ENTERTAINMENT/ CLAUDE.md de cada división + EMPLOYEES/<ID>.md
  LABORATORY/  ACADEMY/         Investigación y memoria institucional
  SKILL_LIBRARY/                Inventario de Skills (estado: Discovered)
  SHARED_RESOURCES/             Plantillas
  tools/validate.py             Validación de plantilla, IDs y perfiles
  tools/gen_agents.py           Regenera los subagentes desde el roster
  .claude/commands/             /cuzoo-boot, -project, -review, -idea, -report, -state
  .claude/agents/               23 subagentes: gerentes, consultores y líderes
```

## Cómo trasladarlo a una carpeta
1. Copia la carpeta `cuzoo/` completa a tu equipo.
2. Abre Claude Code dentro de ella (`cd cuzoo` y luego `claude`).
3. Claude Code carga el `CLAUDE.md` de la raíz; los de cada división se cargan al trabajar en esa subcarpeta.
4. Comprueba el sistema con `python3 tools/validate.py`.
5. En la primera sesión local, pide la auditoría de capacidades (Parte 12.1): lo que existe en el entorno nuevo puede ser distinto del de la nube.

## Qué NO existe (honestidad)
- Los perfiles son documentos de rol. Solo 23 cargos (gerentes, consultores, líderes) tienen subagente definido, y esos subagentes y los comandos `/cuzoo-*` **no se han probado**: se cargan únicamente al abrir Claude Code dentro de `cuzoo/`.
- No hay proyectos de producción registrados, experimentos, lecciones aprendidas ni datos financieros.
- Los Skills están descubiertos, no evaluados ni instalados para CUZOO.
- Los nombres y cargos de los empleados los asignó el orquestador y esperan revisión del CEO (DEC-002).

## Persistencia
Esta carpeta es parte de un repositorio git. Los cambios sobreviven solo si se hace commit y push. En la nube, el contenido se clona de nuevo al iniciar la sesión: lo no subido se pierde.
