# CUZOO OFFICE

Pixel-art office simulator that visualizes the CUZOO organization for its CEO (Moux). Full specification: @SPEC.md

## Commands
- Sin instalación ni build: módulos ES nativos + servidor stdlib de Python. Solo `python3` y `node` ≥ 20.
- Run: `python3 server.py [--port 8780]` → http://127.0.0.1:8780/  (`?sim=1` abre en simulación)
- Unit (lógica pura): `node --test test/*.test.mjs`   · un archivo: `node --test test/logic.test.mjs`
- Servidor/registro: `python3 -m unittest test.test_server`
- E2E navegador (M1–M6, levanta su propio servidor): `node test/e2e.mjs`  (requiere Playwright global)
- Typecheck/lint: no configurados (JS sin transpilar; aviso en PROGRESS.md).
- Registrar hechos reales: `python3 ../cuzoo/tools/emit_event.py meeting|status …`

## Estructura
- `server.py` adaptador de archivos (registro de CUZOO → /api/registry, eventos → /api/events). Sustituible por una API.
- `web/data/building.json` edificio dirigido por datos (plantas, salas, mobiliario). Añadir una sala = editar este archivo.
- `web/js/`: `building` (layout) · `sim` (estados/reloj/simulación) · `store` (datos, caché, backoff) · `search` · `appearance` · `sprites` + `render` (canvas) · `main` (interfaz).

## Data rules (no exceptions)
- The app only visualizes. Employees, projects, tasks and meetings come from the CUZOO registry; they are never generated.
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
