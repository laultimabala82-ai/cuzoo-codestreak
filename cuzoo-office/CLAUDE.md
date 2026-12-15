# CUZOO OFFICE

Pixel-art office simulator that visualizes the CUZOO organization for its CEO (Moux). Full specification: @SPEC.md

## Commands
- Sin instalación ni build: módulos ES nativos + servidor stdlib de Python. Solo `python3` y `node` ≥ 20.
- Run: `python3 server.py [--port 8780] [--no-runner]` (arranca también la cola autónoma; `--no-runner` la desactiva)
- Contraseña opcional: `CUZOO_PASSWORD=… python3 server.py` (HTTP Basic, cualquier usuario). No limita a los agentes de la cola, solo a quien abre la app.
- Abrir: → http://127.0.0.1:8780/  (`?sim=1` abre en simulación)
- Unit (lógica pura): `node --test test/*.test.mjs`   · un archivo: `node --test test/logic.test.mjs`
- Servidor/registro/API de gestión: `python3 -m unittest test.test_server`
- Núcleo y cola (sin modelo, proceso falso): `python3 -m unittest discover -s ../cuzoo/tools -p "test_core.py"`
- E2E navegador (M1–M6, levanta su propio servidor): `node test/e2e.mjs`  (requiere Playwright global)
- Typecheck/lint: no configurados (JS sin transpilar; aviso en PROGRESS.md).
- Registrar hechos reales: `python3 ../cuzoo/tools/emit_event.py meeting|status …`

## Estructura
- `server.py` API local: `/api/registry` y `/api/events` (oficina), `/api/state`, `/api/report` y POST `/api/*` (gestión). Todo el estado vivo está en `../cuzoo/tools/core.py` (SQLite, validación, auditoría); la cola es `../cuzoo/tools/runner.py`.
- `web/data/building.json` edificio dirigido por datos (plantas, salas, mobiliario). Añadir una sala = editar este archivo.
- `web/js/`: `building` (layout) · `sim` (estados/reloj/simulación) · `store` (datos, caché, backoff) · `search` · `appearance` · `sprites` + `render` (canvas) · `main` (interfaz) · `manage` (paneles de gestión generados desde el esquema del núcleo).

## Data rules (no exceptions)
- The office view only visualizes. Employees come from the roster; projects, tasks, meetings and the rest come from the core and exist only if the CEO (or an approved plan) registered them. Nothing is generated to fill space.
- Every write goes through the core (validation + audit). Only the CEO approves, turns the autopilot on or changes settings; agents never mark their own work done.
- Every displayed datum states its provenance: verified, registered, simulated, historical, estimated or unknown.
- With insufficient information the state is "unknown". Lack of activity does not mean inactive or asleep.
- Timestamps of real events are never fabricated. The simulated clock is visually distinct from the real one.
- Data from an old sync is shown with its last-updated time, never as "live".
- No animation, movement or UI change calls a model. Claude is only invoked by events that require reasoning or generation.
- No keys or credentials in client-side code.

## Organization
- Divisions: HEPHA (53), CREW (47), ENTERTAINMENT (28): 128 employees, not counting the CEO. Verify against the registry; if it doesn't match, flag it instead of correcting it.
- Shared infrastructure (not production divisions): Laboratory, Academy, Corporate Direction and Administration, Global Employee and Agent Management, Business, Operations, Strategy, Skill Ecosystem, Institutional Memory.
- Do not invent new hierarchies or departments.

## Conventions
- Independent modules: rendering, data, simulation, integration, interface. Rendering does not depend on integration.
- Each CLAWD has a stable id tied to the employee id; appearance and workstation are persisted.
- Keep PROGRESS.md with what is implemented, partial, pending and blocked. Never mark anything done without running its check.
