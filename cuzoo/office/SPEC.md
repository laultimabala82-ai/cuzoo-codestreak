# CUZOO OFFICE — Specification

## Goal
A functional, interactive application (not a mockup) that represents CUZOO as an explorable pixel-art office. The CEO should understand the state of the company at a glance. The office is the primary interface; panels and dashboards are secondary and open on request.

Priorities, in order: functionality, visual quality, fidelity of the represented activity, exploration, performance, expandability, maintainability.

## Building
- A coherent panoramic building with areas for HEPHA, CREW, ENTERTAINMENT, corporate infrastructure and management, shared facilities, meetings, R&D and rest.
- Identity per division: HEPHA (engineering, client services), CREW (creativity, music, proprietary technologies), ENTERTAINMENT (game development, art, interactive experiences). Shared areas convey coordination, research and administration. All consistent with the CUZOO brand.
- The CEO selects a division and enters it; can move between rooms and floors and reliably go back.
- Rooms, floors and furniture are data-defined: adding a room must not require touching the engine.
- Consistent pixel art: uniform proportions and perspective, ambient lighting, subtle animations, smooth transitions. Avoid a corporate-dashboard aesthetic as the main experience.

## CLAWD (employees)
- One CLAWD per registered employee or agent. Never generate filler employees.
- Persistent identity tied to the employee id.
- Extensible customization: colors, accessories, hats, clothing, expressions, small objects, division- and profession-specific details. They must be distinguishable from each other and across departments.
- Each employee has a persistent workstation reflecting their specialization, division, department and responsibilities (monitors, music gear, diagrams, books, plants...). No random decoration.
- Clicking a CLAWD opens its Job Card without interrupting its animation: name, role, division, department, specialization, responsibilities, skills, personality profile, assigned projects and tasks, operational status, recent verified activity, performance and collaborations if they exist. Real data only; a missing field shows "no data".

## States
Working, collaborating, in a meeting, researching, waiting for an assignment, temporarily inactive, resting, disconnected, unavailable, unknown or outdated.
- No recent activity does not mean inactive or asleep. A disconnected employee never appears to be working. Insufficient information: unknown.
- Animation must match state and role (a programmer doesn't produce music). A meeting appears only if there is a registered event or it is clearly labeled as a simulation.
- An animation is never evidence of completed work.

## Time and simulation
- Configurable simulated clock: day and night, working hours, breaks, meetings, history. Always distinguishable from real time.
- Autonomous visual behavior is local and model-free (blinking, idle, ambient movement). Visual autonomy is not real task execution.
- Environmental changes: lighting, rooms occupied by registered meetings, project materials in relevant areas, quiet areas. Humorous details (dust, cobwebs) are optional and never imply an employee failed.

## Data and integration
- Data layer with adapters: (1) local files holding the CUZOO registry, by default; (2) API or other sources when they exist. Do not create duplicate or conflicting employee or project registries.
- Entities: employees, divisions, departments, projects, tasks, skills, assignments, meetings, reports, activity, events.
- Event-driven updates (project created, assignment, task status change, deliverable completed, meeting scheduled, project blocked, report published, profile changed). Each event updates only what it affects.
- Claude is invoked only when something requires reasoning, generation or execution. The app is useful without it.
- Efficiency: local visual state, change detection, caching, selective refresh, persistence, incremental updates. Do not ask the model what each employee is doing or repeat data requests for unchanged data.
- Offline: keep the last valid data, show its sync time and the problem, retry with backoff, and never fabricate data.
- Respect authentication and permissions: CEO mode does not grant permissions the underlying system doesn't. Sensitive operations go in the backend.

## CEO experience
- Panoramic view, division selection, department navigation, direct jump to an employee, department or division, activity history and relevant alerts.
- Global search across employees, projects, tasks, departments, divisions, rooms, skills and activity records. Each result navigates to the element (an employee leads to their workstation and opens their Job Card).
- Brief overview: total employees, by division, active, in-progress and blocked projects, pending tasks, recent deliverables, alerts and last sync. All derived from real records, without inventing activity.
- Designed for desktop, adaptable to small screens.

## Persistence and performance
- Persist building configuration, rooms, appearances, workstations, preferences, simulation settings and last sync. Restarting must not lose identities or customizations.
- Stay smooth as employees and rooms grow: reuse sprites, lazy loading, controlled update rates (don't animate everything at maximum frequency).

## Milestones and checks
A milestone is done only when its check passes. When reporting, show the command you ran and its output.

- M1 Navigable building: divisions and infrastructure, enter, exit and go back. Check: a navigation test that visits every area and returns.
- M2 CLAWD and Job Card: one CLAWD per registry employee. Check: a test that count and ids match the registry; reloading keeps appearance and workstation.
- M3 Simulation: states, clock, animations. Check: a test per state; an employee with no data stays "unknown"; a disconnected one never animates work.
- M4 Integration and events: Check: a simulated event updates only what it affects; with the source down, the last data shows with its time; zero model calls during animation and navigation.
- M5 CEO mode: search and overview. Check: searching an employee leads to their workstation and opens their Job Card; indicators match the record counts.
- M6 Performance: Check: stable fps with the full CLAWD count (set the threshold after measuring).
