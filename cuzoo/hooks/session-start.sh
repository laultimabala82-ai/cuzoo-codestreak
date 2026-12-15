#!/usr/bin/env bash
# Stub mínimo (~150 tokens): las reglas completas se cargan bajo demanda con la skill cuzoo-core.
ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"
if [ -d "./CUZOO" ]; then ws="./CUZOO"; elif [ -d "./CORPORATE" ]; then ws="./"; else ws="sin iniciar (/cuzoo:init)"; fi
msg="CUZOO plugin root: $ROOT | workspace: $ws
CUZOO = 128 empleados (HEPHA 53, CREW 47, ENTERTAINMENT 28), un agente por empleado: cuzoo:<id>-<nombre>. Antes de trabajo de la empresa carga la skill cuzoo-core. Honestidad: nunca digas que algo se ejecutó si no ocurrió. Estado vivo (proyectos, tareas, decisiones): python3 $ROOT/tools/core.py list|report|alerts. Para elegir empleado: python3 $ROOT/tools/who.py <palabras>; para el documento maestro: python3 $ROOT/tools/doc.py <sección>. Comandos: /cuzoo:office /ops /company /team /standup /boot /init /project /review /idea /report /state."
esc() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' | awk '{printf "%s%s", sep, $0; sep="\\n"}'; }
printf '{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"%s"}}\n' "$(esc "$msg")"
