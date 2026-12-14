#!/usr/bin/env bash
# Prefiltro barato: solo arranca Python si el evento menciona a un agente de CUZOO (evita ~40 ms por herramienta ajena).
in="$(cat)"
case "$in" in *cuzoo:*) ;; *) exit 0 ;; esac
PY="$(command -v python3 || command -v python)" || exit 0
printf '%s' "$in" | "$PY" "$(dirname "$0")/activity.py"
exit 0
