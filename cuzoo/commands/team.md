---
description: Elegir los empleados adecuados para una tarea y ponerlos a trabajar como agentes
argument-hint: <tarea>
---
Roster y perfiles viven en la raíz del plugin (`CUZOO plugin root`, la imprime el hook de sesión): `CORPORATE/EMPLOYEE_SYSTEM/ROSTER.md` y `<DIVISIÓN>/EMPLOYEES/<ID>.md`.

1. Identifica la división responsable (9.3.1) y qué departamentos hacen falta.
2. Busca en el roster y en las secciones "Especialización" de los perfiles quién encaja ("¿quién sirve para X?", 3.7). Elige entre 2 y 6 personas; no repartas todo siempre a los mismos ni asignes fuera de su especialización solo porque estén libres. La carga de trabajo no se registra todavía: no afirmes quién está sobrecargado.
3. Si participan varias divisiones, indica que se necesita coordinación de los gerentes (9.5) y que la propiedad no cambia.
4. Lanza a los elegidos como subagentes `cuzoo:<id>-<nombre>` (en paralelo si son independientes), con instrucciones concretas y criterios de aceptación.
5. Entrega: quién participó y por qué, qué hizo cada uno (etiquetado `[ID · Cargo]`), desacuerdos sin maquillar, y qué sigue. Distingue lo ejecutado de lo propuesto.

Tarea: $ARGUMENTS
