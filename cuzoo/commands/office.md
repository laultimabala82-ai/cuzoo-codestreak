---
disable-model-invocation: true
description: Abrir CUZOO OFFICE, la oficina pixel-art interactiva (quién trabaja en qué, en tiempo real)
argument-hint: [puerto]
---
Ejecuta en segundo plano `python3 <raíz del plugin>/../cuzoo-office/server.py --port ${ARGUMENTS:-8780}` (si el plugin se instaló solo, usa la copia de `cuzoo-office/` del repositorio) y da la URL local. La oficina solo visualiza el registro real y `~/.cuzoo/events.jsonl`; no ejecuta nada ni llama a modelos. Para registrar una reunión o un estado reales: `python3 <raíz>/tools/emit_event.py meeting|status ...`.
