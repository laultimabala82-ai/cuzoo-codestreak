# CUZOO — Pendientes del CEO

## Mejorar el plan cuando estén disponibles los demás Skills
**Nota del CEO (2026-12-14):** cuando tenga disponibles los demás Skills, mejorar el plan.

Qué implica, cuando llegue ese momento:
1. Actualizar `SKILL_LIBRARY/LIBRARY.md`: evaluar los Skills nuevos con los 15 criterios de la Parte 9.4 y cambiar su estado.
2. Resolver los duplicados señalados (documentos y frontend-design).
3. Revisar los perfiles de empleado: la sección "Herramientas, tecnologías y Skills" lista solo candidatas.
4. Actualizar los `CLAUDE.md` de cada división si un Skill cambia el flujo de trabajo.
5. Registrar el cambio en el Decision Log si afecta la estructura o la propiedad.

Estado: **Pendiente.** No hay recordatorio automático: esta nota se ve al abrir la carpeta. Si prefieres un recordatorio programado, pídelo con fecha.

## Licencia e icono del plugin
El validador del directorio oficial de plugins exige una licencia (archivo `LICENSE` o campo `license` en `plugin.json`) y recomienda un icono PNG. La licencia es decisión tuya (CUZOO es tu propiedad intelectual) y no la elegí. Para instalar el plugin desde GitHub no hacen falta.

## Sin probar (necesitan tu equipo)
- Instalación y uso en tu PC, y Windows. Requisitos: Python 3, Claude Code con sesión iniciada; para la Office, el plugin instalado (`/cuzoo:office`).
- Con el piloto encendido, los agentes ejecutan `python3`, `node` y `npm` en la carpeta del proyecto sin pedir permiso; la barrera que les impide aprobar o cerrar tareas no es un sandbox. Ajusta las herramientas en Office → Gestión → Ajustes.
- Sin multiusuario ni roles (una contraseña opcional, solo 127.0.0.1).

## Otros pendientes
- Decidir si fusionar la rama de trabajo en `main` (con un pull request) para que la instalación no necesite indicar la rama.
- Revisar nombres y cargos de los 128 empleados (DEC-002).
- Decidir la clasificación de PRJ-001 (`cuzoo-codestreak`).
- Entregar datos financieros reales si se quiere usar BUSINESS (hoy "Sin datos").
