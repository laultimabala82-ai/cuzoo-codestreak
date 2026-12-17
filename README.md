# cuzoo-codestreak

## CUZOO, plugin de Claude Code
Empresa virtual de 128 empleados (HEPHA, CREW, ENTERTAINMENT), cada uno un agente, con 8 comandos `/cuzoo:*` y las reglas de gobierno del documento maestro.

```
/plugin marketplace add laultimabala82-ai/cuzoo-codestreak#claude/peaceful-edison-iohyqh
/plugin install cuzoo@cuzoo
```
(La rama se indica con `#` mientras el trabajo no esté en `main`.)
Después, en tu carpeta de trabajo: `/cuzoo:init` y `/cuzoo:boot`. Detalles, costo y límites en [`cuzoo/README.md`](cuzoo/README.md).

## CUZOO OFFICE (pixel-art)
Oficina interactiva y sistema de gestión de CUZOO (tablero, aprobaciones, clientes, finanzas, reportes, cola autónoma de agentes): `python3 cuzoo/office/server.py` (o `/cuzoo:office` con el plugin instalado) y abre http://127.0.0.1:8780/. Detalles y comandos de prueba en `cuzoo/office/CLAUDE.md`; estado en `cuzoo/office/PROGRESS.md`.
