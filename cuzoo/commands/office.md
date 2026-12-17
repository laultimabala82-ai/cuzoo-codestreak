---
disable-model-invocation: true
description: Abrir CUZOO OFFICE: la oficina pixel-art con los paneles de gestión (tablero, bandeja, finanzas, reportes) y la cola autónoma
argument-hint: [puerto]
---
Ejecuta en segundo plano `python3 "<raíz del plugin>/office/server.py" --port ${ARGUMENTS:-8780}` y da la URL local. Si el puerto está ocupado, prueba el siguiente. La oficina muestra el estado real; el botón «Gestión» (tecla m) abre los paneles. La cola autónoma solo ejecuta tareas con el piloto encendido por el CEO y respeta dependencias, aprobaciones y el límite de gasto diario. No enciendas el piloto ni apruebes nada por tu cuenta.
