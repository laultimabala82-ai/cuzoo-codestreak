# CUZOO — paquete listo para trasladar

Esta carpeta contiene todo lo necesario para usar CUZOO en una carpeta local con Claude Code.

## Contenido
```
cuzoo/
  CLAUDE.md                 Reglas siempre activas (núcleo del documento maestro)
  docs/CUZOO_MASTER_PROMPT.md  Documento maestro completo (fuente de verdad)
  CORPORATE/CLAUDE.md       Gobierno, Laboratorio, Academia, Skills, negocio
  HEPHA/CLAUDE.md           División I (53)
  CREW/CLAUDE.md            División II (47)
  ENTERTAINMENT/CLAUDE.md   División III (28)
```

## Cómo trasladarlo a una carpeta
1. Copia la carpeta `cuzoo/` completa a tu equipo, en la ubicación que prefieras.
2. Abre Claude Code dentro de esa carpeta (`cd cuzoo` y luego `claude`).
3. Claude Code carga el `CLAUDE.md` de la raíz al iniciar. Los `CLAUDE.md` de cada división se cargan al trabajar dentro de esa subcarpeta.
4. Para una primera sesión, pide la auditoría de arranque (Parte 12.4 del documento maestro).

## Qué NO está hecho todavía
- No existen los 128 perfiles de empleados. Se crean por lotes (Parte 3.6).
- No existe el registro de proyectos, el Laboratorio, la Academia ni la biblioteca de Skills. Son estructuras por crear.
- Ningún Skill se ha instalado para CUZOO.
- Las carpetas de división solo contienen sus reglas; no contienen proyectos.

## Persistencia
Esta carpeta es un repositorio git. Los cambios sobreviven solo si haces commit y push. Si trabajas en una sesión en la nube, el contenido se clona de nuevo al iniciar; lo no subido se pierde.
