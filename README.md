# CodeQuest

Juego web para aprender los fundamentos de la programación **sin escribir sintaxis**, pensado para
mentes dispersas (perfil TDAH). Es una PWA: un único archivo, sin dependencias, funciona sin
conexión y guarda todo en tu navegador.

> Fusión y reconstrucción de **CodeStreak V5.1** y **CodeStreak V5.3**, con el mapa de aventura y los
> retos de bloques que faltaban. El detalle completo de lo que se corrigió está en
> [ANALISIS.md](./ANALISIS.md).

---

## Qué hay dentro

- **Mapa de aventura** — 7 islas (Fundamentos, JavaScript, Python, CSS, Datos, APIs, POO), 35 nodos
  que se desbloquean en orden, 7 jefes de isla y 3 estrellas por nodo.
- **Retos de bloques** — 21 ejercicios tipo Scratch: ordenas piezas de código (toca o arrastra) sin
  escribir una sola línea. Es el camino por defecto.
- **124 preguntas** con explicación corta tras cada respuesta y repetición espaciada **SM-2** real
  (intervalos 1 → 6 → I·EF) con mazo por tema.
- **Modo escribidor** (opcional) — 10 retos con validación real y chips de ayuda, sin castigos.
- **Arena** — duelo, memoria, cacería de bugs y parejas de conceptos, contra el bot o contra otra
  pestaña del mismo navegador (código de sala de 5 caracteres).
- **Contador pasivo** — no hay botón de "Iniciar". Cuenta solo mientras interactúas; se pausa a los
  60 s sin actividad o al cambiar de pestaña.
- **Perfil** — mapa de calor de 30 días, dominio por tema, 17 logros, checkpoint semanal, examen y
  resumen mensual.
- **Ajustes** — tema claro/oscuro, movimiento reducido, sonido, háptica, meta diaria, escudos de
  racha, exportar/importar progreso y una sección que explica **qué es real y qué no**.

---

## Uso

Los service workers requieren HTTPS o localhost:

    python3 -m http.server 8000

y abre <http://localhost:8000>. Para publicar: GitHub Pages, Netlify o Vercel (sube la carpeta tal
cual).

## Estructura

    index.html          todo el juego (HTML + CSS + JS, sin frameworks)
    manifest.json       configuración PWA
    sw.js               service worker (red primero, caché de respaldo)
    icon.svg            icono
    icon-maskable.svg   icono para máscaras adaptativas
    ANALISIS.md         análisis de las dos versiones 5.x y de todo lo corregido

## Progreso y datos

Todo vive en el localStorage de este navegador bajo la clave codequest_v6. **No hay servidor, no
hay cuentas y nada sale de tu dispositivo.** Si venías de CodeStreak V5, tu progreso se importa
automáticamente la primera vez.

Haz copias con **Ajustes → Exportar**; para recuperar, **Ajustes → Importar**.

## Actualizar la PWA

Si cambias los archivos, sube el nombre de CACHE en sw.js (por ejemplo codequest-v7) para que
los usuarios reciban la versión nueva.

## Licencia

Uso personal y educativo libre.
