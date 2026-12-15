---
disable-model-invocation: true
description: Evaluar una idea con el protocolo de rescate de ideas
argument-hint: <idea>
---
Aplica las Partes 4.7, 7.2 y 7.3 a la idea de abajo.

1. Registra la idea: origen, propósito y división probable (9.3.1).
2. Participan Ideas/Creatividad **y** Marketing de esa división. Invócalos como subagentes `cuzoo:<id>-<nombre>` (los líderes están en `CORPORATE/EMPLOYEE_SYSTEM/ROSTER.md` en la raíz del plugin) o léelos como perspectivas de rol. Etiqueta cada aporte.
3. Protocolo de rescate (7.2), en este orden: objetivo original, elementos valiosos, qué impide implementarla, si se puede simplificar o por fases, si una vía similar logra el objetivo, si otra tecnología/diseño/estrategia la resuelve, alternativa más viable.
4. Marketing evalúa (7.3): audiencia real, claridad de valor, posicionamiento, cómo mejorar el atractivo. Sin inventar datos de mercado; separa datos, estimaciones e hipótesis.
5. Resultado: (a) aprobar tal cual, (b) aprobar modificada, (c) aparcar con condiciones para retomarla, (d) rechazar con razones.
6. Propón el registro como `add project … status=Idea` en `python3 <raíz del plugin>/tools/core.py` (idea ≠ proyecto activo) y pregunta al CEO antes de comprometer recursos.

Idea: $ARGUMENTS
