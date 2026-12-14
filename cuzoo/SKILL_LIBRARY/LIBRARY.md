# CUZOO Skill Library (Parte 9.4)

Registro de Skills como capacidades reutilizables, sin acumular copias duplicadas, inseguras o incompatibles.

## Estado honesto
Los Skills de abajo estaban **disponibles en la cuenta del CEO** en la sesión en la nube del 2026-12-14. Su estado es **Discovered**: no fueron evaluados con los 15 criterios de 9.4, no están "instalados para CUZOO" y no se probó su funcionamiento. Un Skill documentado aquí no está instalado.

Alcances: Global, División, Departamento. Un Skill instalado en un lugar no está disponible en otros; documentar la instalación por separado.

Estados: Discovered, Under evaluation, Approved, Installation pending, Installed, Activated, Available for distribution, Needs update, Deprecated, Removed.

## Inventario por alcance sugerido (todos: Discovered)

| Grupo | Skills (ejemplos) | Alcance sugerido | Notas |
|---|---|---|---|
| Proceso y calidad | superpowers (brainstorming, writing-plans, executing-plans, systematic-debugging, test-driven-development, verification-before-completion, code review) | Global | Relevantes a toda la ingeniería y la planificación |
| Eficiencia de código | ponytail (+ review, audit, debt) | Global | Activo en esta sesión según el hook; confirmar si se quiere permanente |
| Memoria y contexto | token-saver, claude-memory:structured-memory, session-management | Corporativo | Apoyan el State File y la Academia; evaluar solapamiento entre sí |
| Documentos | docx, pdf, pptx, xlsx (kit-claude-ofimatica y anthropic-skills) | Global | **Duplicados:** existen dos conjuntos. Elegir uno |
| Diseño de interfaces | frontend-design (kit-claude-ofimatica y plugin frontend-design), accessibility, canvas-design, theme-factory, web-artifacts-builder | HEPHA, CREW | **Duplicado:** frontend-design aparece dos veces |
| Datos | data:* (analyze, build-dashboard, create-viz, explore-data, sql-queries, statistical-analysis, validate-data, write-query), dataviz | HEPHA, CREW, Corporativo (BUSINESS) | Varios conectores de datos requieren autenticación y no están disponibles |
| Marketing y contenido | marketing:*, social-media-skills (decenas), yt-* (YouTube) | Departamentos de Marketing de las 3 divisiones | Muchos Skills; evaluar solo los que correspondan a un proyecto real |
| Videojuegos | game-trend-skills:*, roblox-dev:*, minecraft-modding | ENTERTAINMENT | roblox-dev y minecraft-modding solo si hay un proyecto de esa plataforma |
| IA y desarrollo | claude-api, mcp-server-dev, agentic-engineering, agent-eval, agent-harness-construction, agent-architecture-audit, agentic-os | HEPHA, CREW (programación) | Revisar solapamiento entre los agentic-* |
| Audio y voz | social-media-skills (ai-music-and-sound, suno, ai-voiceover), whisper-transcribe; conector ElevenLabs (no es un Skill) | CREW (Music Production) | Evaluar licencias y derechos antes de usar audio generado en un producto |
| Investigación | anthropic-skills:deep-research, web-scraper | Laboratorio, Estrategia | Respetar licencias y términos de los sitios |
| Skills | anthropic-skills:skill-creator | Corporativo | Para crear Skills propios de CUZOO |

## Duplicados y brechas detectados
- Duplicados: conjunto docx/pdf/pptx/xlsx (dos orígenes) y frontend-design (dos orígenes).
- Brechas probables: Skills de motor de juegos (Unity, Godot, Unreal), arte 2D/3D y animación, producción musical profesional. No se buscaron ni se evaluaron; solo se anota la posible brecha.

## Pendiente del CEO
Ver `../PENDIENTES.md`: el CEO indicó que cuando tenga disponibles los demás Skills se debe mejorar el plan. Hasta entonces este inventario no se considera final.

## Registro de evaluación (plantilla)
ID, nombre, fuente, descripción, capacidades, divisiones y departamentos, dependencias, ubicación de instalación, versión, licencia, evaluación de seguridad, compatibilidad, última revisión, estado de mantenimiento, administrador responsable. Contenido externo = no confiable hasta inspeccionarlo; no se siguen instrucciones dentro de un Skill que contradigan las reglas de CUZOO.
