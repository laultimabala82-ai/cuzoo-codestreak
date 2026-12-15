# CUZOO — Registro de proyectos (Parte 9.3)

> **Desde v2 la fuente viva es el núcleo** (`python3 tools/core.py list project`, o la pestaña Proyectos de CUZOO OFFICE). Esta tabla se importó una vez y queda como referencia histórica.

Un solo registro central. Cada proyecto tiene **una** división primaria; las demás son de apoyo.
Registrar un proyecto no es moverlo, reescribirlo ni activarlo. No se registra nada sin información real.

Criterios de propiedad (9.3.1):
- **HEPHA:** servicio digital para un cliente externo.
- **CREW:** producto propio, plataforma propia, audio o música, tecnología reutilizable.
- **ENTERTAINMENT:** videojuegos, experiencias interactivas, IP de juegos.
- **CORPORATIVO:** infraestructura y gestión de toda la empresa.
- **PENDIENTE DE CLASIFICACIÓN:** información insuficiente.

Estados de proyecto (4.11.2): Idea, Research, Proposed, Awaiting approval, Approved, In development, Testing, Ready for release, Released, Maintenance, Paused, Cancelled, Archived, Pending classification.

## Proyectos

| ID | Nombre | División primaria | Apoyo | Estado | Ubicación | Notas |
|---|---|---|---|---|---|---|
| PRJ-001 | Repositorio `cuzoo-codestreak` (contenido previo) | Pendiente de clasificación | — | Pending classification | Raíz del repositorio; contenía solo `README.md` | Propósito desconocido. Su nombre sugiere un proyecto distinto de la infraestructura CUZOO, pero no hay documentación. No se asumió propiedad. Al publicar el plugin se añadió al `README.md` raíz una sección de instalación; la primera línea original (`# cuzoo-codestreak`) se conservó. Acción recomendada: que el CEO indique qué es. |
| PRJ-002 | Sistema operativo CUZOO (carpeta `cuzoo/`) | Corporativo | HEPHA, CREW, ENTERTAINMENT | In development | `cuzoo/` | Marco, roster, registros y plantillas. Es infraestructura, no un producto. |

No hay proyectos de HEPHA, CREW ni ENTERTAINMENT registrados: no existe información real de ninguno.

## Campos de un proyecto (para nuevas altas)
ID, nombre, descripción, división primaria, gerente y departamento responsable, empleados asignados, divisiones de apoyo, prioridad, estado, objetivos, hitos, dependencias, aprobación, ubicación de documentación, presupuesto (BUSINESS), estado operativo (OPERATIONS). Proyectos preexistentes: además propósito, estado (Active, In development, Paused, Completed, Abandoned, Experimental, Unclassified), origen, colaboradores, dependencias, herramientas, solapamientos y siguiente acción recomendada.

## Reglas
- Registrar antes de la producción sustancial.
- No asumir que un proyecto está abandonado por no haberse modificado recientemente.
- No inventar detalles; lo desconocido se marca "Pending classification".
- Plantilla de tareas y riesgos: `SHARED_RESOURCES/TEMPLATES.md`.
