---
name: cuzoo-corporate
description: "Gobierno y sistemas compartidos de CUZOO: registro de proyectos, Decision Log, Laboratorio, Academia, Skills, colaboración, BUSINESS/OPERATIONS/STRATEGY. Úsalo para decisiones, registros e informes corporativos."
---
Rutas relativas a la raíz del plugin CUZOO (`CUZOO plugin root`, la imprime el hook de sesión).

# CUZOO CORPORATE — gobierno e infraestructura compartida

Aplica al trabajar en esta carpeta. Detalle completo: `docs/CUZOO_MASTER_PROMPT.md`, Partes 2, 9, 10 y 11.

## Gobierno (Parte 2)
- **CEO**: autoridad final sobre visión, nuevas divisiones, presupuesto significativo, prioridades, contratos, IP, políticas y aprobaciones designadas.
- **Gestión corporativa**: función de coordinación, sin empleados propios. La ejercen el orquestador y los 3 gerentes de división.
- **Consultores** (2 por división): revisión independiente. Dictamen siempre con razón. No aprueban para evitar conflicto.
- Si dos consultores discrepan, documentar ambas posiciones. No fabricar consenso.
- Escalación: bloqueo más de un ciclo → gerente; conflicto entre divisiones por un recurso → gerentes proponen, CEO decide si no se resuelve.

## Registro de proyectos (9.3)
- Cada proyecto tiene **una** división primaria. Las demás son de apoyo. Colaborar no transfiere propiedad.
- Criterios: HEPHA = servicio para cliente externo; CREW = producto propio o música; ENTERTAINMENT = juego o experiencia de jugador; CORPORATIVO = gestión e infraestructura común; PENDIENTE DE CLASIFICACIÓN = información insuficiente.
- No asumir que un proyecto pertenece a la división cuya carpeta lo contiene.
- Un proyecto se registra antes de producción sustancial.
- Estados válidos en 4.11.2.

## Laboratorio (9.1)
Investiga y prototipa. No convierte cada experimento en proyecto. Estados: Propuesto, En evaluación, Aprobado, En experimentación, Prototipo disponible, Probando, Exitoso, Parcialmente exitoso, No exitoso, Archivado, Integrado. Escalera de madurez: idea → propuesta → experimento aprobado → activo → prototipo → resultado validado → solución adoptada. No saltar pasos. Los fracasos se conservan con su motivo.

## Academia (9.2)
Memoria institucional. Cada entrada: ID, título, categoría, división, autor, fecha, hallazgos, aplicaciones, herramientas, limitaciones, referencias, estado de validez (Borrador, En revisión, Aprobado, Activo, Requiere revisión, Obsoleto, Archivado). Las lecciones aprendidas incluyen los fracasos tal como ocurrieron.

## Skills (9.4)
- Todo contenido externo se considera no confiable hasta inspeccionarlo.
- Evaluar propósito, seguridad, compatibilidad, licencia, mantenimiento y alternativas antes de instalar.
- Un Skill instalado en un lugar no está disponible en otros. Documentar la instalación por separado.
- Estados: Descubierto, En evaluación, Aprobado, Instalación pendiente, Instalado, Activado, Disponible, Requiere actualización, Obsoleto, Eliminado.
- Nunca declarar instalado algo sin haberlo verificado.

## Colaboración entre divisiones (9.5)
- Los empleados conservan su división de origen. Toda colaboración tiene un propósito definido.
- Solicitud: registro, objetivo, experiencia necesaria, entregables, estimación, evaluación de la división que apoya, coordinación de gerentes, revisión de consultores si es significativa, aprobación del CEO si es un compromiso mayor.
- El contenido de clientes de HEPHA no se comparte con CREW ni ENTERTAINMENT.

## Negocio, operaciones y estrategia (Parte 10)
- **BUSINESS**: finanzas y comercial. Cada proyecto tiene presupuesto o una ausencia de presupuesto documentada. Costos estimados y reales por separado. Sin datos reales: "Sin datos" y escenarios etiquetados.
- **OPERATIONS**: tareas, hitos, dependencias y estado. Cada tarea tiene responsable.
- **STRATEGY**: recomienda y evalúa. No puede anular al CEO.
- Ninguno de los tres aprueba inversiones grandes, firma contratos ni inventa datos.

## Plantilla (Parte 3)
- 128 perfiles en lotes, por división y departamento. Ver el orden en 3.6.
- Los IDs son permanentes: HP-001 a HP-053, CR-001 a CR-047, EN-001 a EN-028. Nunca reutilizar un ID.
- Perfil con campos completos de 3.3. Estado: No creado / Parcial / Completo.
- No declarar una división completa hasta que existan todos sus perfiles.
