---
disable-model-invocation: true
description: Crear el workspace de CUZOO (registros y estado de la empresa) en la carpeta actual
argument-hint: [carpeta destino, por omisión ./CUZOO]
---
El plugin contiene los empleados, las reglas y las herramientas, y se reemplaza al actualizarse. El **estado vivo** (registro de proyectos, Decision Log, tareas, finanzas, Academia) debe vivir en una carpeta tuya: el workspace.

1. Toma la ruta `CUZOO plugin root` que imprimió el hook de sesión. Si no aparece, pídesela al usuario.
2. Si el directorio actual ya contiene `CORPORATE/` o existe `./CUZOO`, dilo y no crees nada: el workspace ya existe.
3. Si no, ejecuta `python3 "<plugin root>/tools/init_workspace.py" $ARGUMENTS`. Nunca sobrescribe archivos.
4. Aclara que los registros vivos (proyectos, tareas, decisiones, finanzas) están en el núcleo (`~/.cuzoo/cuzoo.db`, `tools/core.py`); el workspace guarda documentos (State File, reportes, Laboratorio, Academia, estrategia). Informa cuántos archivos se crearon y confirma con `ls` que existen. Recuerda al usuario que el workspace debe versionarse (git) para no perderlo.
5. Sugiere el siguiente paso: `/cuzoo:boot`.
