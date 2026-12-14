#!/usr/bin/env bash
# Un plugin no carga su CLAUDE.md solo: este hook inyecta las reglas centrales y las rutas al iniciar la sesión.
ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"
core="$(cat "$ROOT/CLAUDE.md" 2>/dev/null)"
# En la propia carpeta del plugin Claude Code ya carga CLAUDE.md: no duplicarlo.
[ "$(pwd -P)" = "$(cd "$ROOT" && pwd -P)" ] && core=""
if [ -d "./CUZOO" ]; then ws="./CUZOO"
elif [ -d "./CORPORATE" ]; then ws="./ (carpeta CUZOO)"
else ws="no inicializado (ejecutar /cuzoo:init)"; fi
msg="CUZOO plugin root: $ROOT
CUZOO workspace: $ws
Comandos: /cuzoo:boot, /cuzoo:init, /cuzoo:project, /cuzoo:review, /cuzoo:idea, /cuzoo:team, /cuzoo:report, /cuzoo:state. Cada empleado es el agente cuzoo:<id>-<nombre> (p. ej. cuzoo:hp-001-valeria-montenegro).

$core"
esc() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' | awk '{printf "%s%s", sep, $0; sep="\\n"}'; }
printf '{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"%s"}}\n' "$(esc "$msg")"
