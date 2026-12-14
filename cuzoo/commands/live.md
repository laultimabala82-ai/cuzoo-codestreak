---
disable-model-invocation: true
description: Abrir el panel en vivo de CUZOO (quién trabaja en qué, en tiempo real)
argument-hint: [--sim | --export archivo.html]
---
Ejecuta `python3 <raíz del plugin>/tools/dashboard.py $ARGUMENTS` en segundo plano y dame la URL local que imprime. `--sim` muestra actividad SIMULADA (etiquetada, nunca se escribe al registro real). `--export f.html` genera un HTML autónomo con el estado actual. No afirmes actividad que no esté en `~/.cuzoo/events.jsonl`.
