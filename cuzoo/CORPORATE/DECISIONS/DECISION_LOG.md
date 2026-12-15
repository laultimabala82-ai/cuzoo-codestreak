# CUZOO — Decision Log (Parte 2.7)

Se registran las decisiones significativas. Estados: Draft, Submitted, Under review, Changes requested, Rejected, Approved, Implemented, Archived.

Campos: ID, tema, división de origen, responsables, propuesta, evidencia, riesgos, evaluación de consultores, recomendación del gerente, decisión del CEO, estado, fecha, razonamiento.

| ID | Tema | Origen | Propuesta y razonamiento | Decisión del CEO | Estado | Fecha |
|---|---|---|---|---|---|---|
| DEC-001 | Adoptar el documento maestro como marco operativo de CUZOO | Corporativo | El CEO entregó el documento y pidió armar el sistema completo. Copia íntegra en `docs/CUZOO_MASTER_PROMPT.md`. | Aprobado por instrucción directa del CEO en sesión | Implemented | 2026-12-14 |
| DEC-002 | Nombres, IDs y cargos de los 128 empleados | Corporativo | Asignados por el orquestador siguiendo las plazas del documento (3.1) y los role seeds de cada departamento. Ver `CORPORATE/EMPLOYEE_SYSTEM/ROSTER.md`. | Pendiente de revisión del CEO. El CEO puede cambiar nombres; los IDs no se reutilizan | Submitted | 2026-12-14 |
| DEC-003 | Idioma de los documentos internos: español | Corporativo | Regla 0.3: documentos en el idioma del CEO. Los cargos y términos técnicos se mantienen en inglés, como en el documento maestro. | Implícita (el CEO escribe en español) | Implemented | 2026-12-14 |
| DEC-004 | Perfiles como documentos, no como agentes en ejecución | Corporativo | Regla 1.4: un perfil definido no es un agente. La orquestación usa perfiles como perspectivas de rol etiquetadas. | Pendiente | Submitted | 2026-12-14 |
| DEC-005 | Subagentes reales para los cargos que coordinan o revisan (23) y comandos `/cuzoo:*` | Corporativo | Primera versión, **ampliada por DEC-006**: solo 23 de 128 eran agentes, por costo de contexto. Los consultores son de solo lectura para conservar su independencia (2.4). | Ejecutado por instrucción del CEO ("be ambitious") | Archived | 2026-12-14 |
| DEC-006 | Empaquetar CUZOO como plugin de Claude Code con un agente por empleado (128), 5 skills, 8 comandos y un hook de sesión; marketplace en la raíz del repo | Corporativo | El CEO pidió instalación rápida, sin transferir muchos archivos, y sin limitar el sistema. Costo medido: ~12.500 tokens fijos por sesión. El estado vivo (registros, decisiones) vive en un workspace del usuario, creado con `/cuzoo:init`, para que actualizar el plugin no lo pise. Los 6 consultores siguen de solo lectura. Probado en el CLI de la nube, no en el equipo del CEO. | Ordenado por el CEO; pendiente de revisión de costo y licencia | Submitted | 2026-12-14 |

## Supuestos registrados (0.2: ambigüedades resueltas)
- El documento no designa líder de departamento. Se asignó como líder al primer cargo de cada departamento. El cargo de líder es la figura que coordina el departamento; no aprueba por sí solo decisiones de nivel división.
- Music Production (CREW) no tiene cargo de líder en el documento. Se asignó la coordinación a Composer and Arranger (CR-004), por ser el cargo que define la dirección creativa musical. Es una convención de coordinación, no una promoción.
- Los consultores reportan sus hallazgos al gerente de su división y, en asuntos significativos, al CEO. No están subordinados a líderes de departamento (2.5).
- IDs: el gerente de cada división tiene el 001, los consultores el 002 y 003, y los departamentos siguen en el orden de 3.1.

## DEC-007 — Actividad en vivo y optimización de tokens (v1.1.0)
- **Fecha:** 2026-12-14 · **Estado:** Aprobado (instrucción del CEO) · **Nivel:** Corporativo
- **Decisión:** hooks registran en `~/.cuzoo/events.jsonl` quién trabaja (con nombre real) y lo muestran al asignar/terminar; panel local `tools/dashboard.py` (127.0.0.1, `--sim` etiquetado, `--export`); statusline; contexto reducido: descripciones de agentes mínimas, perfiles recortados a 6 secciones, stub de sesión de ~170 tokens, comandos solo manuales, `who.py`/`doc.py` para carga bajo demanda.
- **Medido:** siempre-activo 12 500 → ~5 100 tokens; hook de sesión ~2 600 → ~170; por agente al invocar ~1.5–2k → ~1k.
- **Salvaguarda de calidad (CEO):** se recorta relleno, no capacidad. Se conservan 7 secciones del perfil (incl. herramientas candidatas) y todas las reglas de honestidad/gobierno por rol; se eliminaron solo placeholders y duplicados. Verificado con ejecución real (skill `cuzoo-core` cargada bajo demanda, agente HP-022 con respuesta completa).

## DEC-008 — Sistema de gestión integrado (v2.0.0)
- **Fecha:** 2026-12-15 · **Estado:** Aprobado (instrucción del CEO) · **Nivel:** Corporativo
- **Decisión:** el estado vivo pasa de tablas Markdown a un núcleo único (`tools/core.py`, SQLite con validación y auditoría). CUZOO OFFICE añade paneles de gestión (bandeja, tablero, proyectos, clientes, finanzas, objetivos, riesgos, reuniones, decisiones, reportes, ajustes). Una cola autónoma (`tools/runner.py`) ejecuta tareas con agentes reales bajo piloto del CEO, con dependencias, aprobaciones, revisor independiente, reintentos y límite de gasto diario. Se retira el panel `tools/dashboard.py` (duplicado).
- **Elegido por el CEO:** alcance completo, ejecución autónoma con cola, uso local, Office + paneles.
- **A partir de aquí** las decisiones nuevas se registran en el núcleo (pestaña Decisiones); este archivo queda como historial hasta DEC-008.
