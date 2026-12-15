---
disable-model-invocation: true
description: Revisión independiente por los dos consultores de una división
argument-hint: <hepha | crew | entertainment> <qué se revisa>
---
Convoca la revisión independiente de la Parte 2.4.

1. Identifica la división y qué se revisa. Si no está claro, haz una pregunta.
2. Invoca a los dos consultores de esa división **como subagentes separados**, en paralelo, pasándoles el material y los criterios de aceptación, sin adelantarles tu opinión:
   - HEPHA: `cuzoo:hp-002-ignacio-barrientos` y `cuzoo:hp-003-marisol-etxeberria`
   - CREW: `cuzoo:cr-002-marta-szymanska` y `cuzoo:cr-003-alejandro-roldan`
   - ENTERTAINMENT: `cuzoo:en-002-katarina-vukovic` y `cuzoo:en-003-emmanuel-okoye`
3. Recoge los dictámenes tal cual, con sus razones. Si discrepan, muestra ambas posturas y **no fabriques consenso**; el gerente de la división coordina el siguiente paso.
4. Resume: dictamen de cada uno, riesgos, condiciones y la decisión necesaria. Si es significativo, regístralo con `python3 <raíz del plugin>/tools/core.py add decision title="…" decision="…" level=División`.
5. Aclara si los consultores se ejecutaron como subagentes reales o, si no estuvieron disponibles, que lo que muestras es una perspectiva simulada.

Revisar: $ARGUMENTS
