# CUZOO — Decision Log (Parte 2.7)

Se registran las decisiones significativas. Estados: Draft, Submitted, Under review, Changes requested, Rejected, Approved, Implemented, Archived.

Campos: ID, tema, división de origen, responsables, propuesta, evidencia, riesgos, evaluación de consultores, recomendación del gerente, decisión del CEO, estado, fecha, razonamiento.

| ID | Tema | Origen | Propuesta y razonamiento | Decisión del CEO | Estado | Fecha |
|---|---|---|---|---|---|---|
| DEC-001 | Adoptar el documento maestro como marco operativo de CUZOO | Corporativo | El CEO entregó el documento y pidió armar el sistema completo. Copia íntegra en `docs/CUZOO_MASTER_PROMPT.md`. | Aprobado por instrucción directa del CEO en sesión | Implemented | 2026-12-14 |
| DEC-002 | Nombres, IDs y cargos de los 128 empleados | Corporativo | Asignados por el orquestador siguiendo las plazas del documento (3.1) y los role seeds de cada departamento. Ver `CORPORATE/EMPLOYEE_SYSTEM/ROSTER.md`. | Pendiente de revisión del CEO. El CEO puede cambiar nombres; los IDs no se reutilizan | Submitted | 2026-12-14 |
| DEC-003 | Idioma de los documentos internos: español | Corporativo | Regla 0.3: documentos en el idioma del CEO. Los cargos y términos técnicos se mantienen en inglés, como en el documento maestro. | Implícita (el CEO escribe en español) | Implemented | 2026-12-14 |
| DEC-004 | Perfiles como documentos, no como agentes en ejecución | Corporativo | Regla 1.4: un perfil definido no es un agente. La orquestación usa perfiles como perspectivas de rol etiquetadas. | Pendiente | Submitted | 2026-12-14 |
| DEC-005 | 23 cargos clave como subagentes reales de Claude Code (3 gerentes, 6 consultores, 14 líderes) y 6 comandos `/cuzoo-*` | Corporativo | Amplía DEC-004: solo los cargos que coordinan o revisan existen como subagentes (`.claude/agents/`, generados con `tools/gen_agents.py`). Los consultores son de solo lectura para conservar su independencia. Los otros 105 empleados siguen como perspectivas de rol. Estado técnico: **definido, no probado**; solo se carga al abrir Claude Code dentro de `cuzoo/`. | Ejecutado por instrucción del CEO ("be ambitious"); pendiente de revisión | Submitted | 2026-12-14 |

## Supuestos registrados (0.2: ambigüedades resueltas)
- El documento no designa líder de departamento. Se asignó como líder al primer cargo de cada departamento. El cargo de líder es la figura que coordina el departamento; no aprueba por sí solo decisiones de nivel división.
- Music Production (CREW) no tiene cargo de líder en el documento. Se asignó la coordinación a Composer and Arranger (CR-004), por ser el cargo que define la dirección creativa musical. Es una convención de coordinación, no una promoción.
- Los consultores reportan sus hallazgos al gerente de su división y, en asuntos significativos, al CEO. No están subordinados a líderes de departamento (2.5).
- IDs: el gerente de cada división tiene el 001, los consultores el 002 y 003, y los departamentos siguen en el orden de 3.1.
