# CUZOO — plugin de Claude Code

Una empresa virtual de **128 empleados** en tres divisiones (HEPHA, CREW, ENTERTAINMENT), con gobierno, registros y comandos. Cada empleado es un agente de Claude Code.

## Instalación (2 comandos, sin copiar archivos)
```
/plugin marketplace add laultimabala82-ai/cuzoo-codestreak#claude/peaceful-edison-iohyqh
/plugin install cuzoo@cuzoo
```
La rama va con `#` porque el trabajo todavía no está en `main`: sin ella la instalación **falla** (probado: `main` no tiene el marketplace). Cuando se fusione en `main`, basta `laultimabala82-ai/cuzoo-codestreak`.

Reinicia Claude Code, abre **tu propia carpeta de trabajo** y ejecuta `/cuzoo:init`: crea `./CUZOO` con el estado vivo de la empresa (registro de proyectos, decisiones, tareas, finanzas). Después `/cuzoo:boot`.

Actualizar el plugin no pisa tu workspace: el plugin guarda las definiciones y `./CUZOO` guarda el estado. Versiona `./CUZOO` con git.

## Qué incluye
| Parte | Cantidad | Para qué |
|---|---|---|
| Agentes (`agents/`) | 128 | Un agente por empleado: `cuzoo:hp-014-elena-vasilescu`. Cada uno lleva su perfil completo. Los 6 consultores son de solo lectura (revisión independiente) |
| Comandos (`commands/`) | 8 | `/cuzoo:init`, `boot`, `team`, `project`, `review`, `idea`, `report`, `state` |
| Skills (`skills/`) | 5 | Reglas de cada área: core, corporate, hepha, crew, entertainment |
| Hook de sesión | 1 | Un plugin no carga su `CLAUDE.md` solo; el hook inyecta las reglas centrales y las rutas |

Uso típico: `/cuzoo:team Diseñar la identidad visual de un cliente` elige a los empleados adecuados y los lanza.

## Costo
`claude plugin details cuzoo` mide **~12.500 tokens fijos por sesión**, casi todo por las descripciones de los 128 agentes. Si es mucho para ti, dilo y se acorta cada descripción.

## Desarrollo
Las partes generadas (`agents/`, `skills/`) salen de roster, perfiles y `CLAUDE.md`; no se editan a mano.
```
python3 tools/build.py          # regenera agentes y skills
python3 tools/validate.py       # valida roster y 128 perfiles
python3 -m unittest discover -s tools -p "test_*.py"   # 16 pruebas
claude plugin validate .        # validación oficial
```
Para probarlo sin instalar: `claude --plugin-dir ./cuzoo`.

## Qué NO es ni existe (honestidad)
- Un agente es un subagente que existe mientras trabaja; no es un proceso permanente ni una persona.
- Los nombres y cargos los asignó el orquestador y esperan revisión del CEO (DEC-002).
- No hay proyectos de producción, experimentos, lecciones aprendidas ni datos financieros. Los Skills están descubiertos, no evaluados.
- Probado en el CLI de Claude Code en la nube (instalación, un consultor, `/cuzoo:init`, `/cuzoo:team`). No probado en otros equipos.
- Sin licencia todavía: es decisión del propietario.

Documento maestro: `docs/CUZOO_MASTER_PROMPT.md`. Reglas centrales: `CLAUDE.md`. Pendientes: `PENDIENTES.md`.

## En vivo (v1.1)
- Al asignar o terminar un empleado, Claude muestra su nombre real: `🟦 Sofía Larrañaga (HP-022 · QA / Test Engineer) ▶ tarea`.
- `/cuzoo:office` abre CUZOO OFFICE: oficina en vivo + paneles de gestión + cola autónoma. `/cuzoo:ops` gestiona desde el chat (`tools/core.py`).
- Statusline: `tools/statusline.py` lee `~/.cuzoo/events.jsonl` (configúralo tú en `~/.claude/settings.json`, no se toca solo).
- `/cuzoo:company` (pipeline completo), `/cuzoo:standup` (3 gerentes), `/cuzoo:team`.
- Ahorro de tokens: siempre-activo ≈5.1k (antes 12.5k); `tools/who.py` y `tools/doc.py` cargan solo lo necesario.
